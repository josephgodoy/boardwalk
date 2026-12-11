// Boardwalk — the board layout. Coordinates are in board pixels (288 x 184).
window.BW = window.BW || {};

(function (BW) {
  'use strict';

  const W = 288, H = 184;
  const BX = 8, BY = 8, BW_ = 272, BH = 168; // board outline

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

    const R = 5;
    const inBoard = (x, y) => {
      const cx = Math.min(Math.max(x, BX + R), BX + BW_ - 1 - R);
      const cy = Math.min(Math.max(y, BY + R), BY + BH - 1 - R);
      return (x - cx) ** 2 + (y - cy) ** 2 <= R * R;
    };
    for (let y = BY; y < BY + BH; y++)
      for (let x = BX; x < BX + BW_; x++) {
        if (!inBoard(x, y)) continue;
        const isEdge = !inBoard(x - 1, y) || !inBoard(x + 1, y) || !inBoard(x, y - 1) || !inBoard(x, y + 1);
        if (isEdge) {
          S.use('edge', info('edge'));
          S.px(x, y, y > BY + BH / 2 || x > BX + BW_ / 2 ? P.edgeDark : P.edge);
        } else {
          S.use('board', info('board'));
          const n = BW.hash(x, y, 1);
          S.px(x, y, n < 0.08 ? P.mask2 : n > 0.97 ? P.maskHi : P.mask);
        }
      }

    // ---------- Traces ----------
    const T = (key, pts, w) => p.trace(S, key, pts, w);
    const pulse = (line, color, speed, count) => S.pulse(line, color, speed, count);

    // 5 V: USB -> fuse -> ferrite bead -> LDO input; also feeds the bridge & bulk cap.
    T('net-5v', [[25, 79], [28, 79], [28, 70]], 2);
    T('net-5v', [[28, 61], [28, 53], [32, 53]], 2);
    T('net-5v', [[40, 53], [60, 53], [65, 48], [65, 44]], 2);
    T('net-5v', [[36, 43], [36, 53]], 2);
    T('net-5v', [[49, 73], [49, 55]], 1);
    T('net-5v', [[40, 61], [40, 55]], 1);

    // 3.3 V rail across the top, branching down to the MCU, flash and header.
    T('net-3v3', [[60, 23], [60, 20], [240, 20], [250, 30], [250, 48], [257, 48]], 2);
    T('net-3v3', [[108, 20], [115, 27], [115, 53]], 2);
    T('net-3v3', [[202, 61], [208, 61], [208, 22]], 1);
    T('net-3v3', [[100, 17], [100, 19]], 1);
    T('net-3v3', [[107, 88], [103, 88]], 1);
    T('net-3v3', [[156, 94], [159, 94]], 1);
    T('net-3v3', [[68, 91], [69, 91]], 1);
    T('net-3v3', [[228, 114], [231, 114]], 1);

    // USB differential pair: connector -> bridge.
    pulse(T('net-usb', [[25, 83], [34, 83], [37, 85], [43, 85]]), '#9ff3ff', 0.09, 3);
    pulse(T('net-usb', [[25, 87], [34, 87], [35, 88], [43, 88]]), '#9ff3ff', 0.09, 3);
    T('net-usb', [[31, 90], [31, 88]]);

    // UART: bridge <-> MCU.
    pulse(T('net-uart', [[68, 82], [90, 82], [93, 79], [107, 79]]), '#ffe58a', 0.05, 2);
    pulse(T('net-uart', [[107, 82], [93, 82], [90, 85], [68, 85]]), '#ffe58a', 0.05, 2);

    // SPI: MCU -> flash.
    pulse(T('net-spi', [[156, 64], [166, 64], [169, 61], [181, 61]]), '#ffb3f0', 0.08, 2);
    pulse(T('net-spi', [[156, 67], [167, 67], [169, 65], [181, 65]]), '#ffb3f0', 0.08, 2);
    pulse(T('net-spi', [[181, 69], [169, 69], [168, 70], [156, 70]]), '#ffb3f0', 0.08, 2);
    T('net-spi', [[156, 73], [181, 73]]);

    // I2C: MCU -> header.
    pulse(T('net-i2c', [[156, 79], [232, 79], [242, 69], [242, 56], [257, 56]]), '#b9ffb0', 0.04, 2);
    pulse(T('net-i2c', [[156, 82], [234, 82], [245, 71], [245, 64], [257, 64]]), '#b9ffb0', 0.04, 2);

    // Crystal.
    pulse(T('net-xtal', [[118, 102], [118, 106], [110, 110], [110, 112]]), '#ffffff', 0.12, 1);
    pulse(T('net-xtal', [[121, 102], [121, 105], [130, 105], [133, 108], [133, 112]]), '#ffffff', 0.12, 1);
    T('net-xtal', [[110, 121], [110, 123]]);
    T('net-xtal', [[133, 121], [133, 123]]);

    // GPIO -> status LED.
    T('net-led', [[142, 53], [142, 40], [150, 32], [170, 32]]);
    T('net-led', [[178, 32], [184, 32]]);

    // Reset.
    T('net-reset', [[139, 102], [139, 110], [160, 110], [166, 116], [166, 118]]);
    T('net-reset', [[151, 111], [151, 111]]);

    // Analog: header A0 -> op-amp IN+, op-amp OUT -> MCU ADC, feedback network.
    T('net-analog', [[156, 88], [172, 88], [182, 98], [202, 98], [205, 101], [205, 114], [207, 114]]);
    T('net-analog', [[257, 104], [240, 104], [236, 108], [236, 146], [196, 146], [196, 122], [207, 122]]);
    T('net-analog', [[207, 118], [197, 118]]);
    T('net-analog', [[198, 99], [198, 105]]);
    T('net-analog', [[198, 113], [198, 117]]);

    // Backup battery.
    T('net-vbat', [[107, 94], [105, 94], [105, 104], [90, 119], [75, 119]]);

    // Ground stubs.
    const G = (pts) => T('net-gnd', pts);
    G([[55, 44], [55, 47]]);
    G([[192, 32], [195, 32]]);
    G([[261, 35], [261, 33]]);
    G([[189, 118], [189, 114]]);
    G([[207, 126], [204, 126]]);
    G([[33, 99], [33, 99]]);

    // ---------- Vias ----------
    const vias = [
      [55, 49], [75, 30], [83, 30], [93, 39], [126, 41], [100, 92], [161, 101], [71, 97],
      [110, 133], [132, 133], [197, 32], [261, 31], [189, 112], [202, 126], [221, 135],
      [223, 105], [151, 121], [232, 114], [33, 101], [210, 32], [214, 66],
      [90, 60], [94, 66], [170, 140], [250, 128], [150, 140], [80, 104], [228, 62],
    ];
    for (let x = 30; x <= 258; x += 12) vias.push([x, 171]);
    vias.forEach(([x, y]) => p.via(S, x, y));

    // ---------- Holes, fiducials, test points ----------
    p.hole(S, 'H1', 17, 17); p.hole(S, 'H2', 270, 17);
    p.hole(S, 'H3', 17, 166); p.hole(S, 'H4', 270, 166);
    p.fiducial(S, 'FID1', 226, 30); p.fiducial(S, 'FID2', 30, 154);
    p.testPoint(S, 'TP1', 100, 14); p.testPoint(S, 'TP2', 40, 64); p.testPoint(S, 'TP3', 44, 110);

    // ---------- Power entry ----------
    drawUSB(S, P);
    S.use('D3', info('esd', { ref: 'D3' }));
    for (const lx of [31, 33, 35]) { S.rect(lx, 91, 1, 2, P.pin); S.rect(lx, 97, 1, 2, P.pin); }
    S.rect(30, 93, 7, 4, P.chip); S.rect(30, 93, 7, 1, P.chipHi); S.px(31, 95, P.chipLo);

    S.use('F1', info('fuse', { ref: 'F1' }));
    S.rect(26, 62, 5, 8, '#b59a2c'); S.rect(26, 62, 5, 2, P.tin); S.rect(26, 68, 5, 2, P.tin);
    S.rect(30, 64, 1, 4, '#8a7520'); S.px(26, 62, P.tinHi);

    S.use('FB1', info('ferrite', { ref: 'FB1' }));
    S.rect(32, 52, 8, 4, '#3a3a40'); S.rect(32, 52, 2, 4, P.tin); S.rect(38, 52, 2, 4, P.tin);
    S.rect(34, 55, 4, 1, '#26262b');

    drawBulkCap(S, P, 36, 34);

    // LDO (SOT-223).
    S.use('U5', info('ldo', { ref: 'U5' }));
    S.rect(55, 23, 12, 7, P.tin); S.rect(55, 23, 12, 1, P.tinHi); S.rect(66, 23, 1, 7, P.tinDark);
    for (const lx of [55, 60, 65]) { S.rect(lx, 40, 2, 4, P.pin); S.px(lx + 1, 43, P.pinDark); }
    S.rect(52, 30, 18, 10, P.chip); S.rect(52, 30, 18, 1, P.chipHi); S.rect(52, 30, 1, 10, P.chipHi);
    S.rect(52, 39, 18, 1, P.chipLo); S.text('LDO', 55, 33, P.mark);

    p.cap(S, 'C2', 'outcap', 74, 22, true);
    p.cap(S, 'C3', 'outcap', 82, 22, true);
    p.res(S, 'R1', 'resled', 92, 22, true);
    leds.pwr = p.led(S, 'D1', 'ledpwr', 92, 30, true, '#59e36a');

    // ---------- ICs ----------
    p.qfn(S, 'U2', 'bridge', 46, 76, 20, 6, 3, 'UB2');
    p.cap(S, 'C4', 'decap', 70, 88, true);

    p.qfp(S, 'U1', 'mcu', 112, 58, 40, 12, 3, 'BW32|M4F');
    p.cap(S, 'C5', 'decap', 117, 40, false);
    p.cap(S, 'C6', 'decap', 160, 92, true);
    p.cap(S, 'C7', 'decap', 99, 84, true);

    p.soic(S, 'U3', 'flash', 186, 59, 12, 18, 4, 4, 'SF|64');
    p.cap(S, 'C10', 'decap', 211, 62, true);

    p.soic(S, 'U4', 'opamp', 212, 112, 12, 18, 4, 4, 'OA|1');
    p.cap(S, 'C11', 'decap', 214, 104, false);
    p.res(S, 'R4', 'resgain', 190, 117, false);
    p.res(S, 'R5', 'resfb', 197, 106, true);

    // ---------- Clock, reset, status LED ----------
    drawCrystal(S, P);
    p.cap(S, 'C8', 'loadcap', 108, 124, true);
    p.cap(S, 'C9', 'loadcap', 132, 124, true);
    p.res(S, 'R2', 'respull', 150, 112, true);
    drawButton(S, P, 168, 119);
    p.res(S, 'R3', 'resled', 171, 30, false);
    leds.stat = p.led(S, 'D2', 'ledstat', 185, 30, false, '#ffb02e');

    // ---------- Header & battery ----------
    drawHeader(S, P);
    drawBattery(S, P, 58, 132);

    // ---------- Silkscreen ----------
    const s = (t, x, y, sc) => p.silk(S, t, x, y, sc);
    s('U1', 98, 100); s('U2', 46, 100); s('U3', 186, 52); s('U4', 213, 132); s('U5', 71, 34);
    s('Y1', 117, 124); s('SW1', 169, 137); s('J1', 259, 118); s('J2', 5, 105);
    s('F1', 20, 64); s('FB1', 30, 46); s('C1', 45, 22); s('PWR', 97, 31); s('D2', 186, 24);
    s('TP1', 104, 12); s('TP2', 44, 66); s('TP3', 48, 108);
    ['GND', '3V3', 'SDA', 'SCL', 'TX', 'RX', 'D2', 'D3', 'A0', 'GND'].forEach((t, k) => s(t, 268, 38 + k * 8));
    s('BOARDWALK', 98, 150, 2);
    s('REV A  2026-12', 98, 163);
    // polarity / outline marks
    S.use('silk', info('silk'));
    S.rect(106, 56, 2, 2, P.silk);   // U1 pin 1
    S.rect(43, 74, 2, 2, P.silk);    // U2 pin 1
    S.rect(181, 57, 2, 2, P.silk);   // U3 pin 1
    S.rect(207, 110, 2, 2, P.silk);  // U4 pin 1
    S.text('-', 24, 31, P.silk);     // C1 polarity

    S.none();
    return { scene: S, leds };
  };

  function drawUSB(S, P) {
    S.use('J2', BW.info('usb', { ref: 'J2' }));
    for (const y of [79, 83, 87, 91, 95]) S.rect(22, y, 3, 1, P.gold);
    S.rect(4, 74, 18, 28, P.tin);
    S.rect(4, 74, 18, 1, P.tinHi); S.rect(4, 74, 1, 28, P.tinHi);
    S.rect(21, 74, 1, 28, P.tinDark); S.rect(4, 101, 18, 1, P.tinDark);
    S.rect(4, 79, 4, 18, '#2a2d33'); S.rect(5, 82, 2, 12, '#15171b');
    S.rect(10, 76, 8, 1, P.tinDark); S.rect(10, 99, 8, 1, P.tinDark);
    S.rect(2, 72, 3, 4, P.tinDark); S.rect(2, 98, 3, 4, P.tinDark);
  }

  function drawBulkCap(S, P, cx, cy) {
    S.use('C1', BW.info('bulk', { ref: 'C1' }));
    S.rect(cx - 9, cy - 9, 19, 19, '#24242a');
    S.rect(cx - 9, cy - 9, 2, 2, '#3a3a42');
    S.disc(cx, cy, 8, '#1f2f52');
    for (let y = -8; y <= 8; y++)
      for (let x = -8; x <= 8; x++)
        if (x < -3 && x * x + y * y <= 64 + 4.8 && x * x + y * y > 36) S.px(cx + x, cy + y, '#c8d2e6');
    S.disc(cx, cy, 6, P.tin);
    for (let y = -6; y <= 6; y++)
      for (let x = -6; x <= 6; x++)
        if (x + y < -4 && x * x + y * y <= 36 + 3.6) S.px(cx + x, cy + y, P.tinHi);
    S.rect(cx - 4, cy, 9, 1, P.tinDark); S.rect(cx, cy - 4, 1, 9, P.tinDark);
  }

  function drawCrystal(S, P) {
    S.use('Y1', BW.info('crystal', { ref: 'Y1' }));
    S.rect(109, 113, 3, 7, P.gold); S.rect(132, 113, 3, 7, P.gold);
    S.rect(112, 112, 20, 9, P.tin);
    S.rect(113, 112, 18, 1, P.tinHi); S.rect(112, 113, 1, 7, P.tinHi);
    S.rect(113, 120, 18, 1, P.tinDark); S.rect(131, 113, 1, 7, P.tinDark);
    S.px(112, 112, null); S.px(131, 112, null); S.px(112, 120, null); S.px(131, 120, null);
    S.text('16M', 116, 114, P.tinDark);
  }

  function drawButton(S, P, x, y) {
    S.use('SW1', BW.info('button', { ref: 'SW1' }));
    for (const [lx, ly] of [[x - 3, y], [x + 16, y], [x - 3, y + 13], [x + 16, y + 13]]) S.rect(lx, ly, 3, 3, P.gold);
    S.rect(x, y - 1, 16, 18, P.tin);
    S.rect(x, y - 1, 16, 1, P.tinHi); S.rect(x, y - 1, 1, 18, P.tinHi);
    S.rect(x + 15, y - 1, 1, 18, P.tinDark); S.rect(x, y + 16, 16, 1, P.tinDark);
    S.disc(x + 8, y + 8, 5, '#202024');
    S.disc(x + 8, y + 8, 4, '#2c2c32');
    S.px(x + 6, y + 6, '#4a4a52'); S.px(x + 7, y + 5, '#4a4a52');
  }

  function drawHeader(S, P) {
    S.use('J1', BW.info('header', { ref: 'J1' }));
    S.rect(258, 36, 8, 80, '#151518');
    for (let k = 0; k < 10; k++) {
      const y = 36 + k * 8;
      S.rect(258, y, 8, 1, '#0b0b0d');
      S.rect(260, y + 3, 4, 4, k === 0 ? P.goldDark : '#0b0b0d');
      S.rect(261, y + 4, 2, 2, P.gold);
      S.px(261, y + 4, P.goldHi);
    }
    S.rect(258, 36, 1, 80, '#26262b');
  }

  function drawBattery(S, P, cx, cy) {
    S.use('BT1', BW.info('battery', { ref: 'BT1' }));
    S.disc(cx, cy, 17, '#16161a');
    S.rect(cx - 21, cy - 4, 5, 8, P.tin); S.rect(cx + 17, cy - 4, 5, 8, P.tin);
    S.disc(cx, cy, 14, '#a9b0b9');
    for (let y = -14; y <= 14; y++)
      for (let x = -14; x <= 14; x++) {
        const d = x * x + y * y;
        if (d > 14 * 14 + 8) continue;
        if (x + y < -12) S.px(cx + x, cy + y, '#d4d9df');
        else if (x + y > 14) S.px(cx + x, cy + y, '#878e97');
      }
    S.ring(cx, cy, 12, 13, '#959ca6');
    S.text('+', cx - 1, cy - 9, '#6f7680');
    S.text('CR2032', cx - 11, cy - 2, '#6f7680');
    S.text('3V', cx - 3, cy + 5, '#6f7680');
  }
})(window.BW);
