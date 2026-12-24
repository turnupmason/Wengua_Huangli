const { SEED } = require('../screens.cjs');
const D = '#/tuisuan/donggong';
const go = (page) => page.getByRole('button', { name: '看年月', exact: true }).click();
const jia = (x) => ({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', ...x }] } });
module.exports = [
  // 坐北朝南：今年逢岁破、三煞，整年不宜
  { name: '结果-哪年哪月动工', hash: D, ls: SEED.TWO, run: go },
  // 坐东朝西：有「好」「平」月
  { name: '结果-哪年哪月动工-有好月', hash: D, ls: jia({ birth: '1975-08-08', nvBirth: '1978-01-20', shan: '卯' }), run: go },
  // 没填生日、只选朝向
  { name: '结果-哪年哪月动工-没填生日', hash: D, ls: {}, run: async (page) => { await page.getByRole('group', { name: '大门朝向' }).getByRole('button', { name: '东北', exact: true }).click(); await go(page); } },
  // 四个角的朝向（坐乾）门偏一点
  { name: '结果-哪年哪月动工-兼向', hash: D, ls: jia({ birth: '1988-02-03', single: true, shan: '乾' }), run: async (page) => { await page.getByRole('combobox', { name: /^门有没有偏一点/ }).selectOption({ index: 1 }); await go(page); } },
  // 一月、还没到立春：从上一年看起，眼下这个月在表里
  { name: '结果-哪年哪月动工-立春前', hash: D, ls: SEED.TWO, at: '2027-01-10T10:05', run: go },
];
