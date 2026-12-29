// node e2e/sw-pick-timeout.cjs。隔离浏览器存储进程迟到、网络先到和断网三类情况。
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const source = readFileSync('public/sw.js', 'utf8');
const scope = 'https://example.test/huangli/app/';
const from = 'https://example.test/huangli/';
const tick = () => new Promise(resolve => setImmediate(resolve));
function start(kind) {
  const listeners = {}, timers = new Map(), calls = [];
  let release, send, fail;
  const read = new Promise(resolve => { release = resolve; });
  const caches = { match: () => read, open: async () => ({ match: () => read }) };
  runInNewContext(source, {
    self: { location: new URL(scope), registration: { scope }, addEventListener(k, fn) { listeners[k] = fn; } },
    caches, URL, Response, AbortController,
    fetch(req, opts) {
      calls.push(opts?.signal);
      return new Promise((resolve, reject) => {
        send = resolve;
        fail = reject;
        opts?.signal.addEventListener('abort', () => reject(Error('cancelled')));
      });
    },
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  });
  if (kind === 'intent') listeners.message({ source: { url: from }, data: { type: 'pick-intent', build: 'dev' } });
  let response;
  const request = { url: scope + (kind === 'asset' ? 'assets/react-Abcdef12.js' : ''), method: 'GET',
    referrer: from, cache: 'default', mode: kind === 'asset' ? 'cors' : 'navigate' };
  listeners.fetch({ request, respondWith(p) { response = p; } });
  assert(response);
  response.catch(() => {});
  return {
    calls, release, timers, response,
    send: () => send(new Response('online', { headers: { 'content-type': 'text/html' } })),
    fail: () => fail(Error('offline')),
    async advance(ms) {
      await tick();
      const due = [...timers].filter(([, t]) => t === ms);
      assert(due.length, '未设置缓存等待上限 ' + ms);
      for (const [fn] of due) { timers.delete(fn); fn(); }
      await tick();
    }
  };
}
const guard = setTimeout(() => { throw Error('测试未完成'); }, 10000);
(async () => {
  for (const kind of ['intent', 'asset']) {
    for (const mode of ['hit', 'miss', 'stuck', 'late', 'offline', 'both']) {
      const x = start(kind);
      if (mode === 'hit' || mode === 'miss') {
        x.release(mode === 'hit' ? new Response('cache') : undefined);
        await tick();
      } else {
        await tick();
        assert.equal(x.calls.length, 0);
        await x.advance(250);
      }
      assert.equal(x.calls.length, mode === 'hit' ? 0 : 1);
      if (mode === 'miss' || mode === 'stuck') x.send();
      if (mode === 'offline' || mode === 'both') { x.fail(); await tick(); }
      if (mode === 'both') {
        await x.advance(2000);
        if (kind === 'asset') assert.equal((await x.response).status, 504);
        else await assert.rejects(x.response, /offline/);
      } else {
        if (mode === 'offline' || mode === 'late') x.release(new Response('cache'));
        const res = await x.response;
        if (mode === 'stuck') { x.release(new Response('late')); await tick(); assert(!x.calls[0].aborted); }
        if (mode === 'late') assert(x.calls[0].aborted);
        assert.equal(await res.text(), ['miss', 'stuck'].includes(mode) ? 'online' : 'cache');
      }
      assert.equal(x.timers.size, 0);
      console.log(kind, mode, '通过');
    }
  }
  const normal = start('normal');
  normal.send();
  await normal.advance(150);
  assert.equal(await (await normal.response).text(), 'online');
  assert(!normal.calls[0].aborted);
  assert.equal(normal.timers.size, 0);
  console.log('普通导航成功不受挂起的缓存拖累');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => clearTimeout(guard));
