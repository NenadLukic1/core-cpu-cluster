#!/usr/bin/env python3
"""Builds, checks and simulates the ready-made programs of the Instruction Pipeline Diagram.

  python3 library.py list                                     all programs
  python3 library.py check [NAME ...]                         run them in QEMU and check the results (seconds)
  python3 library.py run --design v2 --emu EMU -o DIR NAME    simulate one on the real design and write its Konata logs

A program is NAME.S. start.S calls it 8 times and harness.c prepares the input and checks the result, in QEMU and on the simulated core.
Needs gcc-14-riscv64-linux-gnu, and qemu-system-misc for check. Another compiler: CC=..."""
import argparse, os, re, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
CC, RUNS = os.environ.get('CC', 'riscv64-linux-gnu-gcc-14'), 8
MACRO = {'pointer-chase': 'chase', 'random-branches': 'branches', 'store-to-load': 'forward'}
TOL = int(os.environ.get('TOL', 1))       # units in the last place


def names(): return sorted(f[:-2] for f in os.listdir(HERE) if f.endswith('.S') and f != 'start.S')


def build(name, d, qemu, runs=RUNS):
    """prog.elf, prog.bin and prog.dis in the folder d"""
    fn = MACRO.get(name, name.split('-')[0])
    if qemu and fn in ('exp', 'log', 'sin'): runs = 128
    o = [f'-DRUNS={runs}', f'-DFN_{fn}', f"-DVECTOR={int('vector' in name)}", f"-DELT={4 if 'f32' in name else 8}", f'-DTOL={TOL}', f'-I{HERE}'] + ['-DQEMU'] * qemu
    base = [CC, '-mabi=lp64d', '-mno-relax', '-fno-pic', '-mcmodel=medany', '-g', *o]
    exe = lambda *a: subprocess.run([*a], check=True, cwd=d)
    exe(*base, '-march=rv64gcv_zba_zbb_zbs', '-c', '-x', 'assembler-with-cpp', f'-DFUNCTION="{HERE}/{name}.S"', '-o', 'start.o', f'{HERE}/start.S')
    exe(*base, '-march=rv64gc_zba_zbb', '-O2', '-ffreestanding', '-fno-builtin', '-fno-tree-loop-distribute-patterns', '-Wall', '-c', '-o', 'harness.o', f'{HERE}/harness.c')
    exe(CC, '-nostdlib', '-nostartfiles', '-static', f'-Wl,-T,{HERE}/../l.ld', '-Wl,--build-id=none', '-Wl,--no-warn-rwx-segments', '-o', 'prog.elf', 'start.o', 'harness.o')
    exe('riscv64-linux-gnu-objcopy', '-O', 'binary', 'prog.elf', 'prog.bin')
    with open(os.path.join(d, 'prog.dis'), 'w') as f: subprocess.run(['riscv64-linux-gnu-objdump', '-d', '-l', 'prog.elf'], check=True, cwd=d, stdout=f)


def check(name):
    with tempfile.TemporaryDirectory() as d:
        build(name, d, True)
        try: p = subprocess.run(['qemu-system-riscv64', '-M', 'virt', '-cpu', 'rv64,v=true,vlen=128,zba=true,zbb=true,zbs=true', '-bios', 'none', '-kernel', 'prog.elf', '-display', 'none', '-monitor', 'none', '-serial', 'none'], cwd=d, timeout=20, stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except subprocess.TimeoutExpired: return 'does not end'
        return {0: 'right', 0x77: 'exception'}.get(p.returncode, f'wrong ({p.returncode})')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('what', choices=['list', 'check', 'run'])
    p.add_argument('names', nargs='*')
    p.add_argument('--design', choices=['v2', 'v3'], default='v2')
    p.add_argument('--emu')
    p.add_argument('-o', dest='out')
    p.add_argument('--max-cycles', type=int, default=80_000)
    o = p.parse_args()
    for n in o.names:
        if n not in names(): p.error(f'no such program: {n}')
    if o.what == 'list': print('\n'.join(names()))
    elif o.what == 'check':
        bad = 0
        for n in o.names or names():
            r = check(n)
            bad += r != 'right'
            print(f'{n}: {r}', flush=True)
        sys.exit(bool(bad))
    else:
        if len(o.names) != 1 or not o.emu or not o.out: p.error('run needs one NAME, --emu and -o')
        n, d = o.names[0], os.path.abspath(o.out)
        os.makedirs(os.path.join(d, 'build'), exist_ok=True)
        build(n, d, False)
        r = subprocess.run([f'{HERE}/../run.sh', '--stage', 'simulate', '--design', o.design, '--emu', o.emu, '-n', str(RUNS), '--max-cycles', str(o.max_cycles), '-o', d, f'{HERE}/{n}.S'], capture_output=True, text=True)
        text = (r.stdout + r.stderr).replace('the code caused an exception: breakpoint', 'the result is wrong')
        print(text, end='')
        sys.exit(r.returncode)


if __name__ == '__main__': main()
