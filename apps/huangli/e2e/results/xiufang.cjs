const { SEED } = require('../screens.cjs');
const X = '#/tuisuan/xiufang';
const go = (page) => page.getByRole('button', { name: '看方位', exact: true }).click();
const box = (page, re) => page.getByRole('combobox', { name: re });
const fang = (page, d) => page.getByRole('group', { name: '要动工的方位' }).getByRole('button', { name: d, exact: true }).click();
const more = (page, t) => page.locator('details > summary', { hasText: t }).first().click();
module.exports = [
  // 这个月、北边一整方（左中右三段不一样）
  { name: '结果-修房动土方位', hash: X, ls: SEED.TWO, run: async (page) => { await fang(page, '北'); await go(page); } },
  // 全年、单看一格吉方
  { name: '结果-修房动土方位-全年吉方', hash: X, ls: {}, run: async (page) => { await box(page, /^哪个月/).selectOption(''); await more(page, '更细：24 个方向'); await box(page, /^要动工的方位/).selectOption('辰'); await go(page); } },
  // 屋后动工：另看坐山
  { name: '结果-修房动土方位-屋后', hash: X, ls: SEED.TWO, run: async (page) => { await fang(page, '北'); await more(page, '再细一点'); await box(page, /^动工的地方在房子前半边/).selectOption('后'); await go(page); } },
  // 房子正中
  { name: '结果-修房动土方位-正中', hash: X, ls: SEED.TWO, run: async (page) => { await fang(page, '就在房子正中'); await go(page); } },
  // 明年腊月（跨到后年一月）
  { name: '结果-修房动土方位-跨年腊月', hash: X, ls: SEED.TWO, run: async (page) => { await page.getByLabel('哪一年', { exact: true }).fill('2027'); await box(page, /^哪个月/).selectOption('12'); await fang(page, '东'); await go(page); } },
];
