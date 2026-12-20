// 例 node e2e/cold-load.cjs http://127.0.0.1:52818/huangli/app/ 3
// 每次新建无登录、无缓存的上下文，关掉 Service Worker。对照同一台机器、同一份 API 和同一日期。
// 实际耗时受服务器、网络和机器负载影响。资源上限和功能断言另见 startup.cjs。
const { chromium } = require('playwright');
const base = new URL(process.argv[2]);
const runs = Number(process.argv[3] || 3);
const options = { viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', serviceWorkers: 'block' };
async function measure(browser) {
  const p = await browser.newPage(options);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  try {
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 100, downloadThroughput: 625000, uploadThroughput: 200000, connectionType: 'cellular4g',
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.addInitScript(() => {
      const ts = window.ts = { cls: 0 };
      performance.setResourceTimingBufferSize(2000);
      const selectors = { shell: '.app-head', day: '.leaf-yiji', hours: '.leaf-hours button', often: '.today-quick b' };
      function watch() {
        for (const [key, selector] of Object.entries(selectors)) {
          if (!ts[key] && document.querySelector(selector)) ts[key] = Math.round(performance.now());
        }
        if (!ts.day || !ts.hours || !ts.often) requestAnimationFrame(watch);
      }
      requestAnimationFrame(watch);
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) ts.cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await p.goto(base + '#/today?d=2027-01-05', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => ts.day && ts.hours && ts.often, null, { timeout: 45000 });
    await p.waitForTimeout(1800);
    const data = await p.evaluate(() => {
      const groups = {};
      for (const e of performance.getEntriesByType('resource')) {
        const id = new URL(e.name).pathname.split('/').pop().split('.').pop();
        const group = groups[id] ??= [0, 0];
        group[0]++;
        group[1] += e.transferSize;
      }
      const fcp = Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime);
      return { ts, fcp, groups, ready: Math.max(ts.day, ts.hours, ts.often) };
    });
    if (errors.length) throw new Error(errors.join(' / '));
    console.log(JSON.stringify(data));
  } finally {
    await p.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (let i = 0; i < runs; i++) await measure(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
