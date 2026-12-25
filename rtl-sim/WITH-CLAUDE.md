# Chart your own assembly with Claude

You paste assembly, Claude runs it on a simulator of the real XiangShan V2 core, and you get a log that shows every pipeline stage in [Konata](https://github.com/shioyadan/Konata/releases).

## What you need

- Claude Code, either in the cloud ([claude.ai/code](https://claude.ai/code)) or on your own Linux computer (Windows works through WSL). An ordinary Claude chat cannot do this.
- The first time only: up to two hours for Claude to build the simulator. See [what the build needs](README.md#what-the-build-needs).
- For V3 instead of V2: a V3 `emu` file. There is no build script for V3 yet, so ask Claude to follow [the V3 notes](README.md#v3), or use a file you already have. Then ask for `--design v3` in step 2.
- Konata, a free program for Windows, Mac and Linux, to open the result.

## 1. First time: build the simulator

Start a Claude Code session and paste:

> Clone https://github.com/NenadLukic1/core-cpu-cluster and read rtl-sim/README.md. Check that this machine has what the build needs: packages, disk, and 32 GB of RAM plus swap. Tell me what you want to install or change before you do it. Then run rtl-sim/build.sh in the background and tell me when it is done. It can take two hours, so make sure that no time limit stops it. When it works, test it with rtl-sim/examples/memcpy.S, compress the emu file with xz and send it to me.

**Keep the `emu` file** (about 18 MB). A cloud session is deleted after a while, and with this file you skip the build next time. Do not post it publicly: one part of it has no licence.

## 2. Each time: run your code

In the same session, or in a new one with your `emu.xz` file attached, paste:

> Use rtl-sim/run.sh from https://github.com/NenadLukic1/core-cpu-cluster to run the assembly below on the XiangShan V2 simulator. Read rtl-sim/README.md first. If I attached emu.xz, unpack it and pass it with --emu; do not build it again. If my code needs other inputs than the README describes, ask me. Send me the cold and warm Konata logs, and explain in plain words where the cycles go.
>
> ```
> (your assembly here)
> ```

## 3. Look at the result

Open the `.log` file in Konata, or on the [Instruction Pipeline Diagram page](https://nenadlukic1.github.io/core-cpu-cluster/pipeline-chart/): choose **Open log**, or drop the file on the chart. The page reads the file in your browser only. Each row is an instruction or a part of one, and each column is a cycle. The letters are explained under "How the traces were made" on the same page.

- **Cold** is the first run: caches and branch prediction have not seen your code yet.
- **Warm** is the last run. This is usually the one to look at.

## If something goes wrong

| Message | What to do |
|---|---|
| `the code does not assemble` | The line above it names the file, the line and the problem |
| `the code caused an exception` | Often an illegal instruction, or a return address (`ra`) that was overwritten |
| `the cycle limit was reached` | An endless loop, or the code needs a larger `--max-cycles` |
| `no simulator found` | Pass the file with `--emu`, or build it (step 1) |
| The build stops with `Killed` | Not enough memory: add swap |
