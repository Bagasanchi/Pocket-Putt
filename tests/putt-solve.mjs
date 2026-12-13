export default async function (page) {
  const res = await page.evaluate(() => {
    window.__SIM = true; window.__ONLY = [13]; const G = __G; const out = [];
    for (const n of (window.__ONLY || [...Array(18).keys()])) {
      G.startHole(n); const S = G.S2; const h = S.h; let states = [{ x: h.ball[0], y: h.ball[1] }]; let found = 0, sims = 0, bestD = 99;
      for (let depth = 1; depth <= h.par + 1 && !found; depth++) {
        const next = [];
        for (const st of states) {
          for (let a = 0; a < 360; a += 3) for (let p = 0.08; p <= 1.001; p += 0.08) {
            S.ball.x = st.x; S.ball.y = st.y; S.ball.vx = 0; S.ball.vy = 0; S.sunk = false; S.simSunk = false; S.strokes = 0; S.last = { x: st.x, y: st.y }; S.angle = 0;
            const sp = 3 + p * 19; S.moving = true; S.ball.vx = Math.cos(a * Math.PI / 180) * sp; S.ball.vy = Math.sin(a * Math.PI / 180) * sp; sims++;
            for (let t = 0; t < 900 && S.moving && !S.sunk; t++) { S.angle += 1 / 60; G.physics(1 / 60); }
            if (S.simSunk && S.strokes === 0) { found = depth; break; }
            if (S.strokes > 0 || S.sunk) continue; const d = Math.hypot(S.ball.x - h.cup[0], S.ball.y - h.cup[1]); bestD = Math.min(bestD, d); next.push({ x: S.ball.x, y: S.ball.y, d });
          }
          if (found) break;
        }
        next.sort((a, b) => a.d - b.d); const pick = []; for (const c of next) { if (pick.every((q) => Math.hypot(q.x - c.x, q.y - c.y) > 0.6)) pick.push(c); if (pick.length >= 6) break; } states = pick;
      }
      out.push(`hole ${n + 1} par ${h.par}: ${found ? 'solved in ' + found : 'NOT within par+1'} (best ${bestD.toFixed(2)})`);
    }
    return out;
  });
  console.log(res.join('\n'));
}
