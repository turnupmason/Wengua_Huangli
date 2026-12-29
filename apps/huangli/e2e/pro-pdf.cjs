/**
 * 日课单的 PDF 走查（第三十批 7-8）：e2e/results/pro.cjs 那批虚构委托（七类日课、丧事、家用、排反了的、填得很长的），
 * 客户单／核对单 × 横排／竖排（有的才出）逐张出 A4 PDF，数页、读每一页上的字。量四样：
 *   ① 落款（署名、依据那一块）整块在同一页，那一页上还有表格里的字——落款不独占一页；
 *   ② 一页放得下的只有一页；放不下的最多比「高度 ÷ 版心」多一页；
 *   ③ 没有空白页；④ 竖排一张纸一页（内容多的两页）。
 *   ⑤ 第三轮 4：横排单等页面量完要不要收紧（data-fit）再出；收紧过的（只比整页多出一点的）不许再多印一页。
 * node e2e/pro-pdf.cjs <地址> [输出目录] [只看名字里含这几个字的]      要会员的开发服务器；chromium（page.pdf 只有它有）
 */
const fs = require('fs'); const path = require('path'); const assert = require('assert');
const { chromium } = require('playwright');
const { open } = require('./screens.cjs');
const { pdfPages, plain, near } = require('./pdf-text.cjs');
const { seeds } = require('./results/pro.cjs');
const [,, base, out = path.join(require('os').tmpdir(), 'pro-pdf'), only = ''] = process.argv;
const [PAGE_W, PAGE_H] = [703, 1032]; // A4 减四边各 12mm 页边，96dpi
const settle = async (page) => { for (let i = 0, last = -1, same = 0; i < 80 && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length + (/正在.{1,14}…/.test(document.body.innerText) ? Math.random() * 1e6 : 0)); same = l === last ? same + 1 : 0; last = l; } };
/** 单子上的字，一段取开头 8 个（只留汉字数字字母）：table = 表格里各件事的（结尾 8 个也取：竖排一件事开头就是日期，会和落款的日期一样），foot = 落款的。 */
const chunksOf = (page) => page.evaluate(() => {
  const pl = (t) => t.normalize('NFKC').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '');
  const take = (els, tail) => [...new Set(els.filter((e) => e.checkVisibility()).flatMap((e) => { const t = pl(e.innerText); return tail ? [t.slice(0, 8), t.slice(-8)] : [t.slice(0, 8)]; }).filter((t) => t.length === 8))];
  const sheets = [...document.querySelectorAll('.print-sheet')]; const all = (q) => sheets.flatMap((s) => [...s.querySelectorAll(q)]);
  const red = sheets[0].classList.contains('ps-red');
  const foot = take(all('footer p, footer .ps-sign > div > *'));
  const leaf = (e) => !e.querySelector('p, li');
  const table = take(red ? all('.ps-red-item p') : all('.ps-table tbody tr:not(.ps-end) td').flatMap((td) => (leaf(td) ? [td] : [...td.querySelectorAll('p, li')])), true);
  return { red, sheets: sheets.length, foot, table: table.filter((t) => !foot.includes(t)), endText: pl(all('tr.ps-end, .ps-red footer').map((e) => e.innerText).join('')) };
});
(async () => {
  assert(base, '用法：node e2e/pro-pdf.cjs <地址> [输出目录] [名字]');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const bad = []; let n = 0;
  // 只有一件事的（客户单另有一套大字排法）、一件事又带很长意见的：走查那批里没有，这里补上
  const one = { ...seeds.入宅, items: ['banjia'], choices: { banjia: seeds.入宅.choices.banjia } };
  const all = { ...seeds, 一件: { ...one, id: '20261224-0011' }, 一件长意见: { ...one, id: '20261224-0012', choices: { banjia: { ...one.choices.banjia, note: '搬家那天先搬米缸和灶具，再搬别的；'.repeat(8) } } } };
  for (const [name, c] of Object.entries(all).filter(([k]) => k.includes(only))) {
    const { page, ctx, errs } = await open(b, base, { name, hash: `#/pro?c=${c.id}`, ls: { 'huangli.pro.v1': JSON.stringify([c]) }, at: '2026-12-24T10:05' }, { width: 1100, height: 900 });
    const sure = page.getByRole('checkbox', { name: /^已核对/ }); if (await sure.count()) { await sure.check(); await page.clock.runFor(400); }
    await page.getByRole('button', { name: '定稿', exact: true }).click(); await settle(page);
    for (const kind of ['client', 'master']) {
      await page.locator(`#pro-${kind}-1`).click(); await settle(page);
      const redBox = page.getByRole('checkbox', { name: /^竖排/ });
      for (const red of [false, ...(await redBox.count() ? [true] : [])]) {
        if (red) { await redBox.check(); await settle(page); }
        const label = `${name}-${kind === 'client' ? '客户单' : '核对单'}-${red ? '竖排' : '横排'}`; n++;
        // 横排单要等页面量完「收紧一点能不能少印一页」（printFit.ts，量完在单子上标 data-fit）
        let fit = null; if (!red) for (let i = 0; i < 50 && !fit; i++) { await page.clock.runFor(200); await page.waitForTimeout(100); fit = await page.locator('.print-sheet').first().getAttribute('data-fit'); }
        await page.emulateMedia({ media: 'print' });
        // 不分页时整张有多高：窗口先收到版心那么宽（单子里有按宽度变字号的规则），量完放回去
        await page.setViewportSize({ width: PAGE_W, height: PAGE_H });
        const h = red ? 0 : await page.evaluate(() => document.querySelector('.print-sheet').getBoundingClientRect().height);
        await page.setViewportSize({ width: 1100, height: 900 });
        const ch = await chunksOf(page);
        const file = path.join(out, `${label}.pdf`);
        await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, format: 'A4' });
        await page.emulateMedia({ media: 'screen' });
        const pages = pdfPages(fs.readFileSync(file)).map(plain);
        const why = [];
        const on = (t) => pages.map((p, i) => (near(p, t) ? i : -1)).filter((i) => i >= 0);
        let footAt = pages.length - 1; while (footAt >= 0 && !(ch.foot.length > 0 && ch.foot.every((t) => near(pages[footAt], t)))) footAt--; // 从后往前找：前面的页也可能碰巧有「玉匣记协纪辨」这样的字
        if (!ch.foot.length) why.push('落款上没有读得到的字');
        else if (footAt < 0) why.push(`落款拆在两页或读不到：${ch.foot.map((t) => `${t}→第${on(t).map((i) => i + 1).join('、') || '？'}页`).join('；')}`);
        const beside = footAt < 0 ? [] : ch.table.filter((t) => !ch.endText.includes(t) && near(pages[footAt].replace(/择日师.*$/, ''), t)); // 落款自己的字不算
        if (footAt >= 0 && !beside.length) why.push(`落款那一页（第 ${footAt + 1} 页）上没有表格里的字`);
        if (!ch.table.length) why.push('表格里没有读得到的字');
        const lost = ch.table.filter((t) => !on(t).length); if (lost.length) why.push(`表格里有字 PDF 上找不到：${lost.slice(0, 3).join('、')}`);
        if (red ? pages.length !== ch.sheets : pages.length > Math.ceil(h / PAGE_H) + (h > PAGE_H ? 1 : 0)) why.push(red ? `竖排 ${ch.sheets} 张纸出了 ${pages.length} 页` : `高 ${Math.round(h)}px（${(h / PAGE_H).toFixed(2)} 页）出了 ${pages.length} 页`);
        if (footAt >= 0 && footAt !== pages.length - 1) why.push(`落款在第 ${footAt + 1} 页，后面还有页`);
        if (!red && !fit) why.push('页面没量出要不要收紧（单子上没有 data-fit）');
        if (fit === 'tight' && pages.length > Math.ceil(h / PAGE_H)) why.push(`收紧了还是多印一页：高 ${(h / PAGE_H).toFixed(2)} 页出了 ${pages.length} 页`);
        pages.forEach((p, i) => { if (p.replace(/第\d+页共\d+页/, '').length < 20) why.push(`第 ${i + 1} 页几乎是空的（${p.length} 字）`); });
        if (errs.length) why.push(`页面报错：${errs[0]}`);
        console.log(`${why.length ? '✗' : '✓'} ${label}：${pages.length} 页${red ? '' : `，高 ${(h / PAGE_H).toFixed(2)} 页${fit === 'tight' ? '（收紧过）' : ''}`}；落款在第 ${footAt + 1} 页，同页表格里的字 ${beside.length} 段（如「${beside[beside.length - 1] ?? ''}」）${why.length ? `\n    ${why.join('\n    ')}` : ''}`);
        if (why.length) bad.push(label);
        if (red) { await redBox.uncheck(); await settle(page); }
      }
      await page.getByRole('button', { name: '‹ 返回' }).first().click(); await settle(page);
    }
    await ctx.close();
  }
  await b.close();
  console.log(`\n${n} 张单子，${bad.length ? `${bad.length} 张不过：${bad.join('、')}` : '张张落款那一页都有表格内容、页数不多、没有空白页'}`);
  process.exit(bad.length ? 1 : 0);
})();
