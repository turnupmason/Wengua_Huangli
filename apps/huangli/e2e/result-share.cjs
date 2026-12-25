/**
 * 结果页的分享条走查（第三十批，2026-12-24）：e2e/results/ 里每个结果页走到出结果，看「分享图片」「复制文字」两颗——
 *   1. 量大小：高或宽不到 40 的列「太小」；真按住（不松手）前后各截一次，像素没变的列「按下没反应」（同 press-audit 的两条线，那边只走没填的屏）；
 *   2. 复制文字：读剪贴板，存成 <名>.txt（头一行页面大字，后面是复制到的字）；有内部字样、记号的列出来；
 *   3. 分享图片：把预览里的图存成 <名>.png，改了文案后逐张看（截没截断、日期折没折在中间）；
 *      图上那几块话（44 号字）：多于三块、哪一块折了五行以上的列出来；逐行的单子（38 号字：做七、过年）行数不限，一条最多三行（r14h-7；记下画布上那几行字的位置来数）。
 * node e2e/result-share.cjs <会员地址> <输出目录> [名字含,…]    环境变量 W（默认 402）。有问题退出码 1。钟是假的，同 result-audit。
 */
const { webkit } = require('playwright'); const fs = require('fs'), path = require('path'); const { open } = require('./screens.cjs');
const [,, BASE, OUT = '.', only = ''] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const J = (o = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const settle = async (page, n = 80) => { for (let i = 0, last = -1, same = 0; i < n && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length + (document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(document.body.innerText) ? Math.random() * 1e6 : 0)); same = l === last ? same + 1 : 0; last = l; } };
const INTERNAL = /[●◎○□]|yuxiaji|compat|规则集|底本待核|AI 录入|docs\/|详见|如下/;
const dir = path.join(__dirname, 'results'); const cases = fs.readdirSync(dir).filter((f) => f.endsWith('.cjs')).flatMap((f) => require(path.join(dir, f))).filter((c) => only.split(',').some((n) => c.name.includes(n)));
/** 两张截图有多少像素不一样（0–1）。 */
const changed = (page, a, b) => page.evaluate(async ([x, y]) => {
  const px = async (s) => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const [p, q] = [await px(x), await px(y)]; let d = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 5) d++;
  return d / (p.length / 4);
}, [a.toString('base64'), b.toString('base64')]);
(async () => {
  const b = await webkit.launch(); let bad = 0, btns = 0;
  for (const c of cases) {
    const { page, ctx, errs } = await open(b, BASE, { name: c.name, hash: c.hash, ls: J(c.ls), at: c.at ?? '2026-12-24T10:05' }, { width: +(process.env.W || 402) });
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true });
      const ft = CanvasRenderingContext2D.prototype.fillText; window.__rows = []; CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { if (/^(38px|600 44px)/.test(this.font)) { if (y < (window.__rows.at(-1) ?? [0])[0]) window.__rows = []; /* 收字形空画过一遍，从头再画的才算 */ window.__rows.push([y, x, String(t)]); window.__big = /44px/.test(this.font); } /* 页脚那句是 600 38px，不算 */ return ft.apply(this, arguments); }; });
    const why = [], say = [];
    try {
      await c.run(page, { settle }); await settle(page);
      if (!(await page.locator('.dj-share').getByRole('button', { name: '分享图片', exact: true }).count()) || await page.locator('.share-preview').count()) { console.log(`— ${c.name}：${await page.locator('.share-preview').count() ? '预览已经开着' : '这页没有分享条'}`); await ctx.close(); continue; }
      for (const name of ['分享图片', '复制文字']) {
        const el = page.locator('.dj-share').getByRole('button', { name, exact: true }).first();
        await el.evaluate((x) => x.scrollIntoView({ block: 'center' })); await settle(page, 4);
        const r = await el.boundingBox(); btns++;
        if (r.width < 40 || r.height < 40) why.push(`太小：「${name}」${Math.round(r.width)}×${Math.round(r.height)}`);
        const clip = { x: r.x, y: r.y, width: r.width, height: r.height }, shot = () => page.screenshot({ clip, animations: 'disabled' });
        const before = await shot(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.waitForTimeout(60);
        const d = await changed(page, before, await shot()); await page.mouse.move(2, 2); await page.mouse.up(); // 挪开再松手：不算点了
        if (d < 0.08) why.push(`按下没反应：「${name}」（变了 ${(d * 100).toFixed(1)}%）`);
        say.push(`${name} ${Math.round(r.width)}×${Math.round(r.height)}，按下变 ${Math.round(d * 100)}%`);
      }
      const head = (await page.locator('.dj-ans-head').first().innerText().catch(() => '')).replace(/\n/g, '');
      await page.locator('.dj-share').getByRole('button', { name: '复制文字', exact: true }).first().click(); await settle(page, 4);
      const copied = await page.evaluate(() => window.__copied || '');
      if (!copied) why.push('复制文字：剪贴板里没有字');
      for (const l of copied.split('\n')) if (INTERNAL.test(l)) why.push(`复制文字有内部字样：${l}`);
      fs.writeFileSync(`${OUT}/${c.name}.txt`, `【页面大字】${head}\n${copied}\n`);
      await page.locator('.dj-share').getByRole('button', { name: '分享图片', exact: true }).first().click();
      let ok = false; for (let i = 0; i < 40 && !ok; i++) { await page.clock.runFor(400); await page.waitForTimeout(150); ok = !!(await page.locator('.share-preview img').count()); }
      if (!ok) why.push('分享图片：图没出');
      else {
        await page.waitForTimeout(300);
        const data = await page.evaluate(() => { const im = document.querySelector('.share-preview img'); const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0); return [cv.toDataURL('image/png'), cv.width, cv.height]; });
        fs.writeFileSync(`${OUT}/${c.name}.png`, Buffer.from(data[0].split(',')[1], 'base64')); say.push(`图 ${data[1]}×${data[2]}`, `复制 ${copied.split('\n').length} 行`);
        // 同一行的字 y 相同；行距 56、62，两条之间空得更多
        const [rows, blocks] = await page.evaluate(() => { const m = new Map(); for (const [y, x, t] of window.__rows) m.set(y, (m.get(y) || new Map()).set(x, t)); /* 图可能画两遍：同一处的字只记一次 */ return [[...m].sort((p, q) => p[0] - q[0]).map(([y, r]) => [y, [...r].sort((p, q) => p[0] - q[0]).map((v) => v[1]).join('')]), window.__big]; });
        const items = []; rows.forEach(([y, t], i) => { if (!i || y - rows[i - 1][0] > 64) items.push([t]); else items.at(-1).push(t); });
        if (blocks && items.length > 3) why.push(`分享图上有 ${items.length} 块，多于三块`);
        for (const it of items) if (it.length > (blocks ? 5 : 3)) why.push(`分享图上这一条折了 ${it.length} 行：${it.join('｜')}`);
        say.push(`图上 ${items.length} 条，各 ${items.map((it) => it.length).join('、')} 行`);
      }
    } catch (e) { why.push('走不下去：' + String(e.message).split('\n')[0]); }
    why.push(...errs.map((e) => '页面报错：' + e));
    console.log(`${why.length ? '✗' : '✓'} ${c.name}｜${say.join('｜')}${why.map((x) => '\n   ' + x).join('')}`); bad += why.length; await ctx.close();
  }
  await b.close(); console.log(`${cases.length} 个结果页，分享条按钮 ${btns} 颗，${bad} 条问题`); process.exit(bad ? 1 : 0);
})();
