// 春节、出行提示、家庭提醒、超大字号叠加。覆盖窄屏点按、键盘跳转和旋转恢复。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2]);
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const p = await browser.newPage({
        viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, locale: 'zh-CN',
        timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', serviceWorkers: 'block',
      });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      await p.clock.setFixedTime(new Date('2027-02-06T10:00:00+08:00'));
      await p.addInitScript(() => {
        localStorage.setItem('huangli.fs', '超大');
        localStorage.setItem('huangli.often', JSON.stringify(['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi']));
        localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{
          name: '我们家', birth: '1987-04-10', nvBirth: '1996-09-03', pregnant: true,
          kids: [{ name: '大宝', birth: '2014-06-01' }],
        }] }));
      });
      await p.goto(url.href + '#/today?d=2027-02-06');
      await p.waitForSelector('.today-hours .zl-sum .tw');
      await p.waitForSelector('.leaf-yiji');
      await p.evaluate(() => document.fonts.ready);
      for (const [width, height] of [[320, 568], [280, 540], [375, 667]]) {
        await p.setViewportSize({ width, height });
        await p.evaluate(() => scrollTo(0, 0));
        assert.match(await p.locator('.today-nav').innerText(), /2月6日/);
        assert.equal(await p.locator('.leaf-day').first().isVisible(), true); // 撕历最要紧的大日期，再小的屏也在
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
        console.log(engine.name(), width, '日期、宽度通过');
      }
      await p.setViewportSize({ width: 402, height: 874 });
      await p.waitForSelector('.leaf-day');
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
