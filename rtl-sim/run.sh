#!/usr/bin/env bash
# Runs assembly code on emu, the simulator of the real XiangShan V2 or V3 design, and writes Konata logs.
usage() { cat <<'U'
Usage: ./run.sh [options] mycode.S

  --design v2|v3   which core to run on (default: v2, or the design of the file given with --emu)
  --emu FILE       the simulator (default: the first one for that design in $EMU or ./emu*)
  -o DIR           output folder (default: out/<name of the file>)
  -n RUNS          how many times to run the code (default 8). The first run is "cold", the last one "warm"
  --size BYTES     value of a2, and how much of the source buffers is filled (default 512, at most 65536)
  --entry NAME     only for a complete program with its own _start: the function to chart
  --stage NAME     compile, count or simulate: only that part. The server uses it to keep emu away from the compiler.
                   count runs the code in QEMU, which knows instructions but no cycles, and prints how many it has
  --try-anyway     run it even if V3 is known to hang at one of the instructions
  --max-cycles N   stop after N cycles (default 50000, roughly 10 minutes)

Your code starts at the first instruction of the file, with a0 = destination, a1 = source, a2 = size, a3 = second source.
U
}
set -euo pipefail
die() { echo "Error: $*" >&2; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); ENVEMU=${EMU:-}; EMU=; DESIGN=; STAGE=; TRY=; OUT=; N=8; SIZE=512; ENTRY=; MAX=50000; SRC=
while [ $# -gt 0 ]; do
  case "$1" in
    -h|--help) usage; exit 0;;
    --design|--emu|--stage|-o|-n|--size|--entry|--max-cycles) [ $# -ge 2 ] || die "$1 needs a value"
      case "$1" in --design) DESIGN=${2,,};; --emu) EMU=$2;; --stage) STAGE=$2;; -o) OUT=$2;; -n) N=$2;; --size) SIZE=$2;; --entry) ENTRY=$2;; --max-cycles) MAX=$2;; esac; shift 2;;
    --try-anyway) TRY=1; shift;;
    -*) usage >&2; die "unknown option $1";;
    *) [ -z "$SRC" ] || die "give one file only"; SRC=$1; shift;;
  esac
done
[ -n "$SRC" ] || { usage >&2; exit 1; }
[ -f "$SRC" ] || die "no such file: $SRC"
for v in "$N" "$SIZE" "$MAX"; do [[ $v =~ ^[1-9][0-9]*$ ]] || die "not a positive whole number: $v"; done
[[ $STAGE =~ ^(compile|count|simulate)?$ ]] || die "--stage must be compile, count or simulate"
[[ $DESIGN =~ ^(v2|v3)?$ ]] || die "--design must be v2 or v3"
[ "$SIZE" -le 65536 ] || die "--size can be at most 65536"
if [ "$STAGE" != simulate ]; then
P=riscv64-linux-gnu-
command -v ${P}gcc >/dev/null || die "the RISC-V compiler is missing. On Ubuntu: sudo apt install gcc-riscv64-linux-gnu"
fi
if [[ $STAGE =~ ^(simulate)?$ ]]; then
[ -n "$EMU$DESIGN" ] || EMU=$ENVEMU
if [ -z "$EMU" ]; then
  D=${DESIGN:-v2}; EMU=$(python3 -I "$HERE/emus.py" "$D") || die "no ${D^^} simulator found. It must be unpacked and executable. Pass --emu FILE"
fi
[ -f "$EMU" ] || die "no such file: $EMU"
case "$EMU" in *.xz) die "$EMU is compressed. Unpack it first: xz -dk '$EMU'";; esac
[ -x "$EMU" ] || die "the simulator is not executable. Run: chmod +x '$EMU'"
EMU=$(realpath "$EMU")
fi
KIND=$DESIGN; [ -n "$KIND" ] || [ -z "$EMU" ] || KIND=$(python3 -I "$HERE/emus.py" "$EMU")
SRC=$(realpath "$SRC"); NAME=$(basename "$SRC"); NAME=${NAME%.*}
OUT=${OUT:-out/$NAME}; mkdir -p "$OUT/build"; OUT=$(realpath "$OUT"); cd "$OUT"
[ "$STAGE" = count ] || rm -f build/*.db trace.db "$NAME"-warm.log "$NAME"-cold.log

if [ "$STAGE" != simulate ]; then
# 1. compile: on its own first, so that mistakes are reported with your file name and line
CC=(${P}gcc -march=rv64gcv_zba_zbb_zbs -mabi=lp64d -mno-relax -fno-pic -g -x assembler-with-cpp "-I$(dirname "$SRC")" "-DRUNS=$N" "-DSIZE=$SIZE")
"${CC[@]}" -c -o code.o "$SRC" || die "the code does not assemble (see above)"
LINK=(-nostdlib -nostartfiles -static "-Wl,-T,$HERE/l.ld" -Wl,--build-id=none -Wl,--no-warn-rwx-segments)
if ${P}nm code.o | grep -q ' T _start$'; then
  [ -n "$ENTRY" ] || die "this file has its own _start. Say which function to chart: --entry NAME"
  "${CC[@]}" "${LINK[@]}" -o prog.elf "$SRC"
else
  [ -z "$ENTRY" ] || die "--entry is only for a complete program with its own _start"
  ENTRY=user_code
  "${CC[@]}" "${LINK[@]}" "-DUSER_FILE=\"$SRC\"" -o prog.elf "$HERE/wrap.S" || die "the code does not link (see above)"
fi
rm -f code.o
if [ "$STAGE" = count ]; then
  [ "$ENTRY" = user_code ] || die "count is not for a complete program"
  "${CC[@]}" "${LINK[@]}" -DCOUNT "-DUSER_FILE=\"$SRC\"" -o count.elf "$HERE/wrap.S"
  rc=0; timeout -s KILL 10 qemu-system-riscv64 -M virt -cpu rv64,v=true,vlen=128 -m 512M -bios none -kernel count.elf -accel tcg,tb-size=64 \
    -icount shift=0 -display none -monitor none -serial stdio < /dev/null > count.txt 2> /dev/null || rc=$?
  x=$(head -c 64 count.txt | tr -d '\0')
  if [ $rc = 137 ]; then echo "count: endless"; elif [[ $x =~ ^[0-9a-f]{16}$ ]]; then echo "count: $((16#$x))"; else echo "count: unknown"; fi
  exit 0
fi
${P}objcopy -O binary prog.elf prog.bin
${P}objdump -t -d -l prog.elf > prog.dis
# V3 stops for good at some vector instructions, and that would show only at the cycle limit, many minutes later
if [ -z "$TRY" ] && [ "$KIND" = v3 ]; then
  python3 -I "$HERE/v3check.py" prog.dis "$SRC" || die "V3 cannot run this code, so it was not started. V2 runs these instructions"
fi
fi
[ "$STAGE" != compile ] || exit 0

# 2. simulate. The trace database is written to $NOOP_HOME/build/<time>.db
[ -f prog.bin ] || die "compile the code first"
ENTRY=${ENTRY:-user_code}
echo "Simulating $N runs of $NAME (about 80 cycles per second, so a few minutes)..."
NOOP_HOME=$PWD "$EMU" -i prog.bin --no-diff --dump-db --dump-select-db lifetime -C "$MAX" > emu.log 2>&1 || true
set -- build/*.db; [ -f "$1" ] || { tail -5 emu.log >&2; die "the simulator wrote no trace. Full output: $OUT/emu.log"; }
mv "$1" trace.db; rmdir build

# 3. convert
python3 -I "$HERE/konata.py" --dir "$OUT" --name "$NAME" --entry "$ENTRY" --runs "$N" --source "$SRC" ${DESIGN:+--design "$DESIGN"}
