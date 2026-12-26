/** 结果页走查：文昌位与考试。考生自己、填了考试日子、家里的孩子、还没出生的、文昌日冲属相的；折叠全展开再量。 */
const KIDS = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-05-01', nvBirth: '1991-08-20', kids: [{ name: '小明', birth: '2015-09-10', sex: '男' }, { name: '小红', birth: '2011-06-01', sex: '女' }] }] } };
const openAll = (page) => page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; }));
const done = async (page, settle) => { await page.getByRole('button', { name: '看文昌', exact: true }).click(); await settle(page); await openAll(page); };
const go = (birth, exam) => async (page, { settle }) => {
  if (birth) await page.getByLabel('学生生日', { exact: true }).fill(birth);
  if (exam) await page.getByLabel(/^考试日子/).fill(exam);
  await done(page, settle);
};
const H = '#/tuisuan/wenchang';
module.exports = [
  { name: '结果-文昌-考生自己挑日子', hash: H, run: go('1996-06-15') },
  { name: '结果-文昌-考试那天正是文昌日', hash: H, run: go('1996-06-15', '2027-01-05') },
  { name: '结果-文昌-考试那天另一说也算', hash: H, run: go('2004-06-01', '2027-01-15') },
  { name: '结果-文昌-考试那天不是', hash: H, run: go('1996-06-15', '2027-06-08') },
  { name: '结果-文昌-家里的孩子', hash: H, ls: KIDS, run: async (page, { settle }) => { await page.getByRole('button', { name: '小红', exact: true }).click(); await done(page, settle); } },
  { name: '结果-文昌-文昌日冲属相', hash: H, run: go('1986-06-01') },
  { name: '结果-文昌-还没出生', hash: H, run: go('2027-05-01') },
  // 海外出生的大人：纽约 1984-02-04 10:30 是北京 23:30，立春 23:18 已过，按甲子年排（文昌在巳）
  { name: '结果-文昌-海外出生的大人', hash: H, ls: { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, sex: '男', nanName: '甲先生', birth: '1984-02-04', time: '10:30', tz: 'America/New_York' }] } }, run: go() },
  { name: '结果-文昌-考试早于生日', hash: H, run: go('2010-06-01', '2009-01-01') },
];
