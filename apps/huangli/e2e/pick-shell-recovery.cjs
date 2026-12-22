// node e2e/pick-shell-recovery.cjs http://127.0.0.1:端口/huangli/app/
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const { readFileSync } = require('node:fs');
const base = new URL(process.argv[2]);
assert(['localhost', '127.0.0.1'].includes(base.hostname));
const html = readFileSync('dist/index.html', 'utf8');
const table = JSON.parse(/window.__huangliTerms = (\{[^;]+\});/.exec(html)[1]);
const id = /var range = '[0-9-]+,[0-9-]+,([a-f0-9]+)'/.exec(html)[1];
const dateAt = i => new Date((table.start + i) * 86400000).toISOString().slice(0, 10);
assert.equal(table.days.length, 135);
table.days.forEach((row, i) => {
  const full = JSON.parse(readFileSync('dist/daily/' + id + '/' + dateAt(i) + '.json', 'utf8'));
  assert.equal(table.rules, full.rules);
  assert.deepEqual(row === 0 ? ['', '', ''] : row, full.terms);
});
console.log('135 天的节、气和次日交节与完整日签逐项一致');

async function check(b, mode) {
  const p = await b.newPage({ viewport: { width: 320, height: 660 }, locale: 'zh-CN',
    timezoneId: 'America/New_York', serviceWorkers: 'block', colorScheme: 'light' });
  const errors = [], heavy = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => { if (/\/suyao-[\w-]+\.js/.test(r.url())) heavy.push(r.url()); });
  try {
    await p.addInitScript(mode => {
      localStorage.setItem('wengua.web.theme', 'dark');
      Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
      document.addEventListener('load', e => {
        if (!e.target.hasAttribute?.('data-boot-css')) return;
        window.tested = true;
        if (mode === 'lost') e.stopImmediatePropagation();
        if (mode === 'other') {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          document.head.append(link);
          link.dispatchEvent(new Event('error'));
          link.remove();
        }
      }, true);
    }, mode);
    if (mode === 'failed') await p.route('**/assets/index-*.css', route => route.abort());
    const date = dateAt(14);
    await p.goto(base + '#/pick?m=' + date.slice(0, 7) + '&d=' + date);
    if (mode === 'failed') {
      await p.locator('#root .boot button').waitFor();
      assert.match(await p.locator('#root .boot').innerText(), /样式加载失败/);
      assert.equal(await p.locator('.alm-grid').count(), 0);
      return;
    }
    assert(await p.evaluate(() => window.tested));
    await p.locator('.alm-cell[aria-pressed=true][data-date="' + date + '"]').waitFor({ timeout: 12000 });
    await p.locator('.alm-side .leaf-yiji').waitFor();
    assert.deepEqual(heavy, []);
    const state = await p.evaluate(async () => {
      // 真实的分页样式在 body 末尾加载，不能只处理 head 中的内联样式。
      const later = document.createElement('link');
      later.rel = 'stylesheet';
      const href = URL.createObjectURL(new Blob(['@media(prefers-color-scheme:dark){html{--late:yes}}'], { type: 'text/css' }));
      later.href = href;
      await new Promise((resolve, reject) => {
        later.onload = resolve;
        later.onerror = reject;
        document.body.append(later);
      });
      const applied = getComputedStyle(document.documentElement).getPropertyValue('--late').trim();
      URL.revokeObjectURL(href);
      const tag = document.createElement('style');
      tag.textContent = 'html{--probe:L}@media(prefers-color-scheme: dark){html{--probe:D}}';
      document.head.append(tag);
      await new Promise(resolve => setTimeout(resolve, 0));
      const current = () => getComputedStyle(document.documentElement).getPropertyValue('--probe').trim();
      const seen = [current()];
      for (const theme of ['light', 'dark', '']) {
        localStorage.setItem('wengua.web.theme', theme);
        dispatchEvent(new Event('huangli:theme'));
        seen.push(current());
      }
      return [seen, document.documentElement.scrollWidth, applied];
    });
    assert.deepEqual(state, [['D', 'L', 'D', 'L'], 320, 'yes']);
    assert.deepEqual(errors, []);
  } finally { await p.close(); }
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const mode of ['lost', 'other', 'failed']) {
        await check(b, mode);
        console.log(engine.name(), mode, '通过');
      }
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
