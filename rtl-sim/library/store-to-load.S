# void count(long *p, size_t n): adds 1 to *p in memory, n times
# a0 = p, a1 = n
count:
loop:
    ld      t0, 0(a0)                 # reads what the store of the trip before wrote
    addi    t0, t0, 1
    sd      t0, 0(a0)
    addi    a1, a1, -1
    bnez    a1, loop
    ret
