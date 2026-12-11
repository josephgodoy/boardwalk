# Boardwalk

A pixel-art stroll across a printed circuit board.

- **Hover** any part (chips, capacitors, resistors, traces, vias, even the silkscreen) to see what it does.
- **Click** an IC to get an exploded view: the package layers (mold compound, bond wires, die, die attach, lead frame) on the left, and the silicon die floorplan on the right. Every layer and block can be hovered too.

Signals pulse along the data traces, the power LED glows, and the status LED blinks.

## Running it

It is plain HTML, CSS and JavaScript with no build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

then visit <http://localhost:8000>.

## What's on the board

| Ref | Part | Clickable |
|-----|------|-----------|
| U1 | Microcontroller (LQFP-48) | ✓ |
| U2 | USB-to-UART bridge (QFN-24) | ✓ |
| U3 | SPI flash memory (SOIC-8) | ✓ |
| U4 | Operational amplifier (SOIC-8) | ✓ |
| U5 | LDO voltage regulator (SOT-223) | ✓ |
| J1, J2 | Pin header, USB-C connector | |
| C1–C11 | Bulk, output, decoupling and crystal load capacitors | |
| R1–R5 | LED, pull-up, gain and feedback resistors | |
| D1–D3 | Power LED, status LED, ESD protection array | |
| Y1, SW1, BT1 | Crystal, reset button, coin-cell holder | |
| F1, FB1 | Resettable fuse, ferrite bead | |

Plus the copper nets (5 V, 3.3 V, USB, UART, SPI, I²C, crystal, reset, analog, battery), vias, test points, fiducials and mounting holes.

## How it works

Everything is drawn at a low resolution (288 × 184 for the board) and scaled up with `image-rendering: pixelated`.

The renderer (`js/pixel.js`) writes every pixel into two buffers: a colour buffer and an **id buffer** that records which part owns that pixel. Hit-testing is then a single array lookup, so hovering is pixel-exact: whatever you see under the cursor is what you get. Highlighting brightens the hovered part, dims everything else and draws an outline wherever an owned pixel touches an unowned one.

| File | Role |
|------|------|
| `js/pixel.js` | Pixel renderer: shapes, 3×5 font, id buffer, highlight and pulse compositing |
| `js/info.js` | Descriptions of every board part and net |
| `js/chips.js` | Package layers and die floorplans for each IC |
| `js/parts.js` | Footprints: SMD passives, QFP/QFN/SOIC packages, vias, holes… |
| `js/board.js` | The board layout itself |
| `js/exploded.js` | Isometric package stack and die floorplan |
| `js/main.js` | Tooltips, click-to-explode, LEDs, scaling, render loop |

### Adding a part

1. Add an entry to `BW.INFO` in `js/info.js`.
2. Draw it in `js/board.js` after calling `S.use('<ref>', info('<type>', { ref: '<ref>' }))`. Every pixel drawn after that belongs to the part.

To make a new chip explodable, give its info entry an `ic` key and add a matching entry to `BW.CHIPS` in `js/chips.js`.

The part markings (BW32, SF64…) are made up; the board is a plausible design, not a copy of any real product.
