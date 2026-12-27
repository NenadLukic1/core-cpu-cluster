# kmh_core_cpu_guide

An interactive explainer of the open-source XiangShan Kunminghu RISC-V **core** and the **CPU** chip around it. It opens on the core: click a block to go one level down, and use Up to go out to the CPU. It explores a detailed model of the V2 core and chip (instruction tracing, cache coherence, prefetching, branch prediction and more).

## Guides

- [kmh_core_cpu_guide](https://nenadlukic1.github.io/kmh_core_cpu_guide/): the main page: the XiangShan Kunminghu V2 core and the CPU chip around it, with scenarios to step through. A Branch box switches to V3.
- [CHI Link](https://nenadlukic1.github.io/kmh_core_cpu_guide/l2-chi-l3-guide/): how the Kunminghu V2 L2 cache connects to the L3 over AMBA CHI, with transaction steppers, a TxnID decoder and a snoop explorer.
- [Schedulers guide](https://nenadlukic1.github.io/kmh_core_cpu_guide/scheduler-guide/): inside the four Kunminghu V2 schedulers (integer, floating-point, vector and memory) and their issue queues.
- [Core blocks guide](https://nenadlukic1.github.io/kmh_core_cpu_guide/core-blocks/): one level below the core diagram: the parts inside each Kunminghu V2 block, from the branch predictor to the TLBs.
- [Instruction Pipeline Diagram](https://nenadlukic1.github.io/kmh_core_cpu_guide/pipeline-chart/): a Konata-style chart with one row per micro-op and one column per cycle, from the real design (RTL, simulated with Verilator). Pick one of 51 ready-made programs from a searchable list: memory and string functions, linear algebra, log, exp and sin, two JPEG functions and three loops that show how the core behaves, as vector and scalar code (29 of them also on V3). **Open log** draws any Konata log of RISC-V code: its stage names are translated to the ones of the guide, and the file stays in your browser.

## Simulating the real design

[`rtl-sim/`](rtl-sim/) has the programs, patches and scripts behind the pipeline charts. [`rtl-sim/server/`](rtl-sim/server/) puts the simulators of the real V2 and V3 designs (RTL) on a server, so that people with an access key can paste assembly into the guide and see its chart, with nothing to install.

## Run locally

It is one static file with no build step. Open `index.html` in a browser. (Fonts load from Google Fonts, so text falls back to a system font offline.)

## Deploy

Served as-is by GitHub Pages from the repository root.

## Credits

Microarchitecture figures are drawn from the [OpenXiangShan/XiangShan](https://github.com/OpenXiangShan/XiangShan) `kunminghu-v2` branch. The page links to the specific source lines it cites.
