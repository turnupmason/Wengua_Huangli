// node e2e/pick-read-deadline.cjs http://127.0.0.1:端口/huangli/app/
// 本地生产构建，模拟取到响应头但正文读取器忽略 AbortSignal。
const { chromium, webkit } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅供本地测试');
const html = readFileSync('dist/index.html', 'utf8');
const months = JSON.parse(/window.__huangliMonthFiles = (\{[^;]+\});/.exec(html)[1]);
const month = Object.keys(months).sort()[4]; // 使用入口内置两个月之后的第一个月，确实覆盖独立文件和接口回退。
const day = month + '-15';
const date = /var range = '([0-9-]+),/.exec(html)[1];

async function check(engine) {
  const b = await engine.launch();
  try {
    for (const mode of ['day', 'month']) {
      const p = await b.newPage({ serviceWorkers: 'block', locale: 'zh-CN', timezoneId: 'Asia/Shanghai',
        viewport: { width: 375, height: 820 }, hasTouch: true, isMobile: true });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      await p.addInitScript(mode => {
        Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } });
        const original = window.fetch.bind(window);
        window.reads = { blocked: 0, aborted: 0, fallback: 0 };
        window.fetch = (input, init) => {
          const url = new URL(typeof input === 'string' ? input : input.url, location.href);
          if (mode === 'day' ? url.pathname.includes('/daily/') : url.pathname.includes('/assets/month-')) {
            window.reads.blocked++;
            init.signal.addEventListener('abort', () => window.reads.aborted++);
            return Promise.resolve({ ok: true, json: () => new Promise(() => {}) });
          }
          if (url.pathname.endsWith('/almanac/' + mode)) window.reads.fallback++;
          return original(input, init);
        };
      }, mode);
      const hash = mode === 'day' ? '#/today?d=' + date : '#/pick?m=' + month + '&d=' + day;
      await p.goto(base.href + hash, { waitUntil: 'domcontentloaded' });
      if (mode === 'day') {
        await p.locator('.leaf-yiji').first().waitFor();
        await p.locator('.today-hours').first().waitFor();
      } else {
        await p.waitForFunction(d => localStorage.getItem('huangli.month.v1')?.includes(d), day);
        await p.locator('.alm-cell[aria-pressed=true][data-date="' + day + '"]').waitFor();
      }
      assert.deepEqual(await p.evaluate(() => window.reads), { blocked: 1, aborted: 1, fallback: 1 });
      assert.deepEqual(errors, []);
      console.log(engine.name(), mode, '读取正文忽略取消后恢复，回退一次且日期保留');
      await p.close();
    }
  } finally { await b.close(); }
}
(async () => { for (const engine of [chromium, webkit]) await check(engine); })()
  .catch(e => { console.error(e); process.exitCode = 1; });
