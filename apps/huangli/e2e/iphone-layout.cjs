// 同一页面连续旋转两次，分别量有工具栏和全屏横向空间。
const { webkit } = require('playwright');
const { deviceList } = require('./devices.cjs');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:5198/';
(async () => {
  const browser = await webkit.launch();
  let failures = 0;
  try {
    for (const { name, desc } of deviceList()) {
      const p = await browser.newPage({ ...desc, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce' });
      await p.clock.setFixedTime(new Date('2026-12-12T01:00:00Z'));
      await p.goto(base + '#/today?d=2026-12-01');
      await p.waitForSelector('.leaf-yiji');
      const short = desc.viewport.width === 440 ? { width: 838, height: 390 } : { width: 756, height: 352 };
      for (const [i, size] of ['标准', '大', '特大', '超大'].entries()) {
        await p.locator('.app-aa').click();
        await p.locator('.app-seg-row').first().getByRole('button', { name: size, exact: true }).click();
        await p.keyboard.press('Escape');
        await p.waitForSelector('html[data-fs="' + i + '"]');
        for (const day of ['01', '12', '24', '28', '31']) {
          await p.locator('.today-date input').fill('2026-12-' + day);
          await p.waitForFunction(d => Number(document.querySelector('.leaf-day')?.textContent) === +d, day);
          await p.waitForSelector('.leaf-yiji');
          await p.waitForSelector('.leaf-hours > button');
          for (const viewport of [desc.viewport, short, desc.viewport, { width: desc.screen.height, height: desc.screen.width }, desc.viewport]) {
            await p.setViewportSize(viewport);
            await p.evaluate(() => document.fonts.ready);
            const result = await p.evaluate(async () => {
              await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
              const rect = s => document.querySelector(s).getBoundingClientRect();
              const text = document.createRange();
              text.selectNodeContents(document.querySelector('.leaf-day'));
              const ink = text.getBoundingClientRect();
              const birth = document.querySelector('.leaf-chong-top button');
              // 12/14 起，普通行用两个相邻的 44px 点按区，带底色的警告行仍须留出 4px。
              const compact = birth?.closest('.leaf-chong-top:not(.is-warn)') && !birth.matches('.leaf-chong-edit, .leaf-chong-more, .leaf-chong-line');
              return {
                requiredGap: compact ? 0 : 4,
                touch: birth ? Math.min(birth.getBoundingClientRect().height, rect('.leaf-hours > button').height) : null,
                day: Number(text.toString()), dpr: devicePixelRatio, width: innerWidth, height: innerHeight,
                left: ink.left - rect('.leaf').left, right: rect('.leaf-week').left - ink.right,
                gap: birth ? rect('.leaf-hours > button').top - birth.getBoundingClientRect().bottom : null,
                overflow: document.documentElement.scrollWidth - innerWidth,
              };
            });
            const ok = result.day === +day && result.dpr === 3 && result.width === viewport.width && result.left >= 0 &&
              result.right >= 0 && (result.gap === null || (result.gap >= result.requiredGap && result.touch >= 44)) && result.overflow === 0;
            console.log(JSON.stringify({ name, size, ...result, ok }));
            if (!ok) failures++;
          }
        }
      }
      await p.close();
    }
  } finally { await browser.close(); }
  assert.equal(failures, 0);
})().catch(e => { console.error(e); process.exitCode = 1; });
