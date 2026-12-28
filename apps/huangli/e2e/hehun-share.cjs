// 本机会员开发服。只写入页面内模拟的剪贴板。
const { webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:5198';
const shots = process.argv[3];
(async () => {
  const browser = await webkit.launch();
  try {
    for (const fail of ['', 'event', 'year']) {
      const p = await browser.newPage({ locale: 'zh-CN', timezoneId: 'Asia/Shanghai', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      const save = async (name) => {
        if (shots) await p.screenshot({ path: shots + '/' + (fail ? fail + '-' : '') + name + '.png', scale: 'css' });
      };
      await p.clock.setFixedTime(new Date('2026-12-12T01:00Z'));
      await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.copied = t; } } }));
      let resume, reject = fail;
      const hold = new Promise(resolve => { resume = resolve; });
      await p.route('**/api/**', async route => {
        const body = route.request().postData() || '';
        if (body.includes('jiaqu') && body.includes(fail || 'event')) {
          await hold;
          if (reject) return route.fulfill({ status: 503, body: '{}' });
        }
        return route.continue();
      });
      await p.goto(base + '/#/tuisuan/hehun');
      const fields = p.locator('.dj-lockset :is(input,select,textarea):visible');
      await fields.first().fill('1991-02-01');
      await fields.nth(3).fill('1992-10-04');
      await p.locator('.dj-run button').click();
      await p.getByRole('button', { name: '按准备结婚看' }).click(); // 婚期只在谈婚事时才列、才去核对
      const copy = p.getByRole('button', { name: '复制文字', exact: true });
      await p.getByText(/正在核对婚期/).waitFor();
      await copy.scrollIntoViewIfNeeded();
      assert.equal(await p.locator('.dj-share button:disabled').count(), 3);
      await save('pending');
      resume();
      if (fail) {
        const retry = p.getByRole('button', { name: '重新核对' });
        await retry.waitFor();
        await copy.click();
        await p.waitForFunction(() => window.copied && !/宜婚的日子|大利月/.test(window.copied)); // 页面说「分享时不列婚期」
        await save('error');
        reject = false;
        await p.evaluate(() => { window.copied = ''; });
        await retry.click();
      }
      await copy.click();
      await p.waitForFunction(() => window.copied && /宜婚的日子|往后三年/.test(window.copied));
      // 2026-12-16：婚期按选日子逐日等级列具体日子
      const line = await p.evaluate(() => window.copied.split('\n').find(l => /^(最近宜婚的日子|往后三年)/.test(l)));
      assert(line);
      assert.match(await p.locator('.dj-plan').innerText(), /宜婚的日子[\s\S]*(次吉|上吉|平)/);
      await save('ready');
      console.log(fail ? fail + ' 503 后重新核对' : '延迟后放行', line);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
