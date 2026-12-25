# Simulating the real XiangShan V2 and V3 designs

Run your own RISC-V assembly on the real XiangShan Kunminghu V2 or V3 core and see every pipeline stage, cycle by cycle, in [Konata](https://github.com/shioyadan/Konata).

This needs `emu`, a Verilator simulation of the full-size core. `emu` is not in this repository (see [Licences](#licences)), so you build it once. After that, each program takes a few minutes. V2 and V3 each need their own `emu`. `build.sh` builds the V2 one; there is no build script for V3 yet (see [V3](#v3)).

Working with Claude? Follow [WITH-CLAUDE.md](WITH-CLAUDE.md).

## Build the simulator, once

```bash
./build.sh ~/xs-v2
```

See [What the build needs](#what-the-build-needs) first: it takes up to two hours and 32 GB of memory (RAM plus swap).

## Run your code

```bash
./run.sh mycode.S
```

This runs on V2. For V3, with the V3 `emu` in this folder:

```bash
./run.sh --design v3 mycode.S
```

It compiles the code, simulates 8 runs of it and writes two Konata logs to `out/mycode/`: `mycode-cold.log` (the first run) and `mycode-warm.log` (the last run, with caches and branch prediction warmed up). Open them in Konata, or with **Open log** on the Instruction Pipeline Diagram page.

Try it with `examples/memcpy.S` (vector copy), `examples/memset.S` (vector fill, V2 only) or `examples/sum.S` (a plain loop).

### Or run it from the guide

Start the helper and leave it running:

```bash
python3 serve.py
```

Open the Instruction Pipeline Diagram page for [V2](https://nenadlukic1.github.io/core-cpu-cluster/pipeline-chart/) or [V3](https://nenadlukic1.github.io/core-cpu-cluster/v3/pipeline-chart/), press **Run your own code**, paste the assembly and press **Show Konata**. The browser may ask whether the site can connect to your device: allow it. In Safari, use the copy that the helper serves at http://127.0.0.1:8750/pipeline-chart/ or http://127.0.0.1:8750/v3/pipeline-chart/.

The page decides the design: code from the V3 page runs on V3. Put both simulators in this folder under any name that starts with `emu`, unpacked and executable. The helper looks inside each file to see which design it is.

- The page sends your code only to the helper on your own computer. It is not uploaded, and nobody else sees it or the chart.
- The helper listens on this computer only and answers only the guide. It deletes the code and the trace when the run ends.
- The page keeps the text of the editor in your browser, and the last result until you close the tab.
- It has been tested with Chromium on Linux, not with other browsers or WSL.

To let people run code without setting up anything, put the simulators on a small server: see [`server/`](server/README.md).

### What the code should look like

Write only the part you want to see. It starts at the first instruction of the file, and the `ret` at the end is optional.

| Register | Value at the start |
|---|---|
| `a0` | address of a destination buffer |
| `a1` | address of a source buffer, filled with a pattern |
| `a2` | size in bytes: 512, or the value of `--size` |
| `a3` | address of a second source buffer, same contents |
| `sp` | a 64 KB stack |

- You may change every register except `ra`. If your code calls a function, save `ra` first.
- Your own data can go in a `.data` section in the same file.
- The source buffer at `a1` holds a byte pattern with a zero in it (at byte 408 with the default size). For string functions such as strlen, bring your own string: `.data`, `text: .fill 511, 1, 0x61`, `.byte 0`, and start with `lla a0, text`.
- Integer, floating-point, bit-manipulation (Zba, Zbb, Zbs) and vector (RVV 1.0, VLEN 128) instructions are enabled.
- The box in the guide takes the same kind of code. A complete program with its own `_start` works only with `run.sh`.
- Compressed instructions are off, so each instruction takes 4 bytes. Put `.option rvc` in your file to turn them on.
- There is no operating system: no `printf`, no files, no system calls.

`./run.sh --help` lists the options.

### Good to know

- The script does not check that your code computes the right result. An exception (such as an illegal instruction) and an endless loop are reported. A wrong address is not always: on V2, for example, loading from address 0 does not stop the run (on V3 it does).
- Speed is about 80 simulated cycles per second. Each run adds about 1,000 cycles of waiting around your code.
- Some instructions become several micro-ops, shown as `[1/2]`, `[2/2]`. Some pairs are joined into one, shown as `first + second`.
- `D` (dispatch queue) is never recorded, and a stage shows the first time an instruction reached it. A retry makes the stage before it look longer.

### The charts in the guide

memset (V2) was made with `./run.sh examples/memset.S`. memcpy was made from `memcpy.S`, a complete program with its own `_start`:

```bash
./run.sh --entry memcpy_rvv -n 12 memcpy.S
```

The script lays the program out slightly differently in memory than the original build did. A repeat gave the same cold run (123 cycles) and 95 instead of 94 cycles for the warm one.

## What the build needs

Ubuntu 24.04 on a 64-bit Intel or AMD computer, about 25 GB of free disk, and:

```bash
sudo apt install build-essential git curl zstd python3 perl device-tree-compiler default-jdk libsqlite3-dev zlib1g-dev libzstd-dev gcc-riscv64-linux-gnu
```

With less than 32 GB of RAM, add swap first. This adds 26 GB:

```bash
sudo fallocate -l 26G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
```

Measured on 4 CPU cores with 16 GB of RAM and 26 GB of swap (up to 10.5 GB of the swap was used):

| Step | Time | Peak RAM |
|---|---|---|
| Scala compile (partly cached) | 0.4 min | 1.0 GB |
| Elaboration | 4.6 min | 13.3 GB |
| firtool | 13.6 min | 11.1 GB |
| Verilator | 9.1 min | 9.4 GB |
| C++ compile, `-j3` | 59 min | 13.6 GB |

The table is from running the steps one by one. `build.sh` was then run from start to finish on the same computer: it took 1 hour 48 minutes, and the `emu` it built gives the same cycles for both examples as the first one.

Running code needs only `gcc-riscv64-linux-gnu`, `python3`, `libsqlite3-0`, `zlib1g` and `libzstd1`.

## Versions

- XiangShan `kunminghu-v2` at `f2145ad6dd8cd2568711123c28ea5859ef1a60f6`, `CONFIG=KunminghuV2Config`
- firtool 1.62.1, mill 0.12.3, Verilator 5.054, one simulation thread

## The patch

`trace.patch` changes only what is logged. XiangShan logs just the first micro-op of an instruction that is split, so the loads inside a `vle8.v` are missing. The patch gives every micro-op its own row and logs when vector loads and stores enter the load and store units. With and without it, all 9,013 committed instructions of the 4-copy test are fetched and committed in the same cycles.

## V3

`run.sh` and the helper run V3 too, but `build.sh` builds only V2. The V3 `emu` was built by hand from:

- XiangShan `kunminghu-v3` at `111107722fb71aede19ef2195212f5605a296b2f`, `CONFIG=DefaultConfig`, with `trace-v3.patch`
- firtool 1.149.0, mill 0.12.17, Verilator 5.054, one simulation thread

`trace-v3.patch` only adds log lines: V3 does not log when an instruction reaches the decoder or when a store address enters its pipe. V3 already gives every micro-op its own row.

The build took about 2 hours 20 minutes on 4 CPU cores. One or two of the generated C++ files need over 30 GB of memory to compile. We regrouped their very long OR expressions first, which does not change the result, and compiled three files that only count statistics without optimisation.

V3 differs from V2 in five ways here:

- The register-read stage of the V3 trace is not used. `DataPath.scala`, line 611, logs it with the valid signal of one cycle and the instruction of the next, so it names the wrong instruction.
- V3 does not log when floating-point and vector arithmetic starts to execute. For those instructions, issue (`a`) lasts until write-back.
- Parts of the vector unit are missing. XiangShan is rebuilding it, and at this commit the core stops for good at some instructions, without an exception ([XiangShan issue 6598](https://github.com/OpenXiangShan/XiangShan/issues/6598)). V2 runs them. `v3check.py` finds them right after compiling, so the run is not started (`--try-anyway` starts it): mask instructions (`vfirst.m`, `vcpop.m`, `vid.v`, `viota.m`, `vmsbf.m`, `vmsif.m`, `vmsof.m`), slides, gathers and `vcompress.vm`, floating-point and widening reductions, integer reductions of 8-bit and 16-bit elements, everything that combines a vector with an integer register (`.vx`, `.wx`, `.vxm`, `vmv.v.x`, `vmv.s.x`), floating-point compares with a register (`vmfeq.vf` and similar), and strided and indexed vector stores.
- A vector divide that finishes in the same cycle as another operation of the same unit fails an internal check of the design and ends the simulation. The script says so.
- A store has two parts, address and data. The trace keeps the first time either part reaches a stage.
- V3 does not report the exit code of a program. Exceptions in your code are still found, by the address where the run ended. For a complete program with its own `_start`, an error code is not noticed.

The V3 chart in the guide shows the same `memcpy.S` program as the V2 one (12 copies).

## Licences

`trace.patch` and `trace-v3.patch` change files of [XiangShan](https://github.com/OpenXiangShan/XiangShan), Copyright (c) Institute of Computing Technology, Chinese Academy of Sciences, Beijing Institute of Open Source Chip and Peng Cheng Laboratory, under the [Mulan PSL v2](http://license.coscl.org.cn/MulanPSL2).

The compiled `emu` is not shared here because it includes [OpenNCB](https://github.com/OpenXiangShan/OpenNCB), which had no licence file or licence header when checked on 23 December 2026. Build your own copy and do not post it publicly.
