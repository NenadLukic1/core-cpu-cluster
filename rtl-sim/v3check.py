#!/usr/bin/env python3
"""Finds instructions that the V3 core cannot finish: it would stop at the first one for good, without an exception.
run.sh calls this right after compiling:  python3 v3check.py prog.dis mycode.S

XiangShan is rebuilding the vector unit of V3 (kunminghu-v3 at 111107722, https://github.com/OpenXiangShan/XiangShan/issues/6598).
The lists come from the decoder of that version, checked with simulations. pipeline-chart/own.js has the same rules."""
import re, sys
REASONS = {
    'mask': 'needs the vector mask unit, which this V3 version does not have',
    'perm': 'needs the vector permutation unit (slides and gathers), which this V3 version does not have',
    'red': 'needs the vector reduction unit, which this V3 version does not have',
    'red16': 'does not work with 8-bit and 16-bit elements in this V3 version, only with 32-bit and 64-bit ones',
    'xreg': 'combines a vector with an integer register, which the vector unit of this V3 version cannot read',
    'freg': 'compares a vector with a floating-point register, where this V3 version can stop for good',
    'store': 'is a strided or indexed vector store, which this V3 version never finishes',
}
RULES = [
    ('mask', r'vcpop\.m|vpopc\.m|vfirst\.m|vms[bio]f\.m|viota\.m|vid\.v'),
    ('perm', r'vf?slide\w+\.v[xif]|vrgather(ei16)?\.v[vxi]|vcompress\.vm'),
    ('red', r'vwredsumu?\.vs|vfw?red\w+\.vs'),
    ('red16', r'vred\w+\.vs'),
    ('xreg', r'v\w+\.(vx|wx|vxm)|vmv\.v\.x|vmv\.s\.x|vneg\.v|vncvt\.x\.x\.w|vwcvtu?\.x\.x\.v'),
    ('freg', r'vmf(eq|ne|lt|le|gt|ge)\.vf'),
    ('store', r'vss(seg\d)?e\d+\.v|vs[uo]x(seg\d)?ei\d+\.v'),
]


def reason(op, sew):
    """sew: the element width of the last vsetvli before the instruction, or None"""
    for k, r in RULES:
        if re.fullmatch(r, op): return None if k == 'red16' and sew not in (8, 16) else k
    return None


def main():
    src, at, sew, bad = sys.argv[2], '?', None, []
    with open(sys.argv[1], errors='replace') as f:
        for l in f:
            if l.startswith('/'):
                m = re.match(r'(.*):(\d+)', l)
                if m: at = m[2]
                continue
            p = l.rstrip('\n').split('\t')
            if len(p) < 3 or not p[2].startswith('v'): continue
            if p[2].startswith('vset'):
                m = re.search(r'\be(\d+)\b', p[3] if len(p) > 3 else '')
                sew = int(m[1]) if m else None
            k = reason(p[2], sew)
            if k and (at, p[2]) not in bad: bad.append((at, p[2])); print(f'{src}:{at}: Error: {p[2]} {REASONS[k]}', file=sys.stderr)
    sys.exit(1 if bad else 0)


if __name__ == '__main__': main()
