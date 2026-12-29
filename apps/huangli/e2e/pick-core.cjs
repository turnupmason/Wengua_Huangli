// 首次直达选日历，只有安装阶段可用，没有机会发送空闲时的 rest 消息。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
    const first = await ctx.newPage();
    await first.addInitScript(() => { window.requestIdleCallback = () => 0; });
    const url = base + '#/pick?e=banjia&m=2027-01';
    await first.goto(url);
    const cells = '.alm-grid .alm-cell';
    await first.locator(cells).first().waitFor();
    await first.waitForFunction(() => navigator.serviceWorker.controller && (
      window.__huangliInitialMonths?.['2027-01']?.cells.some(c => c.date === '2027-01-15') ||
      localStorage.getItem('huangli.month.v1')?.includes('2027-01-15')));
    const paths = await first.evaluate(async () => {
      const key = (await caches.keys()).find(k => k.startsWith('huangli-shell-'));
      return (await (await caches.open(key)).keys()).map(r => new URL(r.url).pathname);
    });
    assert(paths.some(x => /\/PickView-[\w-]+\.js/.test(x)));
    assert(!paths.some(x => /\/(kb|api|daily)\/|\/Pro(View|Home)-/.test(x)));
    const dates = async p => p.locator(cells).evaluateAll(list => list.map(e => e.dataset.date));
    const saved = await dates(first);
    assert(saved.length >= 28);
    const second = await ctx.newPage();
    await first.close();
    await ctx.setOffline(true);
    const response = await second.goto(url);
    assert(response.fromServiceWorker());
    await second.locator(cells).first().waitFor();
    assert.deepEqual(await dates(second), saved);
    await second.locator('.alm-cell[data-date="2027-01-15"]').click();
    await second.waitForFunction(() => location.hash.includes('d=2027-01-15'));
    console.log('首批缓存、关页离线重开、日期逐格一致、可点选', paths.length, saved.length);
    await ctx.close();

    // 首次预存时只让选日模块失败，今日必须仍能离线重开。
    const partial = await browser.newContext({ timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
    let blocked = 0;
    await partial.route('**/assets/PickView-*.js', route => { blocked++; return route.abort(); });
    const day = await partial.newPage();
    const styles = new Set();
    day.on('request', r => {
      const path = new URL(r.url()).pathname;
      if (r.resourceType() === 'stylesheet' && path.startsWith(base.pathname + 'assets/') && !/\/(serif|Feel)-/.test(path) /* 字体、「合不合适」那条是看完第一屏才补的 */) styles.add(path);
    });
    await day.addInitScript(() => { window.requestIdleCallback = () => 0; });
    await day.goto(base + '#/today?d=2027-01-05');
    await day.locator('.today-hours').first().waitFor();
    await day.waitForFunction(() => navigator.serviceWorker.controller);
    assert(blocked > 0);
    const shell = await day.evaluate(async () => {
      const key = (await caches.keys()).find(k => k.startsWith('huangli-shell-'));
      return (await (await caches.open(key)).keys()).map(r => new URL(r.url).pathname);
    });
    for (const style of styles) assert(shell.includes(style), '今日首屏依赖的样式应在离线缓存中 ' + style);
    assert(shell.includes(base.pathname), '选日组件断开不应清空今日入口');
    assert(!shell.some(x => /\/PickView-[\w-]+\.js/.test(x)));
    await partial.setOffline(true);
    const reload = await day.reload();
    assert(reload.fromServiceWorker());
    await day.locator('.today-hours').first().waitFor();
    console.log('选日组件下载中断，今日离线重开通过');

    // 图标失败曾使整组入口缓存回滚，详情文件卡住也曾使首次安装一直等不到接管。
    const limited = await browser.newContext({ timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
    let icons = 0, detail = 0;
    await limited.route('**/apple-touch-icon.png', route => { icons++; return route.abort(); });
    await limited.route('**/assets/DayDetail-*.js', () => { detail++; }); // 不送响应，等安装超时
    const start = await limited.newPage();
    await start.addInitScript(() => { window.requestIdleCallback = () => 0; });
    await start.goto(base + '#/today?d=2027-01-05');
    await start.locator('.today-hours').first().waitFor();
    await start.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
    assert(icons && detail);
    const files = await start.evaluate(async () => {
      const key = (await caches.keys()).find(k => k.startsWith('huangli-shell-'));
      return (await (await caches.open(key)).keys()).map(r => new URL(r.url).pathname);
    });
    assert(files.includes(base.pathname));
    assert(files.some(s => /\/PickView-[\w-]+\.js/.test(s)));
    assert(!files.some(s => /\/DayDetail-[\w-]+\.js/.test(s) || s.includes('/apple-touch-icon.png')));
    await limited.setOffline(true);
    assert((await start.reload()).fromServiceWorker());
    await start.locator('.today-hours').first().waitFor();
    await start.locator('a[href="#/pick"]:visible').last().click();
    await start.locator('.alm-cell[aria-current=date]').waitFor();
    await limited.close();
    console.log('图标失败、详情挂起，今日可离线重开且仍能切到选日历');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
