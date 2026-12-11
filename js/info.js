// Boardwalk — what every part on the board does.
window.BW = window.BW || {};

BW.INFO = {
  // ---- Integrated circuits (clickable) ----
  mcu: {
    name: 'Microcontroller', cat: 'IC · DIP-28 · 8-bit', ic: 'mcu',
    desc: 'The brain of the board: an 8-bit computer on one chip running your sketch at 16 MHz, with 32 KB of flash, 2 KB of RAM and 23 I/O pins. Almost every header pin wires straight to one of its legs. It sits in a socket, so a fried one can be swapped by hand.',
  },
  bridge: {
    name: 'USB Interface Chip', cat: 'IC · QFN-32', ic: 'bridge',
    desc: 'A small USB-capable microcontroller whose only job is to pretend to be a serial port. It turns USB from your computer into UART bytes for the main chip, and pulses its reset line so new code can be uploaded without pressing a button.',
  },
  opamp: {
    name: 'Dual Op-Amp', cat: 'IC · SOIC-8', ic: 'opamp',
    desc: 'Two amplifiers in one package. One half compares the external supply against 3.3 V to decide between USB and barrel-jack power; the other buffers pin 13 so the L LED doesn’t load down your signal.',
  },
  ldo: {
    name: '5 V Regulator', cat: 'IC · SOT-223', ic: 'ldo',
    desc: 'Turns 7–12 V from the barrel jack into a steady 5 V for the whole board. The excess voltage is burned off as heat, which is why it has a big metal tab.',
  },
  ldo3: {
    name: '3.3 V Regulator', cat: 'IC · SOT-23-5', ic: 'ldo3',
    desc: 'A tiny low-dropout regulator making 3.3 V (up to ~150 mA) from the 5 V rail, for sensors and modules that can’t take 5 V. It feeds the 3.3V header pin.',
  },

  // ---- Connectors, passives & friends ----
  usb: { name: 'USB Type-B Connector', cat: 'Connector', desc: 'The chunky square USB port. It powers the board from your computer and carries the data used to upload sketches and print to the serial monitor. Through-hole legs and a metal shell make it survive years of plugging.' },
  jack: { name: 'DC Barrel Jack', cat: 'Connector · 2.1 mm', desc: 'Plug in a 7–12 V wall adapter or battery pack here to run the board without a computer. The centre pin is positive.' },
  diode: { name: 'Reverse-Polarity Diode', cat: 'Protection · 1 A', desc: 'Lets current flow only one way, so a wall adapter wired backwards can’t destroy the board. It costs about 0.7 V of drop.' },
  fuse: { name: 'Resettable Fuse (PTC)', cat: 'Protection · 500 mA', desc: 'Protects your computer’s USB port. If the board draws more than ~500 mA (say, from a short circuit) it heats up and trips, then resets itself once it cools.' },
  mosfet: { name: 'Power-Switch MOSFET', cat: 'Transistor · SOT-23', desc: 'A transistor used as a switch. When an external supply is present the op-amp turns it off, disconnecting USB power so the two supplies never fight.' },
  bulk: { name: 'Electrolytic Capacitor', cat: 'Passive · 47 µF', desc: 'A big bucket of charge that smooths the supply around the regulator, catching dips when the load suddenly draws more current. The dark stripe marks the negative side.' },
  decap: { name: 'Decoupling Capacitor', cat: 'Passive · 100 nF MLCC', desc: 'A tiny ceramic capacitor parked next to a chip’s power pin. It supplies the instant bursts of current the chip needs every time its transistors switch, keeping the supply clean.' },
  outcap: { name: 'Regulator Capacitor', cat: 'Passive · 1 µF MLCC', desc: 'Keeps a regulator stable and catches fast load changes on its output. Regulators need a minimum capacitance or they can oscillate.' },
  resetcap: { name: 'Auto-Reset Capacitor', cat: 'Passive · 100 nF', desc: 'Passes a short pulse from the USB chip to the main chip’s reset pin when your computer opens the serial port. That reset starts the bootloader, which is how uploads work without pressing RESET.' },
  loadcap: { name: 'Crystal Load Capacitor', cat: 'Passive · 22 pF', desc: 'One of a pair of small capacitors that “tune” the crystal so it oscillates at exactly its rated frequency.' },
  crystal: { name: 'Quartz Crystal', cat: 'Timing · 16 MHz', desc: 'Clocks the USB chip. USB timing is strict, so it gets a precise quartz crystal that physically vibrates at 16 MHz when driven.' },
  resonator: { name: 'Ceramic Resonator', cat: 'Timing · 16 MHz', desc: 'The main chip’s heartbeat. A ceramic resonator is cheaper and smaller than a crystal, a little less precise, and has its load capacitors built in (hence the three pins).' },
  resnet: { name: 'Resistor Network', cat: 'Passive · 4 × resistor array', desc: 'Four resistors in one tiny package, saving space and assembly time. Here they set LED currents and add small series resistors to signal lines.' },
  respull: { name: 'Reset Pull-up', cat: 'Passive · 10 kΩ', desc: 'Gently holds the reset line HIGH so the chip runs normally. Pressing RESET overpowers it and pulls the line LOW.' },
  ledon: { name: 'ON LED', cat: 'Indicator · green', desc: 'Lights whenever the 5 V rail is alive: the quickest sanity check that the board has power.' },
  ledl: { name: 'L LED', cat: 'Indicator · pin 13', desc: 'Wired to digital pin 13, so the classic Blink sketch makes it flash. It’s the “hello world” of microcontrollers.' },
  ledtx: { name: 'TX LED', cat: 'Indicator · serial', desc: 'Flickers when the board sends data to your computer over USB.' },
  ledrx: { name: 'RX LED', cat: 'Indicator · serial', desc: 'Flickers when data arrives from your computer, such as during an upload.' },
  button: { name: 'Reset Button', cat: 'Tactile switch', desc: 'Restarts your sketch from the beginning by pulling the main chip’s reset line low.' },
  hdrdigital: { name: 'Digital Header', cat: 'Female header', desc: 'Sockets for digital pins 0–13. Pins marked ~ can fake an analog output with PWM; 0 and 1 double as the serial port; 10–13 double as SPI. Jumper wires and shields plug straight in.' },
  hdrpower: { name: 'Power Header', cat: 'Female header', desc: 'Power out to your circuit: 5 V, 3.3 V, ground, the raw input voltage (VIN), plus RESET and IOREF, which tells shields what logic voltage the board uses.' },
  hdranalog: { name: 'Analog Input Header', cat: 'Female header', desc: 'Six inputs (A0–A5) wired to the chip’s analog-to-digital converter, which reads 0–5 V as a number from 0 to 1023. A4 and A5 double as the I²C bus.' },
  icsp: { name: 'ICSP Header', cat: 'Male header · 2×3', desc: 'In-Circuit Serial Programming: MISO, MOSI, SCK, RESET, 5 V and GND. A hardware programmer clipped on here can rewrite the chip’s flash directly, including its bootloader.' },
  hole: { name: 'Mounting Hole', cat: 'Mechanical · 3.2 mm', desc: 'Holes for screws or standoffs to fix the board to a case. Their odd spacing is a famous quirk of this board family that shields have to match.' },
  via: { name: 'Via', cat: 'Interconnect', desc: 'A tiny plated hole that carries a signal or ground between the top and bottom copper layers. Half this board’s wiring runs on the bottom, out of sight.' },
  board: { name: 'Solder Mask & Ground Pour', cat: 'PCB · 2-layer', desc: 'The blue solder mask coats the copper to prevent shorts and corrosion. Underneath, the empty areas are a copper ground pour: a low-noise return path for every signal.' },
  edge: { name: 'Board Edge', cat: 'FR-4 substrate', desc: 'Raw fiberglass-and-epoxy core, milled to the classic outline with its angled corners. 68.6 × 53.3 mm, 1.6 mm thick.' },
  silk: { name: 'Silkscreen', cat: 'Ink layer', desc: 'White printed labels: pin names, polarity marks and the board name, so humans can wire things up without a datasheet.' },

  // ---- Copper traces (nets) ----
  'net-vin': { name: 'VIN (Raw Input)', cat: 'Trace · power', desc: 'Carries the barrel-jack voltage through the protection diode to the 5 V regulator and the VIN header pin. Wide copper keeps the voltage drop low.' },
  'net-5v': { name: '5 V Rail', cat: 'Trace · power', desc: 'The main supply, coming either from the regulator or (through the fuse and MOSFET) from USB. Power traces are wider so they can carry more current with less heat.' },
  'net-3v3': { name: '3.3 V Rail', cat: 'Trace · power', desc: 'Output of the small 3.3 V regulator, running to the 3.3V header pin.' },
  'net-usb': { name: 'USB Data Pair', cat: 'Trace · D+ / D−', desc: 'Two traces routed side by side with matched lengths, each through a small series resistor. Data is sent as the difference between them, so noise that hits both cancels out.' },
  'net-uart': { name: 'Serial Lines (D0 / D1)', cat: 'Trace · UART', desc: 'Digital pins 0 and 1 are the chip’s hardware serial port, shared with the USB chip. That’s why anything plugged into them can interfere with uploads.' },
  'net-gpio': { name: 'Digital I/O Line', cat: 'Trace · GPIO', desc: 'Links one of the chip’s legs to a digital header socket. In your sketch, digitalWrite() drives it HIGH (5 V) or LOW (0 V) and digitalRead() senses it.' },
  'net-analog': { name: 'Analog Input Line', cat: 'Trace · ADC', desc: 'A short, direct run from an analog header socket to the chip’s ADC input, kept away from noisy digital lines.' },
  'net-xtal': { name: 'Clock Lines', cat: 'Trace · clock', desc: 'Kept as short as possible: long clock traces pick up noise and add capacitance that detunes the oscillator.' },
  'net-led': { name: 'LED Drive Lines', cat: 'Trace', desc: 'Carry current from the chips through the resistor network to the L, TX and RX LEDs.' },
  'net-reset': { name: 'Reset Line', cat: 'Trace', desc: 'Joins the chip’s reset pin to the ICSP header, the RESET button, the pull-up resistor and the auto-reset capacitor.' },
  'net-pwrsel': { name: 'Power-Select Signal', cat: 'Trace · analog', desc: 'The op-amp’s decision, sent to the MOSFET’s gate: external power present means USB power gets switched off.' },
  'net-gnd': { name: 'Ground Stub', cat: 'Trace · GND', desc: 'A short trace dropping a pin down to a ground via and into the ground plane.' },
};
