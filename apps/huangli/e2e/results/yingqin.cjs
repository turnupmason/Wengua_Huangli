/** 迎亲方位：选新娘属相和婚期，点「看方位」。太白在八方、在中央、在天（初九、初十）各一种；闰月；1901、2099 两头。 */
const { SEED } = require('../screens.cjs');
const go = (zhi, date) => async (page) => { await page.getByLabel('新娘属相').selectOption(zhi); await page.getByLabel('婚期（公历）').fill(date); await page.getByRole('button', { name: '看方位' }).click(); };
const hash = '#/tuisuan/yingqin';
module.exports = [
  { name: '结果-迎亲-我家带入', hash, ls: SEED.TWO, run: async (page) => { await page.getByLabel('婚期（公历）').fill('2027-05-20'); await page.getByRole('button', { name: '看方位' }).click(); } },
  { name: '结果-迎亲-属虎春天', hash, run: go('寅', '2027-03-06') },
  { name: '结果-迎亲-太白在天', hash, run: go('午', '2027-01-17') },
  { name: '结果-迎亲-太白中央', hash, run: go('酉', '2027-01-16') },
  { name: '结果-迎亲-闰月', hash, run: go('子', '2028-07-01') },
  { name: '结果-迎亲-2099年', hash, run: go('亥', '2099-12-31') },
];
