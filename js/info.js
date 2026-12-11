// Boardwalk — what every part on the board does.
window.BW = window.BW || {};

BW.INFO = {
  // ---- Integrated circuits (clickable) ----
  mcu: {
    name: 'Microcontroller', cat: 'IC · LQFP-48', ic: 'mcu',
    desc: 'The brain of the board: a whole tiny computer on one chip, with a CPU, flash for the program, RAM and dozens of peripherals. It reads inputs, talks to the other chips over SPI, I²C and UART, and toggles pins to control things.',
  },
  bridge: {
    name: 'USB-to-UART Bridge', cat: 'IC · QFN-24', ic: 'bridge',
    desc: 'Translates USB packets from a computer into plain serial (UART) bytes the MCU understands, and back again. This is how you program the board and chat with it over a USB cable.',
  },
  flash: {
    name: 'SPI Flash Memory', cat: 'IC · SOIC-8', ic: 'flash',
    desc: 'Non-volatile storage (8 MB here) that keeps its data with the power off: firmware images, logs, files. The MCU reads and writes it over the 4-wire SPI bus.',
  },
  opamp: {
    name: 'Operational Amplifier', cat: 'IC · SOIC-8', ic: 'opamp',
    desc: 'Boosts the small analog signal coming in on header pin A0 so the MCU’s ADC can measure it with more resolution. The two resistors beside it set the gain.',
  },
  ldo: {
    name: 'LDO Voltage Regulator', cat: 'IC · SOT-223', ic: 'ldo',
    desc: 'Low-dropout linear regulator: turns the 5 V from USB into a rock-steady 3.3 V for every chip on the board. The difference is burned off as heat, which is why it has a big metal tab.',
  },

  // ---- Connectors, passives & friends ----
  usb: { name: 'USB-C Connector', cat: 'Connector', desc: 'Brings in 5 V power and the USB data pair (D+/D−) from a computer. The metal shell is tied to ground for shielding.' },
  esd: { name: 'ESD Protection Array', cat: 'TVS diodes · SOT-23-6', desc: 'Clamps static-electricity zaps from the USB port to ground before they can reach (and fry) the bridge chip. Placed as close to the connector as possible.' },
  fuse: { name: 'Resettable Fuse (PTC)', cat: 'Protection · 500 mA', desc: 'A polymer fuse that heats up and turns high-resistance when too much current flows, say from a short circuit, then resets itself once it cools.' },
  ferrite: { name: 'Ferrite Bead', cat: 'Passive · EMI filter', desc: 'Looks like a plain wire to DC, but like a resistor at high frequencies, soaking up noise riding on the 5 V line before it reaches the regulator.' },
  bulk: { name: 'Electrolytic Capacitor', cat: 'Passive · 100 µF', desc: 'A big bucket of charge on the input rail that smooths out dips when the load suddenly draws more current. The dark stripe marks the negative side: polarity matters!' },
  decap: { name: 'Decoupling Capacitor', cat: 'Passive · 100 nF MLCC', desc: 'A tiny ceramic capacitor parked right next to a chip’s power pin. It supplies the instant bursts of current the chip needs every time its transistors switch, keeping the supply clean.' },
  outcap: { name: 'Output Capacitor', cat: 'Passive · 10 µF MLCC', desc: 'Keeps the regulator stable and catches fast load changes on the 3.3 V rail. LDOs need a minimum output capacitance or they can oscillate.' },
  loadcap: { name: 'Crystal Load Capacitor', cat: 'Passive · 18 pF', desc: 'One of a pair of small capacitors that “tune” the crystal so it oscillates at exactly its rated frequency.' },
  crystal: { name: 'Quartz Crystal', cat: 'Timing · 16 MHz', desc: 'A sliver of quartz that physically vibrates at a precise frequency when the MCU drives it (the piezoelectric effect). It is the board’s heartbeat; USB and UART timing depend on it.' },
  resled: { name: 'LED Resistor', cat: 'Passive · 330 Ω', desc: 'Limits how much current flows through the LED. Without it the LED would draw far too much and burn out.' },
  respull: { name: 'Pull-up Resistor', cat: 'Passive · 10 kΩ', desc: 'Gently holds the reset line HIGH so the MCU runs normally. Pressing the button overpowers it and pulls the line LOW.' },
  resgain: { name: 'Gain Resistor', cat: 'Passive · 1 kΩ', desc: 'Together with the feedback resistor it sets how much the op-amp amplifies: gain = 1 + Rf / Rg. Here that is 1 + 10k/1k = 11×.' },
  resfb: { name: 'Feedback Resistor', cat: 'Passive · 10 kΩ', desc: 'Feeds part of the op-amp’s output back into its inverting input. Negative feedback trades raw gain for accuracy and stability.' },
  ledpwr: { name: 'Power LED', cat: 'Indicator · green', desc: 'Lights up whenever the 3.3 V rail is alive: the quickest sanity check that the board has power.' },
  ledstat: { name: 'Status LED', cat: 'Indicator · amber', desc: 'Blinked by firmware through a GPIO pin. Making it blink is the “hello world” of embedded systems.' },
  button: { name: 'Reset Button', cat: 'Tactile switch', desc: 'Pressing it shorts the reset line to ground, restarting the MCU from the very beginning of its program.' },
  header: { name: 'Pin Header', cat: 'Connector · 1×10, 2.54 mm', desc: 'Breaks out power, I²C and an analog input so you can plug in jumper wires, sensors or other boards.' },
  battery: { name: 'Coin-Cell Holder', cat: 'CR2032 · 3 V', desc: 'Holds a backup battery that keeps the MCU’s real-time clock ticking while USB is unplugged.' },
  hole: { name: 'Mounting Hole', cat: 'Mechanical · M3', desc: 'Plated hole for a screw or standoff to fix the board in an enclosure. The copper ring is usually tied to ground.' },
  via: { name: 'Via', cat: 'Interconnect', desc: 'A tiny plated hole that carries a signal or ground between copper layers. Rows of ground vias “stitch” the top and bottom ground planes together.' },
  tp: { name: 'Test Point', cat: 'Debug', desc: 'An exposed copper pad where engineers touch a probe to measure a voltage or signal during bring-up and factory testing.' },
  fiducial: { name: 'Fiducial Mark', cat: 'Manufacturing', desc: 'A bare copper dot that the pick-and-place machine’s camera uses to find the board’s exact position and rotation before placing parts.' },
  board: { name: 'Solder Mask & Ground Pour', cat: 'PCB', desc: 'The green solder mask coats the copper to prevent shorts and corrosion. Underneath, most of the board is a copper ground pour: a low-noise return path for every signal.' },
  edge: { name: 'Board Edge', cat: 'FR-4 substrate', desc: 'Raw fiberglass-and-epoxy (FR-4) core, milled to shape. 1.6 mm is the classic thickness.' },
  silk: { name: 'Silkscreen', cat: 'Ink layer', desc: 'White printed labels: reference designators (U1, C5, R2…), pin-1 dots and polarity marks so humans can assemble and debug the board.' },

  // ---- Copper traces (nets) ----
  'net-5v': { name: '5 V Rail (VBUS)', cat: 'Trace · power', desc: 'Thick copper carrying 5 V from the USB port through the fuse and ferrite bead to the regulator. Power traces are wider so they can carry more current with less voltage drop and heat.' },
  'net-3v3': { name: '3.3 V Rail', cat: 'Trace · power', desc: 'The regulated supply, fanned out to every chip. A decoupling capacitor hangs off it next to each IC.' },
  'net-usb': { name: 'USB Differential Pair', cat: 'Trace · D+ / D−', desc: 'Two traces routed tightly side by side with matched lengths. Data is sent as the difference between them, so noise that hits both equally cancels out.' },
  'net-uart': { name: 'UART (TX / RX)', cat: 'Trace · serial', desc: 'Two one-way serial lines between the bridge and the MCU: one transmits, the other receives, at an agreed baud rate such as 115200.' },
  'net-spi': { name: 'SPI Bus', cat: 'Trace · SCK MOSI MISO CS', desc: 'Four-wire synchronous bus to the flash chip: a clock, data out, data in and a chip-select. Fast, often tens of MHz.' },
  'net-i2c': { name: 'I²C Bus (SDA / SCL)', cat: 'Trace · 2-wire', desc: 'A two-wire bus shared by many devices, each answering to its own address. Routed to the header to talk to external sensors.' },
  'net-xtal': { name: 'Crystal Lines', cat: 'Trace · clock', desc: 'Kept short and close to the MCU: long clock traces pick up noise and add capacitance that detunes the crystal.' },
  'net-led': { name: 'GPIO to LED', cat: 'Trace · digital', desc: 'A general-purpose output pin driving the status LED through its resistor. Firmware sets it high and low to blink.' },
  'net-reset': { name: 'Reset Line (NRST)', cat: 'Trace', desc: 'Connects the MCU’s reset pin to the pull-up resistor and the reset button.' },
  'net-analog': { name: 'Analog Signal Path', cat: 'Trace · analog', desc: 'Carries the voltage from header pin A0 into the op-amp, and the amplified result to an ADC pin on the MCU. Routed away from noisy digital lines.' },
  'net-vbat': { name: 'Backup Battery Line', cat: 'Trace · VBAT', desc: 'Feeds the coin cell into the MCU’s battery-backed domain so the clock survives power loss.' },
  'net-gnd': { name: 'Ground Stub', cat: 'Trace · GND', desc: 'A short trace dropping a component pin down to a ground via and into the ground plane.' },
};
