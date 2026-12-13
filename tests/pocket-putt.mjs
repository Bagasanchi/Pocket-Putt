export default async function (page, { touch, shot, wait }) {
  const tap = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
  const center = (k) => page.evaluate((k) => { const p = __G.btn[k]; return [p.x + p.w / 2, p.y + p.h / 2]; }, k);
  await tap(...(await center('play'))); await wait(900); await shot(1);
  const [bx, by, s, rot] = await page.evaluate(() => { const L = __G.L, b = __G.S.ball; return [L.sx(b.x, b.y), L.sy(b.x, b.y), L.s, L.rot]; }); const pdx = rot ? -1 : 0, pdy = rot ? 0 : 1;
  if (touch) { await page.touchscreen.touchStart(bx, by); for (let i = 1; i <= 8; i++) await page.touchscreen.touchMove(bx + pdx * s * 0.35 * i, by + pdy * s * 0.35 * i); await shot(2); await page.touchscreen.touchEnd(); }
  else { await page.mouse.move(bx, by); await page.mouse.down(); await page.mouse.move(bx + pdx * s * 2.8, by + pdy * s * 2.8, { steps: 8 }); await shot(2); await page.mouse.up(); }
  await wait(3500); await shot(3);
  for (const n of [5, 11, 16]) { await page.evaluate((n) => __G.startHole(n), n); await wait(500); await shot(4 + [5, 11, 16].indexOf(n)); }
  await page.evaluate(() => { __G.S.screen = 'pick'; }); await wait(300); await shot(7);
}
