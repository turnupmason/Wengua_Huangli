const { SEED } = require('../screens.cjs');
const Z = '#/tuisuan/zuoxiang';
const go = (page) => page.getByRole('button', { name: '看结果', exact: true }).click();
const face = (page, d) => page.getByRole('group', { name: '大门朝向' }).getByRole('button', { name: d, exact: true }).click();
const fill = async (page, ev, day, time) => {
  await page.getByLabel('要办的事').selectOption(ev);
  if (day) await page.getByLabel('日期（公历）').fill(day);
  if (time) await page.getByLabel('时刻（选填）').fill(time);
};
module.exports = [
  { name: '结果-房子朝向配日子', hash: Z, ls: SEED.TWO, run: async (page) => { await page.getByLabel('要办的事').selectOption({ index: 1 }); await go(page); } },
  // 吉日、填了时刻：好时辰之外「某时也很好」、当天冲家里人的提醒都在明面上
  { name: '结果-房子朝向配日子-吉日带时刻', hash: Z, ls: SEED.TWO, run: async (page) => { await fill(page, 'banjia', '2027-01-15', '09:30'); await go(page); } },
  // 岁破、三煞的年份动土：大凶，换一天
  { name: '结果-房子朝向配日子-凶日', hash: Z, ls: SEED.TWO, run: async (page) => { await fill(page, 'dongtu', '2026-12-28'); await go(page); } },
  // 什么资料都没存：只选朝向
  { name: '结果-房子朝向配日子-没填生日', hash: Z, ls: {}, run: async (page) => { await face(page, '东北'); await fill(page, 'anmen', '2027-03-06'); await go(page); } },
  // 室内装修不看朝向，朝向可以不选
  { name: '结果-房子朝向配日子-装修不选朝向', hash: Z, ls: {}, run: async (page) => { await fill(page, 'zhuangxiu', '2027-03-06'); await go(page); } },
];
