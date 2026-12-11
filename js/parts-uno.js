// Boardwalk — footprints for the Uno-style board: through-hole headers,
// DIP chip, USB-B, barrel jack and friends.
window.BW = window.BW || {};

(function (BW) {
  'use strict';
  const P = BW.PALETTE, info = BW.info;

  Object.assign(BW.parts, {
    // Dual in-line package lying on its side; xs are pin centres, notch on the right.
    dip(S, ref, type, x, y, w, h, xs, marks) {
      S.use(ref, info(type, { ref }));
      for (const px of xs) {
        for (const [py, tip] of [[y - 4, y - 4], [y + h, y + h + 3]]) {
          S.rect(px - 1, py, 3, 4, P.pin);
          S.rect(px - 1, tip, 3, 1, P.pinDark);
          S.px(px + 1, py + 1, P.pinDark);
        }
      }
      S.rect(x, y, w, h, P.chip);
      S.rect(x, y, w, 1, P.chipHi); S.rect(x, y, 1, h, P.chipHi);
      S.rect(x, y + h - 1, w, 1, P.chipLo); S.rect(x + w - 1, y, 1, h, P.chipLo);
      // notch
      const cy = y + (h >> 1);
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = 0; dx <= 3; dx++)
          if (dx * dx + dy * dy <= 10) S.px(x + w - 1 - dx, cy + dy, dx === 3 || dy * dy + dx * dx > 6 ? P.chipLo : '#0a0a0c');
      // pin-1 dimple (top right)
      S.disc(x + w - 6, y + 4, 1, P.chipLo);
      if (marks) {
        const lines = marks.split('|');
        const top = y + ((h - (lines.length * 6 - 1)) >> 1);
        lines.forEach((ln, i) => S.text(ln, x + ((w - S.textW(ln)) >> 1), top + i * 6, P.mark));
      }
    },

    // Female header (sockets) along a row; xs are pin centres.
    femaleHeader(S, ref, type, xs, yc) {
      S.use(ref, info(type, { ref }));
      const x0 = xs[0] - 4, x1 = xs[xs.length - 1] + 4;
      S.rect(x0, yc - 4, x1 - x0 + 1, 9, '#17171a');
      S.rect(x0, yc - 4, x1 - x0 + 1, 1, '#2a2a30');
      S.rect(x0, yc + 4, x1 - x0 + 1, 1, '#0b0b0d');
      xs.forEach((px, k) => {
        if (k) S.rect(Math.round((xs[k - 1] + px) / 2), yc - 3, 1, 7, '#0e0e10');
        S.rect(px - 1, yc - 1, 3, 3, '#050506');
        S.px(px - 1, yc - 1, '#2b2b31');
      });
    },

    // Male pin header; pins is a list of [x, y] centres.
    maleHeader(S, ref, type, pins) {
      S.use(ref, info(type, { ref }));
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [x, y] of pins) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      S.rect(x0 - 4, y0 - 4, x1 - x0 + 9, y1 - y0 + 9, '#141417');
      S.frame(x0 - 4, y0 - 4, x1 - x0 + 9, y1 - y0 + 9, '#222228');
      pins.forEach(([x, y], k) => {
        if (k === 0) S.frame(x - 3, y - 3, 7, 7, P.goldDark);
        S.rect(x - 1, y - 1, 3, 3, P.gold);
        S.px(x - 1, y - 1, P.goldHi);
        S.px(x + 1, y + 1, P.goldDark);
      });
    },

    // Four-resistor array (7 x 13), vertical.
    resnet(S, ref, type, x, y) {
      S.use(ref, info(type, { ref }));
      S.rect(x + 1, y, 5, 13, P.res);
      for (let k = 0; k < 4; k++) {
        S.rect(x, y + 1 + k * 3, 2, 2, P.tin);
        S.rect(x + 5, y + 1 + k * 3, 2, 2, P.tin);
      }
      S.px(x + 3, y + 6, '#9a9aa2');
    },

    // SOT-23 family: body 10 x 6, leads above and below at the given x offsets.
    sot23(S, ref, type, x, y, top, bottom, marks) {
      S.use(ref, info(type, { ref }));
      for (const o of top) S.rect(x + o, y - 2, 1, 2, P.pin);
      for (const o of bottom) S.rect(x + o, y + 6, 1, 2, P.pin);
      S.rect(x, y, 10, 6, P.chip);
      S.rect(x, y, 10, 1, P.chipHi);
      S.rect(x, y + 5, 10, 1, P.chipLo);
      if (marks) S.text(marks, x + ((10 - S.textW(marks)) >> 1), y + 1, P.mark);
    },

    // SMA power diode, vertical, cathode band at the top.
    diode(S, ref, type, x, y) {
      S.use(ref, info(type, { ref }));
      S.rect(x + 1, y, 7, 3, P.tin); S.rect(x + 1, y + 12, 7, 3, P.tin);
      S.rect(x, y + 3, 9, 9, '#2a2a2f');
      S.rect(x, y + 3, 9, 1, '#3c3c43');
      S.rect(x, y + 4, 9, 2, '#bfc3c9');
      S.text('M7', x + 1, y + 7, '#5e5e66');
    },

    resonator(S, ref, type, x, y) {
      S.use(ref, info(type, { ref }));
      for (const o of [2, 8, 14]) S.rect(x + o, y + 5, 1, 2, P.tin);
      S.rect(x, y, 17, 5, '#3f72b8');
      S.rect(x, y, 17, 1, '#6f9ad6');
      S.rect(x, y + 4, 17, 1, '#2a528a');
      S.text('16', x + 6, y, '#9cc0ee');
    },

    usbB(S, ref, type, x, y) {
      S.use(ref, info(type, { ref }));
      for (const py of [12, 18, 24, 30]) S.rect(x + 57, y + py, 4, 1, P.gold);
      S.rect(x + 8, y - 2, 6, 3, P.tinDark); S.rect(x + 40, y - 2, 6, 3, P.tinDark);
      S.rect(x + 8, y + 43, 6, 3, P.tinDark); S.rect(x + 40, y + 43, 6, 3, P.tinDark);
      S.rect(x, y, 57, 44, P.tin);
      S.rect(x, y, 57, 1, P.tinHi); S.rect(x, y, 1, 44, P.tinHi);
      S.rect(x, y + 43, 57, 1, P.tinDark); S.rect(x + 56, y, 1, 44, P.tinDark);
      for (let k = 0; k < 4; k++) S.rect(x + 12 + k * 10, y + 6, 6, 32, k % 2 ? '#b7bcc3' : '#d5d9de');
      S.rect(x + 9, y + 5, 40, 1, P.tinDark); S.rect(x + 9, y + 38, 40, 1, P.tinDark);
      // the opening, seen edge-on at the board's edge
      S.rect(x, y + 8, 5, 28, '#24272d');
      S.rect(x + 1, y + 15, 3, 14, '#e6e2d4');
    },

    jack(S, ref, type, x, y) {
      S.use(ref, info(type, { ref }));
      S.rect(x + 51, y + 6, 4, 3, P.tin); S.rect(x + 51, y + 22, 4, 3, P.tin);
      S.rect(x, y, 51, 33, '#151518');
      S.rect(x, y, 51, 1, '#2e2e35'); S.rect(x, y, 1, 33, '#2e2e35');
      S.rect(x, y + 32, 51, 1, '#08080a');
      for (let k = 0; k < 5; k++) S.rect(x + 14 + k * 7, y + 3, 4, 27, '#1d1d22');
      S.rect(x, y + 6, 7, 21, '#0a0a0c');
      S.rect(x + 1, y + 14, 5, 5, '#3a3a42');
      S.rect(x + 2, y + 15, 3, 3, P.tin);
    },

    button(S, ref, type, x, y) {
      S.use(ref, info(type, { ref }));
      for (const [lx, ly] of [[x - 3, y + 1], [x + 16, y + 1], [x - 3, y + 13], [x + 16, y + 13]]) S.rect(lx, ly, 3, 3, P.tin);
      S.rect(x, y, 16, 17, P.tin);
      S.rect(x, y, 16, 1, P.tinHi); S.rect(x, y, 1, 17, P.tinHi);
      S.rect(x + 15, y, 1, 17, P.tinDark); S.rect(x, y + 16, 16, 1, P.tinDark);
      S.disc(x + 8, y + 8, 5, '#202024');
      S.disc(x + 8, y + 8, 4, '#2c2c32');
      S.px(x + 6, y + 6, '#4a4a52'); S.px(x + 7, y + 5, '#4a4a52');
    },

    crystal(S, ref, type, x, y) {
      S.use(ref, info(type, { ref }));
      S.rect(x - 3, y + 1, 3, 7, P.gold); S.rect(x + 20, y + 1, 3, 7, P.gold);
      S.rect(x, y, 20, 9, P.tin);
      S.rect(x + 1, y, 18, 1, P.tinHi); S.rect(x, y + 1, 1, 7, P.tinHi);
      S.rect(x + 1, y + 8, 18, 1, P.tinDark); S.rect(x + 19, y + 1, 1, 7, P.tinDark);
      S.text('16M', x + 4, y + 2, P.tinDark);
    },

    bulkCap(S, ref, type, cx, cy, r) {
      S.use(ref, info(type, { ref }));
      S.rect(cx - r - 1, cy - r - 1, 2 * r + 3, 2 * r + 3, '#24242a');
      S.disc(cx, cy, r, '#1b2b4d');
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) {
          const d = x * x + y * y;
          if (x < -r / 2 && d <= r * r + r * 0.6 && d > (r - 2) * (r - 2)) S.px(cx + x, cy + y, '#c8d2e6');
        }
      const ri = r - 2;
      S.disc(cx, cy, ri, P.tin);
      for (let y = -ri; y <= ri; y++)
        for (let x = -ri; x <= ri; x++)
          if (x + y < -ri * 0.7 && x * x + y * y <= ri * ri) S.px(cx + x, cy + y, P.tinHi);
      S.rect(cx - ri + 2, cy, 2 * ri - 3, 1, P.tinDark);
      S.rect(cx, cy - ri + 2, 1, 2 * ri - 3, P.tinDark);
    },
  });
})(window.BW);
