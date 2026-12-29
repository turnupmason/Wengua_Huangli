/** 结果页走查：本命与流年。本命年、冲太岁、只知道出生年、立春当天生的、家里的孩子；折叠全展开再量。 */
const { SEED } = require('../screens.cjs');
const KIDS = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-05-01', nvBirth: '1991-08-20', kids: [{ name: '小明', birth: '2015-09-10', sex: '男' }], elders: [{ name: '奶奶', year: 1946 }] }] } };
const openAll = (page) => page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; }));
const done = async (page, settle) => { await page.getByRole('button', { name: '看本命', exact: true }).click(); await settle(page); await openAll(page); };
const go = (birth, sex, year) => async (page, { settle }) => {
  if (birth) await page.getByLabel('生日', { exact: true }).fill(birth);
  if (year) await page.getByLabel('看哪一年', { exact: true }).fill(year);
  if (sex) await page.getByRole('button', { name: sex, exact: true }).first().click();
  await done(page, settle);
};
const pick = (who) => async (page, { settle }) => { await page.getByRole('button', { name: who, exact: true }).first().click(); await done(page, settle); };
const H = '#/tuisuan/benming';
module.exports = [
  { name: '结果-本命-本命年', hash: H, run: go('1991-06-01', '男') },
  { name: '结果-本命-冲太岁值金星', hash: H, run: go('1997-06-01', '男') },
  { name: '结果-本命-立春当天生', hash: H, run: go('1996-02-04', '女') },
  { name: '结果-本命-只填出生年没选男女', hash: H, run: async (page, { settle }) => { await page.getByText('不知道生日，只填出生年').click(); await page.locator('input[placeholder="如：1985"]').fill('1985'); await done(page, settle); } },
  { name: '结果-本命-存过生日看今年', hash: H, ls: SEED.TWO, run: go(undefined, undefined, '2026') },
  { name: '结果-本命-家里的孩子', hash: H, ls: KIDS, run: pick('小明') },
  { name: '结果-本命-家里的老人', hash: H, ls: KIDS, run: pick('奶奶') },
  { name: '结果-本命-年份早于出生', hash: H, run: go('1996-06-15', '男', '1990') },
  // 海外出生：属相按北京那一刻（2 月 20 日，属牛），农历生年照填的那天查（腊月三十，虚岁 44）；夜里十一点后生：1984 年立春在 23:18，23:30 生的属鼠
  { name: '结果-本命-海外出生', hash: H, ls: { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, sex: '男', nanName: '甲先生', birth: '1985-02-19', time: '12:00', tz: 'America/New_York' }] } }, run: go(undefined, undefined, '2027') },
  { name: '结果-本命-夜里十一点后生', hash: H, ls: { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, sex: '女', nanName: '乙女士', birth: '1984-02-04', time: '23:30' }] } }, run: go(undefined, undefined, '2027') },
];
