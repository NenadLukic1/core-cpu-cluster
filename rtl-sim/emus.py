#!/usr/bin/env python3
"""Finds the simulator (emu) for a design. Each emu holds the XiangShan commit it was built from, so the file name does not matter.

Used by run.sh, konata.py and serve.py. On its own:  python3 emus.py v3  prints the path of the V3 simulator."""
import mmap, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
DESIGNS = {'v2': {'commit': 'f2145ad6dd8cd2568711123c28ea5859ef1a60f6', 'branch': 'kunminghu-v2', 'config': 'KunminghuV2Config'},
           'v3': {'commit': '111107722fb71aede19ef2195212f5605a296b2f', 'branch': 'kunminghu-v3', 'config': 'DefaultConfig'}}
MARK = rb"Commit SHA is: ([0-9a-f]{7,40})"
SEEN = {}


def design_of_commit(sha):
    return next((k for k, d in DESIGNS.items() if d['commit'].startswith(sha)), None)


def commit_of(path):
    """The commit inside a simulator file, or None"""
    st = os.stat(path)
    key = (path, st.st_mtime_ns, st.st_size)
    if key not in SEEN:
        SEEN[key] = None
        if st.st_size:
            with open(path, 'rb') as f, mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ) as m:
                x = re.search(MARK, m)
                if x: SEEN[key] = x[1].decode()
    return SEEN[key]


def runs(path):
    return os.path.isfile(path) and os.access(path, os.X_OK) and not path.endswith('.xz')


def candidates():
    """The usual places, in order: $EMU, files in this folder whose name starts with emu, and the output folder of build.sh"""
    out = [os.environ.get('EMU')]
    out += [os.path.join(HERE, n) for n in sorted(os.listdir(HERE)) if n.startswith('emu') and not n.endswith(('.py', '.xz'))]
    out.append(os.path.expanduser('~/xs-v2/v2/build/verilator-compile/emu'))
    return [os.path.abspath(p) for p in out if p and runs(p)]


def find(design, given=()):
    """The simulator of a design: only among the given files if there are any, otherwise in the usual places"""
    for p in given or candidates():
        if runs(p) and design_of_commit(commit_of(p) or '-') == design: return os.path.abspath(p)
    return None


if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit('Usage: python3 emus.py v2|v3    prints the simulator of that design\n       python3 emus.py FILE     prints the design of that simulator')
    if sys.argv[1] not in DESIGNS:
        print(design_of_commit(commit_of(sys.argv[1]) or '-') or '')
        sys.exit()
    p = find(sys.argv[1])
    if not p: sys.exit(1)
    print(p)
