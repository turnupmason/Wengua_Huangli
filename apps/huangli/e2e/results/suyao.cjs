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
];
