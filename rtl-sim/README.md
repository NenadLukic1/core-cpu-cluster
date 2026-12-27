# Simulating the real XiangShan V2 and V3 designs

The programs, patches and scripts behind the [Instruction Pipeline Diagram](https://nenadlukic1.github.io/kmh_core_cpu_guide/pipeline-chart/). They run RISC-V assembly on `emu`, a Verilator simulation of the full-size XiangShan Kunminghu V2 or V3 core, and turn its trace into a [Konata](https://github.com/shioyadan/Konata) log with every pipeline stage, cycle by cycle.

To let people run their own code from the guide, set up a server: see [`server/`](server/README.md). The scripts here are the ones that the server uses.

## What the code should look like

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
- Compressed instructions are off, so each instruction takes 4 bytes. Put `.option rvc` in your file to turn them on.
- There is no operating system: no `printf`, no files, no system calls.

## Good to know

- Nothing checks that your code computes the right result. An exception (such as an illegal instruction) and an endless loop are reported. A wrong address is not always: on V2, for example, loading from address 0 does not stop the run (on V3 it does).
- Speed is about 80 simulated cycles per second. Each run adds about 1,000 cycles of waiting around your code.
- Some instructions become several micro-ops, shown as `[1/2]`, `[2/2]`. Some pairs are joined into one, shown as `first + second`.
- `D` (dispatch queue) is never recorded, and a stage shows the first time an instruction reached it. A retry makes the stage before it look longer.
- After a wrong branch prediction the core fetches the wrong instructions and throws them away. They have no row in the logs, but the first row after them says in which cycles that happened, and the guide draws a hatched block there. It is found only if the trace has instructions of the wrong path.

## The charts in the guide

The programs in the list are in [`library/`](library/README.md), except two. memset (vector, V2) is `examples/memset.S`, run 8 times. memcpy (vector) is `memcpy.S`, a complete program with its own `_start` that makes 12 copies. A repeat with the scripts here gave the same cold run (123 cycles) and 95 instead of 94 cycles for the warm one, because the program was laid out slightly differently in memory.

## Versions

- XiangShan `kunminghu-v2` at `f2145ad6dd8cd2568711123c28ea5859ef1a60f6`, `CONFIG=KunminghuV2Config`
- firtool 1.62.1, mill 0.12.3, Verilator 5.054, one simulation thread

## The patch

`trace.patch` changes only what is logged. XiangShan logs just the first micro-op of an instruction that is split, so the loads inside a `vle8.v` are missing. The patch gives every micro-op its own row and logs when vector loads and stores enter the load and store units. With and without it, all 9,013 committed instructions of the 4-copy test are fetched and committed in the same cycles.

## V3

The V3 simulator was built from:

- XiangShan `kunminghu-v3` at `111107722fb71aede19ef2195212f5605a296b2f`, `CONFIG=DefaultConfig`, with `trace-v3.patch`
- firtool 1.149.0, mill 0.12.17, Verilator 5.054, one simulation thread

`trace-v3.patch` only adds log lines: V3 does not log when an instruction reaches the decoder or when a store address enters its pipe. V3 already gives every micro-op its own row.

One or two of the generated C++ files are too large to compile as they are. We regrouped their very long OR expressions first, which does not change the result, and compiled three files that only count statistics without optimisation.

V3 differs from V2 in these ways here:

- The register-read stage of the V3 trace is not used. `DataPath.scala`, line 611, logs it with the valid signal of one cycle and the instruction of the next, so it names the wrong instruction.
- V3 does not log when floating-point and vector arithmetic starts to execute. For those instructions, issue (`a`) lasts until write-back.
- Parts of the vector unit are missing. XiangShan is rebuilding it, and at this commit the core stops for good at some instructions, without an exception ([XiangShan issue 6598](https://github.com/OpenXiangShan/XiangShan/issues/6598)). V2 runs them. `v3check.py` finds them right after compiling, so the run is not started: mask instructions (`vfirst.m`, `vcpop.m`, `vid.v`, `viota.m`, `vmsbf.m`, `vmsif.m`, `vmsof.m`), slides, gathers and `vcompress.vm`, floating-point and widening reductions, integer reductions of 8-bit and 16-bit elements, everything that combines a vector with an integer register (`.vx`, `.wx`, `.vxm`, `vmv.v.x`, `vmv.s.x`), floating-point compares with a register (`vmfeq.vf` and similar), and strided and indexed vector stores.
- A vector divide that finishes in the same cycle as another operation of the same unit fails an internal check of the design and ends the simulation. The script says so.
- `vfmacc` can give a wrong result: it sometimes starts before the number it adds to is ready. So the cycles of code that uses it, or a similar vector multiply-add, can be too low. We do not know yet whether the cause is in this version of the design or in our build of the simulator. Details: [`library/`](library/README.md).
- A store has two parts, address and data. The trace keeps the first time either part reaches a stage.
- V3 does not report the exit code of a program. Exceptions in your code are still found, by the address where the run ended. For a complete program with its own `_start`, an error code is not noticed.

The V3 chart in the guide shows the same `memcpy.S` program as the V2 one (12 copies).

## Licences

`trace.patch` and `trace-v3.patch` change files of [XiangShan](https://github.com/OpenXiangShan/XiangShan), Copyright (c) Institute of Computing Technology, Chinese Academy of Sciences, Beijing Institute of Open Source Chip and Peng Cheng Laboratory, under the [Mulan PSL v2](http://license.coscl.org.cn/MulanPSL2).

The compiled `emu` is not shared here because it includes [OpenNCB](https://github.com/OpenXiangShan/OpenNCB), which had no licence file or licence header when checked on 23 December 2026. Do not post it publicly.
