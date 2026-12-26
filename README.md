# XiangShan Kunminghu V2 Interactive Guide

An interactive, single-page explainer of how a **core**, a **CPU** and a **cluster** nest inside one another. It opens on the core: click a block to go one level down and use Up to go out to the CPU and the cluster. You can also build your own machine with sliders and explore a detailed model of the open-source XiangShan Kunminghu V2 RISC-V core (instruction tracing, cache coherence, prefetching, branch prediction and more).

## Guides

- [XiangShan Kunminghu V2 Interactive Guide](https://nenadlukic1.github.io/core-cpu-cluster/): how a core, a CPU and a cluster nest inside one another, with a detailed model of the XiangShan Kunminghu V2 core.
- [CHI Link](https://nenadlukic1.github.io/core-cpu-cluster/l2-chi-l3-guide/): how the Kunminghu V2 L2 cache connects to the L3 over AMBA CHI, with transaction steppers, a TxnID decoder and a snoop explorer.
- [Schedulers guide](https://nenadlukic1.github.io/core-cpu-cluster/scheduler-guide/): inside the four Kunminghu V2 schedulers (integer, floating-point, vector and memory) and their issue queues.
- [Core blocks guide](https://nenadlukic1.github.io/core-cpu-cluster/core-blocks/): one level below the core diagram: the parts inside each Kunminghu V2 block, from the branch predictor to the TLBs.
- [Instruction Pipeline Diagram](https://nenadlukic1.github.io/core-cpu-cluster/pipeline-chart/): a Konata-style chart with one row per micro-op and one column per cycle, from the real design (RTL, simulated with Verilator). Pick one of 51 ready-made programs from a searchable list: memory and string functions, linear algebra, log, exp and sin, two JPEG functions and three loops that show how the core behaves, as vector and scalar code (29 of them also on V3). **Open log** draws any Konata log of RISC-V code: its stage names are translated to the ones of the guide, and the file stays in your browser.

## Simulating the real design

[`rtl-sim/`](rtl-sim/) has the programs, patches and scripts behind the pipeline charts. [`rtl-sim/server/`](rtl-sim/server/) puts the simulators of the real V2 and V3 designs (RTL) on a server, so that people with an access key can paste assembly into the guide and see its chart, with nothing to install.

## Run locally

It is one static file with no build step. Open `index.html` in a browser. (Fonts load from Google Fonts, so text falls back to a system font offline.)

## Deploy

Served as-is by GitHub Pages from the repository root.

## Credits

Microarchitecture figures are drawn from the [OpenXiangShan/XiangShan](https://github.com/OpenXiangShan/XiangShan) `kunminghu-v2` branch. The page links to the specific source lines it cites.
