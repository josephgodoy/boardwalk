// Boardwalk — tiny pixel renderer.
// Every pixel is drawn into a colour buffer AND an id buffer, so hit-testing
// is pixel-exact: whatever you see under the cursor is what you hover.
window.BW = window.BW || {};

(function (BW) {
  'use strict';

  const cache = new Map();
  function pack(c) {
    if (typeof c === 'number') return c;
    let v = cache.get(c);
    if (v !== undefined) return v;
    const n = parseInt(c.slice(1), 16);
    v = ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255)) >>> 0;
    cache.set(c, v);
    return v;
  }
  function mix(p, f, toward) {
    const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255;
    const t = toward;
    return ((255 << 24) |
      ((b + (t - b) * f) << 16) |
      ((g + (t - g) * f) << 8) |
      (r + (t - r) * f)) >>> 0;
  }
  const lighten = (p, f) => mix(p, f, 255);
  const darken = (p, f) => mix(p, f, 0);

  // 3x5 pixel font.
  const FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
    E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
    I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
    Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111',
    0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
    4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010',
    8: '111101111101111', 9: '111101111001110',
    '-': '000000111000000', '.': '000000000000010', '/': '001001010100100', '+': '000010111010000',
    ':': '000010000010000', '_': '000000000000111', '~': '000000011110000', ' ': '000000000000000', '°': '010101010000000',
  };

  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  class Scene {
    constructor(canvas, w, h) {
      canvas.width = w;
      canvas.height = h;
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = w;
      this.h = h;
      this.base = new Uint32Array(w * h);
      this.ids = new Int16Array(w * h).fill(-1);
      this.img = this.ctx.createImageData(w, h);
      this.out = new Uint32Array(this.img.data.buffer);
      this.items = [];
      this.byKey = new Map();
      this.cur = -1;
      this.rec = null;
      this.paths = [];
      this.hiliteColor = pack('#fff6a8');
    }

    // Register (once) and select the item subsequent pixels belong to.
    use(key, info) {
      let idx = this.byKey.get(key);
      if (idx === undefined) {
        idx = this.items.length;
        this.items.push(Object.assign({ key, idx }, info || {}));
        this.byKey.set(key, idx);
      }
      this.cur = idx;
      return idx;
    }
    none() { this.cur = -1; }

    // c === null paints only the id (an invisible hit area).
    px(x, y, c) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = y * this.w + x;
      if (c !== null) this.base[i] = pack(c);
      this.ids[i] = this.cur;
      if (this.rec) this.rec.push(i);
    }
    rect(x, y, w, h, c) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    }
    frame(x, y, w, h, c) {
      for (let i = 0; i < w; i++) { this.px(x + i, y, c); this.px(x + i, y + h - 1, c); }
      for (let j = 1; j < h - 1; j++) { this.px(x, y + j, c); this.px(x + w - 1, y + j, c); }
    }
    // Ordered list of centre-line points for a polyline (Bresenham).
    trace(pts) {
      const out = [];
      for (let k = 0; k < pts.length - 1; k++) {
        let x0 = Math.round(pts[k][0]), y0 = Math.round(pts[k][1]);
        const x1 = Math.round(pts[k + 1][0]), y1 = Math.round(pts[k + 1][1]);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        for (;;) {
          const last = out[out.length - 1];
          if (!last || last[0] !== x0 || last[1] !== y0) out.push([x0, y0]);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
      }
      return out;
    }
    path(pts, c, t) {
      t = t || 1;
      const o = -((t - 1) >> 1);
      const line = this.trace(pts);
      for (const [x, y] of line) this.rect(x + o, y + o, t, t, c);
      return line;
    }
    line(x0, y0, x1, y1, c, t) { return this.path([[x0, y0], [x1, y1]], c, t); }
    disc(cx, cy, r, c) {
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++)
          if (x * x + y * y <= r * r + r * 0.6) this.px(cx + x, cy + y, c);
    }
    ring(cx, cy, r0, r1, c) {
      for (let y = -r1; y <= r1; y++)
        for (let x = -r1; x <= r1; x++) {
          const d = x * x + y * y;
          if (d <= r1 * r1 + r1 * 0.6 && d > r0 * r0 + r0 * 0.6) this.px(cx + x, cy + y, c);
        }
    }
    poly(pts, c) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
        for (let x = Math.floor(x0); x <= Math.ceil(x1); x++)
          if (inPoly(x + 0.5, y + 0.5, pts)) this.px(x, y, c);
    }
    text(s, x, y, c, scale) {
      scale = scale || 1;
      s = String(s).toUpperCase();
      for (let n = 0; n < s.length; n++) {
        const g = FONT[s[n]] || FONT[' '];
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 3; i++)
            if (g[j * 3 + i] === '1') this.rect(x + (n * 4 + i) * scale, y + j * scale, scale, scale, c);
      }
    }
    // Text rotated 90° counter-clockwise, reading bottom-to-top from (x, yBottom).
    textV(s, x, yBottom, c) {
      s = String(s).toUpperCase();
      for (let n = 0; n < s.length; n++) {
        const g = FONT[s[n]] || FONT[' '];
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 3; i++)
            if (g[j * 3 + i] === '1') this.px(x + j, yBottom - n * 4 - i, c);
      }
    }
    textW(s, scale) { return (String(s).length * 4 - 1) * (scale || 1); }

    // Record which pixels a drawing function touches.
    record(fn) {
      this.rec = [];
      fn();
      const r = this.rec;
      this.rec = null;
      return r;
    }

    // Register a polyline for animated signal pulses.
    pulse(line, color, speed, count) {
      const idx = line.map(([x, y]) => y * this.w + x).filter((i) => i >= 0 && i < this.base.length);
      this.paths.push({ idx, id: this.cur, color: pack(color), speed, count });
    }

    at(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
      const id = this.ids[y * this.w + x];
      return id >= 0 ? this.items[id] : null;
    }

    // Compose the frame: highlight the hovered item, dim the rest, run pulses.
    compose(hover, time, overlay) {
      const { base, ids, out, w, h } = this;
      if (hover >= 0) {
        for (let i = 0; i < base.length; i++)
          out[i] = ids[i] === hover ? lighten(base[i], 0.22) : darken(base[i], 0.42);
      } else {
        out.set(base);
      }
      for (const p of this.paths) {
        const n = p.idx.length;
        if (!n) continue;
        const dim = hover >= 0 && hover !== p.id;
        for (let k = 0; k < p.count; k++) {
          const head = Math.floor(time * p.speed + (k * n) / p.count) % n;
          for (let tail = 0; tail < 4; tail++) {
            const i = p.idx[(head - tail + n) % n];
            if (ids[i] !== p.id) continue;
            const c = darken(p.color, tail * 0.22 + (dim ? 0.45 : 0));
            out[i] = c;
          }
        }
      }
      if (overlay) overlay(out, this, time);
      if (hover >= 0) {
        const hl = this.hiliteColor;
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (ids[i] === hover) continue;
            if ((x > 0 && ids[i - 1] === hover) || (x < w - 1 && ids[i + 1] === hover) ||
                (y > 0 && ids[i - w] === hover) || (y < h - 1 && ids[i + w] === hover)) out[i] = hl;
          }
      }
      this.ctx.putImageData(this.img, 0, 0);
    }

    // Map a mouse/pointer event to scene pixel coordinates.
    toPixel(e) {
      const r = this.canvas.getBoundingClientRect();
      return [
        Math.floor(((e.clientX - r.left) / r.width) * this.w),
        Math.floor(((e.clientY - r.top) / r.height) * this.h),
      ];
    }
  }

  function inPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  BW.Scene = Scene;
  BW.inPoly = inPoly;
  BW.pack = pack;
  BW.lighten = lighten;
  BW.darken = darken;
  BW.hash = hash;
})(window.BW);
