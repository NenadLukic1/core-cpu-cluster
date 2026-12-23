#!/usr/bin/env bash
# Builds the memcpy test and runs it on emu.   Usage: ./run.sh <emu> <output folder> [number of copies, default 12]
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); EMU=$(realpath "$1"); mkdir -p "$2/build"; cd "$2"; N=${3:-12}
riscv64-linux-gnu-gcc -march=rv64gcv -mabi=lp64d -nostdlib -nostartfiles -static -DRUNS="$N" -Wl,-T,"$HERE/l.ld" -Wl,--build-id=none -o "memcpy$N.elf" "$HERE/memcpy.S"
riscv64-linux-gnu-objcopy -O binary "memcpy$N.elf" "memcpy$N.bin"
# the trace database is written to $NOOP_HOME/build/<time>.db
NOOP_HOME=$PWD "$EMU" -i "memcpy$N.bin" --no-diff --dump-db --dump-select-db lifetime -C 200000 > run.log 2>&1
grep -a "TRAP\|IPC" run.log; ls build/*.db
