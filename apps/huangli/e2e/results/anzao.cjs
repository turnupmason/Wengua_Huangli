const { SEED } = require('../screens.cjs');
const A = '#/tuisuan/anzao';
const go = (page) => page.getByRole('button', { name: '看灶位', exact: true }).click();
const jia = (x) => ({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', ...x }] } });
module.exports = [
  { name: '结果-安灶方位', hash: A, ls: SEED.TWO, run: go },
  // 没填女主人：只列两书都忌的日子
  { name: '结果-安灶方位-没填女主人', hash: A, ls: {}, run: async (page) => { await page.getByRole('group', { name: '大门朝向' }).getByRole('button', { name: '东', exact: true }).click(); await go(page); } },
  // 一月、还没到立春：年份默认上一年，灶口照上一年的
  { name: '结果-安灶方位-立春前', hash: A, ls: SEED.TWO, at: '2027-01-10T10:05', run: go },
  // 坐西朝东的房子（金山）：水井不说「宜在西」
  { name: '结果-安灶方位-坐西', hash: A, ls: jia({ birth: '1990-05-05', nvBirth: '1992-08-08', shan: '酉' }), run: go },
];
