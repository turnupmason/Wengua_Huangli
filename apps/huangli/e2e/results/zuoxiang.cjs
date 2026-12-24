/** 房子朝向配日子：选一件事，点「测算」。照着这个样子给别的功能写。 */
const { SEED } = require('../screens.cjs');
module.exports = [
  { name: '结果-房子朝向配日子', hash: '#/tuisuan/zuoxiang', ls: SEED.TWO, run: async (page) => { await page.getByLabel('要办的事').selectOption({ index: 1 }); await page.getByRole('button', { name: '测算' }).click(); } },
];
