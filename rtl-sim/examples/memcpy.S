# Copies a2 bytes from a1 to a0 with vector instructions.
memcpy_rvv:
    mv      t1, a0                # Preserve original dest pointer
copy_loop:
    vsetvli t0, a2, e8, m8, ta, ma
    vle8.v  v0, (a1)
    vse8.v  v0, (t1)
    add     a1, a1, t0
    add     t1, t1, t0
    sub     a2, a2, t0
    bnez    a2, copy_loop
    ret
