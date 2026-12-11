// Boardwalk — interaction: hover tooltips, click-to-explode, animation loop.
(function (BW) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const boardCanvas = $('board');
  const { scene: board, leds } = BW.buildBoard(boardCanvas);

  // ---------- Tooltip ----------
  const tip = $('tip');
  function showTip(item, e) {
    $('tip-cat').textContent = item.cat || '';
    const name = $('tip-name');
    name.textContent = item.name;
    if (item.ref) {
      const r = document.createElement('span');
      r.className = 'ref';
      r.textContent = item.ref;
      name.appendChild(r);
    }
    $('tip-desc').textContent = item.desc || '';
    $('tip-cta').hidden = !item.ic;
    tip.hidden = false;
    placeTip(e.clientX, e.clientY);
  }
  function placeTip(x, y) {
    const pad = 16, r = tip.getBoundingClientRect();
    let left = x + pad, top = y + pad;
    if (left + r.width > innerWidth - 8) left = x - r.width - pad;
    if (top + r.height > innerHeight - 8) top = y - r.height - pad;
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = Math.max(8, top) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  // ---------- Hover handling (shared by both canvases) ----------
  function attach(canvas, getScene, setHover, onActivate) {
    let armed = -1; // touch: first tap inspects, second tap on a chip opens it
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const S = getScene();
      const it = S.at(...S.toPixel(e));
      setHover(it ? it.idx : -1);
      canvas.style.cursor = it && it.ic && onActivate ? 'pointer' : 'crosshair';
      it ? showTip(it, e) : hideTip();
    });
    canvas.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      setHover(-1);
      hideTip();
    });
    canvas.addEventListener('pointerup', (e) => {
      const S = getScene();
      const it = S.at(...S.toPixel(e));
      if (e.pointerType === 'touch') {
        setHover(it ? it.idx : -1);
        if (it && it.ic && onActivate && armed === it.idx) { armed = -1; onActivate(it); return; }
        armed = it ? it.idx : -1;
        it ? showTip(it, e) : hideTip();
        return;
      }
      if (it && it.ic && onActivate) onActivate(it);
    });
  }

  let boardHover = -1;
  attach(boardCanvas, () => board, (i) => { boardHover = i; }, openExploded);

  // ---------- Exploded view ----------
  const modal = $('exploded');
  const exCanvas = $('ex-canvas');
  let ex = null, exHover = -1, lastFocus = null;
  attach(exCanvas, () => ex, (i) => { exHover = i; }, null);

  function openExploded(item) {
    const chip = BW.CHIPS[item.ic];
    ex = BW.buildExploded(exCanvas, item.ic).scene;
    exHover = -1;
    boardHover = -1;
    hideTip();
    $('ex-title').textContent = item.ref + ' · ' + chip.title;
    $('ex-sub').textContent = chip.pkgName + ' package, exploded. ' + item.desc;
    lastFocus = document.activeElement;
    modal.hidden = false;
    fit();
    $('ex-close').focus();
  }
  function closeExploded() {
    modal.hidden = true;
    ex = null;
    hideTip();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('ex-close').addEventListener('click', closeExploded);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeExploded(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeExploded();
  });

  // ---------- Chip buttons (keyboard-friendly way in) ----------
  const btnWrap = $('chip-buttons');
  board.items.filter((it) => it.ic).sort((a, b) => a.ref.localeCompare(b.ref)).forEach((it) => {
    const b = document.createElement('button');
    b.className = 'btn';
    b.type = 'button';
    b.innerHTML = '<span class="ref"></span><span class="nm"></span>';
    b.querySelector('.ref').textContent = it.ref;
    b.querySelector('.nm').textContent = it.name;
    b.addEventListener('mouseenter', () => { boardHover = it.idx; });
    b.addEventListener('focus', () => { boardHover = it.idx; });
    b.addEventListener('mouseleave', () => { boardHover = -1; });
    b.addEventListener('blur', () => { boardHover = -1; });
    b.addEventListener('click', () => openExploded(it));
    btnWrap.appendChild(b);
  });

  // ---------- LEDs ----------
  function halo(lens, S, r) {
    const set = new Set(lens), out = [];
    const seen = new Set();
    for (const i of lens) {
      const x = i % S.w, y = (i / S.w) | 0;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const j = (y + dy) * S.w + (x + dx);
          if (!set.has(j) && !seen.has(j) && dx * dx + dy * dy <= r * r + 1) { seen.add(j); out.push(j); }
        }
    }
    return out;
  }
  const halos = { on: halo(leds.on, board, 3), l: halo(leds.l, board, 3), tx: halo(leds.tx, board, 2), rx: halo(leds.rx, board, 2) };
  const C = (h) => BW.pack(h);
  const LOOK = {
    on: [C('#c9ffd0'), C('#5bd46a'), C('#2c6b34')],
    l: [C('#ffe6a6'), C('#e8a33a'), C('#6e4512')],
    tx: [C('#fff4b8'), C('#e8c53a'), C('#6e5a12')],
    rx: [C('#fff4b8'), C('#e8c53a'), C('#6e5a12')],
  };
  function glow(out, key, lit) {
    const [on, tint, off] = LOOK[key];
    if (!lit) { for (const i of leds[key]) out[i] = off; return; }
    for (const i of leds[key]) out[i] = on;
    for (const i of halos[key]) out[i] = mixTint(out[i], tint);
  }
  function mixTint(p, t) {
    const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255;
    const tr = t & 255, tg = (t >> 8) & 255, tb = (t >> 16) & 255;
    return ((255 << 24) | (((b + tb) >> 1) << 16) | (((g + tg) >> 1) << 8) | ((r + tr) >> 1)) >>> 0;
  }
  // ON is steady, L runs the Blink sketch, TX/RX flicker in bursts like serial traffic.
  function boardOverlay(out, S, t) {
    glow(out, 'on', true);
    glow(out, 'l', Math.floor(t / 1000) % 2 === 0);
    const burst = (t % 4200) < 900;
    glow(out, 'tx', burst && BW.hash(Math.floor(t / 70), 1, 9) > 0.45);
    glow(out, 'rx', (t % 4200) > 2100 && (t % 4200) < 2600 && BW.hash(Math.floor(t / 60), 2, 9) > 0.4);
  }

  // ---------- Layout ----------
  function scaleFor(w, h, maxW, maxH) {
    // Snap to whole *device* pixels so every board pixel stays crisp.
    const d = window.devicePixelRatio || 1;
    const s = Math.min(maxW / w, maxH / h);
    return s * d >= 1 ? Math.floor(s * d) / d : s;
  }
  function fit() {
    const stage = $('stage');
    const maxW = stage.clientWidth - 32;
    const maxH = Math.max(200, innerHeight - stage.getBoundingClientRect().top - 90);
    const s = scaleFor(board.w, board.h, maxW, maxH);
    boardCanvas.style.width = board.w * s + 'px';
    boardCanvas.style.height = board.h * s + 'px';
    if (ex) {
      const e = scaleFor(ex.w, ex.h, innerWidth - 72, innerHeight - 170);
      exCanvas.style.width = ex.w * e + 'px';
      exCanvas.style.height = ex.h * e + 'px';
    }
  }
  addEventListener('resize', fit);
  fit();

  // ---------- Render loop ----------
  function frame(t) {
    board.compose(ex ? -1 : boardHover, t, boardOverlay);
    if (ex) ex.compose(exHover, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})(window.BW);
