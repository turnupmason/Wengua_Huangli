/**
 * 选日子页点了会切换的按钮，点前点后停在原处（2026-12-25：婚嫁「只是去领证」点一下自己往下挪 25 像素）。
 *   node e2e/pick-stay.cjs http://127.0.0.1:6521 [只跑名字含这几个字的]
 * 每屏把「按下／没按下」「展开／收起」的按钮逐颗点一下，再点回来，量它离屏顶多远；402、320、超大三档，差都要是 0。
 * 环境变量：SIZES（只跑哪几档）、CHROME=1（用 Chrome：它自己也会稳住滚动位置，两边别重复补）、ALL=1（点了自己不在了的也列）。
 * 「更换事项」点了换成挑事那一屏，不算；点了以后自己不在了的只列出来。
 */
const { webkit, chromium } = require('playwright');
const { SEED, open } = require('./screens.cjs');
const BASE = process.argv[2], ONLY = process.argv[3];
if (!BASE) throw new Error('用法：node e2e/pick-stay.cjs <网址> [只跑名字含这几个字的]');
const s = (name, hash, ls = {}) => ({ name, hash, at: '2026-12-24T10:05', ls: Object.fromEntries(Object.entries(ls).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])) });
const COUPLE = { 'huangli.couple': { bride: '巳', groom: '辰' } };
const STATES = [
  s('婚嫁-新来', '#/pick?e=jiaqu&m=2027-01'), s('婚嫁-本月', '#/pick?e=jiaqu'), s('领证-本月', '#/pick?e=jiaqu&lz=1'), s('领证-两人', '#/pick?e=jiaqu&m=2027-02&d=2027-02-26&lz=1', { ...SEED.TWO, ...COUPLE, 'huangli.lingzheng': 'true' }), s('婚嫁-两人', '#/pick?e=jiaqu&m=2027-02', { ...SEED.TWO, ...COUPLE }), s('婚嫁-一家', '#/pick?e=jiaqu', SEED.TWO), s('婚嫁-一个人', '#/pick?e=jiaqu', SEED.ME),
  s('搬家', '#/pick?e=banjia&m=2027-01', SEED.TWO), s('搬家-本月', '#/pick?e=banjia'), s('理发', '#/pick?e=titou', SEED.TWO), s('考试', '#/pick?e=kaoshi', SEED.ME),
  s('出行', '#/pick?e=chuxing&m=2027-02', SEED.TWO), s('开业', '#/pick?e=kaiye&m=2027-02&d=2027-02-09', SEED.TWO), s('满月', '#/pick?e=manyue'), s('扫墓', '#/pick?e=saomu&m=2027-04'), s('没选事', '#/pick'),
].filter((x) => !ONLY || x.name.includes(ONLY));
const SIZES = [['402', 402], ['320', 320], ['超大', 402, '超大']].filter(([n]) => !process.env.SIZES || process.env.SIZES.includes(n));
// 候选列表的一行（.alm-list）点了是去看那天，不是切换；宜忌的「展开全部 N 项」接着往下列，钮在单子末尾（撕页归今日那组）
const PICK = 'main :is(button[aria-pressed], button[aria-expanded], summary):not([data-date], .alm-list *, .leaf-yiji *)';
(async () => {
  const br = await (process.env.CHROME ? chromium : webkit).launch(); let bad = 0, n = 0;
  for (const [size, width, fs] of SIZES) for (const st of STATES) {
    const { page, ctx } = await open(br, BASE, st, { width, fs });
    const calm = async () => { for (let i = 0, last = '', same = 0; i < 40 && same < 3; i++) { await page.clock.runFor(300); await page.waitForTimeout(60); const t = await page.evaluate(() => `${document.body.innerText.length}|${Math.round(scrollY)}|${/正在.{1,14}…/.test(document.body.innerText) ? Math.random() : 0}`); same = t === last ? same + 1 : 0; last = t; } };
    const names = await page.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height > 1 && !/更换事项|收起/.test(e.textContent)).map((e, i) => { e.dataset.stay = i; return e.textContent.trim().slice(0, 14); }), PICK);
    for (let i = 0; i < names.length; i++) {
      // 点了整块换成真表单的，记号没了：按字找回来
      const at = () => page.evaluate(([k, q, t]) => { const e = document.querySelector(`[data-stay="${k}"]`) ?? [...document.querySelectorAll(q)].find((x) => x.textContent.trim().slice(0, 4) === t.slice(0, 4)); if (e) e.dataset.stay = k; return e?.checkVisibility() ? e.getBoundingClientRect().top : null; }, [i, PICK, names[i]]);
      // 停在屏上能点到的地方：已经在屏上的不滚（顶上那几颗从页顶点，最容易挪）
      const seen = await page.evaluate((k) => { const e = document.querySelector(`[data-stay="${k}"]`); if (!e?.checkVisibility()) return false; scrollTo(0, 0); const r = e.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 120) scrollTo(0, r.top - innerHeight / 2); return true; }, i);
      if (!seen) continue;
      for (const way of ['点', '点回来']) {
        await calm(); const a = await at(); if (a === null) break;
        const ok = await page.evaluate((k) => { const e = document.querySelector(`[data-stay="${k}"]`), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + Math.min(r.width / 2, 40), r.top + r.height / 2); return !!h && (e.contains(h) || h.contains(e)); }, i);
        if (!ok) break;
        await page.evaluate((k) => document.querySelector(`[data-stay="${k}"]`).click(), i); await calm();
        const b = await at(); n++;
        if (b === null) { if (process.env.ALL) console.log(`点了就不在了 ${size} ${st.name}「${names[i]}」`); break; }
        if (Math.abs(b - a) > 0.5) { bad++; console.log(`挪了 ${Math.round(b - a)} ${size} ${st.name}「${names[i]}」${way}`); }
      }
    }
    await ctx.close();
  }
  await br.close();
  console.log(`点了 ${n} 下，挪位的 ${bad} 处`); process.exit(bad ? 1 : 0);
})();
