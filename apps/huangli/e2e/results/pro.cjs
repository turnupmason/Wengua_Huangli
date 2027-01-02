/**
 * 日课单（第三十批第 7 组）：七种日课加丧事，各放一份填好、定了日子的虚构委托，走到「比较」「定稿后」「客户单」「竖排」「核对单」再量。
 * 日子都是 2026-12-24 那天候选里的；判定以后变了、这些日子不在候选里，单子会说「自定」，走查照样能量版面。
 */
const base = (n, type, x) => ({ id: `20261224-000${n}`, type, createdAt: '2026-12-24T02:05:03.000Z', office: '某某堂', master: '某师傅', client: '甲先生、乙女士（虚构）', couple: null, print: { client: true, couple: true }, from: '2026-12', months: 2, finals: [], addr: '某某路某号（虚构）', phone: '000-0000（虚构）', ...x });
const pick = (hour) => (hour ? { hour, hourFrom: 'pick' } : {});
const d = (date, hour) => ({ date, ...pick(hour) });
const C = {
  婚嫁: base(1, 'marriage', { couple: { bride: '子', groom: '戌', groomGz: '戊戌', brideGz: '庚子' }, from: '2027-01', months: 6, items: ['nacai', 'anchuang', 'jiaqu'], choices: { jiaqu: d('2027-01-23'), nacai: d('2026-12-30', '巳时（9–11 点，上午）'), anchuang: d('2027-01-14', '戌时（19–21 点，晚上）') } }),
  入宅: base(2, 'ruzhai', { client: '甲先生（虚构）', items: ['banjia', 'anchuang'], shan: { shan: '子', jian: '' }, zhuBirth: '1990-05-01', nvBirth: '1992-08-08', choices: { banjia: d('2026-12-24', '未时（13–15 点，下午）'), anchuang: d('2027-01-01', '辰时（7–9 点，早上）') } }),
  建房安葬: base(3, 'zaozang', { client: '甲先生（虚构）', months: 6, items: ['shuzao', 'anzang'], shan: { shan: '卯', jian: '' }, fen: { shan: '卯', jian: '' }, wangRole: '亡者', zhuBirth: '1980-03-03', choices: { shuzao: d('2027-03-04', '巳时（9–11 点，上午）'), anzang: d('2027-02-23', '午时（11–13 点，中午）') } }),
  装修入伙: base(4, 'zhuangxiu', { items: ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'], shan: { shan: '乾', jian: '' }, zhuBirth: '1988-02-04', nvBirth: '1990-11-20', choices: { dongtu: d('2027-01-14', '辰时（7–9 点，早上）'), anmen: d('2027-02-23', '酉时（17–19 点，傍晚）'), anzao: d('2027-03-06', '辰时（7–9 点，早上）'), banjia: d('2027-04-02', '辰时（7–9 点，早上）'), anchuang: d('2027-03-27', '午时（11–13 点，中午）') } }),
  开店: base(5, 'kaidian', { client: '某某商行（虚构）', items: ['qiyue', 'dongtu', 'anmen', 'banjia', 'kaiye'], shan: { shan: '卯', jian: '' }, zhuBirth: '1985-07-15', choices: { qiyue: d('2027-01-09', '申时（15–17 点，下午）'), dongtu: d('2027-02-17', '午时（11–13 点，中午）'), anmen: d('2027-03-06', '巳时（9–11 点，上午）'), banjia: d('2027-04-17', '巳时（9–11 点，上午）'), kaiye: d('2027-05-24', '巳时（9–11 点，上午）') } }),
  宝宝: base(6, 'baobao', { client: '甲先生（虚构）', items: ['manyue', 'titai', 'bairi'], zhuBirth: '2026-12-10', choices: { manyue: d('2027-01-08'), titai: d('2027-01-11', '辰时（7–9 点，早上）'), bairi: d('2027-03-29') } }),
  丧事: base(7, 'sangshi', { client: '甲先生（虚构）', items: ['chengfu', 'chubin', 'anzang'], fen: null, wangRole: '亡者', death: '2026-12-22', choices: { chengfu: d('2026-12-24'), chubin: d('2026-12-26', '巳时（9–11 点，上午）'), anzang: d('2027-01-11', '辰时（7–9 点，早上）') } }),
};
// 排反了：入宅（1 月 10 日）定在装修开工（1 月 14 日）前面
C.排反 = { ...C.装修入伙, id: '20261224-0009', choices: { ...C.装修入伙.choices, banjia: d('2027-01-10', '辰时（7–9 点，早上）') } };
// 填得很长的：称呼、馆号、馆址一长串，意见写满，电话带分机；单子上不许切字、出屏
const LONG = '甲先生乙女士暨两家父母兄弟姐妹（虚构）';
C.长 = { ...C.婚嫁, id: '20261224-0010', client: LONG + LONG, office: '某某堂择日馆老字号总店（虚构）', master: '某某某师傅（虚构）', addr: '某某省某某市某某区某某街道某某路 1234 号某某大厦 12 层 1203 室（虚构）', phone: '000-0000-0000 转 1234（虚构）', choices: { ...C.婚嫁.choices, jiaqu: { ...C.婚嫁.choices.jiaqu, hour: '早上八点到九点之间，看新娘家那边准备得怎么样', hourFrom: 'hand', note: '迎亲车队从男方家出发，走大路不走回头路；' .repeat(6), reasons: ['这天是两家老人一起看过的日子，男方女方都说好，写长一点看看折行', ''] } } };
C.家用入宅 = { ...C.入宅, id: '20261224-0008', home: true, office: '', master: '', addr: undefined, phone: undefined };
const at = (c, more = '') => ({ hash: `#/pro?c=${c.id}${more}`, ls: { 'huangli.pro.v1': [c] } });
const item = (page, name) => page.locator('section.pro-card').filter({ has: page.getByRole('heading', { name }) });
/** 免费版挑不了日子、比不了、定不了稿：走到会员那张卡就算到了（（本来如此）收尾的，走查不算 ✗）。 */
const freeWall = async (page, what) => { if (/开通会员|免费试 \d+ 天/.test(await page.locator('.pro-page').innerText())) throw new Error(`免费版${what}（本来如此）`); };
/** 两日比较：某一项里点头两天的「比较」。 */
const compare = (name, nav) => async (page, { settle }) => {
  if (nav) { await page.getByRole('navigation', { name: '装修工序' }).getByRole('button', { name }).click(); await settle(page); }
  const fold = item(page, name).getByRole('button', { name: '改一下' }); if (await fold.count()) { await fold.click(); await settle(page); }
  const other = item(page, name).getByRole('button', { name: '换一天', exact: true }); if (await other.count()) { await other.click(); await settle(page); } // 定了的只列那一天
  if (!(await item(page, name).getByRole('button', { name: '比较', exact: true }).count())) await freeWall(page, '没有两日比较');
  for (let k = 0; k < 2; k++) { await item(page, name).getByRole('button', { name: '比较', exact: true }).first().click(); await page.clock.runFor(400); } // 点过的那颗变成「取消比较」，头一颗就是下一天
  await settle(page);
  if (!(await item(page, name).getByText('两日比较').count())) throw new Error('没出两日比较');
};
/** 定稿：有「已核对」先勾。 */
const final = async (page, { settle }) => {
  const sure = page.getByRole('checkbox', { name: /^已核对/ }), tick = async () => { if (await sure.count() && !(await sure.isChecked())) { await sure.check(); await page.clock.runFor(400); } };
  if (await page.locator('#pro-review .alm-lock').count()) throw new Error('免费版定不了稿（本来如此）');
  const go = page.getByRole('button', { name: '定稿', exact: true });
  for (let i = 0; i < 40 && (await tick(), await go.isDisabled()); i++) { await settle(page); if (i > 1) await freeWall(page, '定不了稿'); } // 几件事的资料没取完时是灰的；「已核对」那一格也要取完才出来，慢机器上来得晚，每一圈都看一眼
  await go.click(); const done = page.getByText('第 1 版');
  for (let i = 0; i < 20 && (await settle(page), !(await done.count())); i++); // iPhone 模拟器上定稿慢一拍，只看一眼会误报
  if (!(await done.count())) throw new Error('没定成稿');
};
const sheet = (btn, red) => async (page, x) => {
  await final(page, x); await page.getByRole('button', { name: btn, exact: true }).click(); await x.settle(page);
  if (red) { await page.getByRole('checkbox', { name: red }).check(); await x.settle(page); }
  if (!(await page.locator('.print-sheet').count())) throw new Error('没出单子');
  // 单子是纸上的一套字号（typo-audit 不量）：这里量它自己成不成一套——不超过八种、最小的不小于 11px
  const fs = await page.evaluate(() => { const out = new Set(); const w = document.createTreeWalker(document.querySelector('.print-sheet'), NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (n.nodeValue.trim() && n.parentElement.checkVisibility()) out.add(Math.round(parseFloat(getComputedStyle(n.parentElement).fontSize) * 2) / 2); return [...out].sort((a, b) => a - b); });
  if (fs.length > 8 || fs[0] < 11) throw new Error(`单子上的字号不成一套：${fs.join('、')}`);
};
/** 排反了的：页面点名先后次序，没勾「已核对」定稿键是灰的。 */
const wrongOrder = async (page, x) => {
  await x.settle(page);
  const say = await page.locator('#pro-review').innerText();
  if (!/请再核对/.test(say)) throw new Error('排反了没提醒');
  if (!(await page.getByRole('button', { name: '定稿', exact: true }).count())) await freeWall(page, '定不了稿');
  if (!(await page.getByRole('button', { name: '定稿', exact: true }).isDisabled())) throw new Error('排反了、没勾已核对也能定稿');
  await final(page, x);
};
/** 定稿以后再改时辰：第 1 版的单子一个字不变（照定稿时的快照，不重算）。 */
const reprint = async (page, x) => {
  await final(page, x);
  const read = async () => { await page.locator('#pro-client-1').click(); await x.settle(page); const t = await page.locator('.print-sheet').innerText(); await page.getByRole('button', { name: '‹ 返回' }).first().click(); await x.settle(page); return t; };
  const a = await read();
  await item(page, /入宅/).getByRole('button', { name: '改一下' }).click(); await x.settle(page); // 定了稿，各项收成一行
  const hour = item(page, /入宅/).getByLabel('时辰（选填）'); await hour.fill('酉时'); await hour.blur(); await page.clock.runFor(400); await x.settle(page);
  if (!(await page.locator('#pro-review').innerText()).includes('改动后定稿第 2 版')) throw new Error('改了时辰，定稿键没变成「改动后定稿第 2 版」');
  const b = await read();
  if (a !== b) throw new Error('改了时辰以后，第 1 版的单子变了');
  if (!a.includes('未时') || a.includes('酉时')) throw new Error('第 1 版单子上的时辰不对');
};
/** 第三轮 2：选日子里定过的那天，筛日的候选卡上标一句；只标，不替人定（日子不在候选里了就只量版面）。 */
const pickedMark = (date) => async (page, x) => {
  await x.settle(page);
  if (!(await page.locator(`#cand-banjia-${date}`).count())) return;
  const say = await page.locator(`#cand-banjia-${date} .pro-d`).innerText();
  if (!say.includes('选日子里定的是这天')) throw new Error(`选日子里定过的 ${date}，候选卡上没标`);
  if (/本命日/.test(say) && !/介意本命日的，下一个是/.test(say) || /排在后面/.test(say)) throw new Error('标着最好的本命日，没说清下一个是哪天，或又说排在后面'); // 大屏 3
  if ((await page.getByText('选日子里定的是这天').count()) !== 1) throw new Error('「选日子里定的是这天」不止标了一处');
  const c = await page.evaluate(() => JSON.parse(localStorage.getItem('huangli.pro.v1'))[0].choices);
  if (c.banjia?.date) throw new Error('替客户出的单子，选日子里定的日子被自动定上了');
};
/** 第三轮 1：宅主的生日按农历填（闰月），表单写出换成公历是哪天。 */
const lunarBirth = async (page, x) => {
  const grp = page.getByRole('group', { name: /^宅主生日.*按公历还是农历$/ });
  if (!(await grp.isVisible())) { await page.locator('details.pro-more > summary').first().click(); await x.settle(page); } // 选填的几栏平时收着
  await grp.getByRole('button', { name: '农历' }).click(); await page.clock.runFor(400); await page.waitForTimeout(600);
  const box = page.locator('.alm-jia-birth', { has: grp });
  await box.getByLabel(/^农历年/).fill('1990'); await page.clock.runFor(200);
  await box.getByLabel('农历月').selectOption({ label: '闰五月' }); await page.clock.runFor(200);
  await box.getByLabel('农历日').selectOption({ label: '初三' }); await x.settle(page);
  if (!(await box.locator('.alm-zhdate').innerText()).includes('换成公历是1990年6月25日')) throw new Error('农历闰五月初三没换成1990年6月25日');
  await box.scrollIntoViewIfNeeded();
};
module.exports = [
  { name: '结果-日课单-装修入伙-排反了', ...at(C.排反), run: wrongOrder },
  { name: '结果-日课单-入宅-改后重印第一版', ...at(C.入宅), run: reprint },
  { name: '结果-日课单-婚嫁-比较', ...at(C.婚嫁), run: compare(/安床/) },
  { name: '结果-日课单-装修入伙-比较', ...at(C.装修入伙), run: compare(/安门/, true) }, // 入宅夹在安灶和安床之间只剩一天，没得比
  { name: '结果-日课单-丧事-比较', ...at(C.丧事), run: compare(/出殡/) },
  ...Object.entries(C).map(([k, c]) => ({ name: `结果-日课单-${k}-定稿后`, ...at(c), run: final })),
  { name: '结果-日课单-婚嫁-客户单', ...at(C.婚嫁), run: sheet('客户日课表') },
  { name: '结果-日课单-开店-客户单', ...at(C.开店), run: async (page, x) => { await sheet('客户日课表')(page, x); if (await page.locator('.print-sheet tbody td:last-child:empty').count()) throw new Error('有一件的「简要理由」整格空着'); } },
  { name: '结果-日课单-丧事-客户单', ...at(C.丧事), run: async (page, x) => { await sheet('客户日课表')(page, x); const t = await page.locator('.print-sheet').innerText(); if (/掩土时七、十六/.test(t) || !t.includes('7、16、25')) throw new Error('回避的岁数没写成数字'); } },
  { name: '结果-日课单-家用入宅-日课单', ...at(C.家用入宅), run: sheet('日课单') },
  { name: '结果-日课单-婚嫁-竖排红单', ...at(C.婚嫁), run: sheet('客户日课表', '竖排红单') },
  { name: '结果-日课单-建房安葬-竖排白底单', ...at(C.建房安葬), run: sheet('客户日课表', '竖排白底单') },
  { name: '结果-日课单-装修入伙-核对单', ...at(C.装修入伙), run: sheet('师傅核对单') },
  { name: '结果-日课单-长名字-定稿后', ...at(C.长), run: final },
  { name: '结果-日课单-长名字-客户单', ...at(C.长), run: async (page, x) => { await sheet('客户日课表')(page, x); const t = await page.locator('.print-sheet').innerText(); if (!t.includes('男方女方都说好')) throw new Error('师傅自己写的理由被换了称呼'); const n = await page.locator('.ps-address > span').last().evaluate((e) => e.getClientRects().length); if (n !== 1) throw new Error('电话那块折成了两行'); } },
  { name: '结果-日课单-长名字-竖排红单', ...at(C.长), run: sheet('客户日课表', '竖排红单') },
  { name: '结果-日课单-长名字-核对单', ...at(C.长), run: sheet('师傅核对单') },
  { name: '结果-日课单-入宅-选日子里定过', hash: '#/pro?c=20261224-0011', ls: { 'huangli.pro.v1': [{ ...C.入宅, id: '20261224-0011', choices: {} }], 'huangli.picked.v1': { banjia: ['2026-12-24'] } }, run: pickedMark('2026-12-24') },
  { name: '结果-日课单-入宅-宅主农历生日', hash: '#/pro?c=20261224-0012', ls: { 'huangli.pro.v1': [{ ...C.入宅, id: '20261224-0012', zhuBirth: undefined, choices: {} }] }, run: lunarBirth },
  { name: '结果-日课单-样单', hash: '#/pro?sample=1', ls: {}, run: async () => {} },
];
// e2e/pro-pdf.cjs 用同一批虚构委托出 PDF（result-audit 用 flatMap 读本文件，数组上多挂的这一项它看不到）
module.exports.seeds = C;
/** 样单和官网样图用的一例婚嫁。两位都属蛇（2027 未年不逢冲太岁）：和官网「2027 年 9 月结婚」那页写的一样，9 月 11 日六部书都说可以、新娘也不逢行嫁月不利。
 * 三天都不冲、不刑、不害属蛇的（原来新郎属兔，安床 9 月 6 日戊子，子卯相刑，官网第二十八轮盲审 j28 看出来的）。 */
module.exports.wed = { ...C.婚嫁, couple: { groom: '巳', groomGz: '辛巳', bride: '巳', brideGz: '辛巳' }, from: '2027-07', months: 3, choices: { nacai: d('2027-07-23', '巳时（9–11 点，上午）'), anchuang: d('2027-09-06', '酉时（17–19 点，傍晚）'), jiaqu: d('2027-09-11', '巳时（9–11 点，上午）') } };
