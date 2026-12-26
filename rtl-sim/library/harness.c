/* Input, expected result and check for every function of the library. FN_name, VECTOR, ELT (bytes per element) come from library.py.
   Numbers for the linear algebra are small whole numbers, so every order of adding gives exactly the same result. */
typedef unsigned char u8;
typedef unsigned long u64;
#if ELT == 4
typedef float real;
typedef unsigned bits;
#else
typedef double real;
typedef u64 bits;
#endif
#define ALIGNED __attribute__((aligned(4096)))
#define N 128
struct { u64 a[5]; u64 f[2]; } args;
struct { u64 a0; u64 fa0; } result;
#include "expected.h"

__attribute__((unused)) static u64 random_number(void) {
    static u64 x = 88172645463325252ul;
    x ^= x << 13; x ^= x >> 7; x ^= x << 17;
    return x;
}
__attribute__((unused)) static u64 box(real v) {           /* a float in a 64-bit register has ones above it */
    union { real r; bits b; } u = { v };
    return sizeof(real) == 4 ? 0xffffffff00000000ul | u.b : u.b;
}
#define ARGS(...) do { u64 v[] = { __VA_ARGS__ }; for (unsigned i = 0; i < sizeof v / 8; i++) args.a[i] = v[i]; } while (0)

#if defined(FN_memcpy) || defined(FN_memmove) || defined(FN_memset)
static u8 src[1024] ALIGNED, dst[1024] ALIGNED;
void setup(void) {}
void before(int run) {
    for (int i = 0; i < 1024; i++) src[i] = i * 7 + run, dst[i] = 0;
#if defined(FN_memcpy)
    ARGS((u64)dst, (u64)src, 512);
#elif defined(FN_memmove)
    ARGS((u64)(src + 64), (u64)src, 512);                  /* 448 bytes of overlap */
#else
    ARGS((u64)dst, 0xa5, 512);
#endif
}
int check(void) {
    if (result.a0 != args.a[0]) return 1;
#if defined(FN_memcpy)
    for (int i = 0; i < 1024; i++) if (dst[i] != (i < 512 ? src[i] : 0)) return 2;
#elif defined(FN_memmove)
    for (int i = 0; i < 1024; i++) if (src[i] != (u8)((i >= 64 && i < 576 ? i - 64 : i) * 7 + 1)) return 2;
#else
    for (int i = 0; i < 1024; i++) if (dst[i] != (i < 512 ? 0xa5 : 0)) return 2;
#endif
    return 0;
}

#elif defined(FN_memchr) || defined(FN_strlen) || defined(FN_strcmp)
static u8 a[1024] ALIGNED, b[1024] ALIGNED;
void setup(void) {
    for (int i = 0; i < 511; i++) a[i] = b[i] = 'a' + i % 25;
#if defined(FN_memchr)
    a[511] = 'z';                                          /* the byte to find is the last one */
#endif
}
void before(int run) {
#if defined(FN_memchr)
    ARGS((u64)a, 'z', 512);
#else
    ARGS((u64)a, (u64)b);
#endif
}
int check(void) {
#if defined(FN_memchr)
    return result.a0 != (u64)(a + 511);
#elif defined(FN_strlen)
    return result.a0 != 511;
#else
    return result.a0 != 0;
#endif
}

#elif defined(FN_dot) || defined(FN_axpby)
static real x[N] ALIGNED, y[N] ALIGNED;
void setup(void) {}
void before(int run) {
    for (int i = 0; i < N; i++) x[i] = i % 11 - 5, y[i] = i % 7 - 2;
#if defined(FN_dot)
    ARGS((u64)x, (u64)y, N);
#else
    ARGS(N, (u64)x, (u64)y);
    args.f[0] = box(3); args.f[1] = box(-2);
#endif
}
int check(void) {
#if defined(FN_dot)
    int s = 0;
    for (int i = 0; i < N; i++) s += (i % 11 - 5) * (i % 7 - 2);
    return result.fa0 != box(s);
#else
    for (int i = 0; i < N; i++) if (y[i] != 3 * (i % 11 - 5) - 2 * (i % 7 - 2)) return 1;
    return 0;
#endif
}

#elif defined(FN_convolve)
static real x[64 + 7] ALIGNED, h[8] ALIGNED, y[64 + 8] ALIGNED;
void setup(void) {
    for (int i = 0; i < 71; i++) x[i] = i % 13 - 6;
    for (int i = 0; i < 8; i++) h[i] = i * i - 9;
}
void before(int run) { ARGS((u64)x, (u64)h, (u64)y, 64, 8); }
int check(void) {
    for (int i = 0; i < 64; i++) {
        int s = 0;
        for (int j = 0; j < 8; j++) s += (j * j - 9) * ((i + 7 - j) % 13 - 6);
        if (y[i] != s) return 1;
    }
    return y[64] != 0;
}

#elif defined(FN_gemv)
static real A[256] ALIGNED, x[16] ALIGNED, y[17] ALIGNED;
void setup(void) {
    for (int i = 0; i < 256; i++) A[i] = i % 17 - 8;
    for (int i = 0; i < 16; i++) x[i] = i % 5 - 1;
}
void before(int run) {
    for (int i = 0; i < 17; i++) y[i] = i;
    ARGS(16, 16, (u64)A, (u64)x, (u64)y);
}
int check(void) {
    for (int i = 0; i < 16; i++) {
        int s = i;
        for (int j = 0; j < 16; j++) s += ((j * 16 + i) % 17 - 8) * (j % 5 - 1);
        if (y[i] != s) return 1;
    }
    return y[16] != 16;
}

#elif defined(FN_gemm)
static real A[64] ALIGNED, B[64] ALIGNED, C[65] ALIGNED;
void setup(void) { for (int i = 0; i < 64; i++) A[i] = i % 7 - 3, B[i] = i % 5 - 1; }
void before(int run) {
    for (int i = 0; i < 65; i++) C[i] = i;
    ARGS(8, (u64)A, (u64)B, (u64)C);
}
int check(void) {
    for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) {
        int s = j * 8 + i;
        for (int k = 0; k < 8; k++) s += ((k * 8 + i) % 7 - 3) * ((j * 8 + k) % 5 - 1);
        if (C[j * 8 + i] != s) return 1;
    }
    return C[64] != 64;
}

#elif defined(FN_exp) || defined(FN_log) || defined(FN_sin)
/* the result may differ from the C library by TOL units in the last place; for sin, of a result near 1 */
static int far(bits a, bits b) {
#if defined(FN_sin)
    union { bits b; real r; } u = { a }, v = { b };
    real d = u.r - v.r, e = TOL * (sizeof(real) == 4 ? 0x1p-24 : 0x1p-53);
    return !(d <= e && d >= -e);
#else
    long d = (long)(a - b);
    if (sizeof(bits) == 4) d = (int)(a - b);
    return d > TOL || d < -TOL;
#endif
}
void setup(void) {}
#if VECTOR
static bits out[N + 1] ALIGNED;
void before(int run) { ARGS(N, (u64)X, (u64)out); }
int check(void) {
    for (int i = 0; i < N; i++) if (far(out[i], Y[i])) return 1;
    return out[N] != 0;
}
#else
/* one number; in QEMU every run takes another one, so that all of them are tested */
#ifdef QEMU
static int at = RUNS, bad;
void before(int run) {
    if (at < RUNS && far((bits)result.fa0, Y[at])) bad = 1;
    at = run - 1;
    union { bits b; real r; } u = { X[at] };
    args.f[0] = box(u.r);
}
int check(void) { return bad || far((bits)result.fa0, Y[0]); }
#else
void before(int run) { union { bits b; real r; } u = { X[5] }; args.f[0] = box(u.r); }
int check(void) { return far((bits)result.fa0, Y[5]); }
#endif
#endif

#elif defined(FN_idct)
/* the fields that the function reads, at their place in the structures of libjpeg-turbo */
static u8 limit[5 * 256 + 128], out[72] ALIGNED, *rows[8];
static short coef[64] ALIGNED, mult[64] ALIGNED;
static u64 cinfo[128], compptr[32];
void setup(void) {
    for (int i = 0; i < 256; i++) limit[256 + i] = i;      /* as in prepare_range_limit_table() */
    for (int i = 256; i < 640; i++) limit[256 + i] = 255;
    for (int i = 0; i < 128; i++) limit[256 + 1024 + i] = i;
    cinfo[424 / 8] = (u64)(limit + 256);                   /* sample_range_limit */
    compptr[88 / 8] = (u64)mult;                           /* dct_table */
    for (int i = 0; i < 64; i++) coef[i] = IDCT_COEF[i], mult[i] = IDCT_MULT[i];
    for (int i = 0; i < 8; i++) rows[i] = out + 8 * i;
}
void before(int run) {
#if VECTOR
    ARGS((u64)mult, (u64)coef, (u64)rows, 0);
#else
    ARGS((u64)cinfo, (u64)compptr, (u64)coef, (u64)rows, 0);
#endif
}
int check(void) {
    for (int i = 0; i < 64; i++) if (out[i] != IDCT_OUT[i]) return 1;
    return out[64] != 0;
}

#elif defined(FN_ycc)
static u8 limit[5 * 256 + 128], in[3][64] ALIGNED, out[200] ALIGNED, *row[3], **planes[3], *outrow[1];
static int cr_r[256], cb_b[256];
static long cr_g[256], cb_g[256];
static u64 cinfo[128], cconvert[16];
#define FIX(x) ((long)((x) * 65536 + 0.5))
static int clamp(long v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
void setup(void) {
    for (int i = 0; i < 256; i++) limit[256 + i] = i;
    for (int i = 256; i < 640; i++) limit[256 + i] = 255;
    for (int i = 0; i < 256; i++) {                        /* as in build_ycc_rgb_table() */
        long x = i - 128;
        cr_r[i] = (FIX(1.40200) * x + 32768) >> 16;
        cb_b[i] = (FIX(1.77200) * x + 32768) >> 16;
        cr_g[i] = -FIX(0.71414) * x;
        cb_g[i] = -FIX(0.34414) * x + 32768;
    }
    cinfo[424 / 8] = (u64)(limit + 256);                   /* sample_range_limit */
    cinfo[136 / 8] = 64;                                   /* output_width */
    cinfo[616 / 8] = (u64)cconvert;
    cconvert[5] = (u64)cr_r; cconvert[6] = (u64)cb_b; cconvert[7] = (u64)cr_g; cconvert[8] = (u64)cb_g;
    for (int c = 0; c < 3; c++) {
        row[c] = in[c]; planes[c] = &row[c];
        for (int i = 0; i < 64; i++) in[c][i] = random_number();
    }
    outrow[0] = out;
}
void before(int run) {
#if VECTOR
    ARGS(64, (u64)planes, 0, (u64)outrow, 1);
#else
    ARGS((u64)cinfo, (u64)planes, 0, (u64)outrow, 1);
#endif
}
int check(void) {
    for (int i = 0; i < 64; i++) {
        int y = in[0][i], cb = in[1][i], cr = in[2][i];
        if (out[3 * i] != clamp(y + cr_r[cr])) return 1;
        if (out[3 * i + 1] != clamp(y + ((cb_g[cb] + cr_g[cr]) >> 16))) return 2;
        if (out[3 * i + 2] != clamp(y + cb_b[cb])) return 3;
    }
    return out[192] != 0;
}

#elif defined(FN_chase)
/* 64 nodes, each in its own cache line, linked in random order */
static u64 node[64][8] ALIGNED;
void setup(void) {
    int o[64];
    for (int i = 0; i < 64; i++) o[i] = i;
    for (int i = 63; i > 0; i--) { int j = random_number() % (i + 1), t = o[i]; o[i] = o[j]; o[j] = t; }
    for (int i = 0; i < 64; i++) node[o[i]][0] = i < 63 ? (u64)node[o[i + 1]] : 0;
    args.a[0] = (u64)node[o[0]];
}
void before(int run) {}
int check(void) { return result.a0 != 64; }

#elif defined(FN_branches)
static long x[64] ALIGNED;
void setup(void) {}
void before(int run) {
    for (int i = 0; i < 64; i++) x[i] = random_number() >> 20;
    ARGS((u64)x, 64);
}
int check(void) {
    long s = 0;
    for (int i = 0; i < 64; i++) s += x[i] & 1 ? x[i] : -x[i];
    return result.a0 != (u64)s;
}

#elif defined(FN_forward)
static long cell[8] ALIGNED;
void setup(void) {}
void before(int run) { cell[0] = 1000; ARGS((u64)cell, 64); }
int check(void) { return cell[0] != 1064; }
#endif
