# Adds up the 8-byte numbers in the source buffer: a1 = numbers, a2 = size in bytes, result in a0.
    li      a0, 0
    add     a2, a1, a2            # end of the buffer
loop:
    ld      t0, 0(a1)
    add     a0, a0, t0
    addi    a1, a1, 8
    bltu    a1, a2, loop
    ret
