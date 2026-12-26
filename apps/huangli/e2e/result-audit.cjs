/**
 * 结果页走查（2026-12-24）：e2e/screens.cjs 那 44 屏多是还没填的样子；这里把每个功能点到「出了结果」再看——
 * 排版合不合规矩（typo-audit 的 judge）、页面有没有报错，并各截一张整页图。
 * 每个功能一个文件 e2e/results/<名>.cjs：
 *   module.exports = [{ name: '结果-合婚-两人都填', hash: '#/tuisuan/hehun', ls: {…要先放进手机里的资料…}, at: '2026-12-24T10:05', run: async (page, { settle }) => { …点到出结果… } }]
 * node e2e/result-audit.cjs <地址> <输出目录> [名字含]    环境变量 W、FS、DARK 同 typo-audit，JOBS 默认 4。有问题退出码 1。
 * 钟是假的（page.clock）：点完要等结果，用 settle(page)，别用真的等。
 */
const { webkit } = require('playwright'); const fs = require('fs'), path = require('path'); const { open } = require('./screens.cjs'); const { measure, judge } = require('./typo-audit.cjs');
const MAIN = require.main === module; // 按压自查（press-audit.cjs RESULTS=1）借这里的结果页走法
const [,, BASE, OUT = '.', only = ''] = MAIN ? process.argv : []; if (MAIN) fs.mkdirSync(OUT, { recursive: true });
const J = (o = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const settle = async (page) => { for (let i = 0, last = -1, same = 0; i < 80 && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length + (document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(document.body.innerText) ? Math.random() * 1e6 : 0)); same = l === last ? same + 1 : 0; last = l; } };
const dir = path.join(__dirname, 'results'); const cases = fs.readdirSync(dir).filter((f) => f.endsWith('.cjs')).flatMap((f) => require(path.join(dir, f))).filter((c) => c.name.includes(only));
module.exports = { cases, settle, J };
if (MAIN) (async () => {
  const b = await webkit.launch(), q = [...cases]; let bad = 0;
  await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, async () => {
    for (let c; (c = q.shift());) {
      const { page, ctx, errs } = await open(b, BASE, { name: c.name, hash: c.hash, ls: J(c.ls), at: c.at ?? '2026-12-24T10:05' }, { width: +(process.env.W || 402), fs: process.env.FS, dark: !!process.env.DARK });
      const why = []; try { await c.run(page, { settle }); await settle(page); } catch (e) { if (!/（本来如此）$/.test(e.message)) why.push('走不到结果：' + String(e.message).split('\n')[0]); }
      why.push(...errs.map((e) => '页面报错：' + e), ...judge(await page.evaluate(measure).catch((e) => ({ clip: ['量不了 ' + e.message] }))));
      await page.screenshot({ path: `${OUT}/${c.name}.png`, fullPage: true }).catch(() => {});
      console.log(`${why.length ? '✗' : '✓'} ${c.name}${why.map((x) => '\n   ' + x).join('')}`); bad += why.length; await ctx.close();
    }
  }));
  await b.close(); console.log(`${cases.length} 个结果页，${bad} 条问题`); process.exit(bad ? 1 : 0);
})();
