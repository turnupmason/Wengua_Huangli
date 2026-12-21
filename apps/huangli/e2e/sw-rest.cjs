// node e2e/sw-rest.cjs。真实 SW 代码 + 可控缓存与时钟，不需要连接外网。
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const src = readFileSync('public/sw.js', 'utf8');
const listeners = {}, pending = new Map(), timers = new Set(), seen = [];
const ready = new Set(['cached.js']);
let peak = 0;
const cache = {
  match: async name => ready.has(name),
  add(req) {
    const name = new URL(req.url).pathname.split('/').pop();
    seen.push(name);
    return new Promise((resolve, reject) => {
      pending.set(name, () => { ready.add(name); resolve(); });
      peak = Math.max(peak, pending.size);
      req.signal.addEventListener('abort', () => reject(Error('timeout')));
      if (name === 'bad.js') reject(Error('offline'));
    }).finally(() => pending.delete(name));
  },
};
const files = ['cached.js', 'slow.js', 'ok.js', 'bad.js', 'last.js'];
runInNewContext(src.replace('const REST = [];', 'const REST = ' + JSON.stringify(files) + ';'), {
  self: { registration: { scope: 'http://localhost/huangli/app/' }, addEventListener(k, fn) { listeners[k] = fn; } },
  caches: { open: async () => cache }, URL, Request, AbortController,
  setTimeout(fn, ms) { assert.equal(ms, 15000); timers.add(fn); return fn; },
  clearTimeout(fn) { timers.delete(fn); },
});
function rest() {
  let done;
  listeners.message({ data: 'rest', waitUntil(p) { done = p; } });
  assert(done);
  return done;
}
const tick = () => new Promise(resolve => setImmediate(resolve));
(async () => {
  const done = rest();
  assert.equal(rest(), done);
  await tick();
  assert.deepEqual(seen, ['slow.js', 'ok.js']);
  pending.get('ok.js')();
  await tick();
  assert.deepEqual(seen, files.slice(1));
  pending.get('last.js')();
  await tick();
  assert.equal(timers.size, 1);
  for (const fire of timers) fire();
  await tick();
  assert.equal(pending.size, 0);
  assert.equal(timers.size, 0);
  await done;
  const retry = rest();
  await tick();
  assert.deepEqual(seen.slice(4), ['slow.js', 'bad.js']);
  pending.get('slow.js')();
  await retry;
  assert.equal(peak, 2);
  assert.equal(timers.size, 0);
  console.log('SW 预存并发限制、去重、命中跳过、超时清理、单项失败和重试通过');
})().catch(e => { console.error(e); process.exitCode = 1; });
