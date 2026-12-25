# void *memset(void *dest, int val, size_t n)
# a0 = dest, a1 = val (byte), a2 = n
memset:
    mv a3, a0                       # Save dest pointer (a0 must be returned)
    vsetvli t0, a2, e8, m8, ta, ma  # Configure max vector length for bytes (LMUL=8)
    vmv.v.x v0, a1                  # Broadcast fill byte into v0..v7 once
loop:
    vse8.v v0, (a3)                 # Store t0 bytes to dest
    sub a2, a2, t0                  # Decrement remaining byte count
    add a3, a3, t0                  # Advance dest pointer
    vsetvli t0, a2, e8, m8, ta, ma  # Update vector length for remaining tail bytes
    bnez a2, loop                   # Repeat until a2 == 0
    ret
