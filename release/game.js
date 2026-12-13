/* Pocket Putt: pull back and let go to putt. Sink the ball in as few strokes as you can across 18 holes. */
(function () {
  'use strict';
  const C = Core; let ctx; const F = 'Fredoka'; const HOLES = window.PUTT_HOLES;
  const DICT = { en: {
    title: 'Pocket Putt', play: 'Play', holes: 'Holes', hole: 'Hole {n}', par: 'Par {n}', strokes: 'Strokes: {n}', tut: 'Pull back from the ball and let go to putt', tut2: 'Pull further for a stronger shot',
    hio: 'Hole in one!', eagle: 'Eagle!', birdie: 'Birdie!', parw: 'Par', bogey: 'Bogey', over: '+{n}', next: 'Next hole', retry: 'Play again', home: 'Home', back: 'Back', paused: 'Paused', resume: 'Resume', restart: 'Restart hole',
    splash: 'Splash! +1 stroke', mulligan: 'Watch ad: take that shot back', total: 'Course: {a} strokes · {b} stars', course0: 'Garden Greens', course1: 'Seaside Links', course2: 'Moonlit Course', done: 'Course complete!', locked: 'Finish the hole before to unlock it',
  } };
  const THEMES = [{ bg: ['#bfe8a6', '#6cb85c'], grass: ['#5fbf4a', '#54b141'], wall: '#8a5a3b', block: '#a46c45', edge: '#5e3b22' }, { bg: ['#bfe9f7', '#f3d9a4'], grass: ['#49b98a', '#41ab7e'], wall: '#e9d2a6', block: '#d9b98a', edge: '#a98a5f' }, { bg: ['#2b3768', '#121935'], grass: ['#3f7f6a', '#38745f'], wall: '#c8cde6', block: '#9aa3c9', edge: '#5d6690' }];
  const R = 0.22, CUP = 0.34; let S = {}, L = {}; const btn = {};

  // ---------- geometry ----------
  function segsFor(h) { const s = []; const poly = (pts) => pts.forEach((p, i) => s.push([p, pts[(i + 1) % pts.length]])); poly(h.walls); (h.blocks || []).forEach(([x, y, w, hh]) => poly([[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]])); return s; }
  const inRect = (p, r) => p.x > r[0] && p.x < r[0] + r[2] && p.y > r[1] && p.y < r[1] + r[3];
  function collideSeg(b, a, c, e = 0.78) { const dx = c[0] - a[0], dy = c[1] - a[1]; const len2 = dx * dx + dy * dy; let t = ((b.x - a[0]) * dx + (b.y - a[1]) * dy) / len2; t = C.clamp(t, 0, 1); const px = a[0] + dx * t, py = a[1] + dy * t; let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny); if (d >= R || d === 0) return false; nx /= d; ny /= d; b.x = px + nx * R; b.y = py + ny * R; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return Math.abs(vn); } return false; }
  function collideCircle(b, cx, cy, r, e) { let nx = b.x - cx, ny = b.y - cy; const d = Math.hypot(nx, ny); if (d >= r + R || d === 0) return false; nx /= d; ny /= d; b.x = cx + nx * (r + R); b.y = cy + ny * (r + R); const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; } if (e > 1) { const sp = Math.hypot(b.vx, b.vy); if (sp < 4) { b.vx = nx * 4; b.vy = ny * 4; } } return true; }

  // ---------- flow ----------
  function startHole(n) {
    const h = HOLES[n]; S.n = n; S.h = h; S.segs = segsFor(h); S.ball = { x: h.ball[0], y: h.ball[1], vx: 0, vy: 0 }; S.last = { x: h.ball[0], y: h.ball[1] }; S.strokes = 0; S.moving = false; S.sunk = false; S.over = null; S.screen = 'play'; S.aim = null; S.mull = false; S.angle = 0; S.prevShot = null;
    S.tut = n === 0 && !C.save.played ? 1 : 0; layoutCourse(); C.msg('level_started', { level: String(n + 1) }); C.audio.play('swish', 0.4);
  }
  function shoot(vx, vy) { const b = S.ball; S.prevShot = { x: b.x, y: b.y, strokes: S.strokes }; S.last = { x: b.x, y: b.y }; b.vx = vx; b.vy = vy; S.moving = true; S.strokes++; S.mull = false; C.audio.play('impact', 0.5 + Math.min(0.5, Math.hypot(vx, vy) / 30), 1.2); if (S.tut === 1) S.tut = 2; else if (S.tut === 2) S.tut = 0; }
  function physics(dt) {
    const b = S.ball, h = S.h; if (!S.moving || S.sunk) return; const sp0 = Math.hypot(b.vx, b.vy); const steps = Math.max(1, Math.ceil((sp0 * dt) / (R * 0.4)));
    for (let k = 0; k < steps; k++) {
      const d = dt / steps; b.x += b.vx * d; b.y += b.vy * d;
      let hit = 0; for (const [a, c] of S.segs) { const r = collideSeg(b, a, c); if (r) hit = Math.max(hit, r); } if (hit > 1.2) C.audio.play('wood', Math.min(0.8, hit / 12), 1.1);
      for (const [x, y, r] of h.posts || []) if (collideCircle(b, x, y, r, 0.75)) C.audio.play('wood', 0.4, 1.3);
      for (const bm of h.bumpers || []) if (collideCircle(b, bm[0], bm[1], bm[2], 1.15)) { bm.hit = 1; C.audio.play('bounce', 0.6, 1 + Math.random() * 0.2); }
      for (const s of h.spin || []) { const ang = S.angle * s[3]; for (const side of [0, Math.PI]) { const ex = s[0] + Math.cos(ang + side) * s[2], ey = s[1] + Math.sin(ang + side) * s[2]; const r = collideSeg(b, [s[0], s[1]], [ex, ey], 0.6); if (r) { const t = Math.hypot(b.x - s[0], b.y - s[1]); const tvx = -Math.sin(ang + side) * s[3] * t, tvy = Math.cos(ang + side) * s[3] * t; b.vx += tvx * 0.9; b.vy += tvy * 0.9; C.audio.play('woodslide', 0.4); } } }
    }
    for (const bo of h.boost || []) if (inRect(b, bo)) { b.vx += bo[4] * 30 * dt; b.vy += bo[5] * 30 * dt; }
    const sand = (h.sand || []).some((r) => inRect(b, r)); const sp = Math.hypot(b.vx, b.vy); const decel = (sand ? 9 : 1.6) + sp * (sand ? 1.4 : 0.35); const ns = Math.max(0, sp - decel * dt); if (sp > 0) { b.vx *= ns / sp; b.vy *= ns / sp; }
    if ((h.water || []).some((r) => inRect(b, r))) { S.strokes++; C.audio.play('splash', 0.8); C.burst(L.sx(b.x, b.y), L.sy(b.x, b.y), 16, ['#bfe9ff', '#ffffff', '#5ab8e6'], { speed: 180 }); C.floatText(C.t('splash'), L.sx(b.x, b.y), L.sy(b.x, b.y) - 20, '#e9f8ff', L.s * 0.55); b.x = S.last.x; b.y = S.last.y; b.vx = b.vy = 0; S.moving = false; S.mull = true; return; }
    const dc = Math.hypot(b.x - h.cup[0], b.y - h.cup[1]); if (dc < CUP) { if (ns < 7.5) { sink(); return; } else { const pull = 0.5; b.vx += (h.cup[0] - b.x) * pull; b.vy += (h.cup[1] - b.y) * pull; } } else if (dc < CUP * 2.2 && ns < 2.5) { b.vx += (h.cup[0] - b.x) * 2.4 * dt; b.vy += (h.cup[1] - b.y) * 2.4 * dt; }
    if (ns < 0.06) { b.vx = b.vy = 0; S.moving = false; if (S.strokes >= 3 + S.h.par * 2 && !S.over) { S.strokes += 1; sink(true); } else S.mull = S.strokes - (S.prevShot ? S.prevShot.strokes : 0) > 1 || S.mull; }
  }
  function sink(gaveUp) {
    if (window.__SIM) { S.sunk = true; S.moving = false; S.simSunk = !gaveUp; return; }
    S.sunk = true; S.moving = false; S.sinkT = 0; const b = S.ball; C.tween(b, { x: S.h.cup[0], y: S.h.cup[1] }, 0.18); C.audio.play(gaveUp ? 'drip' : 'popper', 0.8);
    const diff = S.strokes - S.h.par; const label = gaveUp ? C.t('over', { n: diff }) : S.strokes === 1 ? C.t('hio') : diff <= -2 ? C.t('eagle') : diff === -1 ? C.t('birdie') : diff === 0 ? C.t('parw') : diff === 1 ? C.t('bogey') : C.t('over', { n: diff });
    const stars = S.strokes === 1 || diff < 0 ? 3 : diff === 0 ? 2 : 1; S.result = { label, stars, k: 0 }; const best = C.save.best || {}; if (!best[S.n] || S.strokes < best[S.n].s) best[S.n] = { s: S.strokes, st: Math.max(stars, best[S.n] ? best[S.n].st : 0) }; else best[S.n].st = Math.max(best[S.n].st, stars); C.save.best = best; C.save.played = 1; C.save.unlocked = Math.max(C.save.unlocked || 1, S.n + 2); C.persist();
    C.after(0.5, () => { S.over = 'sunk'; C.tween(S.result, { k: 3 }, 1, C.ease.outCubic, 0.2); if (stars === 3) { C.audio.play('win', 0.8); for (let i = 0; i < 4; i++) C.after(i * 0.2, () => C.burst(C.W * (0.25 + Math.random() * 0.5), C.H * 0.3, 22, ['#ffd23f', '#ffffff', '#ff6b6b', '#4ecdc4'], { shape: 'rect', speed: 340 })); } else C.audio.play('chime', 0.7); });
    C.msg('level_completed', { level: String(S.n + 1) });
  }
  async function mulligan() { const ok = await C.ads.rewarded('mulligan'); if (ok && S.prevShot) { const b = S.ball; b.x = S.prevShot.x; b.y = S.prevShot.y; b.vx = b.vy = 0; S.strokes = S.prevShot.strokes; S.moving = false; S.mull = false; S.prevShot = null; C.audio.play('swish'); } }

  // ---------- layout ----------
  function layout(W, H) {
    if (!btn.sound) return; const m = Math.min(W, H); L.hh = C.clamp(m * 0.12, 50, 80); const bh = L.hh * 0.66, top = (L.hh - bh) / 2;
    Object.assign(btn.sound, { x: W - bh - top, y: top, w: bh, h: bh }); Object.assign(btn.pause, { x: top, y: top, w: bh, h: bh });
    const pbw = C.clamp(m * 0.5, 180, 300), pbh = C.clamp(m * 0.11, 48, 68); Object.assign(btn.play, { x: W / 2 - pbw / 2, y: H * 0.64, w: pbw, h: pbh }); Object.assign(btn.holes, { x: W / 2 - pbw / 2, y: H * 0.64 + pbh * 1.25, w: pbw, h: pbh * 0.85 });
    const pw = C.clamp(m * 0.8, 260, 400), ph = C.clamp(m * 0.72, 270, 400); L.panel = { x: W / 2 - pw / 2, y: H / 2 - ph / 2, w: pw, h: ph }; const bw = pw * 0.8, bhh = C.clamp(ph * 0.15, 44, 60); ['p1', 'p2', 'p3'].forEach((k, i) => Object.assign(btn[k], { x: W / 2 - bw / 2, y: L.panel.y + ph - (3 - i) * bhh * 1.2 - ph * 0.04, w: bw, h: bhh }));
    const mb = C.clamp(m * 0.62, 220, 360); Object.assign(btn.mull, { x: W / 2 - mb / 2, y: H - pbh * 0.85 - m * 0.03, w: mb, h: pbh * 0.8 });
    // hole picker grid
    const cols = W > H ? 6 : 3, rows = Math.ceil(HOLES.length / cols); const gw = Math.min(W * 0.9, cols * 110), cell = gw / cols, gh = Math.min(rows * cell * 0.82, H - L.hh * 2.4); const ch = gh / rows; L.grid = { x: (W - gw) / 2, y: L.hh * 1.4, cell, ch, cols };
    HOLES.forEach((_, i) => Object.assign(btn['h' + i], { x: L.grid.x + (i % cols) * cell + cell * 0.08, y: L.grid.y + Math.floor(i / cols) * ch + ch * 0.08, w: cell * 0.84, h: ch * 0.84 }));
    Object.assign(btn.back, { x: W / 2 - pbw / 2, y: Math.min(H - pbh * 1.1, L.grid.y + gh + pbh * 0.3), w: pbw, h: pbh * 0.85 });
    layoutCourse();
  }
  function layoutCourse() { if (!C.W) return; const W = C.W, H = C.H; const rot = W > H * 1.1; L.rot = rot; const top = L.hh + H * 0.015, bot = H * (rot ? 0.03 : 0.1); const cw = rot ? 16 : 10, chh = rot ? 10 : 16; const s = Math.min((W * 0.96) / cw, (H - top - bot) / chh); L.s = s; L.ox = (W - s * cw) / 2; L.oy = top + (H - top - bot - s * chh) / 2; L.X = (x) => x * s; L.Y = (y) => y * s;
    L.sx = (x, y) => (rot ? L.ox + (16 - y) * s : L.ox + x * s); L.sy = (x, y) => (rot ? L.oy + x * s : L.oy + y * s); L.apply = () => { if (rot) { ctx.translate(L.ox + 16 * s, L.oy); ctx.rotate(Math.PI / 2); } else ctx.translate(L.ox, L.oy); }; L.toCourse = (dx, dy) => (rot ? [dy, -dx] : [dx, dy]); }

  function setButtons() {
    const play = S.screen === 'play', pan = !!S.over || S.pausedMenu; btn.pause.visible = play && !pan; btn.play.visible = btn.holes.visible = S.screen === 'menu'; btn.back.visible = S.screen === 'pick';
    const next = Math.min((C.save.unlocked || 1) - 1, HOLES.length - 1); btn.play.label = C.save.played ? C.t('hole', { n: next + 1 }) : C.t('play');
    HOLES.forEach((_, i) => { const b = btn['h' + i]; b.visible = S.screen === 'pick'; b.enabled = i < (C.save.unlocked || 1); b.label = String(i + 1); b.color = THEMES[Math.floor(i / 6)].grass[0]; });
    btn.mull.visible = play && !pan && S.mull && !S.moving && !S.sunk && !!S.prevShot && C.ads.rewardedSupported; btn.mull.label = C.t('mulligan');
    ['p1', 'p2', 'p3'].forEach((k) => (btn[k].visible = false));
    if (S.pausedMenu) { set('p1', C.t('resume'), 'play', '#2fa36b', () => (S.pausedMenu = false)); set('p2', C.t('restart'), 'restart', '#e09a2d', () => { S.pausedMenu = false; C.ads.interstitial('restart').then(() => startHole(S.n)); }); set('p3', C.t('home'), 'home', '#3b7dd8', () => { S.pausedMenu = false; S.screen = 'menu'; C.ads.interstitial('menu'); }); }
    else if (S.over === 'sunk') { if (S.n < HOLES.length - 1) set('p1', C.t('next'), 'next', '#2fa36b', () => C.ads.interstitial('next_hole').then(() => startHole(S.n + 1))); set('p2', C.t('retry'), 'restart', '#e09a2d', () => C.ads.interstitial('retry').then(() => startHole(S.n))); set('p3', C.t('home'), 'home', '#3b7dd8', () => { S.screen = S.n === HOLES.length - 1 ? 'pick' : 'menu'; S.over = null; C.ads.interstitial('menu'); }); }
    btn.sound.icon = C.audio.userMuted ? 'mute' : 'sound';
  }
  function set(k, label, icon, color, fn) { Object.assign(btn[k], { label, icon, color, visible: true, onClick: fn }); }

  const G = {
    init() {
      ctx = C.ctx; C.font = F; const keys = ['sound', 'pause', 'play', 'holes', 'back', 'mull', 'p1', 'p2', 'p3', ...HOLES.map((_, i) => 'h' + i)];
      keys.forEach((k) => { btn[k] = C.button({ label: '', _k: k, round: k === 'sound' || k === 'pause' }); C.buttons.push(btn[k]); });
      Object.assign(btn.sound, { color: 'rgba(255,255,255,0.92)', textColor: '#2f5d3a', onClick: () => C.audio.toggle() }); Object.assign(btn.pause, { icon: 'pause', color: 'rgba(255,255,255,0.92)', textColor: '#2f5d3a', onClick: () => (S.pausedMenu = true) });
      Object.assign(btn.play, { icon: 'play', color: '#2fa36b', onClick: () => startHole(Math.min((C.save.unlocked || 1) - 1, HOLES.length - 1)) }); Object.assign(btn.holes, { label: C.t('holes'), icon: 'grid', color: '#e09a2d', onClick: () => (S.screen = 'pick') }); Object.assign(btn.back, { label: C.t('back'), icon: 'home', color: '#3b7dd8', onClick: () => (S.screen = 'menu') });
      Object.assign(btn.mull, { icon: 'video', color: '#8e5bd6', onClick: mulligan }); HOLES.forEach((_, i) => (btn['h' + i].onClick = () => startHole(i)));
      S = { screen: 'menu', angle: 0 }; window.__G = { S, L, btn, startHole, shoot, physics, get S2() { return S; } };
    },
    layout,
    onDown(x, y) { if (S.screen !== 'play' || S.over || S.pausedMenu || S.moving || S.sunk) return; S.aim = { x0: x, y0: y, x, y }; },
    onMove(x, y) { if (S.aim) { S.aim.x = x; S.aim.y = y; } },
    onUp() { const a = S.aim; if (!a) return; S.aim = null; const dx = a.x0 - a.x, dy = a.y0 - a.y; const d = Math.hypot(dx, dy); const max = L.s * 4.2; if (d < L.s * 0.25) return; const p = Math.min(1, d / max); const sp = 3 + p * 19; const [cx, cy] = L.toCourse(dx, dy); shoot((cx / d) * sp, (cy / d) * sp); },
    update(dt) { S.angle += dt; if (S.screen === 'play') { physics(Math.min(dt, 1 / 30)); for (const bm of (S.h && S.h.bumpers) || []) if (bm.hit) bm.hit = Math.max(0, bm.hit - dt * 4); } },
    draw,
  };

  // ---------- drawing ----------
  function rectPath(r) { ctx.beginPath(); ctx.rect(L.X(r[0]), L.Y(r[1]), r[2] * L.s, r[3] * L.s); }
  function drawCourse(h, th) {
    const s = L.s; ctx.save(); L.apply(); ctx.save(); ctx.beginPath(); h.walls.forEach((p, i) => (i ? ctx.lineTo(L.X(p[0]), L.Y(p[1])) : ctx.moveTo(L.X(p[0]), L.Y(p[1])))); ctx.closePath();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.save(); ctx.translate(0, s * 0.18); ctx.fill(); ctx.restore(); ctx.fillStyle = th.grass[0]; ctx.fill(); ctx.clip();
    ctx.fillStyle = th.grass[1]; for (let y = 0; y < 16; y += 1.6) ctx.fillRect(L.X(0), L.Y(y), s * 10, s * 0.8);
    for (const r of h.sand || []) { rectPath(r); ctx.fillStyle = '#ead39a'; ctx.fill(); ctx.fillStyle = 'rgba(180,140,70,0.25)'; for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(L.X(r[0] + ((i * 0.37) % 1) * r[2]), L.Y(r[1] + ((i * 0.61) % 1) * r[3]), s * 0.05, 0, 7); ctx.fill(); } }
    for (const r of h.water || []) { rectPath(r); const g = ctx.createLinearGradient(0, L.Y(r[1]), 0, L.Y(r[1] + r[3])); g.addColorStop(0, '#5ab8e6'); g.addColorStop(1, '#2c86c4'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const yy = L.Y(r[1] + r[3] * (0.25 + i * 0.25)); ctx.beginPath(); for (let x = 0; x <= r[2] * s; x += 6) { const X = L.X(r[0]) + x; const Y = yy + Math.sin(x * 0.15 + C.time * 3 + i) * 2; x ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); } }
    for (const bo of h.boost || []) { rectPath(bo); ctx.fillStyle = 'rgba(255,214,90,0.35)'; ctx.fill(); const cx = bo[0] + bo[2] / 2, cy = bo[1] + bo[3] / 2; for (let i = 0; i < 3; i++) { const k = ((C.time * 1.5 + i / 3) % 1); const yy = cy + bo[3] * (0.4 - k * 0.8) * -bo[5]; ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.moveTo(L.X(cx), L.Y(yy + bo[5] * 0.4)); ctx.lineTo(L.X(cx - 0.6), L.Y(yy - bo[5] * 0.1)); ctx.lineTo(L.X(cx + 0.6), L.Y(yy - bo[5] * 0.1)); ctx.fill(); ctx.globalAlpha = 1; } }
    // cup and flag
    const cx = L.X(h.cup[0]), cy = L.Y(h.cup[1]); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, CUP * s * 1.6, 0, 7); ctx.fill(); ctx.fillStyle = '#1b2a1b'; ctx.beginPath(); ctx.arc(cx, cy, CUP * s, 0, 7); ctx.fill();
    ctx.restore();
    // walls
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); h.walls.forEach((p, i) => (i ? ctx.lineTo(L.X(p[0]), L.Y(p[1])) : ctx.moveTo(L.X(p[0]), L.Y(p[1])))); ctx.closePath(); ctx.strokeStyle = th.edge; ctx.lineWidth = s * 0.34; ctx.stroke(); ctx.strokeStyle = th.wall; ctx.lineWidth = s * 0.24; ctx.stroke();
    for (const [x, y, w, hh] of h.blocks || []) { ctx.fillStyle = th.edge; C.rr(L.X(x), L.Y(y) + s * 0.08, w * s, hh * s, s * 0.12); ctx.fill(); ctx.fillStyle = th.block; C.rr(L.X(x), L.Y(y), w * s, hh * s, s * 0.12); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.18)'; C.rr(L.X(x) + s * 0.08, L.Y(y) + s * 0.06, w * s - s * 0.16, Math.min(hh * s * 0.3, s * 0.2), s * 0.06); ctx.fill(); }
    for (const [x, y, r] of h.posts || []) { ctx.fillStyle = th.edge; ctx.beginPath(); ctx.arc(L.X(x), L.Y(y) + s * 0.08, r * s, 0, 7); ctx.fill(); ctx.fillStyle = th.block; ctx.beginPath(); ctx.arc(L.X(x), L.Y(y), r * s, 0, 7); ctx.fill(); }
    for (const bm of h.bumpers || []) { const k = 1 + (bm.hit || 0) * 0.15; ctx.fillStyle = '#b8323a'; ctx.beginPath(); ctx.arc(L.X(bm[0]), L.Y(bm[1]) + s * 0.08, bm[2] * s * k, 0, 7); ctx.fill(); ctx.fillStyle = '#ff5a63'; ctx.beginPath(); ctx.arc(L.X(bm[0]), L.Y(bm[1]), bm[2] * s * k, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd1d4'; ctx.beginPath(); ctx.arc(L.X(bm[0]), L.Y(bm[1]), bm[2] * s * 0.45 * k, 0, 7); ctx.fill(); }
    for (const sp of h.spin || []) { const ang = S.angle * sp[3]; ctx.strokeStyle = th.edge; ctx.lineWidth = s * 0.3; ctx.beginPath(); ctx.moveTo(L.X(sp[0] - Math.cos(ang) * sp[2]), L.Y(sp[1] - Math.sin(ang) * sp[2]) + s * 0.06); ctx.lineTo(L.X(sp[0] + Math.cos(ang) * sp[2]), L.Y(sp[1] + Math.sin(ang) * sp[2]) + s * 0.06); ctx.stroke(); ctx.strokeStyle = '#f2b33d'; ctx.lineWidth = s * 0.22; ctx.beginPath(); ctx.moveTo(L.X(sp[0] - Math.cos(ang) * sp[2]), L.Y(sp[1] - Math.sin(ang) * sp[2])); ctx.lineTo(L.X(sp[0] + Math.cos(ang) * sp[2]), L.Y(sp[1] + Math.sin(ang) * sp[2])); ctx.stroke(); ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.arc(L.X(sp[0]), L.Y(sp[1]), s * 0.24, 0, 7); ctx.fill(); }
    ctx.restore();
    // flag in screen space so it always stands upright (faded while the ball is close)
    const fx = L.sx(h.cup[0], h.cup[1]), fy = L.sy(h.cup[0], h.cup[1]); const b = S.ball; const near = Math.hypot(b.x - h.cup[0], b.y - h.cup[1]) < 1.5; ctx.globalAlpha = near ? 0.35 : 1; ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - s * 1.6); ctx.stroke(); ctx.fillStyle = '#ff4757'; ctx.beginPath(); const wv = Math.sin(C.time * 4) * s * 0.08; ctx.moveTo(fx, fy - s * 1.6); ctx.quadraticCurveTo(fx + s * 0.4, fy - s * 1.45 + wv, fx + s * 0.85, fy - s * 1.35); ctx.lineTo(fx, fy - s * 1.1); ctx.fill(); ctx.globalAlpha = 1;
  }
  function drawBall() {
    const b = S.ball, s = L.s; let k = 1; if (S.sunk) { S.sinkT = (S.sinkT || 0) + 1 / 60; k = Math.max(0, 1 - S.sinkT * 3); } if (k <= 0) return; const x = L.sx(b.x, b.y), y = L.sy(b.x, b.y), r = R * s * k;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.45, r, r * 0.8, 0, 0, 7); ctx.fill(); const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9dee6'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    if (S.aim && !S.moving) { const a = S.aim; const dx = a.x0 - a.x, dy = a.y0 - a.y; const d = Math.hypot(dx, dy); if (d > s * 0.25) { const p = Math.min(1, d / (s * 4.2)); const len = s * (0.8 + p * 4.5); const ux = dx / d, uy = dy / d; const col = p < 0.5 ? '#ffffff' : p < 0.8 ? '#ffd23f' : '#ff5a4f'; ctx.fillStyle = col; for (let i = 1; i <= 9; i++) { const t = i / 9; ctx.globalAlpha = 1 - t * 0.6; ctx.beginPath(); ctx.arc(x + ux * len * t, y + uy * len * t, s * 0.08 * (1 - t * 0.4), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(x, y, s * (0.5 + p * 0.5), 0, 7); ctx.stroke(); const bw = s * 2.2; ctx.fillStyle = 'rgba(0,0,0,0.35)'; C.rr(x - bw / 2, y + s * 0.6, bw, s * 0.22, s * 0.1); ctx.fill(); ctx.fillStyle = col; C.rr(x - bw / 2, y + s * 0.6, bw * p, s * 0.22, s * 0.1); ctx.fill(); } }
  }
  function bg(W, H, th) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc((i * 211) % W, (i * 137) % H, Math.min(W, H) * (0.08 + (i % 3) * 0.04), 0, 7); ctx.fill(); } }
  function panel(title) { const p = L.panel; ctx.fillStyle = 'rgba(10,25,15,0.55)'; ctx.fillRect(0, 0, C.W, C.H); ctx.fillStyle = 'rgba(0,0,0,0.25)'; C.rr(p.x, p.y + 8, p.w, p.h, 24); ctx.fill(); ctx.fillStyle = '#fbfff6'; C.rr(p.x, p.y, p.w, p.h, 24); ctx.fill(); ctx.fillStyle = '#2fa36b'; C.rr(p.x, p.y, p.w, p.h * 0.2, 24); ctx.fill(); ctx.fillRect(p.x, p.y + p.h * 0.1, p.w, p.h * 0.1); C.text(title, p.x + p.w / 2, p.y + p.h * 0.1, C.fitText(title, p.w * 0.86, p.h * 0.1, F), '#fff', 'center', F, true, 'rgba(0,0,0,0.25)', '700'); }
  function totals() { const best = C.save.best || {}; let a = 0, b = 0; for (const k in best) { a += best[k].s; b += best[k].st; } return { a, b }; }
  function drawMenu(W, H) {
    const m = Math.min(W, H), t = C.time; const title = C.t('title'); C.text(title, W / 2, H * 0.2, C.fitText(title, W * 0.86, m * 0.14, F), '#ffffff', 'center', F, true, 'rgba(30,80,40,0.55)', '700');
    // little animated green
    const cx = W / 2, cy = H * 0.42, rr = m * 0.16; ctx.fillStyle = '#4fae3d'; ctx.beginPath(); ctx.ellipse(cx, cy, rr * 1.6, rr * 0.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#5fbf4a'; ctx.beginPath(); ctx.ellipse(cx, cy - rr * 0.05, rr * 1.5, rr * 0.7, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#1b2a1b'; ctx.beginPath(); ctx.ellipse(cx + rr * 0.7, cy, rr * 0.16, rr * 0.08, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + rr * 0.7, cy); ctx.lineTo(cx + rr * 0.7, cy - rr * 0.9); ctx.stroke(); ctx.fillStyle = '#ff4757'; ctx.beginPath(); ctx.moveTo(cx + rr * 0.7, cy - rr * 0.9); ctx.lineTo(cx + rr * 1.15, cy - rr * 0.75); ctx.lineTo(cx + rr * 0.7, cy - rr * 0.6); ctx.fill();
    const k = (t % 2.4) / 2.4; const bx = C.lerp(cx - rr * 1.1, cx + rr * 0.7, Math.min(1, k * 1.3)), by = cy + Math.sin(Math.min(1, k * 1.3) * Math.PI) * -rr * 0.05; if (k < 0.78) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, rr * 0.09, 0, 7); ctx.fill(); }
    const tt = totals(); if (tt.a) C.text(C.t('total', tt), W / 2, H * 0.57, C.fitText(C.t('total', tt), W * 0.9, m * 0.04, F), '#2f5d3a', 'center', F, false, '', '700');
  }
  function drawPick(W, H) {
    const best = C.save.best || {};
    HOLES.forEach((_, i) => { const b = btn['h' + i]; if (!b.visible) return; const st = best[i] ? best[i].st : 0; for (let j = 0; j < 3; j++) C.icon('star', b.x + b.w / 2 + (j - 1) * b.h * 0.24, b.y + b.h * 0.8, b.h * 0.22, j < st ? '#ffd23f' : 'rgba(255,255,255,0.35)'); if (!b.enabled) C.icon('lock', b.x + b.w * 0.82, b.y + b.h * 0.2, b.h * 0.22, '#fff'); });
  }
  function draw() {
    const W = C.W, H = C.H; setButtons(); const th = THEMES[Math.floor((S.screen === 'play' ? S.n : 0) / 6)]; bg(W, H, th);
    if (S.screen === 'menu') drawMenu(W, H); else if (S.screen === 'pick') C.text(C.t('holes'), W / 2, L.hh * 0.7, L.hh * 0.45, '#fff', 'center', F, true, 'rgba(30,80,40,0.5)', '700');
    else { drawCourse(S.h, th); drawBall(); const hh = L.hh; const hud = C.t('hole', { n: S.n + 1 }) + '  ·  ' + C.t('par', { n: S.h.par }); const hfs = Math.min(hh * 0.32, C.fitText(hud, W * 0.62, hh * 0.32, F)); ctx.font = `700 ${hfs}px "${F}"`; const hw = Math.max(ctx.measureText(hud).width, hfs * 6) + hfs * 1.6; ctx.fillStyle = 'rgba(20,50,30,0.45)'; C.rr(W / 2 - hw / 2, hh * 0.1, hw, hh * 0.84, hh * 0.3); ctx.fill(); C.text(hud, W / 2, hh * 0.36, hfs, '#ffffff', 'center', F, false, '', '700'); C.text(C.t('strokes', { n: S.strokes }), W / 2, hh * 0.72, hfs * 0.8, '#d9f5c9', 'center', F, false, '', '700');
      const ballX = L.sx(S.ball.x, S.ball.y), ballY = L.sy(S.ball.x, S.ball.y);
      const tipY = L.rot ? hh + Math.min(W, H) * 0.06 : Math.min(H - Math.min(W, H) * 0.05, ballY + L.s * 1.7);
      if (S.tut) { const msg = S.tut === 1 ? C.t('tut') : C.t('tut2'); const fs = C.fitText(msg, W * 0.86, Math.min(W, H) * 0.042, F); ctx.fillStyle = 'rgba(20,50,30,0.8)'; ctx.font = `700 ${fs}px "${F}"`; const tw = ctx.measureText(msg).width + fs * 1.4; C.rr(W / 2 - tw / 2, tipY - fs, tw, fs * 2, fs); ctx.fill(); C.text(msg, W / 2, tipY, fs, '#fff', 'center', F, false, '', '700');
        if (S.tut === 1 && !S.aim) { const k = (C.time % 1.6) / 1.6; const cxs = L.sx(S.h.cup[0], S.h.cup[1]), cys = L.sy(S.h.cup[0], S.h.cup[1]); let ux = ballX - cxs, uy = ballY - cys; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul; const dd = L.s * 0.4 + C.ease.inOut(Math.min(1, k * 1.4)) * L.s * 2.2; const hx = ballX + ux * dd, hy = ballY + uy * dd; ctx.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.strokeStyle = '#2f5d3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, L.s * 0.35, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; } }
      else if (S.n % 6 === 0 && S.strokes === 0 && !S.moving) { const cl = C.t('course' + Math.floor(S.n / 6)); const fs = C.fitText(cl, W * 0.8, Math.min(W, H) * 0.045, F); C.text(cl, W / 2, tipY, fs, '#ffffff', 'center', F, true, 'rgba(20,50,30,0.6)', '700'); } }
    C.drawParticles(); C.drawFloats(F);
    for (const b of C.buttons) if (!['p1', 'p2', 'p3'].includes(b._k)) C.drawButton(b, { font: F });
    if (S.screen === 'pick') drawPick(W, H);
    if (S.pausedMenu) panel(C.t('paused'));
    else if (S.over === 'sunk') { const done = S.n === HOLES.length - 1; panel(done ? C.t('done') : S.result.label); const p = L.panel; for (let i = 0; i < 3; i++) { const k = C.clamp(S.result.k - i, 0, 1); const on = i < S.result.stars; C.icon('star', p.x + p.w / 2 + (i - 1) * p.h * 0.18, p.y + p.h * 0.3, Math.max(0.01, p.h * 0.17 * (on ? C.ease.outBack(k) : 1)), on && k > 0 ? '#ffc23d' : '#e2e8dc'); } const info = done ? C.t('total', totals()) : C.t('strokes', { n: S.strokes }) + '  ·  ' + C.t('par', { n: S.h.par }); C.text(info, p.x + p.w / 2, p.y + p.h * 0.42, C.fitText(info, p.w * 0.88, p.h * 0.055, F), '#2f5d3a', 'center', F, false, '', '700'); }
    ['p1', 'p2', 'p3'].forEach((k) => C.drawButton(btn[k], { font: F }));
  }
  C.start(G, { dict: DICT, saveKey: 'pocketputt', font: F, fonts: { [F]: 'font.woff2' }, music: 'music.mp3', musicLoop: 71.111, musicVolume: 0.38,
    sounds: Object.fromEntries(['click', 'impact', 'wood', 'woodslide', 'bounce', 'splash', 'popper', 'drip', 'win', 'chime', 'swish'].map((s) => [s, 'sfx/' + s + '.mp3'])) });
})();
