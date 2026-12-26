# The ready-made programs of the Instruction Pipeline Diagram

One `.S` file per program: memory and string functions, linear algebra, log, exp and sin, two JPEG functions, and three loops that show how the core behaves (`pointer-chase`, `random-branches`, `store-to-load`). Most come as vector and as scalar code, and with 32-bit and 64-bit floating-point numbers.

- `library.py`: builds, checks and simulates them.
- `start.S`: calls the function 8 times, with a wait before each call.
- `harness.c`: prepares the input, and checks the result after the last call. The check runs in QEMU and also on the simulated core, so every chart in the guide comes from a run with the right result.
- `expected.h`: results of log, exp and sin from the C library of a PC, and of the inverse DCT from the original C code.

```bash
sudo apt install gcc-14-riscv64-linux-gnu qemu-system-misc
```

```bash
python3 library.py check
```

```bash
python3 library.py run --design v2 --emu /path/to/emu -o out/dot dot-vector-f32
```

The programs are short on purpose. The scalar memory and string functions need data aligned to 8 bytes. log, exp and sin take a whole array per call, `f(n, x, y)`, in both versions: the vector loop calculates one vector of numbers per trip, the scalar loop one number. They leave out special inputs such as infinity; on the 128 test inputs they are at most 1 unit in the last place away from the C library (for sin: of a number just below 1).

V3 cannot run `dot-vector-*`, `memchr-vector`, `strlen-vector`, `strcmp-vector`, `ycc-vector` and `idct-vector` yet: parts of its vector unit are missing ([XiangShan issue 6598](https://github.com/OpenXiangShan/XiangShan/issues/6598)).

The other vector programs with floating-point arithmetic (`axpby`, `convolve`, `gemv`, `gemm`, `log`, `exp`, `sin`) were tried on our V3 simulator and failed. Most gave a wrong result. `convolve-vector-f64` and both `gemm-vector` runs stopped with "Virtual StoreQueue release error", and both `log-vector` runs with "VFEX1 produced multiple Exu outputs in one cycle". In small tests, `vfmacc` lost the number it adds to, unless a `vsetvli` came right before it. In the trace of `axpby`, some of its pieces issue before the `vfmul` that calculates this number is done. We do not know yet whether the cause is in this version of XiangShan or in our build of the simulator. The same programs are right in QEMU and on V2.

## Licences

`idct-*.S` and `ycc-*.S` are functions of [libjpeg-turbo](https://github.com/libjpeg-turbo/libjpeg-turbo) at commit `a09e1684e478f24a7d37b2413e4e4367b0157541`, compiled with Clang 20. See [`jpeg/README.md`](jpeg/README.md). The formulas for log follow [FreeBSD msun](https://github.com/freebsd/freebsd-src/blob/main/lib/msun/src/e_log.c), Copyright (C) 1993 by Sun Microsystems, Inc.: "Permission to use, copy, modify, and distribute this software is freely granted, provided that this notice is preserved."
