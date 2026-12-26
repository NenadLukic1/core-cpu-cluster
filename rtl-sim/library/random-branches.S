# long odd_minus_even(const long *x, size_t n): adds the odd numbers, subtracts the even ones
# a0 = x, a1 = n. The numbers are random, and new for every run
odd_minus_even:
    li      t2, 0
loop:
    ld      t0, 0(a0)
    addi    a0, a0, 8
    andi    t1, t0, 1
    beqz    t1, even                  # nobody can predict this one
    add     t2, t2, t0
    j       next
even:
    sub     t2, t2, t0
next:
    addi    a1, a1, -1
    bnez    a1, loop
    mv      a0, t2
    ret
