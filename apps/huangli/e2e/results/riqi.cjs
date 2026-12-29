/** 古书论日：选一天，点「看结果」。平常日、立春（交节）、闰月、范围两头、定了事的那天；「逐字核对」三例的干支、建除是手推的（2000-01-01 戊午起数）。 */
const { SEED } = require('../screens.cjs');
const txt = (page) => page.evaluate(() => (document.querySelector('.dj-result')?.textContent ?? '').replace(/[\s\u200b\u2060\ufeff]/g, ''));
const must = async (page, settle, ...want) => { await settle(page); const t = await txt(page); const miss = want.filter((w) => !t.includes(w.replace(/\s/g, ''))); if (miss.length) throw new Error('结果里没有：' + miss.join('｜')); };
const openAll = async (page, settle) => { await settle(page); await page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; })); await settle(page); };
const day = (d, deep, ...want) => async (page, { settle }) => { if (d) await page.getByLabel('日期（公历）').fill(d); await page.getByRole('button', { name: '看结果' }).click(); if (deep) await openAll(page, settle); await must(page, settle, ...want); };
module.exports = [
  { name: '结果-古书论日-今天', hash: '#/tuisuan/riqi', ls: SEED.ME, run: day('', false, '12月24日：', '《董公选择日要览》说这天大吉', '大吉', '这天也是一九第 3 天、满月') },
  // 2026-12-24 壬申日、子月成日、冬月十六：董公、诹吉、宿曜逐字对 docs/sources/data 的原始记录
  { name: '结果-古书论日-今天展开逐字核对', hash: '#/tuisuan/riqi', ls: SEED.ME, run: day('', true, '十一月「成」日：大吉', '十一月壬申日', '剑锋金', '月宿：柳宿', '看《四民月令》的原文', '买白犬养之，以供祖祢', '命幼童读《孝经》、《论语》、篇章，入小学') },
  // 2027-02-04 甲寅日，立春当天按新月建：寅月寅日是「建」日
  { name: '结果-古书论日-立春交节', hash: '#/tuisuan/riqi', ls: SEED.ME, run: day('2027-02-04', true, '正月「建」日', '正月甲寅日', '换节气') },
  // 2028-06-30 丙戌日，闰五月初八，午月「定」日
  { name: '结果-古书论日-闰月', hash: '#/tuisuan/riqi', ls: SEED.TWO, run: day('2028-06-30', true, '五月「定」日', '五月丙戌日') },
  { name: '结果-古书论日-1901年', hash: '#/tuisuan/riqi', run: day('1901-01-01', false, '1月1日：') },
  { name: '结果-古书论日-2099年底', hash: '#/tuisuan/riqi', run: day('2099-12-31', false, '12月31日：') },
  { name: '结果-古书论日-定了事的那天', hash: '#/tuisuan/riqi', ls: SEED.FULL, run: day('2027-03-06', false, '3月6日：', '你定的') },
];
