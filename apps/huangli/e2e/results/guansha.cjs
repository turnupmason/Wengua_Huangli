/** 小儿关煞：填孩子的出生日期（时刻选填），点「查关煞」。带时刻、不带时刻、子时、立春当天、大人的生日、今天出生。 */
const go = (date, time) => async (page) => { await page.getByLabel('出生日期', { exact: true }).fill(date); if (time) await page.getByLabel('出生时刻（选填）').fill(time); await page.getByRole('button', { name: '查关煞' }).click(); };
const hash = '#/tuisuan/guansha';
const KID = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1994-06-15', nvBirth: '1996-03-03', kids: [{ name: '乐乐', birth: '2025-08-08', time: '10:20', sex: '男' }] }] } };
module.exports = [
  { name: '结果-关煞-我家孩子', hash, ls: KID, run: async (page) => { await page.getByRole('button', { name: '查关煞' }).click(); } },
  { name: '结果-关煞-带时刻', hash, run: go('2024-03-15', '14:30') },
  { name: '结果-关煞-没填时刻', hash, run: go('2025-11-02') },
  { name: '结果-关煞-夜里子时', hash, run: go('2026-06-01', '23:30') },
  { name: '结果-关煞-立春当天', hash, run: go('2026-02-04', '03:00') },
  { name: '结果-关煞-大人的生日', hash, run: go('1988-10-01', '06:10') },
  { name: '结果-关煞-今天出生', hash, run: go('2026-12-24', '09:00') },
  // 没满月的：浴盆关照算，写明「满月以后就不忌」（D-0047）
  { name: '结果-关煞-没满月', hash, run: go('2026-12-10', '02:00') },
  // 过了周岁的：百日关书里只忌百日（或说周岁），不计入，另列一行（D-0047）
  { name: '结果-关煞-过了周岁', hash, run: go('2025-07-10', '06:00') },
  { name: '结果-关煞-百日到周岁', hash, run: go('2026-07-10', '06:00') },
  { name: '结果-关煞-一个都没对上', hash, run: go('2026-11-03', '10:30') },
];
