// Boardwalk — what is inside each IC.
// Die blocks sit on an 11x11 grid: [x, y, w, h, label, texture, name, description]
window.BW = window.BW || {};

BW.LAYERS = {
  mold: { name: 'Mold Compound', cat: 'Package · epoxy', desc: 'Black epoxy loaded with silica filler, molded around everything below. It shields the die from moisture, light and knocks. The part number is laser-etched on top.' },
  wires: { name: 'Bond Wires', cat: 'Package · gold, ~25 µm', desc: 'Wires thinner than a hair, welded ultrasonically from each pad on the die to a lead. They are the chip’s internal wiring harness.' },
  die: { name: 'Silicon Die', cat: 'The chip itself', desc: 'A few square millimetres of silicon etched with millions of transistors. Its floorplan is shown on the right: hover the blocks!' },
  attach: { name: 'Die Attach', cat: 'Package · silver epoxy', desc: 'Silver-filled epoxy (or solder) that glues the die onto the paddle and pulls heat out of the silicon.' },
  frame: { name: 'Lead Frame', cat: 'Package · copper alloy', desc: 'An etched copper skeleton: a central paddle that holds the die, plus the leads that become the pins you solder to the board.' },
  pads: { name: 'Bond Pads & I/O Ring', cat: 'Die perimeter', desc: 'Aluminium pads around the die edge where bond wires land. Behind each pad sit ESD clamps and the big output drivers.' },
  metal: { name: 'Routing Channels', cat: 'Metal interconnect', desc: 'Between the blocks, up to a dozen stacked layers of microscopic copper wiring connect everything together.' },
};

BW.CHIPS = {
  mcu: {
    title: 'Microcontroller', ref: 'U1', pkg: 'qfp', pkgName: 'LQFP-48',
    blocks: [
      [0, 0, 4, 4, 'CPU CORE', 'logic', 'CPU Core', '32-bit processor that fetches instructions from flash and executes them: arithmetic, comparisons, moving data. Runs at up to ~100 MHz.'],
      [4, 0, 7, 4, 'FLASH', 'mem', 'Flash Memory', 'On-chip non-volatile memory holding the firmware. Each bit is a floating-gate transistor that traps electrons to remember a 1 or 0.'],
      [0, 4, 4, 3, 'SRAM', 'mem', 'SRAM', 'Fast working memory for variables and the stack. Six transistors per bit; the contents vanish when power is removed.'],
      [4, 4, 3, 3, 'BUS', 'logic', 'Bus Matrix', 'The on-chip highway connecting the CPU, DMA, memories and peripherals so several of them can talk at once.'],
      [7, 4, 2, 3, 'DMA', 'logic', 'DMA Controller', 'Direct Memory Access: copies data between peripherals and memory on its own, so the CPU can do other work.'],
      [9, 4, 2, 3, 'IRQ', 'logic', 'Interrupt Controller', 'Lets peripherals tap the CPU on the shoulder (“a byte arrived!”) and decides which request goes first.'],
      [0, 7, 3, 2, 'TIMERS', 'logic', 'Timers / PWM', 'Hardware counters for precise delays, PWM signals (dimming LEDs, driving motors) and measuring pulse widths.'],
      [3, 7, 4, 2, 'SERIAL', 'logic', 'Serial Peripherals', 'UART, SPI and I²C blocks that shift bytes in and out over a few wires to talk to other chips.'],
      [7, 7, 4, 2, 'GPIO', 'io', 'GPIO Ports', 'General-purpose I/O: the logic that drives each pin high or low, or reads it as an input, with optional pull-ups.'],
      [0, 9, 3, 2, 'ADC', 'analog', 'ADC', 'Analog-to-digital converter: samples a voltage and turns it into a number, e.g. 12 bits gives 0–4095.'],
      [3, 9, 3, 2, 'PLL', 'analog', 'Clock & PLL', 'Oscillators plus a phase-locked loop that multiplies the crystal’s 16 MHz up to the core clock speed.'],
      [6, 9, 3, 2, 'POWER', 'power', 'Power Management', 'Internal regulator, brown-out detector and power-on reset that keep the core voltage stable and safe.'],
      [9, 9, 2, 2, 'DBG', 'logic', 'Debug Port', 'SWD/JTAG interface: lets a programmer flash firmware, pause the CPU and peek at memory.'],
    ],
  },
  bridge: {
    title: 'USB-UART Bridge', ref: 'U2', pkg: 'qfn', pkgName: 'QFN-24',
    blocks: [
      [0, 0, 4, 4, 'USB PHY', 'analog', 'USB PHY', 'Analog transceiver that drives and receives the D+/D− lines with exactly the right voltages and edge timing.'],
      [4, 0, 4, 4, 'USB SIE', 'logic', 'USB Interface Engine', 'Decodes USB packets, checks their CRCs and handles the handshakes with the host computer.'],
      [8, 0, 3, 4, 'OSC', 'analog', 'Internal Oscillator', 'A trimmed on-chip oscillator kept in sync with USB frames, so no external crystal is needed.'],
      [0, 4, 6, 4, 'FIFO', 'mem', 'FIFO Buffers', 'Small RAM queues in each direction, so bursts from fast USB and the slower UART can meet halfway.'],
      [6, 4, 5, 4, 'UART', 'logic', 'UART Engine', 'Turns bytes into start, data and stop bits on TX, and reassembles bytes arriving on RX.'],
      [0, 8, 4, 3, 'CONFIG', 'mem', 'Config Memory', 'One-time-programmable memory holding the USB vendor/product IDs and serial number.'],
      [4, 8, 4, 3, 'REG', 'power', 'Internal Regulator', 'Makes the chip’s own 3.3 V supply from USB’s 5 V.'],
      [8, 8, 3, 3, 'BAUD', 'logic', 'Baud Generator', 'Fractional divider that produces the exact bit timing for the selected baud rate.'],
    ],
  },
  flash: {
    title: 'SPI Flash Memory', ref: 'U3', pkg: 'soic', pkgName: 'SOIC-8',
    blocks: [
      [0, 0, 8, 7, 'MEMORY ARRAY', 'mem', 'Memory Array', 'A grid of 67 million floating-gate cells grouped into 4 KB sectors. Erased a sector at a time, written a page at a time.'],
      [8, 0, 3, 7, 'ROW DEC', 'logic', 'Row Decoder', 'Turns part of the address into a single active word line, selecting one row of cells.'],
      [0, 7, 8, 2, 'SENSE AMPS', 'analog', 'Sense Amplifiers', 'Column decoders and sense amplifiers that detect the tiny current difference between a programmed and an erased cell.'],
      [8, 7, 3, 4, 'PUMP', 'cap', 'Charge Pump', 'Switched-capacitor circuit that makes the ~10 V needed to program and erase cells from a 3.3 V supply.'],
      [0, 9, 3, 2, 'SPI', 'logic', 'SPI Interface', 'Shifts commands, addresses and data in and out on the four SPI pins.'],
      [3, 9, 3, 2, 'CTRL', 'logic', 'Control Logic', 'State machine that sequences the multi-step program/erase algorithms and verifies the results.'],
      [6, 9, 2, 2, 'SR', 'logic', 'Status Registers', 'The busy flag, write-enable latch and block-protection bits.'],
    ],
  },
  opamp: {
    title: 'Operational Amplifier', ref: 'U4', pkg: 'soic', pkgName: 'SOIC-8',
    blocks: [
      [0, 0, 11, 2, 'BIAS NETWORK', 'analog', 'Bias Network', 'Reference currents that set the operating point of every transistor in the amplifier.'],
      [0, 2, 4, 4, 'DIFF PAIR', 'analog', 'Input Differential Pair', 'Two carefully matched transistors that respond only to the difference between IN+ and IN−. Their matching sets the offset error.'],
      [4, 2, 3, 4, 'MIRROR', 'analog', 'Current Mirror Load', 'Active load that converts the pair’s differential current into a single voltage with high gain.'],
      [7, 2, 4, 4, 'GAIN', 'analog', 'Gain Stage', 'Provides most of the enormous open-loop gain, often 100,000× or more.'],
      [0, 6, 5, 3, 'MILLER CAP', 'cap', 'Compensation Capacitor', 'On-chip capacitor that rolls off gain at high frequencies so the amplifier does not oscillate.'],
      [5, 6, 6, 3, 'OUTPUT', 'power', 'Output Stage', 'Class-AB push-pull transistors that source or sink current into the load with low distortion.'],
      [0, 9, 6, 2, 'TRIM', 'res', 'Trim Resistors', 'Thin-film resistors laser-trimmed at the factory to cancel out the input offset voltage.'],
      [6, 9, 5, 2, 'ESD', 'io', 'ESD Clamps', 'Diodes on every pin that steer static discharges away from the delicate input transistors.'],
    ],
  },
  ldo: {
    title: 'LDO Regulator', ref: 'U5', pkg: 'sot223', pkgName: 'SOT-223',
    blocks: [
      [0, 0, 7, 7, 'PASS FET', 'power', 'Pass Transistor', 'A huge PMOS transistor, thousands of fingers in parallel, that drops the excess voltage. It takes most of the die and makes most of the heat.'],
      [7, 0, 4, 3, 'BANDGAP', 'analog', 'Bandgap Reference', 'A clever transistor circuit producing ~1.2 V that barely drifts with temperature: the yardstick for the output.'],
      [7, 3, 4, 4, 'ERR AMP', 'analog', 'Error Amplifier', 'Compares the scaled-down output with the bandgap and adjusts the pass transistor to hold exactly 3.3 V.'],
      [0, 7, 4, 4, 'FEEDBACK', 'res', 'Feedback Divider', 'Resistor divider that scales the 3.3 V output down to compare against the reference.'],
      [4, 7, 3, 2, 'I LIM', 'analog', 'Current Limit', 'Senses output current and throttles the pass transistor if a short tries to draw too much.'],
      [4, 9, 3, 2, 'THERM', 'analog', 'Thermal Shutdown', 'Turns the output off if the die passes ~165 °C, then recovers once it cools down.'],
      [7, 7, 4, 4, 'ENABLE', 'logic', 'Enable & Soft-Start', 'Enable logic plus a soft-start ramp that brings the output up gently to avoid inrush current.'],
    ],
  },
};
