// 端到端：推算「大门与水路方位」（2026-12-15 选风水）。二十四个朝向 × 不选来龙／选来龙各算一遍（另有一遍选兼向），
// 结果里要有黄泉、辅星卦八行、八煞、五鬼运财四段；不露代码残留（$、undefined、NaN、null、[object、{}）；390 宽不横向溢出。
// 用法：node e2e/menshui.cjs http://127.0.0.1:5180（会员模式开发服务器）；有问题退出码 1。需要 Playwright。
const { chromium } = require('playwright');
const [BASE = 'http://127.0.0.1:5180'] = process.argv.slice(2);
const U = BASE.replace(/\/$/, '') + '/#/tuisuan/menshui';
const SH = [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'];
const LEAK = /(?<!US)\$|undefined|NaN|null|\[object|[{}]/;
(async () => {
  const bad = [];
  let n = 0;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 900 }, locale: 'zh-CN' })).newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(U);
  const shan = page.getByLabel('房子大门朝向');
  await shan.waitFor();
  for (const s of SH) for (const long of ['', SH[(SH.indexOf(s) + 5) % 24]]) {
    await shan.selectOption(s);
    if (long === '') await page.getByLabel('兼向（可空）').selectOption({ index: 1 });
    await page.getByLabel('来龙（可空）').selectOption(long);
    await page.getByRole('button', { name: '看方位' }).click();
    const box = page.locator('.dj-result');
    await box.getByText('各方来水吉凶').waitFor();
    const t = await box.innerText();
    const rows = await box.locator('tbody tr').count();
    const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    n += 1;
    const tag = `坐${s}${long ? ` 来龙${long}` : ''}`;
    if (!t.includes(`坐${s}山、向`)) bad.push(`${tag}：结果不是这个朝向`);
    for (const h of ['开门、放水要避开的方位', '各方来水吉凶', '八煞方', '五鬼运财']) if (!t.includes(h)) bad.push(`${tag}：缺「${h}」`);
    if (long === '' && !t.includes('兼向')) bad.push(`${tag}：选了兼向却没有兼向一段`);
    if (rows !== 8) bad.push(`${tag}：辅星卦 ${rows} 行`);
    if (LEAK.test(t)) bad.push(`${tag}：露出「${t.match(LEAK)[0]}」`);
    if (over) bad.push(`${tag}：390 宽横向溢出`);
  }
  await browser.close();
  for (const e of errs) bad.push(`脚本错误：${e}`);
  for (const b of bad) console.log('✗', b);
  console.log(bad.length ? `共 ${bad.length} 处（${n} 次）` : `ok（${n} 次，0 处）`);
  process.exit(bad.length ? 1 : 0);
})();
