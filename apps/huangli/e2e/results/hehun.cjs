/** 八字合婚：我家带入的已婚夫妻、手填准备结婚、恋爱中、生肖相冲、同一天生、立春当天、夜里 23 点后、1930 年代。 */
const { SEED } = require('../screens.cjs');
// 婚期要一年一年取「选日子 › 婚嫁」的等级：等「正在核对」那两句都没了再量，不然量到的是半截
const done = async (page) => { for (let i = 0; i < 60; i++) { await page.clock.runFor(400); await page.waitForTimeout(150); if (await page.evaluate(() => !!document.querySelector('.dj-result') && !/正在核对婚期|正在一天天核对|正在查/.test(document.body.innerText))) return; } };
const fill = async (page, md, fd, { mt, ft, stage } = {}) => {
  await page.getByLabel('男方出生日期', { exact: true }).fill(md); await page.getByLabel('女方出生日期', { exact: true }).fill(fd);
  if (mt) await page.getByLabel('男方出生时刻（选填）').fill(mt); if (ft) await page.getByLabel('女方出生时刻（选填）').fill(ft);
  if (stage) await page.getByRole('button', { name: stage, exact: true }).click();
  await page.getByRole('button', { name: '看结果', exact: true }).click(); await done(page);
};
const hash = '#/tuisuan/hehun';
module.exports = [
  { name: '结果-合婚-我家已婚', hash, ls: SEED.TWO, run: async (page) => { await page.getByRole('button', { name: '看结果', exact: true }).click(); await done(page); } },
  { name: '结果-合婚-准备结婚', hash, run: (page) => fill(page, '1995-08-20', '1997-11-02', { stage: '准备结婚' }) },
  { name: '结果-合婚-恋爱中带时刻', hash, run: (page) => fill(page, '1998-05-06', '1999-09-12', { mt: '08:30', ft: '23:40', stage: '恋爱中' }) },
  { name: '结果-合婚-生肖相冲', hash, run: (page) => fill(page, '1990-07-01', '1996-10-10', { stage: '准备结婚' }) },
  { name: '结果-合婚-同一天生', hash, run: (page) => fill(page, '1996-03-03', '1996-03-03') },
  { name: '结果-合婚-立春当天', hash, run: (page) => fill(page, '1995-02-04', '1996-02-04', { stage: '准备结婚' }) },
  { name: '结果-合婚-1930年代', hash, run: (page) => fill(page, '1933-01-20', '1936-12-30', { stage: '已经结婚' }) },
];
