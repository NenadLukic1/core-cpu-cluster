# Where the JPEG functions come from

`../idct-scalar.S`, `../idct-vector.S`, `../ycc-scalar.S` and `../ycc-vector.S` are compiler output, not original source files. They were made from [libjpeg-turbo](https://github.com/libjpeg-turbo/libjpeg-turbo) at commit `a09e1684e478f24a7d37b2413e4e4367b0157541`, with Clang 20 at `-O2`, cut down to one function each, and with shorter label names.

| File | Source | Licence |
|---|---|---|
| `idct-scalar.S` | `src/jidctfst.c`, `jpeg_idct_ifast()` | IJG |
| `ycc-scalar.S` | `src/jdcolext.c`, `ycc_rgb_convert()` | IJG |
| `idct-vector.S` | `simd/riscv64/jidctfst-rvv.c`, `jsimd_idct_ifast_rvv()` | zlib |
| `ycc-vector.S` | `simd/riscv64/jdcolext-rvv.c`, `jsimd_ycc_rgb_convert_rvv()` | zlib |

This software is based in part on the work of the Independent JPEG Group. `README.ijg` and `LICENSE.md` in this folder are unchanged copies from libjpeg-turbo.

## Notice of jidctfst-rvv.c

```
Fast Integer Inverse DCT (64-bit RVV 1.0)

Copyright (C) 2014, 2026, D. R. Commander.
Copyright (C) 2022-2023, Institute of Software, Chinese Academy of Sciences.
                         Author:  Zhiyuan Tan
Copyright (C) 2026, Olaf Bernstein.

This software is provided 'as-is', without any express or implied
warranty.  In no event will the authors be held liable for any damages
arising from the use of this software.

Permission is granted to anyone to use this software for any purpose,
including commercial applications, and to alter it and redistribute it
freely, subject to the following restrictions:

1. The origin of this software must not be misrepresented; you must not
   claim that you wrote the original software. If you use this software
   in a product, an acknowledgment in the product documentation would be
   appreciated but is not required.
2. Altered source versions must be plainly marked as such, and must not be
   misrepresented as being the original software.
3. This notice may not be removed or altered from any source distribution.
```

## Notice of jdcolext-rvv.c

```
YCbCr-to-RGB Color Conversion (64-bit RVV 1.0)

Copyright (C) 2022-2023, Institute of Software, Chinese Academy of Sciences.
                         Author:  Zhiyuan Tan
Copyright (C) 2025, Samsung Electronics Co., Ltd.
                    Author:  Filip Wasil
Copyright (C) 2025-2026, Olaf Bernstein.
Copyright (C) 2026, D. R. Commander.

This software is provided 'as-is', without any express or implied
warranty.  In no event will the authors be held liable for any damages
arising from the use of this software.

Permission is granted to anyone to use this software for any purpose,
including commercial applications, and to alter it and redistribute it
freely, subject to the following restrictions:

1. The origin of this software must not be misrepresented; you must not
   claim that you wrote the original software. If you use this software
   in a product, an acknowledgment in the product documentation would be
   appreciated but is not required.
2. Altered source versions must be plainly marked as such, and must not be
   misrepresented as being the original software.
3. This notice may not be removed or altered from any source distribution.
```
