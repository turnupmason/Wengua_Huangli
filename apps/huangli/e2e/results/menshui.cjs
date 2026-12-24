const { SEED } = require('../screens.cjs');
const M = '#/tuisuan/menshui';
const go = (page) => page.getByRole('button', { name: '看方位', exact: true }).click();
const box = (page, re) => page.getByRole('combobox', { name: re });
const jia = (x) => ({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', ...x }] } });
module.exports = [
  { name: '结果-大门与水路方位', hash: M, ls: SEED.TWO, run: go },
  // 门偏一点、选了屋后山势：五鬼运财合这一法
  { name: '结果-大门与水路方位-兼向来龙', hash: M, ls: SEED.TWO, run: async (page) => { await box(page, /^门有没有偏一点/).selectOption({ index: 1 }); await box(page, /^屋后山势/).selectOption('艮'); await go(page); } },
  // 只有一个方向要留意的（坐乙山）
  { name: '结果-大门与水路方位-坐乙山', hash: M, ls: jia({ shan: '乙' }), run: go },
];
