/** 我的（#/wode）：记了一个日子以后、发给家人、家里十几个人的样子、每月的事不记了能撤回、会员状态没取到点重试。资料全是虚构的。 */
const { SEED } = require('../screens.cjs');
const must = (ok, why) => { if (!ok) throw new Error(why); };
const day = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/** 用得很重的一家：十五个日子（腊月三十、闰月生、2 月 29、刚过世要做七、十二个字的称呼）、八件定好的事、四十五天顺不顺、十五位人情。 */
const HEAVY = {
  'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-02-04', nvBirth: '1992-02-29', shan: '子', head: '丈夫', kids: [{ name: '大宝', birth: '2020-06-01', sex: '男' }, { name: '小宝宝', birth: '2026-11-28', sex: '女' }] }] },
  'huangli.family.v1': [
    { id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 28 }, { id: 'b', kind: 'god', name: '财神', m: 1, d: 5 }, { id: 'c', kind: 'wed', name: '结婚', m: 5, d: 20, from: '2018-05-20' },
    { id: 'd', kind: 'birth', name: '太姥姥的大姐家的二表舅啊', m: 12, d: 30, from: '1946-01-02' }, { id: 'e', kind: 'ji', name: '爷爷', m: 11, d: 10, from: '2026-12-18' },
    { id: 'f', kind: 'birth', name: '闰月生的堂弟', m: 4, d: 10, from: '2020-06-01' }, { id: 'g', kind: 'birth', name: '二月廿九的表姐', m: 2, d: 29, solar: true, from: '1992-02-29' },
    { id: 'h', kind: 'ji', name: '外婆', m: 7, d: 15, from: '2015-08-28' }, { id: 'i', kind: 'cert', name: '', m: 2, d: 14, from: '2018-02-14' }, { id: 'j', kind: 'move', name: '', m: 10, d: 1, from: '2021-10-01' },
    { id: 'k', kind: 'open', name: '某某堂', m: 3, d: 8, from: '2019-03-08' }, { id: 'l', kind: 'other', name: '车险到期', m: 1, d: 15, from: '2026-01-15', lead: 14 }, { id: 'm', kind: 'other', name: '在一起', m: 12, d: 25, from: '2016-12-25' },
    { id: 'n', kind: 'god', name: '三山国王', m: 2, d: 25 }, { id: 'o', kind: 'birth', name: '爸爸', m: 1, d: 1 },
  ],
  'huangli.picked.v1': { zhuangxiu: ['2026-12-26'], titou: ['2027-01-11'], banjia: ['2027-03-06'], jiaqu: ['2027-10-02'], kaoshi: ['2026-12-27'], qiyue: ['2026-12-29'], kaiye: ['2027-02-18'], chuxing: ['2027-01-01'] },
  'huangli.after.v1': { '理发|2026-12-20': 'done', '搬家|2026-11-20': 'done' },
  'huangli.shun.v1': Object.fromEntries(Array.from({ length: 45 }, (_, i) => [day('2026-12-23', -i), { v: [1, 0, -1, 1, 0][i % 5], ...(i % 6 === 0 ? { n: '今天和客户谈得很顺利签了一个大单子晚上回家陪孩子写作业到十点才睡真的很累但是开心'.slice(0, 40) } : {}) }])),
  'huangli.gifts.v1': Object.fromEntries(['二姨', '阿强', '大学室友王小明同学啊', '三舅公', '隔壁李阿姨', '老板', '表妹', '堂哥', '小学同学', '干妈', '四叔', '大伯', '同事小陈', '邻居', '发小'].map((who, i) => ['g' + i, { who, ...(i % 3 ? { in: true } : {}), ...(i % 4 === 3 ? {} : { n: [200, 500, 1000, 88888, 66][i % 5] }), what: ['过年红包', '结婚', '满月、周岁', '白事'][i % 4], date: day('2026-12-20', -i * 37) }])),
};
const text = (page, sel = 'main') => page.locator(sel).first().innerText();
module.exports = [
  { name: '结果-我的-记了腊月三十的农历生日', hash: '#/wode', ls: SEED.FULL, run: async (page, { settle }) => {
    await page.getByRole('button', { name: '＋ 记一个日子' }).click(); await settle(page);
    await page.getByLabel('谁的').fill('奶奶'); await page.getByLabel('农历几月').selectOption('12'); await page.getByLabel('农历初几').selectOption('30');
    await page.getByLabel(/哪一年出生/).fill('1846'); await page.getByRole('button', { name: '记下', exact: true }).click(); await settle(page);
    must(/1900 ?年以前的换算不了/.test(await text(page, '.home-form [role=alert]')), '1846 年没说清 1900 年以前的换算不了');
    await page.getByLabel(/哪一年出生/).fill('1938'); await page.getByRole('button', { name: '记下', exact: true }).click(); await settle(page);
    const t = await text(page); // 2027 年腊月只有 29 天：按廿九过，就是除夕 2 月 5 日
    must(/奶奶的农历生日[\s\S]{0,40}2月5日（周五）/.test(t) && /没有三十，按廿九过/.test(t), '腊月三十的生日没排到 2 月 5 日（腊月廿九）');
  } },
  { name: '结果-我的-发给家人', hash: '#/wode', ls: HEAVY, run: async (page, { settle }) => {
    await page.getByRole('button', { name: '发给家人' }).click(); await settle(page);
    const t = await text(page, '.home-form');
    must(/结婚纪念日/.test(t) && /财神圣诞/.test(t) && !/结婚结婚/.test(t), '发给家人里的叫法和上面那一行不一样');
  } },
  { name: '结果-我的-十五个日子八件事', hash: '#/wode', ls: HEAVY, run: async (page, { settle }) => {
    await settle(page); await page.getByRole('button', { name: /^看全部 \d+ 个/ }).click(); await page.waitForTimeout(400); /* 程序一眨眼滚过去、点在屏上同一处，会被防连点（Feel.tsx）当成手快 */ await page.locator('.mine-year').getByRole('button', { name: '看这一年' }).click(); await settle(page); const t = await text(page); // 多的先列三个，这一年平常收着
    for (const [who, on] of [['闰月生的堂弟', '5月15日'], ['二月廿九的表姐', '2月28日'], ['妈妈', '1月5日'], ['财神圣诞', '2月10日']]) must(new RegExp(`${who}[\\s\\S]{0,30}${on}`).test(t), `${who}没排到${on}`);
    must(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '长名字把页面撑宽了');
    // 「我们家的一年」每行：这一栏放不下十八个字宽（窄屏，或字调大了）就日期在上、事情在下，不把右边挤成七八个字一行
    const yr = await page.evaluate(() => { const li = document.querySelector('.mine-year li'); if (!li) return null; const ul = li.parentElement; return { cols: getComputedStyle(li).gridTemplateColumns.split(' ').length, em: ul.clientWidth / parseFloat(getComputedStyle(ul).fontSize) }; });
    must(yr && yr.cols === (yr.em <= 18 ? 1 : 2), `「我们家的一年」这一栏 ${yr && yr.em.toFixed(1)} 个字宽，却排成 ${yr && yr.cols} 栏`);
  } },
  { name: '结果-我的-每月的事不记了能撤回', hash: '#/wode', ls: { ...SEED.TWO, 'huangli.kept.v1': { next: [{ name: '交房租', date: '2026-12-31', every: true }] } }, run: async (page, { settle }) => {
    await page.getByRole('button', { name: /^(去掉哪一件|看全部 \d+ 件)/ }).first().click(); await settle(page);
    await page.getByRole('button', { name: /^去掉：交房租/ }).click(); await settle(page);
    await page.getByRole('button', { name: '去掉每月的交房租' }).click(); await page.clock.runFor(400);
    must(!/交房租/.test(await text(page, 'main section')), '点了还在');
    await page.getByRole('button', { name: '撤回' }).click(); await settle(page);
    must(/交房租[\s\S]{0,30}每月都记/.test(await text(page)), '撤回以后没回来');
  } },
  { name: '结果-我的-会员状态没取到点重试', hash: '#/wode', ls: SEED.FULL, run: async (page, { settle }) => {
    // 断掉会员那一问，重开：按钮不叫人「免费试」；点了是真的再问一次，不弹开通会员
    let asked = 0; await page.route('**/api/entitlement', (r) => { asked++; return r.abort(); }); await page.reload(); await settle(page);
    await page.locator('.mine-year').getByRole('button', { name: '看这一年' }).click(); await settle(page);
    const year = page.locator('.mine-year'), b = year.getByRole('button', { name: /刚才没连上/ });
    await b.scrollIntoViewIfNeeded(); must(!/免费试/.test(await year.innerText()), '没取到会员状态，还叫人免费试');
    const n0 = asked; await b.click(); await settle(page);
    must(asked > n0, '点了「重试」没有再问会员状态'); must((await page.locator('[role=dialog]').count()) === 0, '点重试弹出了别的');
    must(/还是没连上/.test(await year.innerText()), '重试还没连上，没说一声');
  } },
];
module.exports.HEAVY = HEAVY;
