// 检查字形的实际边界。只查 scrollWidth 会漏掉相邻日期粘连和「休」盖住数字。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const width of [320, 375, 390, 430]) {
        const p = await b.newPage({ viewport: { width, height: 740 }, isMobile: true, hasTouch: true,
          reducedMotion: 'reduce', timezoneId: 'Asia/Shanghai', locale: 'zh-TW', serviceWorkers: 'block' });
        await p.addInitScript(() => localStorage.setItem('huangli.fs', '超大'));
        await p.goto(base + '#/pick?e=jiaqu&m=2027-01&d=2027-01-15');
        await p.locator('.alm-side .leaf-day').first().waitFor();
        await p.locator('.alm-cell .alm-hol').first().waitFor();
        const result = await p.evaluate(async () => {
          await document.fonts.ready;
          const days = Array.from(document.querySelectorAll('.alm-grid:not(.as-list) .alm-cell'));
          let gap = Infinity, clearance = Infinity, previous;
          for (const cell of days) {
            const r = document.createRange();
            r.selectNodeContents(cell.querySelector('b').firstChild);
            const ink = r.getBoundingClientRect();
            if (previous && Math.abs(previous.top - ink.top) < 3) gap = Math.min(gap, ink.left - previous.right);
            previous = ink;
            const tag = cell.querySelector('.alm-hol');
            if (tag) {
              const marker = tag.getBoundingClientRect();
              const frame = cell.getBoundingClientRect();
              if (!marker.width || marker.left < frame.left || marker.right > frame.right) throw Error('假日标记超出日期格');
              clearance = Math.min(clearance, ink.top - marker.bottom);
            }
          }
          const labels = Array.from(document.querySelector('.alm-side .leaf-top').children);
          const wrapped = labels.some(e => e.clientHeight > 1.9 * parseFloat(getComputedStyle(e).fontSize));
          return { gap, clearance, count: days.length, wrapped, width: document.documentElement.scrollWidth };
        });
        console.log(engine.name(), width, result);
        assert(result.count >= 28 && result.gap >= 4 && result.clearance >= -2 /* 量的是行框，数字上面还空着几像素 */ && !result.wrapped);
        assert.equal(result.width, width);
        await p.close();
      }
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
