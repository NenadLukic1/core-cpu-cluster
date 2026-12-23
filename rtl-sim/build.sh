#!/usr/bin/env bash
# Builds emu, the Verilator simulator of the full-size XiangShan Kunminghu V2 core, with lifetime tracing.
# Usage: ./build.sh <new empty work folder>      Needs about 25 GB of disk and 32 GB of memory (RAM plus swap). See README.md.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mkdir -p "$1" && cd "$1" && pwd); JOBS=${JOBS:-3}
COMMIT=f2145ad6dd8cd2568711123c28ea5859ef1a60f6
FIRTOOL=https://github.com/llvm/circt/releases/download/firtool-1.62.1/firrtl-bin-linux-x64.tar.gz
VERILATOR=verilator-5.054-py312pl5321h9d6c286_0

# 1. tools: mill 0.12.3, firtool 1.62.1, Verilator 5.054 (5.020 from Ubuntu 24.04 fails in the C++ step)
mkdir -p "$W/bin" "$W/ft" "$W/vn/p"; cd "$W"
[ -x bin/mill ] || { curl -fsSL -o bin/mill https://repo1.maven.org/maven2/com/lihaoyi/mill-dist/0.12.3/mill-dist-0.12.3.jar; chmod +x bin/mill; }
[ -x ft/firtool-1.62.1/bin/firtool ] || curl -fsSL "$FIRTOOL" | tar xz -C ft
[ -x vn/p/bin/verilator ] || { curl -fsSL -o vn/v.conda "https://conda.anaconda.org/conda-forge/linux-64/$VERILATOR.conda"
  python3 -I -m zipfile -e vn/v.conda vn; zstd -dqc "vn/pkg-$VERILATOR.tar.zst" | tar x -C vn/p; }
export PATH="$W/bin:$PATH" NOOP_HOME="$W/v2"

# 2. source, plus the logging-only patch
if [ ! -d v2 ]; then
  git clone --no-checkout --filter=blob:none https://github.com/OpenXiangShan/XiangShan.git v2
  git -C v2 checkout -q $COMMIT; make -C v2 init; git -C v2 apply "$HERE/trace.patch"
fi

# 3. Scala to FIRRTL to SystemVerilog
cd "$W/v2"
mill -i -Djvm-xmx=9G -Djvm-xss=256m xiangshan.test.compile
make sim-chirrtl CONFIG=KunminghuV2Config WITH_CHISELDB=1 JVM_XMX=20G
(cd build && "$W/ft/firtool-1.62.1/bin/firtool" rtl/SimTop.fir --format=fir --split-verilog -o rtl -O=release \
  --disable-annotation-unknown --lowering-options=explicitBitcast,disallowLocalVariables,disallowPortDeclSharing,locationInfoStyle=none \
  --repl-seq-mem --repl-seq-mem-file=SimTop.sv.conf)
./scripts/gen_sep_mem.sh ./scripts/vlsi_mem_gen build/rtl/SimTop.sv.conf build/rtl
find build/rtl -name '*.sv' -print0 | xargs -0 -n 500 -P 4 sed -i -e 's/$fatal/xs_assert_v2(`__FILE__, `__LINE__)/g' -e "s/\$error(/\$fwrite(32'h80000002, /g"
rm -f build/rtl/SimTop.fir

# 4. SystemVerilog to C++ to emu. One simulation thread: two threads needed more than 13 GB in Verilator alone.
export VERILATOR_ROOT="$W/vn/p/share/verilator" PATH="$W/vn/p/bin:$PATH"
A=(NUM_CORES=1 RTL_SUFFIX=sv WITH_CHISELDB=1 EMU_THREADS=0 CXX=g++ LINK=g++ AR=ar PYTHON3=python3 PERL=perl)
make -C difftest emu-mk "${A[@]}"
make -C difftest emu "${A[@]}" -j"$JOBS"
echo "Done: $W/v2/build/verilator-compile/emu"
