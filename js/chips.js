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
    title: 'Microcontroller', ref: 'U1', pkg: 'dip', pkgName: 'DIP-28',
    blocks: [
      [0, 0, 4, 4, 'CPU CORE', 'logic', '8-bit CPU Core', 'A RISC processor that executes most instructions in a single clock tick: about 16 million per second at 16 MHz.'],
      [4, 0, 7, 4, 'FLASH 32K', 'mem', 'Flash Memory', '32 KB of non-volatile memory holding your sketch and the small bootloader that receives uploads over serial. Each bit is a floating-gate transistor that traps electrons.'],
      [0, 4, 3, 3, 'SRAM', 'mem', 'SRAM', '2 KB of working memory for variables and the stack. Tiny! Running out of it is a classic cause of mysterious crashes.'],
      [3, 4, 3, 3, 'EEPROM', 'mem', 'EEPROM', '1 KB of byte-erasable non-volatile memory for settings that must survive power-off, such as calibration values.'],
      [6, 4, 2, 3, 'REG', 'logic', 'Register File', '32 general-purpose 8-bit registers wired directly to the arithmetic unit: the CPU’s scratchpad.'],
      [8, 4, 3, 3, 'IRQ', 'logic', 'Interrupt Controller', 'Lets pins, timers and the serial port interrupt your code the instant something happens (attachInterrupt() uses it).'],
      [0, 7, 3, 2, 'TIMERS', 'logic', 'Timers / PWM', 'Three hardware timers that power millis(), delay() and the PWM outputs on the ~ pins.'],
      [3, 7, 4, 2, 'SERIAL', 'logic', 'Serial Peripherals', 'The USART (Serial), SPI and TWI (I²C, the Wire library) blocks that shift bytes in and out over a few wires.'],
      [7, 7, 4, 2, 'GPIO', 'io', 'GPIO Ports', 'Three 8-bit ports (B, C, D) whose bits are the digital pins. pinMode() and digitalWrite() poke these registers.'],
      [0, 9, 3, 2, 'ADC', 'analog', '10-bit ADC', 'Converts the voltage on A0–A5 into a number from 0 to 1023. analogRead() takes about 100 µs.'],
      [3, 9, 3, 2, 'OSC', 'analog', 'Oscillator', 'Drives the external 16 MHz resonator and buffers it into the clock for the whole chip. There’s also a backup 8 MHz RC oscillator.'],
      [6, 9, 3, 2, 'POWER', 'power', 'Power & Watchdog', 'Brown-out detector, power-on reset and the watchdog timer that can reboot the chip if your code hangs.'],
      [9, 9, 2, 2, 'ISP', 'logic', 'Programming Logic', 'Lets an external programmer rewrite flash over SPI while reset is held low: the ICSP header talks to this block.'],
    ],
  },
  bridge: {
    title: 'USB Interface Chip', ref: 'U2', pkg: 'qfn', pkgName: 'QFN-32',
    blocks: [
      [0, 0, 4, 4, 'USB PHY', 'analog', 'USB Transceiver', 'Analog front end that drives and receives the D+/D− lines with exactly the right voltages and edge timing.'],
      [4, 0, 4, 4, 'USB SIE', 'logic', 'USB Interface Engine', 'Decodes USB packets, checks their CRCs and answers the host computer’s handshakes.'],
      [8, 0, 3, 4, 'PLL', 'analog', 'PLL', 'Multiplies the 16 MHz crystal up to the 48 MHz that USB requires.'],
      [0, 4, 4, 4, 'CPU', 'logic', 'CPU Core', 'A small 8-bit core running firmware that makes the chip appear as a serial port (a USB CDC device).'],
      [4, 4, 4, 4, 'FLASH', 'mem', 'Flash Memory', '16 KB holding the USB-to-serial firmware. It can be reflashed through the second ICSP header to turn the board into a keyboard or MIDI device.'],
      [8, 4, 3, 4, 'DPRAM', 'mem', 'USB Buffer RAM', 'Dual-port RAM where USB packets are queued on their way in and out.'],
      [0, 8, 4, 3, 'USART', 'logic', 'USART', 'Turns bytes into start, data and stop bits on its TX pin, and reassembles bytes arriving on RX.'],
      [4, 8, 4, 3, 'REG', 'power', 'USB Regulator', 'Makes the 3.3 V that the USB transceiver pads need from the 5 V supply.'],
      [8, 8, 3, 3, 'GPIO', 'io', 'GPIO', 'Spare pins: two of them blink the TX and RX LEDs, and one drives the auto-reset line.'],
    ],
  },
  opamp: {
    title: 'Dual Op-Amp', ref: 'U4', pkg: 'soic', pkgName: 'SOIC-8',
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
    title: '5 V Regulator', ref: 'U3', pkg: 'sot223', pkgName: 'SOT-223',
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
  ldo3: {
    title: '3.3 V Regulator', ref: 'U5', pkg: 'sot23', pkgName: 'SOT-23-5',
    blocks: [
      [0, 0, 6, 7, 'PASS FET', 'power', 'Pass Transistor', 'The transistor that drops 5 V to 3.3 V. Small, because this regulator only supplies about 150 mA.'],
      [6, 0, 5, 3, 'BANDGAP', 'analog', 'Bandgap Reference', 'A ~1.2 V reference that stays put as the temperature changes.'],
      [6, 3, 5, 4, 'ERR AMP', 'analog', 'Error Amplifier', 'Compares the scaled output with the reference and trims the pass transistor to hold 3.3 V.'],
      [0, 7, 4, 4, 'FEEDBACK', 'res', 'Feedback Divider', 'Laser-trimmed resistors that set the fixed 3.3 V output.'],
      [4, 7, 3, 4, 'I LIM', 'analog', 'Current Limit & Thermal', 'Shuts the output down on a short circuit or if the die overheats.'],
      [7, 7, 4, 4, 'ENABLE', 'logic', 'Enable Logic', 'Turns the regulator on and off; tied permanently on here.'],
    ],
  },
};
