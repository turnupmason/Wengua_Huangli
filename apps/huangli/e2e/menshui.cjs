// 端到端：推算「大门与水路方位」（2026-12-15 选风水）。二十四个朝向 × 不选来龙／选来龙各算一遍（另有一遍选兼向），
// 结果里要有结论（不开门放水、八煞、来水）、平面图、五鬼运财、辅星卦八行（收起的几段展开后读）；选朝向前后表单不跳；不露代码残留（$、undefined、NaN、null、[object、{}）；390 宽不横向溢出。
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
  page.on('console', (msg) => {
    if (msg.type() === 'error' && msg.text().includes('same key')) errs.push(msg.text());
  });
  await page.goto(U);
  await page.locator('.dj-face .alm-jia-fine > summary').click();
  const shan = page.getByLabel('大门朝向（24 个方向）');
  await shan.waitFor();
  // 2026-12-16：兼向一栏一直在（没选朝向时灰掉），选了朝向下面不往下跳
  const longY = async () => (await page.getByLabel(/来龙，选填/).boundingBox()).y;
  const y0 = await longY();
  await shan.selectOption(SH[0]);
  if (Math.abs((await longY()) - y0) > 1) bad.push('选了朝向，下面的「来龙」一栏移动了');
  const again = page.locator('.dj-face, main').getByRole('button', { name: /^改/ }).first(); // 出了结果，表单收成一行
  for (const s of SH) for (const long of ['', SH[(SH.indexOf(s) + 5) % 24]]) {
    if (!(await shan.isVisible())) await again.click();
    await shan.selectOption(s);
    if (long === '') await page.getByLabel(/兼向，选填/).selectOption({ index: 1 });
    await page.getByLabel(/来龙，选填/).selectOption(long);
    await page.getByRole('button', { name: '看方位' }).click();
    const box = page.locator('.dj-result');
    await box.locator('.dj-ans').waitFor();
    await box.evaluate((el) => el.querySelectorAll('details').forEach((d) => (d.open = true)));
    const t = await box.innerText();
    const rows = await box.locator('tbody tr').count();
    const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    n += 1;
    const tag = `坐${s}${long ? ` 来龙${long}` : ''}`;
    if (!t.includes(`坐${s}山`)) bad.push(`${tag}：结果不是这个朝向`);
    for (const h of ['排水口', '怕路和河冲来', '路和河来得好', '整张方位图', '五鬼运财：老书里的招财开门法', '八个方向来水的吉凶', '八煞的几种说法']) if (!t.includes(h)) bad.push(`${tag}：缺「${h}」`);
    for (const k of ['怕路和河冲来', '路和河来得好']) if (!new RegExp(`\n${k}\n[^\n]+`).test(t)) bad.push(`${tag}：「${k}」是空的`);
    if (!(long ? /合这一法：屋后山势|这个朝向不用这个方法：屋后山势/ : /就合这一法/).test(t)) bad.push(`${tag}：五鬼运财没说合不合`);
    if (/配不上|不成。|别的书都没有/.test(t)) bad.push(`${tag}：五鬼运财措辞`);
    if (long === '' && !t.includes('门偏一点')) bad.push(`${tag}：选了兼向却没有兼向一行`);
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
