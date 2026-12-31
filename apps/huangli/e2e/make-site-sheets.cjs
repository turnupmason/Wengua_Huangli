/**
 * 官网介绍页「替客户出的单」两张样张（site/huangli/img/sheet-client、sheet-master，简繁各一；-lg 是两倍宽的，点开放大用）：虚构委托（e2e/results/pro.cjs 的丧事那张）照常定稿后截图。
 * node e2e/make-site-sheets.cjs <会员的开发服务器>
 */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const { open } = require('./screens.cjs');
const { seeds } = require('./results/pro.cjs');
const OUT = path.join(__dirname, '../../../site/huangli/img');
const settle = async (page) => { for (let i = 0, last = -1, same = 0; i < 80 && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length); same = l === last ? same + 1 : 0; last = l; } };
(async () => {
  const b = await chromium.launch(), c = { ...seeds.丧事, wangBirth: '1945-05-10', fen: { shan: '艮', jian: '正向' } }; // 师傅最看重的坐山资料也露出来（官网第二十轮盲审）
  for (const fan of ['', '-fan']) for (const [name, id] of [['sheet-client', '#pro-client-1'], ['sheet-master', '#pro-master-1']]) {
    const { page, ctx } = await open(b, process.argv[2], { name, hash: `#/pro?c=${c.id}`, ls: { 'huangli.pro.v1': JSON.stringify([c]).replace(/[构师号]/g, (x) => (fan ? { 构: '構', 师: '師', 号: '號' }[x] : x)).replace(/虚構/g, '虛構') /* 自己填的字不转换，繁体样张就填繁体 */, ...(fan ? { 'huangli.zt': 'fan' } : {}) }, at: '2026-12-24T10:05' }, { width: 1100, height: 1300, scale: 2 });
    await settle(page);
    const sure = page.getByRole('checkbox', { name: /^已核/ }); if (await sure.count()) { await sure.check(); await page.clock.runFor(400); }
    await page.getByRole('button', { name: '定稿', exact: true }).click(); await settle(page);
    await page.locator(id).click(); await settle(page);
    await page.addStyleTag({ content: 'body *:not(.print-sheet):not(.print-sheet *){position:static!important}' }); // 吸顶的导航别盖在单子上
    const png = (await page.locator('.print-sheet').first().screenshot()).toString('base64');
    for (const w of [794, 1588]) { const webp = await page.evaluate(async ([src, w]) => { const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode(); const cv = document.createElement('canvas'); cv.width = w; cv.height = Math.round(i.height * w / i.width); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, cv.width, cv.height); return cv.toDataURL('image/webp', 0.82).split(',')[1]; }, [png, w]);
    fs.writeFileSync(path.join(OUT, `${name}${w > 794 ? '-lg' : ''}${fan}.webp`), Buffer.from(webp, 'base64')); console.log(name, fan, w, webp.length * 3 / 4); }
    await ctx.close();
  }
  await b.close();
})();
