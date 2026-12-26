// 二十项共用的壳：挑八项各点到出结果，看结论卡、「可以这样用」、分享、折叠、出处是不是同一套；再看分享图预览、复制文字、没填就点的报错。
// 各项自己的走查在各自的文件里；这里用同一种笨办法填表（下拉选第二项、日期填 2015-05-01），只为看壳。
const { SEED } = require('../screens.cjs');
const fill = async (page) => {
  const f = page.locator('form.pro-form'); await f.locator('button[type=submit]').first().waitFor({ timeout: 8000 });
  for (const sel of await f.locator('select:visible:enabled').all()) if ((await sel.inputValue()) === '' && (await sel.locator('option').count()) > 1) await sel.selectOption({ index: 1 });
  for (const inp of await f.locator(':is(input[type=text], input:not([type]), textarea):visible:not([inputmode=numeric]):not([inputmode=decimal])').all()) {
    if ((await inp.isDisabled()) || (await inp.inputValue())) continue;
    const ph = (await inp.getAttribute('placeholder')) || ''; if (/9:30/.test(ph)) continue;
    await inp.fill(/2027年3月5日/.test(ph) ? '2015-05-01' : '张'); await inp.blur();
  }
  for (const inp of await f.locator('input[type=date]:visible:enabled').all()) if (!(await inp.inputValue())) await inp.fill('2015-05-01');
  await f.locator('button[type=submit]').first().click();
};
const tool = (id, label) => ({ name: `结果-共用壳-${label}`, hash: `#/tuisuan/${id}`, ls: SEED.TWO, run: fill });
module.exports = [
  tool('hehun', '八字合婚'), tool('riqi', '古书论日'), tool('benming', '本命与流年'), tool('chuxing', '出行看日子'),
  tool('wenchang', '文昌位与考试'), tool('nianjing', '古书论年'), tool('menshui', '大门与水路'), tool('suyao', '宿曜本命宿'),
  { name: '结果-共用壳-分享图预览', hash: '#/tuisuan/xiaoliuren', run: async (page, { settle }) => { await page.getByRole('button', { name: '起一课' }).click(); await settle(page); await page.getByRole('button', { name: '分享图片' }).click(); } },
  { name: '结果-共用壳-复制文字', hash: '#/tuisuan/zhanyan', run: async (page, { settle }) => { await page.getByLabel('遇到的事').selectOption('眼跳'); await page.getByRole('button', { name: '看看' }).click(); await settle(page); await page.getByRole('button', { name: '复制文字' }).click(); } },
  { name: '结果-共用壳-没填就点', hash: '#/tuisuan/zhanyan', run: async (page) => { await page.getByRole('button', { name: '看看' }).click(); } },
  // 日期框里打了认不出的字：框里回到原来的，框下说改回了哪天
  { name: '结果-共用壳-日期打错', hash: '#/tuisuan/zuoqi', run: async (page, { settle }) => { const box = page.locator('form.pro-form input[placeholder*="2027年3月5日"], form.pro-form input[type=date]').first(); await box.fill('2015-05-01'); await box.blur(); await page.getByRole('button', { name: '排日期' }).click(); await settle(page); await page.locator('.dj-sum button').click() /* 出了结果表单收成一行，点「改」才露出来 */; await box.fill('0002-01-01'); await box.blur(); await settle(page); await page.getByRole('button', { name: '排日期' }).click(); await settle(page); /* 头一下被拦住、回到那一格：框下说改回了哪天，旧结果（就是按那天算的）还在 */ if (!/已改回2015年5月1日/.test(await page.locator('.zh-in-bad').first().innerText())) throw new Error('框下没说改回了哪天'); if (!(await page.locator('.dj-tool .dj-result .dj-share').first().isVisible())) throw new Error('旧结果没了'); } },
  // 不是今年的日子起的课：分享图上那句带公历年月日
  { name: '结果-共用壳-跨年分享图预览', hash: '#/tuisuan/xiaoliuren', run: async (page, { settle }) => { const box = page.locator('form.pro-form input[placeholder*="2027年3月5日"], form.pro-form input[type=date]').first(); await box.fill('2027-01-05'); await box.blur(); await page.getByRole('button', { name: '起一课' }).click(); await settle(page); await page.getByRole('button', { name: '分享图片' }).click(); } },
  { name: '结果-共用壳-展开怎么用', hash: '#/tuisuan/xiaoliuren', run: async (page) => { await page.locator('.dj-tintro-more > summary').click(); } },
  { name: '结果-共用壳-推算首页点进再回来', hash: '#/tuisuan', ls: SEED.TWO, run: async (page, { settle }) => { await page.getByRole('link', { name: /文昌位与考试/ }).click(); await settle(page); await page.getByRole('link', { name: '‹ 回推算，看别的' }).click(); } },
];
