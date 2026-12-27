/** 做七排期：填过世的日子，点「排日期」。刚过世、头七已过、全都过了、闰月过世、三十过世；日期是一天天手数的（过世当天算第一天）。 */
const txt = (page) => page.evaluate(() => (document.querySelector('.dj-tool')?.textContent ?? '').replace(/[\s\u200b\u2060\ufeff]/g, ''));
const must = async (page, settle, ...want) => { await settle(page); const t = await txt(page); const miss = want.filter((w) => !t.includes(w.replace(/\s/g, ''))); if (miss.length) throw new Error('结果里没有：' + miss.join('｜')); };
const go = (d, who, ...want) => async (page, { settle }) => { await page.getByLabel('哪天过世', { exact: true }).fill(d); if (who) await page.getByLabel('称呼（选填）').fill(who); await page.getByRole('button', { name: '排日期' }).click(); await settle(page); await page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; })); await must(page, settle, ...want); };
module.exports = [
  // 冬月十四过世：头七第 7 天 12-28，二七 1-4 是冬月廿七（撞七），七七第 49 天 2-8，百日第 100 天 3-31
  { name: '结果-做七排期-刚过世', hash: '#/tuisuan/zuoqi', run: go('2026-12-22', '奶奶', '头七：12月28日 周一，七七：2027年2月8日 周一', '2027年1月4日 周一', '2027年3月31日', '2027年12月11日', '2029年12月18日', '这次二七（冬月廿七）是这样的日子', '过世当天算第一天，头七是第七天', '夜里十一点以后过世的，有的地方算第二天', '这是民间的说法，书上没有，各地讲究还相反，照家里长辈的做法') },
  { name: '结果-做七排期-头七已过', hash: '#/tuisuan/zuoqi', run: go('2026-12-01', '', '下一次是四七：12月28日 周一', '2027年1月18日', '2027年3月10日') },
  { name: '结果-做七排期-都过了', hash: '#/tuisuan/zuoqi', run: go('2020-03-05', '外公', '2020年3月11日', '2020年4月22日', '2020年6月12日', '下一个忌日：2027年3月', '头七到三周年都已过', '，已过') },
  // 闰六月十七过世：周年、三周年按平六月十七
  { name: '结果-做七排期-闰月过世', hash: '#/tuisuan/zuoqi', run: go('2025-08-10', '', '农历闰六月十七', '2025年11月17日', '2026年7月30日', '下一个忌日：2027年7月20日', '2028年8月7日', '农历六月十七') },
  // 九月三十过世：2027、2029 年的九月都只有 29 天，取月底
  { name: '结果-做七排期-三十过世', hash: '#/tuisuan/zuoqi', run: go('2026-11-08', '太外婆太外公', '农历九月三十', '2027年2月15日', '2027年10月28日', '2029年11月5日', '只有 29 天，取月底') },
];
