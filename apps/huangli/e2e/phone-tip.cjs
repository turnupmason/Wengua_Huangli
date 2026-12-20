// 本地官网构建或开发服务。窄屏简繁体下，「有病照常看医生」末字不能单独成行。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost','127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
base.hash = '/today?d=2027-01-05';
async function check(engine) {
  const b = await engine.launch();
  try {
    for (const locale of ['zh-CN','zh-TW']) {
      for (const [i, size] of ['标准','大','特大','超大'].entries()) {
        const p = await b.newPage({ locale, timezoneId: 'Asia/Taipei', isMobile: true, hasTouch: true, serviceWorkers: 'block' });
        const errors = [];
        p.on('pageerror', e => errors.push(e.message));
        await p.addInitScript(value => localStorage.setItem('huangli.fs', value), size);
        await p.goto(base.href, { waitUntil: 'domcontentloaded' });
        await p.locator('html[data-fs="' + i + '"] .leaf-yi-tip').first().waitFor({ timeout: 12000 });
        for (const width of [320,375,430]) {
          await p.setViewportSize({ width, height: 812 });
          const tip = p.locator('.leaf-yi-tip').filter({ hasText: /有病照常看[医醫]生/ }).first();
          await tip.scrollIntoViewIfNeeded();
          const lines = await tip.evaluate(async el => {
            await document.fonts.ready;
            const rows = new Map();
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
              const text = walker.currentNode;
              for (let j = 0; j < text.length; j++) {
                const r = new Range();
                r.setStart(text, j);
                r.setEnd(text, j + 1);
                const y = Math.round(r.getBoundingClientRect().top);
                rows.set(y, (rows.get(y) || '') + text.data[j]);
              }
            }
            return [...rows.values()];
          });
          const label = [engine.name(), locale, size, width, lines.join('/')].join(' ');
          console.log(label);
          assert.equal(lines.join(''), locale === 'zh-TW' ? '有病照常看醫生' : '有病照常看医生', label);
          assert.ok(lines.at(-1).length > 1, label);
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, label);
        }
        assert.deepEqual(errors, []);
        await p.close();
      }
    }
  } finally { await b.close(); }
}
(async () => { await check(chromium); await check(webkit); })().catch(e => { console.error(e); process.exitCode = 1; });
