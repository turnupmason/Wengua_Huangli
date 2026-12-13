// q1011：开发服务器建房安葬日课，逐山（四维两兼向）看坐山资料页，查「#」「存疑」「校正」与空格子
// 用法：node B050-q1011-shanpage-check.cjs <开发服务器地址，如 http://127.0.0.1:5731> <装了 playwright-core 的目录>；用本机 Edge（channel msedge），开发服务器须 HUANGLI_DEV_ENTITLEMENT=member
const { chromium } = require(process.argv[3] + '/node_modules/playwright-core');
const base = process.argv[2];
const field = (page, label) => page.locator('.pro-form label', { hasText: label }).locator('select, input:not([type=checkbox])').first();
const BAD = /#|存疑|校正|\\n|首遍|第二遍|PDF|KX/;
(async () => {
  const b = await chromium.launch({ channel: 'msedge' }); const page = await (await b.newContext({ viewport: { width: 1200, height: 900 }, timezoneId: 'Asia/Shanghai' })).newPage();
  await page.goto(base + '/#/pro');
  await page.click('text=新建建房安葬日课');
  await page.check('label:has-text("竖造（起房、上梁）") input');
  await field(page, '从哪个月起').fill('2026-12');
  await field(page, '看几个月').selectOption('1');
  const probs = []; let seen = 0;
  for (const shan of [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥']) {
    await field(page, '房子坐山').selectOption(shan);
    const jsel = page.locator('select[aria-label$="：兼向"]').first();
    const jians = (await jsel.count()) ? (await jsel.locator('option').allTextContents()).filter((t) => t.startsWith('兼')) : [''];
    for (const j of jians) {
      if (j) await jsel.selectOption({ label: j });
      const panel = page.locator('.pro-shanpanel').first();
      await page.waitForFunction((s) => { const h = document.querySelector('.pro-shanpanel h3'); return h && h.textContent.includes(s) && document.querySelectorAll('.pro-shanpanel li').length > 10; }, shan, { timeout: 20000 });
      const text = await panel.textContent();
      const lis = await panel.locator('ul li').evaluateAll((ls) => ls.map((l) => [l.querySelector('b')?.textContent ?? '', l.textContent.replace(l.querySelector('b')?.textContent ?? '', '').trim()]));
      const m = text.match(BAD); if (m) probs.push(`${shan}${j} 含「${m[0]}」：…${text.slice(Math.max(0, m.index - 30), m.index + 30)}…`);
      for (const [n, v] of lis) if (!v) probs.push(`${shan}${j} 空格子 ${n}`);
      if (!text.includes('《剋择讲义》')) probs.push(`${shan}${j} 没有剋择讲义资料`);
      seen++;
    }
  }
  console.log(`看了 ${seen} 个坐山（含四维兼向）资料页；问题 ${probs.length}`); probs.forEach((p) => console.log('  ', p));
  await b.close(); process.exit(probs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
