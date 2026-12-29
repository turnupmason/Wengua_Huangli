// 不靠真实时间验证 Service Worker 的版本、来源、过期和单次使用边界。
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const scope = 'https://example.test/huangli/app/';
const from = 'https://example.test/huangli/zeri/banjia/';
const listeners = {};
const online = new Response('network'), offline = new Response('cache');
let now = 0, cached = offline;

runInNewContext(readFileSync('public/sw.js', 'utf8'), {
  self: { registration: { scope }, location: new URL(scope), addEventListener(k, f) { listeners[k] = f; } },
  URL, AbortController, Response, setTimeout, clearTimeout, Date: { now: () => now },
  caches: { open: async () => ({ match: async () => cached }) },
  fetch: async () => online,
});
function hint(url = from, build = 'dev') {
  listeners.message({ data: { type: 'pick-intent', build }, source: { url } });
}
function load(path = '', cache = 'default', referrer = from) {
  let handled;
  listeners.fetch({ request: { url: scope + path, method: 'GET', mode: 'navigate', cache, referrer },
    respondWith(p) { handled = p; } });
  return handled;
}
(async () => {
  assert.equal(await load(), online);
  hint(from + '?lang=zh-Hant');
  assert.equal(await load('', 'default', from + '?lang=zh-Hant'), offline);
  assert.equal(await load(), online);
  hint(from, 'previous');
  assert.equal(await load(), online);
  hint('https://other.test/huangli/zeri/banjia/');
  assert.equal(await load(), online);
  hint('https://example.test/other/');
  assert.equal(await load('', 'default', 'https://example.test/other/'), online);
  hint();
  now += 10000;
  assert.equal(await load(), online);
  hint();
  assert.equal(await load('?from=login'), online);
  assert.equal(await load('index.html'), online);
  for (const mode of ['reload', 'no-cache', 'no-store']) assert.equal(await load('', mode), online);
  for (const referrer of ['', 'about:client', 'https://example.test/huangli/zeri/jiaqu/']) {
    assert.equal(await load('', 'default', referrer), online);
  }
  assert.equal(await load('other.html'), undefined);
  assert.equal(await load(), offline);
  hint();
  cached = undefined;
  assert.equal(await load(), online);
  console.log('版本、来源、单次使用、过期、登录参数、强制刷新、无缓存通过');
})().catch(e => { console.error(e); process.exitCode = 1; });
