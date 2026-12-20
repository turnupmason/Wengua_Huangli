// node e2e/pick-warm.cjs http://127.0.0.1:53083/huangli/app/ （官网构建，带本地 API）
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const options = { viewport: { width: 375, height: 812 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' };
const pick = /\/PickView-.*\.js$/;
const month = /\/month-.*\.json$|\/almanac\/month$/;
const detail = /\/DayDetail-.*\.js$/;
const dictionary = /\/eventSearch-.*\.js$/;
async function test(engine) {
  const browser = await engine.launch();
  try {
    for (const mode of ['4g', '3g', '2g', 'slow-2g', 'saveData', '4g-file']) {
      const net = mode === '4g-file' ? '4g' : mode;
      const p = await browser.newPage(options);
      const requests = [];
      p.on('request', r => requests.push(new URL(r.url()).pathname));
      await p.addInitScript(type => Object.defineProperty(navigator, 'connection', {
        configurable: true, value: { saveData: type === 'saveData', effectiveType: type, downlink: /2g$/.test(type) ? 0.08 : 2 },
      }), net);
      // 有意暂扣今天的公开日签，在首屏还没准备好时不准预取选日脚本或下一个月。
      let release;
      const hold = new Promise(resolve => { release = resolve; });
      await p.route('**/daily/*/2027-01-05.json', async route => {
        await hold;
        await route.continue().catch(() => {});
      });
      await p.goto(base + '#/today?d=2027-01-05', { waitUntil: 'domcontentloaded' });
      await p.locator('.today-page').first().waitFor();
      try {
        // 缺入口月历的构建仍保留原有的单次静态月历读取和预取断言。
        if (mode === '4g-file') await p.evaluate(() => { delete window.__huangliInitialMonths; });
        assert(requests.some(u => u.endsWith('/2027-01-05.json')));
        assert(!requests.some(u => pick.test(u) || month.test(u)), '日签未到，选日预取不得抢带宽');
      } finally {
        release();
      }
      await p.locator('.today-hours').first().waitFor();
      // 日签已到，结束测试拦截。让后续月历走浏览器原生网络，避免 WebKit 拦截暂停触发超时回退。
      await p.unroute('**/daily/*/2027-01-05.json');
      await p.waitForTimeout(1250);
      const count = re => requests.filter(u => re.test(u)).length;
      const warm = net === '4g' || net === '3g';
      const inline = await p.evaluate(() => {
        const now = new Date();
        return !!window.__huangliInitialMonths?.[now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0')];
      });
      assert.equal(count(pick), Number(warm), net);
      assert.equal(count(month), Number(warm && !inline), mode);
      assert.equal(count(detail), 0, '访客普通月历不预取专项详情');
      if (net !== '4g') {
        assert.equal(count(/\/api\/almanac\/(day|ziliao)$/), 0, '慢网不抢取邻近日签和时辰');
        assert.equal(count(/\/DianjiView-.*\.js$/), 0, '慢网不抢取典籍');
      }
      await p.locator('a[href="#/pick"]:visible').last().click();
      await p.locator('.alm-cell[aria-current="date"]').waitFor();
      assert.equal(count(pick), 1);
      assert.equal(count(month), Number(!inline), mode);
      await p.locator('.alm-side .alm-basis').first().waitFor();
      await p.locator('.alm-basis .today-share button:enabled').first().waitFor();
      assert.equal(count(detail), 0, '普通月历宜忌和复制不依赖专项详情');
      assert.equal(count(dictionary), 0);
      await p.close();
      console.log(engine.name(), mode, '首屏后预取、进入去重通过', count(month));
    }
    for (const fail of [false, true]) {
      const p = await browser.newPage(options);
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      let release;
      const hold = new Promise(ok => { release = ok; });
      let down = fail;
      await p.route('**/assets/eventSearch-*.js', async route => {
        await hold;
        await (down ? route.abort() : route.continue());
      });
      await p.goto(base + '#/pick?m=2027-01');
      const box = p.locator('.alm-search input:visible').first();
      await box.fill('约会');
      await p.getByText('正在查找事项…').waitFor();
      await p.locator('.alm-search button:visible').first().click();
      assert.equal(await box.inputValue(), '');
      await box.fill('搬家');
      await box.fill('約會');
      release();
      if (fail) {
        await p.getByText(/搜索暂时不可用/).waitFor();
        assert.equal(await box.inputValue(), '約會');
        await p.locator('.alm-groups:visible button').last().click();
        down = false;
        await p.context().setOffline(true);
        await p.context().setOffline(false);
        await p.locator('.alm-found a[href="#/today"]').waitFor();
        assert.equal(await box.inputValue(), '約會');
      } else {
        await p.locator('.alm-found a[href="#/today"]').waitFor();
        assert.equal(await p.locator('.alm-hit button').count(), 1);
        await p.locator('.alm-hit button').click();
        await p.waitForFunction(() => location.hash.includes('e=chuxing'));
      }
      assert.deepEqual(errors, []);
      await p.close();
      console.log(engine.name(), fail ? '无词典仍能分组选择' : '慢速词典、清空、连续输入、繁体选择通过');
    }
  } finally { await browser.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await test(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
