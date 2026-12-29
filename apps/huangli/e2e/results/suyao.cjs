/** 结果页走查：宿曜本命宿。一个人、两个人、闰月生的、填错的；折叠全展开再量。 */
const { SEED } = require('../screens.cjs');
const openAll = (page) => page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; }));
const go = (a, b, day) => async (page, { settle }) => {
  if (a) await page.getByLabel('本人生日', { exact: true }).first().fill(a);
  if (b) { await page.getByText('再看和另一个人合不合').click(); await page.getByLabel('对方生日', { exact: true }).first().fill(b); }
  if (day) await page.getByLabel(/^要看的日子/).fill(day);
  await page.getByRole('button', { name: '看本命宿', exact: true }).click(); await settle(page); await openAll(page);
};
const H = '#/tuisuan/suyao';
module.exports = [
  { name: '结果-宿曜-新来的一个人', hash: H, run: go('1996-06-15') },
  { name: '结果-宿曜-存过生日的', hash: H, ls: SEED.ME, run: go() },
  { name: '结果-宿曜-两个人', hash: H, ls: SEED.ME, run: go(undefined, '1994-06-15') },
  { name: '结果-宿曜-闰月生看业日', hash: H, run: go('2020-06-01', undefined, '2026-12-30') },
  { name: '结果-宿曜-今日页带来的一天', hash: `${H}?d=2026-12-28`, ls: SEED.ME, run: async (page, { settle }) => { await settle(page); await openAll(page); } },
  { name: '结果-宿曜-生日填到今天以后', hash: H, run: go('2030-01-01') },
  // 海外出生、夜里十一点后生的：本命宿只看填的那一天（家里填了时刻、出生地也不换），看的是明年的一天
  { name: '结果-宿曜-海外出生看明年', hash: H, ls: { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, sex: '男', nanName: '甲先生', birth: '1985-02-19', time: '23:30', tz: 'America/New_York' }] } }, run: go(undefined, undefined, '2027-01-05') },
];
