// 用可控的时钟检查官网两段预载。只读实际构建清单，不写缓存或发出网络请求。
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const source = readFileSync('dist/pick-intent.js', 'utf8');
function visit(prefetch, connection = {}) {
  const tasks = new Map(), handlers = {}, requests = [], lookups = [];
  const serviceWorker = { getRegistration(path) { lookups.push(path); return Promise.resolve(undefined); } };
  const link = { isConnected: true, hash: '#/pick', closest: () => link, contains: () => false };
  const document = {
    head: { appendChild: tag => requests.push(tag) },
    addEventListener: (name, cb) => { handlers[name] = cb; },
    createElement: () => ({
      relList: { supports: name => name === 'preload' || (name === 'prefetch' && prefetch) },
      setAttribute(key, value) { this[key] = value; }, remove() {},
    }),
  };
  runInNewContext(source, {
    document, performance, navigator: { connection, serviceWorker }, URLSearchParams, window: { addEventListener() {} },
    setTimeout(fn, ms) { tasks.set(ms, fn); return ms; },
    clearTimeout(id) { tasks.delete(id); },
  });
  const fire = type => handlers[type]({ target: link, type, pointerType: 'mouse', button: 0 });
  const tick = ms => { const fn = tasks.get(ms); tasks.delete(ms); fn?.(); };
  return { fire, tick, requests, lookups };
}
for (const prefetch of [false, true]) {
  for (const mode of ['leave', 'press', 'retry', 'slow', 'save', 'normal']) {
    const { fire, tick, requests, lookups } = visit(prefetch, { saveData: mode === 'save', effectiveType: mode === 'slow' ? '3g' : '4g' });
    fire('pointerover');
    if (mode === 'slow' || mode === 'save') {
      assert.deepEqual(lookups, ['/huangli/app/']);
      assert.equal(requests.length, 0);
    }
    if (mode === 'leave') fire('pointerout');
    tick(80);
    if (['leave', 'slow', 'save'].includes(mode)) {
      tick(150);
      assert.equal(requests.length, 0);
      continue;
    }
    // 不支持 prefetch 的引擎在同一个任务内发出全部提示，避免快速点击只命中 React。
    assert.equal(requests.length, prefetch ? 1 : 5);
    const react = requests[0];
    assert.match(react.href, /\/react-[\w-]+\.js$/);
    assert.equal(react.rel, prefetch ? 'prefetch' : 'preload');
    if (!prefetch) {
      assert.equal(react.fetchpriority, 'high');
      assert(requests.slice(1).every(file => file.fetchpriority === 'low'));
    }
    if (mode === 'press') {
      fire('pointerdown');
      assert.equal(requests.length, 5);
    }
    if (mode === 'retry') react.onerror();
    tick(150);
    assert.equal(requests.length, 5);
    assert.equal(new Set(requests.map(x => x.href)).size, 5);
    if (mode === 'retry') {
      fire('pointerout');
      fire('pointerover');
      tick(80);
      tick(150);
      assert.equal(requests.length, 6);
      assert.equal(requests[5].href, react.href);
    }
  }
}
console.log('两段预取和单次预载各 6 组：快速移开、按下、失败重试、慢网、省流量、正常悬停通过');
