// 手机首访复测：node e2e/mobile-cold.cjs http://127.0.0.1:端口/huangli/app/ 2027-01-05 3
// 日期用 today 可走自然首访。每次输出一行 JSON。模拟时区与网速，不改变出口地区。
// 不把机器负载影响较大的时间设成硬门槛；内容缺失、脚本报错或页面横向溢出会失败。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
const date = process.argv[3] || 'today';
const rounds = Number(process.argv[4] || 1);
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname) || base.href === 'https://wengualabs.com/huangli/app/');
assert.ok(Number.isInteger(rounds) && rounds >= 1 && rounds <= 3);
assert.ok(date === 'today' || /^\d{4}-\d\d-\d\d$/.test(date));
if (date !== 'today') base.hash = '/today?d=' + date;
const cases = [
  ['上海', 'Asia/Shanghai', 'zh-CN', 390, 844, 100, 5],
  ['香港', 'Asia/Hong_Kong', 'zh-HK', 360, 800, 110, 4],
  ['台北', 'Asia/Taipei', 'zh-TW', 375, 812, 120, 4],
  ['吉隆坡', 'Asia/Kuala_Lumpur', 'zh-CN', 320, 694, 160, 1.6],
  ['东京', 'Asia/Tokyo', 'zh-CN', 412, 915, 110, 5],
  ['纽约', 'America/New_York', 'zh-CN', 390, 844, 100, 5],
  ['伦敦', 'Europe/London', 'zh-HK', 430, 932, 150, 3],
  ['悉尼', 'Australia/Sydney', 'zh-CN', 360, 760, 180, 2],
];
async function measure(browser, [city, tz, locale, width, height, latency, mbps]) {
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale, timezoneId: tz,
    colorScheme: width === 320 || city === '纽约' ? 'dark' : 'light', serviceWorkers: 'block',
  });
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency, downloadThroughput: 125000 * mbps, uploadThroughput: 150000, connectionType: 'cellular4g',
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message.slice(0, 120)));
    await page.addInitScript(() => {
      const stats = window.coldStart = { shiftSum: 0, shifts: [] };
      const fields = { head: '.app-head', day: '.leaf-yiji', hours: '.leaf-hours button', often: '.today-quick b' };
      const frame = () => {
        for (const [key, selector] of Object.entries(fields)) {
          if (!stats[key] && document.querySelector(selector)) stats[key] = Math.round(performance.now());
        }
        if (stats.day && stats.hours && stats.often) stats.ready = Math.round(performance.now());
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      // 只看固定观察窗的位移总量，非真实用户整个会话的 CLS。
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          stats.shiftSum += entry.value;
          stats.shifts.push({
            ms: Math.round(entry.startTime), value: entry.value,
            nodes: (entry.sources || []).map(s => s.node?.className || s.node?.parentElement?.className || s.node?.nodeName),
          });
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(base.href, { waitUntil: 'domcontentloaded', timeout: 50000 });
    await page.waitForFunction(() => window.coldStart.ready, null, { timeout: 25000 });
    await page.waitForTimeout(1900);
    const metrics = await page.evaluate(() => ({
      ...window.coldStart, scrollWidth: document.documentElement.scrollWidth,
      fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
      ttfb: Math.round(performance.getEntriesByType('navigation')[0].responseStart),
    }));
    console.log(JSON.stringify({ city, tz, locale, width, height, mbps, latency, date, ...metrics, errors }));
    assert.deepEqual(errors, []);
    assert.equal(metrics.scrollWidth, width, city + ' 横向溢出');
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (let round = 0; round < rounds; round++) {
      for (const test of cases) await measure(browser, test);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
