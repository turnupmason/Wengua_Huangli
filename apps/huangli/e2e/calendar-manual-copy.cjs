// 真实 UI、模拟剪贴板权限拒绝。普通月历要能断网手动复制，换日清空旧文案。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const [width, locale] of [[280, 'zh-CN'], [320, 'zh-HK']]) {
        const p = await b.newPage({ locale, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
          viewport: { width, height: 568 }, timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' });
        const errors = [], files = [];
        p.on('request', req => files.push(new URL(req.url()).pathname));
        p.on('pageerror', e => errors.push(e.message));
        await p.addInitScript(() => {
          localStorage.setItem('huangli.fs', '超大');
          Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
            write: async () => { throw new DOMException('denied', 'NotAllowedError'); },
            writeText: async () => { throw new DOMException('denied', 'NotAllowedError'); },
          } });
        });
        await p.goto(base.href + '#/pick?m=2027-02');
        const share = p.locator('.alm-basis .today-share');
        const copy = share.locator('button:enabled').first();
        const box = share.locator('textarea');
        await copy.waitFor();
        await p.locator('.alm-cell[data-date="2027-02-08"]').press('Enter');
        await copy.waitFor();
        await p.context().setOffline(true);
        await copy.tap();
        await box.waitFor();
        const text = await box.inputValue();
        assert(text.includes('#/pick?m=2027-02&d=2027-02-08'));
        assert(!text.includes('undefined'));
        assert.equal(await box.evaluate(e => e.readOnly), true);
        await box.press('Tab');
        await box.focus();
        assert(await box.evaluate(e => e.selectionStart === 0 && e.selectionEnd === e.value.length));
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
        assert(!files.some(x => /\/(DayDetail|shareLimit|todayShare|shareImage)-/.test(x)), files.join('\n'));
        await p.context().setOffline(false);
        await p.locator('.alm-cell[data-date="2027-02-09"]').press('Enter');
        await box.waitFor({ state: 'detached' });
        await copy.waitFor();
        await copy.press('Enter');
        assert((await box.inputValue()).includes('d=2027-02-09'));
        await share.locator('.share-manual button').press('Enter');
        assert.equal(await box.count(), 0);
        assert.deepEqual(errors, []);
        console.log(engine.name(), width, locale, '断网手选、切日清除、关闭和宽度通过');
        await p.close();
      }
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
