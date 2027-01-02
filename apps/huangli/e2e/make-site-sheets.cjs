/**
 * 官网介绍页「替客户出的单」四张样张（婚嫁 site/huangli/img/sheet-wed-client、sheet-wed-master，丧事 sheet-client、sheet-master，简繁各一；-lg 是两倍宽的，点开放大用）：虚构委托（e2e/results/pro.cjs 的婚嫁 wed、丧事）照常定稿后截图。
 * node e2e/make-site-sheets.cjs <会员的开发服务器> [只出哪几张，名字里带这几个字的：sheet-wed、pro]
 */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright');
const { open } = require('./screens.cjs');
const { seeds, wed } = require('./results/pro.cjs');
const OUT = path.join(__dirname, '../../../site/huangli/img');
const settle = async (page) => { for (let i = 0, last = -1, same = 0; i < 80 && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length); same = l === last ? same + 1 : 0; last = l; } };
(async () => {
  const b = await chromium.launch(), c = { ...seeds.丧事, wangBirth: '1954-05-10', fen: { shan: '艮', jian: '正向' } }; // 师傅最看重的坐山资料也露出来（官网第二十轮盲审）
  const d = (date, hour) => ({ date, hour, hourFrom: 'pick' });
  // 「单子长这样」那张竖排红单（pro、pro-lg）：家用版，五件事
  const red = { ...seeds.装修入伙, home: true, office: '', master: '', client: '', addr: '', phone: '', shan: undefined, zhuBirth: undefined, nvBirth: undefined, from: '2027-01', months: 6, choices: { dongtu: d('2027-02-17', '午时（11–13 点，中午）'), anmen: d('2027-03-06', '巳时（9–11 点，上午）'), anzao: d('2027-04-02', '辰时（7–9 点，早上）'), banjia: d('2027-04-17', '未时（13–15 点，下午）'), anchuang: d('2027-04-17', '未时（13–15 点，下午）') } };
  const ALL = [['sheet-client', '#pro-client-1', c], ['sheet-master', '#pro-master-1', c], ['sheet-wed-client', '#pro-client-1', wed], ['sheet-wed-master', '#pro-master-1', wed], ['pro', '#pro-client-1', red]].filter(([n]) => !process.argv[3] || n.includes(process.argv[3]));
  for (const fan of ['', '-fan']) for (const [name, id, c] of ALL) {
    const { page, ctx } = await open(b, process.argv[2], { name, hash: `#/pro?c=${c.id}`, ls: { 'huangli.pro.v1': JSON.stringify([c]).replace(/[构师号]/g, (x) => (fan ? { 构: '構', 师: '師', 号: '號' }[x] : x)).replace(/虚構/g, '虛構') /* 自己填的字不转换，繁体样张就填繁体 */, ...(fan ? { 'huangli.zt': 'fan' } : {}) }, at: '2026-12-24T10:05' }, { width: 1100, height: 1300, scale: 2 });
    await settle(page);
    const sure = page.getByRole('checkbox', { name: /^已核/ }); if (await sure.count()) { await sure.check(); await page.clock.runFor(400); }
    await page.getByRole('button', { name: '定稿', exact: true }).click(); await settle(page);
    await page.locator(id).click(); await settle(page);
    if (name === 'pro') { await page.getByText(/^(竖排红单|豎排紅單)$/).first().click(); await settle(page); }
    await page.addStyleTag({ content: 'body *:not(.print-sheet):not(.print-sheet *){position:static!important}' }); // 吸顶的导航别盖在单子上
    const png = (await page.locator('.print-sheet').first().screenshot()).toString('base64');
    for (const w of name === 'pro' ? [794, 1985] : [794, 1588]) { const webp = await page.evaluate(async ([src, w, pro]) => { const i = new Image(); i.src = `data:image/png;base64,${src}`; await i.decode(); const cv = document.createElement('canvas'); cv.width = w; cv.height = pro ? Math.round(w * 1123 / 794) : Math.floor(i.height * w / i.width); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, 2, 2, i.width - 4, i.height - 4, 0, 0, cv.width, cv.height) /* 四边去掉半格白线 */; return cv.toDataURL('image/webp', 0.82).split(',')[1]; }, [png, w, name === 'pro']);
    fs.writeFileSync(path.join(OUT, `${name}${w > 794 ? '-lg' : ''}${fan}.webp`), Buffer.from(webp, 'base64')); console.log(name, fan, w, webp.length * 3 / 4); }
    await ctx.close();
  }
  await b.close();
})();
