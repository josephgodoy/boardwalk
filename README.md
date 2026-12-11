# Boardwalk

A pixel-art stroll across a printed circuit board, laid out like the classic Uno-style microcontroller board: blue solder mask, female headers along both edges, a USB-B port, a barrel jack and a socketed DIP-28 microcontroller.

- **Hover** any part (chips, capacitors, resistors, traces, vias, even the silkscreen) to see what it does.
- **Click** an IC to get an exploded view: the package layers (mold compound, bond wires, die, die attach, lead frame) on the left, and the silicon die floorplan on the right. Every layer and block can be hovered too.

Signals pulse along the data traces, the ON LED glows, L blinks like the Blink sketch, and TX/RX flicker with serial traffic.

## Running it

It is plain HTML, CSS and JavaScript with no build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

then visit <http://localhost:8000>.

## What's on the board

| Ref | Part | Clickable |
|-----|------|-----------|
| U1 | 8-bit microcontroller (DIP-28, socketed) | ✓ |
| U2 | USB interface chip (QFN-32) | ✓ |
| U3 | 5 V regulator (SOT-223) | ✓ |
| U4 | Dual op-amp (SOIC-8) | ✓ |
| U5 | 3.3 V regulator (SOT-23-5) | ✓ |
| J1, J2 | USB Type-B connector, DC barrel jack | |
| J3–J6 | Digital, power and analog female headers | |
| ICSP1, ICSP2 | 2×3 programming headers | |
| C1–C10 | Electrolytic, regulator, decoupling, auto-reset and crystal load capacitors | |
| R1, RN1, RN2 | Reset pull-up and resistor networks | |
| D1, D3–D6 | Reverse-polarity diode; L, TX, RX and ON LEDs | |
| Y1, Y2, SW1 | Crystal, ceramic resonator, reset button | |
| F1, Q1 | Resettable fuse, power-switch MOSFET | |

Plus the copper nets (VIN, 5 V, 3.3 V, USB, serial, digital I/O, analog, clock, reset, LED and power-select lines), vias and the four oddly spaced mounting holes.

## How it works

Everything is drawn at a low resolution (280 × 206 for the board, about 0.28 mm per pixel, with parts placed from real-world millimetre positions) and scaled up with `image-rendering: pixelated`.

The renderer (`js/pixel.js`) writes every pixel into two buffers: a colour buffer and an **id buffer** that records which part owns that pixel. Hit-testing is then a single array lookup, so hovering is pixel-exact: whatever you see under the cursor is what you get. Highlighting brightens the hovered part, dims everything else and draws an outline wherever an owned pixel touches an unowned one.

| File | Role |
|------|------|
| `js/pixel.js` | Pixel renderer: shapes, 3×5 font, id buffer, highlight and pulse compositing |
| `js/info.js` | Descriptions of every board part and net |
| `js/chips.js` | Package layers and die floorplans for each IC |
| `js/parts.js` | Footprints: SMD passives, QFP/QFN/SOIC packages, vias, holes… |
| `js/parts-uno.js` | Through-hole footprints: DIP chip, female and ICSP headers, USB-B, barrel jack… |
| `js/board.js` | The board layout itself |
| `js/exploded.js` | Isometric package stack and die floorplan |
| `js/main.js` | Tooltips, click-to-explode, LEDs, scaling, render loop |

### Adding a part

1. Add an entry to `BW.INFO` in `js/info.js`.
2. Draw it in `js/board.js` after calling `S.use('<ref>', info('<type>', { ref: '<ref>' }))`. Every pixel drawn after that belongs to the part.

To make a new chip explodable, give its info entry an `ic` key and add a matching entry to `BW.CHIPS` in `js/chips.js`.

The part markings (BW-MCU8, 5V0…) are made up. The layout is inspired by the open-source Uno form factor but drawn from scratch, with no Arduino branding; Boardwalk is not affiliated with Arduino.
