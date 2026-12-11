// Boardwalk — the board layout: an Uno-style 68.6 x 53.3 mm board.
// Real-world positions are given in mm and mapped to pixels (1 px ≈ 0.28 mm).
window.BW = window.BW || {};

(function (BW) {
  'use strict';

  const W = 280, H = 206;
  const BX = 26, BY = 8, K = 3.57, HMM = 53.34;
  const mx = (x) => Math.round(BX + x * K);
  const my = (y) => Math.round(BY + (HMM - y) * K);
  const OUTLINE = [[0, 0], [66.04, 0], [68.58, 2.54], [68.58, 37.85], [66.04, 40.39],
    [66.04, 51.82], [64.52, 53.34], [0, 53.34]].map(([x, y]) => [BX + x * K, BY + (HMM - y) * K]);
  const range = (n, f) => Array.from({ length: n }, (_, k) => f(k));

  // Pin centres (px)
  const TOP_Y = my(50.8), BOT_Y = my(2.54);
  const HDR_D10 = range(10, (k) => mx(17.53 + 2.54 * k)); // SCL SDA AREF GND 13 12 11 10 9 8
  const HDR_D8 = range(8, (k) => mx(44.45 + 2.54 * k));   // 7 6 5 4 3 2 1 0
  const HDR_PWR = range(8, (k) => mx(26.67 + 2.54 * k));  // NC IOREF RESET 3V3 5V GND GND VIN
  const HDR_ANA = range(6, (k) => mx(49.53 + 2.54 * k));  // A0..A5
  const DIP_X = range(14, (k) => mx(28.7 + 2.54 * k));
  const DIP = { x: 124, y: 125, w: 127, h: 26 };          // pins above (121-124) and below (151-154)

  BW.buildBoard = function (canvas) {
    const S = new BW.Scene(canvas, W, H);
    const P = BW.PALETTE, p = BW.parts, info = BW.info;
    const leds = {};

    // ---------- Desk + board ----------
    S.none();
    S.rect(0, 0, W, H, P.desk);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (BW.hash(x, y, 7) < 0.04) S.px(x, y, '#111722');
    const inB = (x, y) => BW.inPoly(x + 0.5, y + 0.5, OUTLINE);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!inB(x, y)) continue;
        if (!inB(x - 1, y) || !inB(x + 1, y) || !inB(x, y - 1) || !inB(x, y + 1)) {
          S.use('edge', info('edge'));
          S.px(x, y, y > H / 2 || x > W * 0.6 ? P.edgeDark : P.edge);
        } else {
          S.use('board', info('board'));
          const n = BW.hash(x, y, 1);
          S.px(x, y, n < 0.08 ? P.mask2 : n > 0.97 ? P.maskHi : P.mask);
        }
      }

    // ---------- Traces ----------
    const T = (key, pts, w) => p.trace(S, key, pts, w);
    const pulse = (line, color, speed, count) => S.pulse(line, color, speed, count);

    // Barrel jack -> diode -> 5 V regulator input.
    T('net-vin', [[74, 162], [76, 162], [76, 155]], 2);
    T('net-vin', [[78, 139], [78, 117], [57, 117], [57, 118]], 2);
    // Regulator output, USB power, 3.3 V.
    T('net-5v', [[49, 118], [49, 110], [60, 110]], 2);
    T('net-5v', [[65, 54], [66, 54], [66, 52]], 2);
    T('net-5v', [[78, 48], [81, 48]], 2);
    T('net-5v', [[97, 152], [97, 154]]);
    T('net-3v3', [[104, 141], [104, 139], [110, 139], [118, 147], [118, 162], [148, 162], [148, 184]], 2);

    // USB data: connector -> series resistors -> USB chip.
    pulse(T('net-usb', [[65, 60], [71, 60]]), '#9ff3ff', 0.06, 1);
    pulse(T('net-usb', [[79, 60], [82, 60], [84, 61], [85, 61]]), '#9ff3ff', 0.06, 1);
    pulse(T('net-usb', [[65, 66], [71, 66]]), '#9ff3ff', 0.06, 1);
    pulse(T('net-usb', [[79, 66], [81, 66], [84, 63], [85, 63]]), '#9ff3ff', 0.06, 1);

    // USB chip -> TX/RX LEDs, and the serial lines heading for the vias.
    T('net-led', [[108, 57], [110, 57], [116, 51], [116, 50]]);
    T('net-led', [[108, 59], [112, 59], [116, 55], [116, 53]]);
    T('net-led', [[115, 46], [116, 46]]);
    T('net-led', [[124, 46], [127, 46]]);
    T('net-led', [[124, 50], [127, 50]]);
    T('net-led', [[124, 53], [125, 53], [127, 55]]);
    T('net-uart', [[108, 65], [110, 65]]);
    T('net-uart', [[108, 67], [110, 69]]);

    // Crystal for the USB chip, and the auto-reset capacitor.
    pulse(T('net-xtal', [[91, 74], [91, 79], [83, 79], [75, 87], [75, 88]]), '#ffffff', 0.1, 1);
    pulse(T('net-xtal', [[93, 74], [93, 80], [98, 85], [98, 88]]), '#ffffff', 0.1, 1);
    T('net-xtal', [[75, 96], [75, 99]]);
    T('net-xtal', [[98, 96], [98, 99]]);
    T('net-reset', [[99, 74], [100, 75]]);

    // Op-amp -> power-switch MOSFET.
    T('net-pwrsel', [[99, 112], [88, 112], [88, 114]]);

    // Digital fan-out: chip's top row of pins -> digital header.
    const fan = [[0, 9, 'net-gpio'], [1, 0, 'net-gpio'], [2, 1, 'net-gpio'], [3, 2, 'net-gpio'],
      [8, 3, 'net-gpio'], [9, 4, 'net-gpio'], [10, 5, 'net-gpio'], [11, 6, 'net-uart'], [12, 7, 'net-uart']];
    fan.forEach(([k, h, net], i) => {
      const x = DIP_X[k], hx = h === 9 && k === 0 ? HDR_D10[9] : HDR_D8[h];
      const dx = hx - x;
      const line = T(net, [[x, 120], [x, 113], [hx, 113 - dx], [hx, TOP_Y + 5]]);
      if (net === 'net-uart') pulse(line, '#ffe58a', 0.05, 2);
      else if (i % 3 === 0) pulse(line, '#c8ffb0', 0.03, 1);
    });
    // Resonator, power and reset pins on the top row.
    pulse(T('net-xtal', [[DIP_X[4], 120], [DIP_X[4], 117]]), '#ffffff', 0.05, 1);
    pulse(T('net-xtal', [[DIP_X[5], 120], [DIP_X[5], 119], [176, 117]]), '#ffffff', 0.05, 1);
    T('net-gnd', [[DIP_X[6], 120], [DIP_X[6], 118]]);
    T('net-5v', [[DIP_X[7], 120], [DIP_X[7], 118]]);
    T('net-reset', [[DIP_X[13], 120], [DIP_X[13], 119], [249, 116], [251, 116]]);

    // Analog inputs: bottom row of pins straight down to the analog header.
    HDR_ANA.forEach((hx, i) => {
      const x = DIP_X[8 + i];
      const line = T('net-analog', [[x, 155], [x, 163], [hx, 163 + (hx - x)], [hx, BOT_Y - 5]]);
      if (i === 0) pulse(line, '#ffcf9f', 0.02, 1);
    });

    // Reset button and ground stubs.
    T('net-reset', [[50, 21], [51, 21]]);
    T('net-reset', [[59, 21], [59, 21]]);
    T('net-reset', [[50, 33], [53, 33]]);
    const G = (pts) => T('net-gnd', pts);
    G([[41, 118], [41, 116]]);
    G([[65, 72], [67, 72], [68, 73]]);

    // ---------- Vias ----------
    const vias = [
      [41, 114], [62, 110], [83, 48], [69, 75], [112, 65], [112, 70], [113, 46],
      [137, 46], [137, 51], [137, 56], [102, 85], [75, 109], [98, 109], [85, 127], [92, 127],
      [DIP_X[6], 116], [DIP_X[7], 116], [61, 21], [55, 33], [97, 156], [88, 156], [110, 156],
      [36, 96], [46, 96], [56, 96], [36, 106], [46, 106], [56, 106], [66, 100],
      [150, 104], [235, 140], [190, 100], [130, 98], [252, 150], [66, 136],
    ];
    vias.forEach(([x, y]) => p.via(S, x, y));

    // ---------- Holes ----------
    p.hole(S, 'H1', 76, 189); p.hole(S, 'H2', 78, 17);
    p.hole(S, 'H3', 262, 171); p.hole(S, 'H4', 262, 72);

    // ---------- Power section ----------
    p.jack(S, 'J2', 'jack', 19, 155);
    p.diode(S, 'D1', 'diode', 74, 140);
    drawSOT223(S, P, 37, 119);
    p.cap(S, 'C7', 'outcap', 30, 121, true);
    p.bulkCap(S, 'C1', 'bulk', 88, 169, 9);
    p.bulkCap(S, 'C2', 'bulk', 110, 169, 9);
    p.sot23(S, 'U5', 'ldo3', 96, 144, [1, 8], [1, 4, 8], '33');
    p.cap(S, 'C6', 'outcap', 107, 143, true);
    p.sot23(S, 'Q1', 'mosfet', 84, 117, [4], [1, 8]);
    p.soic(S, 'U4', 'opamp', 104, 110, 12, 18, 4, 4, 'OA|2');

    // ---------- USB section ----------
    p.usbB(S, 'J1', 'usb', 4, 42);
    S.use('F1', info('fuse', { ref: 'F1' }));
    S.rect(66, 46, 12, 6, '#b59a2c'); S.rect(66, 46, 2, 6, P.tin); S.rect(76, 46, 2, 6, P.tin);
    S.rect(68, 51, 8, 1, '#8a7520');
    p.resnet(S, 'RN1', 'resnet', 72, 56);
    p.qfn(S, 'U2', 'bridge', 88, 54, 18, 8, 2, 'USB');
    p.cap(S, 'C3', 'decap', 95, 46, false);
    p.cap(S, 'C8', 'resetcap', 100, 76, true);
    p.crystal(S, 'Y1', 'crystal', 77, 88);
    p.cap(S, 'C9', 'loadcap', 73, 100, true);
    p.cap(S, 'C10', 'loadcap', 96, 100, true);
    p.maleHeader(S, 'ICSP2', 'icsp', [[67, 31], [76, 31], [85, 31], [67, 40], [76, 40], [85, 40]]);
    p.button(S, 'SW1', 'button', 31, 19);
    p.res(S, 'R1', 'respull', 52, 20, false);

    // ---------- LEDs ----------
    p.resnet(S, 'RN2', 'resnet', 117, 45);
    leds.l = p.led(S, 'D3', 'ledl', 128, 44, false, '#ffb02e');
    leds.tx = p.led(S, 'D4', 'ledtx', 128, 49, false, '#ffd23a');
    leds.rx = p.led(S, 'D5', 'ledrx', 128, 54, false, '#ffd23a');
    leds.on = p.led(S, 'D6', 'ledon', 257, 50, true, '#59e36a');

    // ---------- Main chip & headers ----------
    p.dip(S, 'U1', 'mcu', DIP.x, DIP.y, DIP.w, DIP.h, DIP_X, 'BW-MCU8|16MHZ');
    p.resonator(S, 'Y2', 'resonator', 163, 111);
    p.cap(S, 'C4', 'decap', 184, 108, false);
    p.maleHeader(S, 'ICSP1', 'icsp', [[256, 98], [265, 98], [256, 107], [265, 107], [256, 116], [265, 116]]);
    p.femaleHeader(S, 'J3', 'hdrdigital', HDR_D10, TOP_Y);
    p.femaleHeader(S, 'J4', 'hdrdigital', HDR_D8, TOP_Y);
    p.femaleHeader(S, 'J5', 'hdrpower', HDR_PWR, BOT_Y);
    p.femaleHeader(S, 'J6', 'hdranalog', HDR_ANA, BOT_Y);

    // ---------- Silkscreen ----------
    S.use('silk', info('silk'));
    const top = (labels, xs) => labels.forEach((t, k) => S.textV(t, xs[k] - 2, 4 * t.length + 21, P.silk));
    const bot = (labels, xs) => labels.forEach((t, k) => S.textV(t, xs[k] - 2, BOT_Y - 6, P.silk));
    top(['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'], HDR_D10);
    top(['7', '~6', '~5', '4', '~3', '2', 'TX1', 'RX0'], HDR_D8);
    bot(['', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND', 'VIN'], HDR_PWR);
    bot(['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], HDR_ANA);
    S.text('DIGITAL PWM~', 196, 38, P.silk);
    S.text('POWER', 122, 156, P.silk);
    S.text('ANALOG IN', 206, 157, P.silk);
    S.text('RESET', 30, 12, P.silk);
    S.textV('ICSP', 57, 41, P.silk);
    S.text('ICSP', 253, 87, P.silk);
    S.text('L', 141, 44, P.silk); S.text('TX', 141, 49, P.silk); S.text('RX', 141, 54, P.silk);
    S.text('ON', 250, 58, P.silk);
    S.text('BOARDWALK', 158, 80, P.silk, 2);
    S.text('EXPLORER BOARD', 165, 93, P.silk);

    S.none();
    return { scene: S, leds };
  };

  // 5 V regulator, leads on top, heat tab underneath.
  function drawSOT223(S, P, x, y) {
    S.use('U3', BW.info('ldo', { ref: 'U3' }));
    for (const lx of [3, 11, 19]) { S.rect(x + lx, y, 2, 5, P.pin); S.px(x + lx + 1, y, P.pinDark); }
    S.rect(x, y + 5, 26, 12, P.chip);
    S.rect(x, y + 5, 26, 1, P.chipHi); S.rect(x, y + 5, 1, 12, P.chipHi);
    S.rect(x, y + 16, 26, 1, P.chipLo);
    S.text('5V0', x + 7, y + 8, P.mark);
    S.rect(x + 5, y + 17, 16, 8, P.tin);
    S.rect(x + 5, y + 24, 16, 1, P.tinDark); S.rect(x + 20, y + 17, 1, 8, P.tinDark);
  }
})(window.BW);
