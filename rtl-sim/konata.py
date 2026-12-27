#!/usr/bin/env python3
"""Turns the lifetime trace of emu (trace.db) into Konata logs. Called by run.sh. Cycle values are copied, never changed.

Writes <name>-cold.log (first run) and <name>-warm.log (last run)."""
import argparse
import bisect, os, re, sqlite3, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emus import DESIGNS, design_of_commit
STAGES = [('f', 'AtFetch'), ('d', 'AtDecode'), ('r', 'AtRename'), ('i', 'AtIssueQue'), ('a', 'AtIssueArb'), ('g', 'AtIssueReadReg'),
          ('e', 'AtFU'), ('b', 'AtBypassVal'), ('w', 'AtWriteVal'), ('c', 'AtCommit')]
ORDER = [k for k, _ in STAGES]
# V3 logs register read with the valid signal of one cycle and the instruction of the next (DataPath.scala line 611), so it names the wrong instruction
LEFT_OUT = {'v3': {'g'}}
CAUSE = {0: 'misaligned jump target', 1: 'jump to an address without memory', 2: 'illegal instruction', 3: 'breakpoint', 4: 'misaligned load',
         5: 'load from an address without memory', 6: 'misaligned store', 7: 'store to an address without memory', 8: 'ecall', 11: 'ecall',
         12: 'instruction page fault', 13: 'load page fault', 15: 'store page fault'}


def fail(msg):
    sys.exit('Error: ' + msg)


def disassembly(path, source):
    """pc -> (length in bytes, text), symbol -> pc, and pc -> line of the source file"""
    code, sym, lines, cur = {}, {}, {}, None
    for line in open(path):
        # from the symbol table: the disassembly itself shows only one name per address, and your code can start with a name of its own
        m = re.match(r'([0-9a-f]+) [^\t]*\t[0-9a-f]+ (?:\.hidden )?(.+)$', line)
        if m:
            sym[m[2]] = int(m[1], 16)
            continue
        m = re.match(r'([0-9a-f]+) <(.+)>:$', line)
        if m:
            sym[m[2]] = int(m[1], 16)
            continue
        m = re.match(r'(/.*):(\d+)( \(discriminator \d+\))?$', line)
        if m:
            cur = int(m[2]) if source and os.path.realpath(m[1]) == source else None
            continue
        m = re.match(r'\s*([0-9a-f]+):\s+([0-9a-f]{4,8})\s+(.*)', line)
        if m:
            code[int(m[1], 16)] = (len(m[2]) // 2, re.sub(r'\s+', ' ', m[3].split(' # ')[0]).strip())
            if cur: lines[int(m[1], 16)] = cur
    return code, sym, lines


def split_runs(rows, code, entry):
    """Each run starts at the entry, reached from outside, and ends before the instruction after the call."""
    runs, start, back = [], None, None
    for i, r in enumerate(rows):
        if start is None:
            if r['PC'] == entry and r['UopIdx'] == 0 and i:
                p = rows[i - 1]['PC']
                start, back = i, p + code.get(p, (4, ''))[0]
        elif r['PC'] == back:
            runs.append(rows[start:i])
            start = None
    return runs, start is not None


def join_pairs(rows, code):
    """V3 gives the second instruction of a joined pair a row of its own, with only fetch, decode and commit. As for V2, it becomes part of the first."""
    out = []
    for r in rows:
        p = out[-1] if out else None
        if p and not r['AtRename'] and p['AtRename'] and 'joined' not in p and r['PC'] == p['PC'] + code.get(p['PC'], (4, ''))[0]:
            p['joined'] = code.get(r['PC'], (4, '?'))[1]
        else: out.append(r)
    return out


def fused(run, code):
    """The core joins some pairs into one micro-op; the second instruction then has no row. Returns {row: text of the hidden one}."""
    out = {i: r['joined'] for i, r in enumerate(run) if 'joined' in r}
    for i in range(len(run) - 1):
        a, b = run[i]['PC'], run[i + 1]['PC']
        n, text = code.get(a, (4, ''))
        if i in out or a == b or b == a + n or re.match(r'(c\.)?(b|j|ret|call|tail|mret)', text):
            continue
        if a + n in code and b == a + n + code[a + n][0]:
            out[i] = code[a + n][1]
    return out


def wrong_paths(run, lost, code):
    """Wrong branch predictions: the core fetched on in the wrong direction and threw those instructions away. The trace has them, without a commit.
    Returns {row after the branch: (first cycle on the wrong path, last cycle before the right one, text, cycle in which the branch executed)}.
    Thrown-away rows with another cause do not count. With a full instruction buffer the trace repeats a fetch block; then the next row starts at the right
    address, or was fetched before the branch executed. A wrong guess is only found out when the branch executes, so the right path is fetched after that."""
    out, sn = {}, [r['SN'] for r in lost]
    for i in range(1, len(run)):
        p, r = run[i - 1], run[i]
        if r['SN'] == p['SN']: continue
        a = p['PC']
        if 'joined' in p: a += code.get(a, (4, ''))[0]
        n, text = code.get(a, (4, ''))
        m = re.match(r'(?:c\.)?(?:((?:beq|bne|blt|bge|bgt|ble)u?z?)\s.*?([0-9a-f]+) <|(?:jalr|jr|ret)\b)', text)
        wrong, ran = lost[bisect.bisect_right(sn, p['SN']):bisect.bisect_left(sn, r['SN'])], p['AtFU'] or p['AtBypassVal'] or p['AtWriteVal']
        if not m or not ran or r['AtFetch'] <= ran: continue
        jumped = r['PC'] != a + n
        if m[1]:                             # the wrong path starts at the address that the branch did not go to
            other = a + n if jumped else int(m[2], 16)
            wrong = [x for x in wrong if x['PC'] == other]
        if not wrong or wrong[0]['PC'] == r['PC']: continue
        how = 'go to another address' if not m[1] else 'not jump' if jumped else 'jump'
        out[i] = (wrong[0]['AtFetch'], r['AtFetch'] - 1, f'the core guessed that {re.sub(r" <.*", "", text)} at {a:x} would {how}', ran)
    return out


def write_log(path, run, code, lines, note, skip, lost=()):
    t0, hidden, wrong = run[0]['AtFetch'], fused(run, code), wrong_paths(run, lost, code)
    size = {}
    for r in run:
        size[r['SN']] = max(size.get(r['SN'], 0), r['UopIdx'] + 1)
    ev = []
    for i, r in enumerate(run):
        at = {k: r[c] - t0 for k, c in STAGES if r[c] and k not in skip}
        if r['AtFetch'] == t0: at['f'] = 0
        byc = {}
        for k, t in sorted(at.items(), key=lambda kv: (kv[1], ORDER.index(kv[0]))):
            byc[t] = k                       # two stages in one cycle: the later one is drawn
        ts = sorted(byc)
        text = code.get(r['PC'], (4, '?'))[1]
        if i in hidden: text += ' + ' + hidden[i]
        if size[r['SN']] > 1: text += f" [{r['UopIdx'] + 1}/{size[r['SN']]}]"
        head = [f'I\t{i}\t{i}\t0', f"L\t{i}\t0\t{r['PC']:08x}: {text}", f'L\t{i}\t1\t' + ', '.join(f'{k} {at[k]}' for k in ORDER if k in at)]
        if r['PC'] in lines: head.append(f"L\t{i}\t1\t\\nLine {lines[r['PC']]}")
        if i in hidden: head.append(f'L\t{i}\t1\t\\nTwo instructions joined into one micro-op by the core.')
        if skip and 'a' in at and 'e' not in at: head.append(f'L\t{i}\t1\t\\nV3 does not log when this kind of instruction starts to execute: a includes it.')
        if i in wrong:
            a, z, why, x = wrong[i]
            head.append(f'L\t{i}\t1\t\\nWrong path, cycles {a - t0} to {z - t0}: {why}' + f'. It executed in cycle {x - t0}.')
        if i == 0: head.append(f'L\t{i}\t1\t\\n{note}')
        ev.append((ts[0], i, 0, head))
        for j, t in enumerate(ts):
            ev.append((t, i, 1, ([f'E\t{i}\t0\t{byc[ts[j - 1]]}'] if j else []) + [f'S\t{i}\t0\t{byc[t]}']))
        ev.append((ts[-1] + 1, i, 2, [f'E\t{i}\t0\t{byc[ts[-1]]}', f'R\t{i}\t{i}\t0']))
    ev.sort(key=lambda x: x[:3])
    cur = ev[0][0]
    out = ['Kanata\t0004', f'C=\t{cur}']
    for t, _, _, lines in ev:
        if t > cur:
            out.append(f'C\t{t - cur}')
            cur = t
        out += lines
    with open(path, 'w') as f:
        f.write('\n'.join(out) + '\n')


def main():
    p = argparse.ArgumentParser()
    for a in ('--dir', '--name', '--entry'): p.add_argument(a, required=True)
    p.add_argument('--runs', type=int, required=True)
    p.add_argument('--source')
    p.add_argument('--design', choices=DESIGNS)
    o = p.parse_args()
    code, sym, lines = disassembly(os.path.join(o.dir, 'prog.dis'), o.source and os.path.realpath(o.source))
    if o.entry not in sym: fail(f'the program has no function called {o.entry}')
    log = open(os.path.join(o.dir, 'emu.log'), errors='replace').read()
    m = re.search(r'Commit SHA is: ([0-9a-f]+)', log)
    sha = m[1] if m else ''
    design = design_of_commit(sha) if sha else None
    if o.design and design != o.design: fail(f"this simulator is not for {o.design.upper()} but for {design.upper() if design else 'another version of XiangShan'}")
    db = sqlite3.connect(os.path.join(o.dir, 'trace.db'))
    db.row_factory = sqlite3.Row
    rows = [dict(r) for r in db.execute('select * from LifeTimeCommitTrace where AtCommit > 0')]
    lost = [dict(r) for r in db.execute('select SN, PC, AtFetch from LifeTimeCommitTrace where AtCommit = 0 and AtFetch > 0 order by SN, UopIdx')]
    for r in rows + lost: r['PC'] &= 2**64 - 1
    rows.sort(key=lambda r: (r['SN'], r['UopIdx']))
    if design == 'v3': rows = join_pairs(rows, code)
    runs, open_run = split_runs(rows, code, sym[o.entry])
    m = re.search(r'HIT (GOOD|BAD) TRAP at pc = 0x([0-9a-f]+)', log)
    table = sym.get('trap_table')
    # V3 does not report the exit code: every end is a "GOOD TRAP", so the address decides
    if m and table is not None and table <= int(m[2], 16) < table + 128:
        cause = (int(m[2], 16) - table) // 4
        inside = [r for r in rows if r['PC'] >= sym[o.entry]]
        last = f" The last instruction that finished was {inside[-1]['PC']:x}: {code[inside[-1]['PC']][1]}." if inside else ''
        fail(f"the code caused an exception: {CAUSE.get(cause, f'cause {cause}')}.{last} Addresses are in {o.dir}/prog.dis")
    if not m:
        a = re.search(r'Assertion failed: (.*)', log)
        if a:
            p = max((r for r in rows if r['PC'] in code), key=lambda r: (r['AtCommit'], r['SN'], r['UopIdx']), default={'PC': 0})['PC']
            fail(f"an internal check of the design failed, so the simulation stopped: {a[1]}. The last instruction that finished was {p:x}: {code.get(p, (4, '?'))[1]}. "
                 "This is a fault of this version of the design, not of your code")
        n = re.search(r'cycleCnt = ([\d,]+)', log)
        last = max(rows, key=lambda r: (r['AtCommit'], r['SN'], r['UopIdx']), default=None)
        # only once the program itself runs: V3 needs thousands of cycles to start
        if n and last and last['PC'] in code and int(n[1].replace(',', '')) - last['AtCommit'] > 1500:
            p, ends = last['PC'], last['AtCommit']
            q = p + code.get(p, (4, ''))[0]
            fail(f"the core stopped in cycle {ends} and never went on. The last instruction that finished was {p:x}: {code.get(p, (4, '?'))[1]}. "
                 f"In program order {q:x}: {code.get(q, (4, '?'))[1]} comes next. This is not an endless loop: this version of the design, or this build of it, hangs there. Try the code without that instruction")
        why = 'the cycle limit was reached. Is there an endless loop? If not, use a larger --max-cycles or a smaller -n' if 'LIMIT' in log.upper() else 'the simulation did not finish'
        fail(f"{why}. {len(runs)} of {o.runs} runs were complete. Full output: {o.dir}/emu.log")
    if m[1] == 'BAD': fail(f"the program ended with an error code. Full output: {o.dir}/emu.log")
    if not runs: fail(f'no complete run of {o.entry} in the trace')
    if len(runs) != o.runs: print(f'Note: expected {o.runs} runs, found {len(runs)}.')
    d = DESIGNS.get(design)
    note = f"XiangShan {d['branch']} {d['commit'][:8]}, {d['config']}, RTL simulated with Verilator." if d else f'XiangShan {sha}, RTL simulated with Verilator.'
    if design == 'v3': note += '\\nThe register-read stage is left out: V3 logs it for the wrong instruction.'
    span = [max(r['AtCommit'] for r in x) - x[0]['AtFetch'] for x in runs]
    print('Cycles per run, first fetch to last commit: ' + ', '.join(map(str, span)))
    for kind, i in (('cold', 0), ('warm', -1)):
        if kind == 'warm' and len(runs) == 1: break
        path = os.path.join(o.dir, f'{o.name}-{kind}.log')
        write_log(path, runs[i], code, lines, note + '\\nCycles per run: ' + ', '.join(map(str, span)), LEFT_OUT.get(design, ()), lost)
        n = len({r['SN'] for r in runs[i]}) + len(fused(runs[i], code))
        print(f'{kind}: {span[i]} cycles, {n} instructions, {len(runs[i])} rows  ->  {path}')
        if len(runs[i]) > 5000: print('  That is a large chart. A smaller --size makes it easier to read.')
    print('Open the .log files in Konata: https://github.com/shioyadan/Konata/releases')


main()
