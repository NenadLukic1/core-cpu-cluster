# Simulating the real XiangShan V2 design

This folder rebuilds `emu`, a Verilator simulation of the full-size XiangShan Kunminghu V2 core, and runs the vector memcpy test on it. `emu` logs the cycle in which every micro-op enters each pipeline stage.

`emu` itself is not in this repository. See [Licences](#licences).

## Build and run

```bash
./build.sh ~/xs-v2
```

```bash
./run.sh ~/xs-v2/v2/build/verilator-compile/emu ~/xs-v2/memcpy
```

`run.sh` writes the trace to `build/<time>.db` in the output folder: an SQLite file with the table `LifeTimeCommitTrace`. Rows with `AtCommit = 0` are instructions that never committed.

## What it needs

Ubuntu 24.04 with `build-essential git curl zstd python3 perl device-tree-compiler default-jdk libsqlite3-dev zlib1g-dev libzstd-dev gcc-riscv64-linux-gnu`.

Measured on 4 CPU cores with 16 GB of RAM and 26 GB of swap (up to 10.5 GB of the swap was used):

| Step | Time | Peak RAM |
|---|---|---|
| Scala compile (partly cached) | 0.4 min | 1.0 GB |
| Elaboration | 4.6 min | 13.3 GB |
| firtool | 13.6 min | 11.1 GB |
| Verilator | 9.1 min | 9.4 GB |
| C++ compile, `-j3` | 59 min | 13.6 GB |

A first Scala compile takes a few minutes longer. A memcpy run takes about 2 to 5 minutes and 0.2 GB.

`build.sh` collects the commands that were run one by one for this build. The collected script has not been run from start to finish.

## Versions

- XiangShan `kunminghu-v2` at `f2145ad6dd8cd2568711123c28ea5859ef1a60f6`, `CONFIG=KunminghuV2Config`
- firtool 1.62.1, mill 0.12.3, Verilator 5.054, one simulation thread

## The patch

`trace.patch` changes only what is logged. XiangShan logs just the first micro-op of an instruction that is split, so the loads inside a `vle8.v` are missing. The patch gives every micro-op its own row and logs when vector loads and stores enter the load and store units. With and without it, all 9,013 committed instructions of the 4-copy test are fetched and committed in the same cycles.

## Licences

`trace.patch` changes files of [XiangShan](https://github.com/OpenXiangShan/XiangShan), Copyright (c) Institute of Computing Technology, Chinese Academy of Sciences, Beijing Institute of Open Source Chip and Peng Cheng Laboratory, under the [Mulan PSL v2](http://license.coscl.org.cn/MulanPSL2).

The compiled `emu` is not shared here because it includes [OpenNCB](https://github.com/OpenXiangShan/OpenNCB), which had no licence file or licence header when checked on 23 December 2026.
