// 第十轮（p01-4、p02-2 等）：手机选日子的月历占满卡片；章和 ✕ 不压农历、节日。
// 用法：node e2e/pick-cell-fit.cjs <会员开发服务器> [截图目录]
const { webkit } = require('playwright');
const [BASE, OUT] = process.argv.slice(2);
(async () => {
  const browser = await webkit.launch();
  const bad = [];
  for (const [w, fs] of [[320, ''], [393, ''], [402, ''], [440, ''], [402, '超大']]) {
    const page = await (await browser.newContext({ viewport: { width: w, height: 700 }, isMobile: true, hasTouch: true, locale: 'zh-CN' })).newPage();
    if (fs) await page.addInitScript((v) => localStorage.setItem('huangli.fs', v), fs);
    for (const hash of ['#/pick', '#/pick?e=banjia&m=2027-01', '#/pick?e=chuxing&m=2027-02']) {
      await page.goto(`${BASE}/${hash}`);
      await page.waitForSelector(hash.includes('e=') ? '.alm-grid.is-marking:not(.is-loading) :is(.seal, .seal-x)' : '.alm-grid:not(.is-loading)', { state: 'attached', timeout: 30000 });
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => {
        const grid = document.querySelector('.alm-grid').getBoundingClientRect(), cal = document.querySelector('.alm-cal').getBoundingClientRect();
        const over = [...document.querySelectorAll('.alm-grid .alm-cell:not(.is-out)')].filter((c) => {
          const s = c.querySelector('small'), m = [...c.querySelectorAll('.seal, .seal-x')].find((x) => getComputedStyle(x).display !== 'none');
          return s && m && m.getBoundingClientRect().top < s.getBoundingClientRect().bottom - 1; // 章斜 3°，留 1px
        }).map((c) => c.dataset.date);
        return { gap: Math.round(cal.width - grid.width), over };
      });
      if (r.gap > 60 || r.over.length) bad.push(`${w}${fs && ' 字号' + fs} ${hash}：空 ${r.gap}px；压字 ${r.over.join('、')}`);
      if (OUT) { await page.locator('.alm-grid').first().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${OUT}/cell-${w}${fs}-${hash.replace(/\W/g, '')}.png`, fullPage: false }); }
    }
    await page.context().close();
  }
  await browser.close();
  console.log(bad.length ? bad.join('\n') : 'ok（月历占满，章不压字）');
  process.exit(bad.length ? 1 : 0);
})();
