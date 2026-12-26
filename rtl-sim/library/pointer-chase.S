# size_t length(const struct node *p): counts the nodes of a linked list
# a0 = p; the first 8 bytes of a node point to the next one, or are 0
length:
    li      t0, 0
loop:
    addi    t0, t0, 1
    ld      a0, 0(a0)                 # its address is the result of the load before
    bnez    a0, loop
    mv      a0, t0
    ret
