# XiangShan Kunminghu V2 Interactive Guide

An interactive, single-page explainer of how a **core**, a **CPU** and a **cluster** nest inside one another. It opens on the core: click a block to go one level down and use Up to go out to the CPU and the cluster. You can also build your own machine with sliders and explore a detailed model of the open-source XiangShan Kunminghu V2 RISC-V core (instruction tracing, cache coherence, prefetching, branch prediction and more).

## Guides

- [XiangShan Kunminghu V2 Interactive Guide](https://nenadlukic1.github.io/core-cpu-cluster/): how a core, a CPU and a cluster nest inside one another, with a detailed model of the XiangShan Kunminghu V2 core.
- [CHI Link](https://nenadlukic1.github.io/core-cpu-cluster/l2-chi-l3-guide/): how the Kunminghu V2 L2 cache connects to the L3 over AMBA CHI, with transaction steppers, a TxnID decoder and a snoop explorer.
- [Schedulers guide](https://nenadlukic1.github.io/core-cpu-cluster/scheduler-guide/): inside the four Kunminghu V2 schedulers (integer, floating-point, vector and memory) and their issue queues.
- [Core blocks guide](https://nenadlukic1.github.io/core-cpu-cluster/core-blocks/): one level below the core diagram: the parts inside each Kunminghu V2 block, from the branch predictor to the TLBs.
- [Instruction Pipeline Diagram](https://nenadlukic1.github.io/core-cpu-cluster/pipeline-chart/): a Konata-style chart with one row per micro-op and one column per cycle, from the real design (RTL, simulated with Verilator). Pick a ready-made program from the list: a vector memcpy (V2 and V3) or a vector memset (V2 only). **Open log** draws any Konata log of RISC-V code: its stage names are translated to the ones of the guide, and the file stays in your browser.

## Simulating the real design

[`rtl-sim/`](rtl-sim/) rebuilds a cycle-by-cycle simulator of the real Kunminghu V2 design (RTL) with Verilator and runs your own assembly on it, or on the V3 design if you have its simulator: one command turns a `.S` file into a Konata log. With the helper `serve.py` running, you can also paste the code into the Instruction Pipeline Diagram page and see the chart there. [`rtl-sim/server/`](rtl-sim/server/) does the same on a server, for people with an access key. With Claude, follow [`WITH-CLAUDE.md`](rtl-sim/WITH-CLAUDE.md).

## Run locally

It is one static file with no build step. Open `index.html` in a browser. (Fonts load from Google Fonts, so text falls back to a system font offline.)

## Deploy

Served as-is by GitHub Pages from the repository root.

## Credits

Microarchitecture figures are drawn from the [OpenXiangShan/XiangShan](https://github.com/OpenXiangShan/XiangShan) `kunminghu-v2` branch. The page links to the specific source lines it cites.
