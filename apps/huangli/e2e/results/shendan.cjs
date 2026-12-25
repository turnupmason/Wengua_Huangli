/** 结果页走查：神诞与斋日。这一天（神诞、连着几天、小月月底、闰月）、农历月、找神佛（找到、那年没有三十、找不到）；折叠全展开再量。 */
const openAll = (page) => page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; }));
const go = (mode, date, name) => async (page, { settle }) => {
  if (mode) await page.getByRole('button', { name: mode }).first().click(); // 选中的那颗前面带「✓」，不能按整名找
  if (date) await page.getByLabel(/^日期（公历）/).first().fill(date);
  if (name !== undefined) await page.locator('.dj-tool input[type=search]').fill(name);
  await page.getByRole('button', { name: '查一查', exact: true }).click(); await settle(page); await openAll(page);
};
const H = '#/tuisuan/shendan';
module.exports = [
  { name: '结果-神诞-这一天-观音诞', hash: H, run: go('这一天', '2027-03-26') },
  { name: '结果-神诞-这一天-文昌诞', hash: H, run: go('这一天', '2027-03-10') },
  { name: '结果-神诞-这一天-观音成道日', hash: H, run: go('这一天', '2027-07-22') },
  { name: '结果-神诞-这一天-正月初八连着几天', hash: H, run: go('这一天', '2027-02-13') },
  { name: '结果-神诞-这一天-小月月底', hash: H, run: go('这一天', '2026-09-10') },
  { name: '结果-神诞-这一天-闰月', hash: H, run: go('这一天', '2028-06-30') },
  { name: '结果-神诞-这一天-什么都没有', hash: H, run: go('这一天', '2027-02-10') },
  { name: '结果-神诞-农历月-七月小', hash: H, run: go('农历月', '2026-08-20') },
  { name: '结果-神诞-找神佛-关公', hash: H, run: go('找神佛', undefined, '关公') },
  { name: '结果-神诞-找神佛-地藏那年没有三十', hash: H, run: go('找神佛', '2026-06-01', '地藏') },
  { name: '结果-神诞-找神佛-真人九个日子', hash: H, run: go('找神佛', '2026-06-01', '真人') },
  { name: '结果-神诞-找神佛-财神', hash: H, run: async (page, { settle }) => { await page.getByRole('button', { name: '财神', exact: true }).click(); await settle(page); await openAll(page); } },
  { name: '结果-神诞-找神佛-提醒页上的叫法', hash: H, run: go('找神佛', undefined, '文昌帝君') },
  { name: '结果-神诞-找神佛-书里没有', hash: H, run: go('找神佛', undefined, '三山国王') },
];
