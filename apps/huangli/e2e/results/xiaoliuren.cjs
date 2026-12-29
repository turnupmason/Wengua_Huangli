// 小六壬的结果页：六宫各一课（同一天换时辰），写了问题的、问病的、闰月、朋友发来的。
const X = '#/tuisuan/xiaoliuren';
const ask = (q) => async (page) => { if (q) await page.getByLabel('想问什么（选填）').fill(q); await page.getByRole('button', { name: '起一课' }).click(); };
// 2026-12-24 是冬月十六：辰时空亡、巳时大安、午时留连、未时速喜、申时赤口、酉时小吉
module.exports = [
  { name: '结果-小六壬-大安-写了问题', hash: X, at: '2026-12-24T10:05', run: ask('面试能不能过') },
  { name: '结果-小六壬-留连-等人', hash: X, at: '2026-12-24T12:05', run: ask('他什么时候回来') },
  { name: '结果-小六壬-速喜-不写问题', hash: X, at: '2026-12-24T14:05', run: ask('') },
  { name: '结果-小六壬-赤口-找东西', hash: X, at: '2026-12-24T16:05', run: ask('钥匙丢在哪了') },
  { name: '结果-小六壬-小吉-求财', hash: X, at: '2026-12-24T18:05', run: ask('这笔生意能不能成') },
  { name: '结果-小六壬-空亡', hash: X, at: '2026-12-24T08:05', run: ask('这件事办不办') },
  { name: '结果-小六壬-问病', hash: X, at: '2026-12-24T10:05', run: ask('我妈的病能不能好') },
  { name: '结果-小六壬-闰月', hash: X, at: '2025-08-01T12:00', run: ask('闰月起的课') },
  { name: '结果-小六壬-朋友发来的', hash: `${X}?from=1&d=2026-12-24&t=10:05`, run: async () => {} },
];
