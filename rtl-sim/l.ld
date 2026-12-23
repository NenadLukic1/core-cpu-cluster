ENTRY(_start)
SECTIONS {
  . = 0x80000000;
  .text : { *(.text.start) *(.text*) }
  .rodata : { *(.rodata*) *(.srodata*) }
  . = ALIGN(4096);
  .data : { *(.data*) *(.sdata*) }
  . = ALIGN(4096);
  .bss : { *(.sbss*) *(.bss*) *(COMMON) }
}
