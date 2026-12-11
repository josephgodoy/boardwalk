// Boardwalk — exploded view of an IC: package layers on the left,
// die floorplan on the right. Every layer and block is hoverable.
window.BW = window.BW || {};

(function (BW) {
  'use strict';

  const W = 320, H = 184;
  const TEX = {
    logic: '#3f63a6', mem: '#6e4fa3', analog: '#2f8a80', power: '#a0702f',
    cap: '#4f8a35', res: '#94485c', io: '#8a8a33',
  };
  const TEX_NAME = {
    logic: 'digital logic', mem: 'memory', analog: 'analog', power: 'power',
    cap: 'capacitor', res: 'resistors', io: 'I/O',
  };

  // Package geometry in (u, v) space; the package spans roughly [-1, 1].
  function geometry(pkg) {
    const leads = [];
    const add = (u0, v0, u1, v1, inner) => leads.push({ r: [u0, v0, u1, v1], inner });
    if (pkg === 'qfp' || pkg === 'qfn') {
      const n = pkg === 'qfp' ? 6 : 5, span = pkg === 'qfp' ? 1.2 : 1.1;
      const a = pkg === 'qfp' ? 1.15 : 0.92, b = pkg === 'qfp' ? 0.52 : 0.66, w = 0.06;
      for (let k = 0; k < n; k++) {
        const s = -span / 2 + (k * span) / (n - 1);
        add(-a, s - w, -b, s + w, [-b, s]);
        add(b, s - w, a, s + w, [b, s]);
        add(s - w, -a, s + w, -b, [s, -b]);
        add(s - w, b, s + w, a, [s, b]);
      }
      return {
        body: pkg === 'qfp' ? [-0.8, -0.8, 0.8, 0.8] : [-0.92, -0.92, 0.92, 0.92],
        paddle: pkg === 'qfp' ? [-0.42, -0.42, 0.42, 0.42] : [-0.5, -0.5, 0.5, 0.5],
        die: [-0.34, -0.34, 0.34, 0.34], leads,
      };
    }
    if (pkg === 'soic') {
      for (let k = 0; k < 4; k++) {
        const s = -0.66 + k * 0.44;
        add(-1.15, s - 0.07, -0.45, s + 0.07, [-0.45, s]);
        add(0.45, s - 0.07, 1.15, s + 0.07, [0.45, s]);
      }
      return { body: [-0.72, -0.95, 0.72, 0.95], paddle: [-0.32, -0.5, 0.32, 0.5], die: [-0.26, -0.36, 0.26, 0.36], leads };
    }
    if (pkg === 'dip') {
      // Long body; 7 representative legs per side (the real chip has 14).
      for (let k = 0; k < 7; k++) {
        const s = -0.9 + k * 0.3;
        add(s - 0.05, -0.95, s + 0.05, -0.4, [s, -0.4]);
        add(s - 0.05, 0.4, s + 0.05, 0.95, [s, 0.4]);
      }
      return { body: [-1.05, -0.55, 1.05, 0.55], paddle: [-0.32, -0.25, 0.32, 0.25], die: [-0.26, -0.2, 0.26, 0.2], leads };
    }
    if (pkg === 'sot23') {
      for (const s of [-0.55, 0, 0.55]) add(s - 0.07, 0.4, s + 0.07, 1.0, [s, 0.4]);
      for (const s of [-0.55, 0.55]) add(s - 0.07, -1.0, s + 0.07, -0.4, [s, -0.4]);
      return { body: [-0.8, -0.5, 0.8, 0.5], paddle: [-0.42, -0.3, 0.42, 0.3], die: [-0.32, -0.22, 0.32, 0.22], leads };
    }
    // sot223: three leads on one side, a big tab on the other.
    for (const s of [-0.6, 0, 0.6]) add(s - 0.09, 0.45, s + 0.09, 1.2, [s, 0.45]);
    return {
      body: [-0.9, -0.6, 0.9, 0.7], paddle: [-0.62, -1.15, 0.62, 0.3], die: [-0.4, -0.55, 0.4, 0.15], leads,
      tab: true,
    };
  }

  BW.buildExploded = function (canvas, chipKey) {
    const S = new BW.Scene(canvas, W, H);
    const chip = BW.CHIPS[chipKey];
    const g = geometry(chip.pkg);
    const L = BW.LAYERS;
    const layer = (k, extra) => S.use('L-' + k, Object.assign({}, L[k], extra || {}));

    // Background: blueprint dots.
    S.none();
    S.rect(0, 0, W, H, '#0c1119');
    for (let y = 2; y < H; y += 6) for (let x = 2; x < W; x += 6) S.px(x, y, '#18202d');
    S.text('PACKAGE STACK', 6, 6, '#6f7c93');
    S.text(chip.pkgName, 6, 13, '#46526a');
    S.text('DIE FLOORPLAN', 166, 12, '#6f7c93');

    // Isometric projection.
    const CX = 66, CY = 150, K = 20;
    const iso = (u, v, z) => [CX + (u - v) * K, CY + (u + v) * K * 0.5 - z];
    const box = (r, z, t, top, left, right) => {
      const [u0, v0, u1, v1] = r;
      const A = iso(u0, v0, z), B = iso(u1, v0, z), C = iso(u1, v1, z), D = iso(u0, v1, z);
      if (t > 0) {
        S.poly([D, C, [C[0], C[1] + t], [D[0], D[1] + t]], left);
        S.poly([C, B, [B[0], B[1] + t], [C[0], C[1] + t]], right);
      }
      S.poly([A, B, C, D], top);
      return { A, B, C, D };
    };
    const Z = { frame: 0, attach: 26, die: 50, wires: 76, mold: 104 };

    // Assembly guide lines.
    S.none();
    for (const [u, v] of [[g.body[0], g.body[3]], [g.body[2], g.body[1]], [g.body[2], g.body[3]]]) {
      const [x, y0] = iso(u, v, Z.mold);
      const y1 = iso(u, v, 0)[1];
      for (let y = Math.round(y0); y < y1; y += 3) S.px(Math.round(x), y, '#263044');
    }

    const label = (k, text, z, r) => {
      const [rx, ry] = iso(r[2], r[1], z);
      const y = Math.round(CY - z) - 2;
      S.none();
      for (let x = Math.round(rx) + 3; x < 116; x += 2) S.px(x, Math.round(ry + (y + 2 - ry) * ((x - rx) / (116 - rx))), '#3a465c');
      layer(k);
      S.text(text, 118, y, '#c9d2e0');
    };

    // 1. Lead frame
    const frameDesc = chip.pkg === 'qfn'
      ? L.frame.desc + ' In a QFN the paddle is exposed underneath and soldered to the board to shed heat.'
      : chip.pkg === 'sot223'
        ? L.frame.desc + ' Here the paddle continues into the big tab, which doubles as a heatsink.'
        : chip.pkg === 'dip'
          ? L.frame.desc + ' In a DIP the leads are long legs that pass through holes in the board (or into a socket).'
          : L.frame.desc;
    layer('frame', { desc: frameDesc });
    for (const ld of g.leads) box(ld.r, Z.frame, 2, '#d39556', '#8e5a2c', '#a86f38');
    box(g.paddle, Z.frame, 2, '#c98a4b', '#8e5a2c', '#a86f38');
    label('frame', 'FRAME', Z.frame, [g.body[0], -1.15, 1.15, -1.15]);

    // 2. Die attach
    const dr = g.die, pad = (r, d) => [r[0] - d, r[1] - d, r[2] + d, r[3] + d];
    layer('attach');
    box(pad(dr, 0.05), Z.attach, 1, '#c7ccd4', '#7d838c', '#9aa0a8');
    label('attach', 'ATTACH', Z.attach, pad(dr, 0.05));

    // 3. Die, with a miniature of the floorplan projected on top
    layer('die', { cat: 'Silicon · ' + chip.title });
    box(dr, Z.die, 2, '#3d4466', '#23273c', '#2e3350');
    const du = (dr[2] - dr[0]) / 11, dv = (dr[3] - dr[1]) / 11;
    for (const b of chip.blocks) {
      const r = [dr[0] + (b[0] + 0.15) * du, dr[1] + (b[1] + 0.15) * dv, dr[0] + (b[0] + b[2] - 0.15) * du, dr[1] + (b[1] + b[3] - 0.15) * dv];
      box(r, Z.die, 0, TEX[b[5]]);
    }
    label('die', 'DIE', Z.die, dr);

    // 4. Bond wires (a floating hit plane plus the wires themselves)
    layer('wires');
    const ghost = box(g.body, Z.wires, 0, null);
    S.path([ghost.A, ghost.B, ghost.C, ghost.D, ghost.A], '#1d2738');
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    for (const ld of g.leads) {
      const [iu, iv] = ld.inner;
      const pu = clamp(iu, dr[0] + 0.03, dr[2] - 0.03), pv = clamp(iv, dr[1] + 0.03, dr[3] - 0.03);
      const a = iso(pu, pv, Z.wires), c = iso(iu, iv, Z.wires);
      const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 6];
      const pts = [];
      for (let t = 0; t <= 1.0001; t += 0.125) {
        pts.push([
          Math.round((1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * m[0] + t * t * c[0]),
          Math.round((1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * m[1] + t * t * c[1]),
        ]);
      }
      S.path(pts, '#f0c75e');
      S.px(Math.round(c[0]), Math.round(c[1]), '#fff0b5');
    }
    if (g.tab) {
      // SOT-223 regulators use several thick wires to carry current.
      S.path([iso(-0.2, -0.5, Z.wires), iso(-0.2, -0.95, Z.wires)].map(([x, y]) => [Math.round(x), Math.round(y)]), '#f0c75e');
    }
    label('wires', 'WIRES', Z.wires, g.body);

    // 5. Mold compound
    layer('mold', { cat: 'Package · ' + chip.pkgName });
    const m = box(g.body, Z.mold, 7, '#2a2a31', '#141418', '#1d1d22');
    const dot = iso(g.body[0] + 0.22, g.body[1] + 0.22, Z.mold);
    S.disc(Math.round(dot[0]), Math.round(dot[1]), 1, '#111114');
    S.path([iso(-0.35, 0.05, Z.mold), iso(0.35, 0.05, Z.mold)].map(([x, y]) => [Math.round(x), Math.round(y)]), '#4c4c56');
    S.path([iso(-0.35, 0.3, Z.mold), iso(0.15, 0.3, Z.mold)].map(([x, y]) => [Math.round(x), Math.round(y)]), '#4c4c56');
    S.path([m.A, m.B].map(([x, y]) => [Math.round(x), Math.round(y)]), '#3b3b44');
    label('mold', 'MOLD', Z.mold, g.body);

    drawFloorplan(S, chip);
    S.none();
    return { scene: S };
  };

  function drawFloorplan(S, chip) {
    const L = BW.LAYERS;
    const DX = 166, DY = 22, SZ = 144, RING = 6, CELL = 12;

    S.use('L-pads', L.pads);
    S.rect(DX, DY, SZ, SZ, '#353b4b');
    S.rect(DX, DY, SZ, 1, '#4a5166'); S.rect(DX, DY, 1, SZ, '#4a5166');
    for (let k = 4; k < SZ - 6; k += 9) {
      for (const [x, y] of [[DX + k, DY + 1], [DX + k, DY + SZ - 5], [DX + 1, DY + k], [DX + SZ - 5, DY + k]]) {
        S.rect(x, y, 4, 4, '#b9a46a');
        S.px(x, y, '#e2d197');
      }
    }

    S.use('L-metal', L.metal);
    const cx = DX + RING, cy = DY + RING, cs = SZ - RING * 2;
    for (let y = 0; y < cs; y++)
      for (let x = 0; x < cs; x++)
        S.px(cx + x, cy + y, (x + y) % 4 === 0 ? '#262d44' : '#1e2436');

    chip.blocks.forEach((b, i) => {
      const [gx, gy, gw, gh, lbl, tex, name, desc] = b;
      S.use('B-' + i, { name, desc, cat: chip.title + ' · ' + TEX_NAME[tex] });
      const x = cx + gx * CELL + 1, y = cy + gy * CELL + 1, w = gw * CELL - 2, h = gh * CELL - 2;
      texture(S, x, y, w, h, tex);
      blockLabel(S, lbl, x, y, w, h);
    });
  }

  function texture(S, x0, y0, w, h, kind) {
    const base = BW.pack(TEX[kind]);
    const hi = BW.lighten(base, 0.25), lo = BW.darken(base, 0.3), lo2 = BW.darken(base, 0.5);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const n = BW.hash(x0 + x, y0 + y, 3);
        let c = base;
        switch (kind) {
          case 'logic': c = y % 4 === 3 ? lo2 : n < 0.22 ? hi : n < 0.4 ? lo : base; break;
          case 'mem': c = x % 3 === 0 || y % 3 === 0 ? lo : (x + y) % 6 === 1 ? hi : base; break;
          case 'power': c = y % 12 === 0 ? hi : x % 3 === 0 ? hi : x % 3 === 2 ? lo : base; break;
          case 'cap': c = x % 2 === 0 && y % 2 === 0 ? hi : base; break;
          case 'res': {
            const row = y % 4;
            c = row === 1 && x > 1 && x < w - 2 ? hi : row === 2 && ((Math.floor(y / 4) % 2 === 0 && x === w - 3) || (Math.floor(y / 4) % 2 === 1 && x === 2)) ? hi : lo;
            break;
          }
          case 'io': c = x % 5 < 3 && y % 5 < 3 ? hi : lo; break;
          case 'analog': c = n < 0.06 ? hi : base; break;
        }
        S.px(x0 + x, y0 + y, c);
      }
    if (kind === 'analog') {
      // a few chunky transistors and resistor strips
      let seed = x0 * 31 + y0 * 17;
      const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
      const count = Math.max(2, Math.floor((w * h) / 120));
      for (let k = 0; k < count; k++) {
        const rw = 4 + Math.floor(rnd() * 8), rh = 3 + Math.floor(rnd() * 6);
        const rx = x0 + 1 + Math.floor(rnd() * Math.max(1, w - rw - 2)), ry = y0 + 1 + Math.floor(rnd() * Math.max(1, h - rh - 2));
        S.rect(rx, ry, rw, rh, lo);
        S.rect(rx, ry, rw, 1, hi);
        for (let q = rx + 1; q < rx + rw - 1; q += 2) S.rect(q, ry + 1, 1, rh - 1, hi);
      }
    }
    S.rect(x0, y0, w, 1, hi); S.rect(x0, y0, 1, h, hi);
    S.rect(x0, y0 + h - 1, w, 1, lo2); S.rect(x0 + w - 1, y0, 1, h, lo2);
  }

  function blockLabel(S, lbl, x, y, w, h) {
    let lines = [lbl];
    if (S.textW(lbl) > w - 4) lines = lbl.split(' ');
    if (lines.some((l) => S.textW(l) > w - 4) || lines.length * 6 > h - 2) return;
    const top = y + ((h - (lines.length * 6 - 1)) >> 1);
    lines.forEach((l, i) => {
      const lx = x + ((w - S.textW(l)) >> 1), ly = top + i * 6;
      S.text(l, lx + 1, ly + 1, '#0b0d14');
      S.text(l, lx, ly, '#f4f6ff');
    });
  }
})(window.BW);
