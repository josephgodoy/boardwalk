// Boardwalk — pixel-art footprints for every kind of part.
window.BW = window.BW || {};

(function (BW) {
  'use strict';

  const P = BW.PALETTE = {
    desk: '#0b0f15', mask: '#1d6a38', mask2: '#1b6335', maskHi: '#237643',
    edge: '#b9a874', edgeDark: '#8a7b50',
    copper: '#3f9d5d', copperHi: '#4fb06c',
    gold: '#d8b25c', goldHi: '#f0d17f', goldDark: '#a5843b',
    tin: '#c9cdd3', tinHi: '#eef0f3', tinDark: '#8d939b',
    silk: '#e9ecdf',
    chip: '#1d1d22', chipHi: '#2d2d34', chipLo: '#111114', mark: '#5b5b64',
    pin: '#b9bec6', pinDark: '#868b93',
    hole: '#05070a',
    cap: '#c5a06c', capDark: '#a07e4e',
    res: '#17171b',
  };

  const info = BW.info = (type, extra) => Object.assign({ type }, BW.INFO[type], extra || {});

  // Generic two-terminal SMD part (0603/0805): 7x4 horizontal or 4x7 vertical.
  function twoTerm(S, x, y, vert, body, bodyDark, ends) {
    const w = vert ? 4 : 7, h = vert ? 7 : 4;
    S.rect(x, y, w, h, body);
    if (vert) {
      S.rect(x, y, 4, 2, ends); S.rect(x, y + 5, 4, 2, ends);
      S.rect(x + 3, y + 2, 1, 3, bodyDark);
      S.px(x, y, P.tinHi); S.px(x, y + 5, P.tinHi);
    } else {
      S.rect(x, y, 2, 4, ends); S.rect(x + 5, y, 2, 4, ends);
      S.rect(x + 2, y + 3, 3, 1, bodyDark);
      S.px(x, y, P.tinHi); S.px(x + 5, y, P.tinHi);
    }
  }

  BW.parts = {
    cap(S, ref, type, x, y, vert) {
      S.use(ref, info(type, { ref }));
      twoTerm(S, x, y, vert, P.cap, P.capDark, P.tin);
    },
    res(S, ref, type, x, y, vert) {
      S.use(ref, info(type, { ref }));
      twoTerm(S, x, y, vert, P.res, '#0c0c0e', P.tin);
      if (vert) { S.px(x + 1, y + 3, '#9a9aa2'); S.px(x + 2, y + 3, '#9a9aa2'); }
      else { S.px(x + 3, y + 1, '#9a9aa2'); S.px(x + 3, y + 2, '#9a9aa2'); }
    },
    // Returns the pixel indices of the lens so main.js can make it glow.
    led(S, ref, type, x, y, vert, color) {
      S.use(ref, info(type, { ref }));
      twoTerm(S, x, y, vert, '#e9e4d2', '#bdb7a2', P.tin);
      const lens = S.record(() => {
        if (vert) S.rect(x + 1, y + 2, 2, 3, color); else S.rect(x + 2, y + 1, 3, 2, color);
      });
      // cathode mark
      if (vert) S.rect(x, y + 4, 4, 1, '#3c8a3c'); else S.rect(x + 4, y, 1, 4, '#3c8a3c');
      return lens;
    },
    via(S, x, y) {
      S.use('via@' + x + ',' + y, info('via'));
      S.rect(x - 1, y - 1, 3, 3, '#b49447');
      S.px(x - 1, y - 1, '#d7b763');
      S.px(x, y, P.hole);
    },
    hole(S, ref, cx, cy) {
      S.use(ref, info('hole', { ref }));
      S.disc(cx, cy, 5, P.goldDark);
      S.ring(cx, cy, 3, 5, P.gold);
      S.ring(cx, cy, 4, 5, P.goldDark);
      S.disc(cx, cy, 3, P.hole);
      S.px(cx - 2, cy - 3, P.goldHi); S.px(cx - 3, cy - 2, P.goldHi);
    },
    testPoint(S, ref, cx, cy) {
      S.use(ref, info('tp', { ref }));
      S.disc(cx, cy, 2, P.gold);
      S.px(cx - 1, cy - 1, P.goldHi);
      S.px(cx + 1, cy + 1, P.goldDark);
    },
    fiducial(S, ref, cx, cy) {
      S.use(ref, info('fiducial', { ref }));
      S.disc(cx, cy, 3, '#14502a');
      S.disc(cx, cy, 1, P.goldHi);
    },
    silk(S, text, x, y, scale) {
      S.use('silk', info('silk'));
      S.text(text, x, y, P.silk, scale);
    },
    trace(S, key, pts, width, color) {
      S.use(key, info(key));
      return S.path(pts, color || P.copper, width || 1);
    },

    // ---- ICs ----
    // Quad flat pack: pins on all four sides.
    qfp(S, ref, type, x, y, size, n, pitch, marks) {
      S.use(ref, info(type, { ref }));
      const off = (size - (pitch * (n - 1) + 1)) >> 1;
      for (let k = 0; k < n; k++) {
        const p = off + k * pitch;
        S.rect(x - 4, y + p, 4, 1, P.pin); S.px(x - 4, y + p, P.pinDark);
        S.rect(x + size, y + p, 4, 1, P.pin); S.px(x + size + 3, y + p, P.pinDark);
        S.rect(x + p, y - 4, 1, 4, P.pin); S.px(x + p, y - 4, P.pinDark);
        S.rect(x + p, y + size, 1, 4, P.pin); S.px(x + p, y + size + 3, P.pinDark);
      }
      chipBody(S, x, y, size, size, marks);
    },
    // Small outline: pins on left and right.
    soic(S, ref, type, x, y, w, h, n, pitch, marks) {
      S.use(ref, info(type, { ref }));
      const off = (h - (pitch * (n - 1) + 2)) >> 1;
      for (let k = 0; k < n; k++) {
        const p = y + off + k * pitch;
        S.rect(x - 4, p, 4, 2, P.pin); S.rect(x - 4, p + 1, 4, 1, P.pinDark);
        S.rect(x + w, p, 4, 2, P.pin); S.rect(x + w, p + 1, 4, 1, P.pinDark);
      }
      chipBody(S, x, y, w, h, marks);
    },
    // Quad flat no-lead: tiny pads peeking out of each side.
    qfn(S, ref, type, x, y, size, n, pitch, marks) {
      S.use(ref, info(type, { ref }));
      const off = (size - (pitch * (n - 1) + 1)) >> 1;
      for (let k = 0; k < n; k++) {
        const p = off + k * pitch;
        S.rect(x - 2, y + p, 3, 1, P.tin);
        S.rect(x + size - 1, y + p, 3, 1, P.tin);
        S.rect(x + p, y - 2, 1, 3, P.tin);
        S.rect(x + p, y + size - 1, 1, 3, P.tin);
      }
      chipBody(S, x, y, size, size, marks);
    },
  };

  function chipBody(S, x, y, w, h, marks) {
    S.rect(x, y, w, h, P.chip);
    S.rect(x, y, w, 1, P.chipHi);
    S.rect(x, y, 1, h, P.chipHi);
    S.rect(x, y + h - 1, w, 1, P.chipLo);
    S.rect(x + w - 1, y, 1, h, P.chipLo);
    // pin-1 dimple
    S.rect(x + 2, y + 2, 2, 2, P.chipLo);
    S.px(x + 2, y + 2, '#08080a');
    if (marks) {
      const lines = marks.split('|');
      const top = y + ((h - (lines.length * 6 - 1)) >> 1);
      lines.forEach((ln, i) => {
        if (S.textW(ln) <= w - 2) S.text(ln, x + ((w - S.textW(ln)) >> 1), top + i * 6, P.mark);
      });
    }
  }
})(window.BW);
