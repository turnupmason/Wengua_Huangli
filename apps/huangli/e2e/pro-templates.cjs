// 模拟会员开发服。node e2e/pro-templates.cjs http://127.0.0.1:5198 [证据目录]
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { deviceList } = require('./devices.cjs');
const base = process.argv[2] || 'http://127.0.0.1:5198';
const out = process.argv[3];
const templates = {
  入宅: ['banjia', 'anchuang'], 宝宝: ['manyue', 'titai', 'bairi'],
  装修入伙: ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'],
  婚嫁: ['nacai', 'anchuang', 'jiaqu'], 建房安葬: ['anzang'], 开业开店: ['kaiye'],
};
// 盖章处离最近的字几毫米（按字身算，不算行高的空）；缩进 Letter 要乘 0.94，所以要 4.3 以上。家用版没有盖章处
const sealGap = () => Math.min(...[...document.querySelectorAll('.print-sheet')].map((p) => {
  const s = p.querySelector('.ps-seal'); if (!s) return Infinity;
  const z = p.getBoundingClientRect().width / p.offsetWidth, S = s.getBoundingClientRect(), r = document.createRange(), w = document.createTreeWalker(p, 4); let best = Infinity;
  for (let n; (n = w.nextNode());) {
    if (s.contains(n) || n.parentElement.closest('.sr')) continue;
    const cs = getComputedStyle(n.parentElement), f = parseFloat(cs.fontSize) * z, v = /vertical/.test(cs.writingMode);
    for (let i = 0; i < n.data.length; i++) {
      if (!/\S/.test(n.data[i])) continue;
      r.setStart(n, i); r.setEnd(n, i + 1); const c = r.getBoundingClientRect(); if (!c.width) continue;
      const x = (c.left + c.right) / 2, y = (c.top + c.bottom) / 2, [l, R, t, b] = v ? [x - f / 2, x + f / 2, c.top, c.bottom] : [c.left, c.right, y - f / 2, y + f / 2];
      best = Math.min(best, Math.hypot(Math.max(l - S.right, S.left - R, 0), Math.max(t - S.bottom, S.top - b, 0)));
    }
  }
  return best / z / 96 * 25.4;
}));
async function check(page, template, home, engine) {
  const tag = [engine, page.viewportSize().width, template, home ? '家用' : '专业'].join('-');
  const panel = (id) => page.locator('#pro-item-' + id);
  const fits = async () => assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + ' 横向溢出');
  await page.goto(base + '/#/pro' + (home ? '?mode=family' : ''));
  await page.getByText('新建：' + template + '日课').first().click();
  // 第八轮 F26：专业版没先选的，首页就地问一句
  if (!home) await page.getByRole('button', { name: '替客户出单' }).first().click();
  await page.waitForSelector('#pro-office', { state: 'attached' }); // 家用版抬头收在「选填」里
  assert.equal(await page.locator('#pro-office').evaluate((el) => el.required), !home);
  await fits();
  if (!home) {
    await page.locator('#pro-office').fill('某某堂（虚构）');
    await page.locator('#pro-master').fill('某师傅');
    await page.locator('.pro-more').evaluate((d) => { d.open = true; }); // 第十一轮 r30-5：选填的默认收起
    await page.getByPlaceholder('如：某某路某号').fill('示例館址𠮷巷' + 'A'.repeat(82) + '終');
  }
  if (template === '宝宝') {
    assert.equal(await page.locator('.pro-cands').count(), 0);
    assert(await page.locator('.pro-final').isDisabled());
    await page.locator('#pro-baby').fill('2027-02-10');
    assert.match(await page.locator('#pro-info').innerText(), /3月11日.*5月20日/);
  }
  if (template === '婚嫁') await page.locator('#pro-groom').selectOption('辰');
  if (template === '建房安葬') await page.locator('.pro-items').getByLabel('安葬').check();
  if (template === '开业开店') {
    await page.getByText('从签约排起', { exact: true }).click();
    assert.equal(await page.locator('.pro-items input:checked').count(), 5);
    await page.getByText('只办开张', { exact: true }).click();
  }
  for (const id of templates[template]) {
    if (template === '装修入伙') await page.locator('.pro-stages nav button').nth(templates[template].indexOf(id)).click();
    const card = panel(id);
    await card.locator('.pro-count').waitFor();
    const first = card.locator('.pro-cands li').first();
    if (template === '入宅') assert.match(await first.innerText(), /2027年1月23日/);
    await first.getByText('定为此日', { exact: true }).click();
    if (template === '入宅') await card.locator('.pro-hours button').filter({ hasText: id === 'banjia' ? '午时' : '辰时' }).first().click();
  }
  await fits();
  const review = page.locator('#pro-review');
  if (template === '入宅') {
    assert.match(await review.innerText(), /安床（辰时）早于入宅（午时）/);
    assert(await page.locator('.pro-final').isDisabled());
  }
  const sure = page.locator('.pro-sure input');
  await page.locator('.pro-sure input, .pro-final:enabled').first().waitFor(); // 资料取完才有得勾、才定得了稿
  if (await sure.count()) await sure.check();
  await page.locator('.pro-final').click();
  await page.locator('.pro-versions button').first().click();
  await page.waitForSelector('.print-sheet');
  const sheet = page.locator('.print-sheet');
  assert.equal(await sheet.locator('tbody tr:not(.ps-end):not(.ps-tail)').count(), templates[template].length); // 第三十批 7-8：落款行、拆下跟落款走的尾巴行不算一件事
  if (template === '入宅') {
    assert.deepEqual(await sheet.locator('td[data-k="用事"]').allTextContents(), ['安床', '入宅']);
    if (home) assert(!(await sheet.innerText()).includes('原项目顺序')); else assert.match(await sheet.innerText(), /原项目顺序为入宅、安床/);
  }
  assert.equal((await sheet.innerText()).includes('择日师：某师傅'), !home);
  await fits();
  const seal = async (style) => { const d = await page.evaluate(sealGap); assert(home || d < Infinity, tag + style + ' 没有盖章处'); assert(d >= 4.3, `${tag} ${style} 盖章处离字只有 ${d.toFixed(1)} 毫米`); };
  await seal('横排');
  const save = async (style) => {
    if (!out) return;
    const path = out + '/' + tag + '-' + style;
    await page.screenshot({ path: path + '.png', scale: 'css', fullPage: true });
    if (engine === 'chromium') await page.pdf({ path: path + '.pdf', format: 'A4', preferCSSPageSize: true, printBackground: true });
  };
  await save('横排');
  await page.locator('.ps-style input').first().check();
  await page.waitForSelector('.ps-red-body');
  assert.equal(!!(await page.locator('.is-mourn').count()), template === '建房安葬');
  assert(await page.locator('.ps-red-body').evaluateAll((els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1)), tag + ' 竖排裁切');
  await fits();
  await seal('竖排');
  await save('竖排');
  console.log('ok', tag);
}
(async () => {
  if (out) mkdirSync(out, { recursive: true });
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const home of [false, true]) for (const [i, template] of Object.keys(templates).entries()) {
        const devices = deviceList();
        const page = await browser.newPage({ ...devices[i % devices.length].desc, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
        await page.clock.setFixedTime(new Date('2026-12-12T12:30:00+08:00'));
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        try {
          await check(page, template, home, engine.name());
          assert.deepEqual(errors, []);
        } catch (e) {
          if (out) await page.screenshot({ path: out + '/failed.png', scale: 'css' });
          console.error(template, {home, errors}, (await page.locator('body').innerText()).slice(-450));
          throw e;
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
})().catch((e) => { console.error(e); process.exitCode = 1; });
