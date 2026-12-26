/** 出行看日子：选出门的日子（时刻、方向选填），点「看出行」。大字的等级要和「选日子」里「出行」同一天的结论一样：先到选日子看这天怎么说，再回来对。 */
const { SEED } = require('../screens.cjs');
const txt = (page, sel) => page.evaluate((s) => (document.querySelector(s)?.textContent ?? '').replace(/[\s\u200b\u2060\ufeff]/g, ''), sel);
const hop = async (page, settle, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await settle(page); };
const go = (d, t, f, ...want) => async (page, { settle }) => {
  await hop(page, settle, `#/pick?e=chuxing&m=${d.slice(0, 7)}&d=${d}`);
  const RE = /对「出行远行」来说：(大凶|凶|平|次吉|上吉)，?([^。]*)。/; let pick = '';
  for (let i = 0; i < 6 && !(RE.test(pick = await txt(page, 'body')) || /这天不算好/.test(pick)); i++) await settle(page);
  await hop(page, settle, '#/tuisuan/chuxing');
  await page.getByLabel('出门日子（公历）').fill(d); if (t) await page.getByLabel('几点出发（选填）').fill(t); if (f) await page.getByLabel('往哪边去（选填）').selectOption(f);
  await page.getByRole('button', { name: '看出行' }).click(); await settle(page);
  await page.evaluate(() => document.querySelectorAll('.dj-result details').forEach((d) => { d.open = true; }));
  await settle(page);
  const head = await txt(page, '.dj-ans-head'), all = await txt(page, '.dj-result');
  const miss = want.filter((w) => !all.includes(w.replace(/\s/g, ''))); if (miss.length) throw new Error('结果里没有：' + miss.join('｜'));
  // 选日子那边：平、吉写「对「出行远行」来说：平，……」，凶写「这天不算好」；等级要一样，「照常走……」那半句也要一样；「但只有几点能用」这里写在「几点出发好」那一行
  const m = RE.exec(pick), tier = /：出行(大凶|凶|平|次吉|上吉)/.exec(head)?.[1], but = /照常走.+$/.exec(m?.[2] ?? '')?.[0];
  if (m && (tier !== m[1] || (but && !head.includes(but)))) throw new Error(`和选日子不一样：这里「${head}」，选日子「${m[1]}，${m[2]}」`);
  if (!m && /这天不算好/.test(pick) && !/凶/.test(tier ?? '')) throw new Error(`和选日子不一样：这里「${head}」，选日子说这天不算好`);
  if (!m && !/这天不算好/.test(pick) && /现在是会员/.test(pick)) throw new Error('选日子没读到这天出行的结论');
};
module.exports = [
  { name: '结果-出行看日子-今天', hash: '#/tuisuan/chuxing', ls: SEED.ME, run: go('2026-12-24') },
  // 冬月十九乙亥日：诸葛出行图中元「天堂」，鹤神在西南，八门开门在正东；巳时往东南各书没有另说
  { name: '结果-出行看日子-填了钟点方向', hash: '#/tuisuan/chuxing', ls: SEED.ME, run: go('2026-12-27', '09:30', '东南', '12月27日：出行凶，能改就改到12月24日（平）', '12月29日（平，逢杨公忌）也可以', '「天堂」', '鹤神、太白这天都不在这一边', '书上说辰时不宜往东南') },
  { name: '结果-出行看日子-平日', hash: '#/tuisuan/chuxing', ls: SEED.ME, run: go('2026-12-29', '', '', '12月29日：出行平，可考虑', '逢杨公忌') },
  // 小寒 22:10 交节，白天没有能用的时辰：和选日子同一句「照常走」，钟点照时辰盘
  { name: '结果-出行看日子-半夜出发', hash: '#/tuisuan/chuxing', ls: SEED.ME, run: go('2027-01-05', '23:30', '正北', '1月5日：出行平，照常走，几点上路都行', '算第二天的子时') },
  { name: '结果-出行看日子-除夕', hash: '#/tuisuan/chuxing', ls: SEED.ME, run: go('2027-02-05') },
  // 已经过去的日子：照说当天的结论，不劝改期、不推日子
  { name: '结果-出行看日子-已过的日子', hash: '#/tuisuan/chuxing', ls: SEED.ME, run: go('2026-12-10', '', '', '这一天已经过了，下面是当天的说法') },
  { name: '结果-出行看日子-2099年底', hash: '#/tuisuan/chuxing', run: go('2099-12-31', '06:00', '正西', '卯时往这边不宜') },
];
