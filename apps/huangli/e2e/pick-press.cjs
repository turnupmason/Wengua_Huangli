// 官网入口：直接按下鼠标时无需等悬停。实测写入的预载标签，不依赖测试机定时精度。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost','127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      const p = await b.newPage({ locale: 'zh-CN', serviceWorkers: 'block' });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(base.href);
      const link = p.locator('a.btn[href="/huangli/app/#/pick"]').first();
      const result = await link.evaluate(a => {
        const hints = () => Array.from(document.querySelectorAll('head link[href*="/app/assets/"]'), l => l.href.split('/').pop());
        const net = { effectiveType: '4g', saveData: false };
        Object.defineProperty(navigator, 'connection', { configurable: true, value: net });
        const press = (args = {}) => {
          a.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0, ...args }));
          return hints();
        };
        const ignored = [press({ pointerType: 'touch' }), press({ button: 1 }), press({ ctrlKey: true })];
        net.saveData = true;
        ignored.push(press());
        net.saveData = false;
        const original = a.getAttribute('href');
        a.setAttribute('href', original + '?e=banjia');
        const topic = press();
        const again = press();
        a.setAttribute('href', original);
        const plain = press();
        return { ignored, topic, again, plain };
      });
      assert.deepEqual(result.ignored, [[], [], [], []]);
      assert.match(result.topic[0], /^react-/);
      assert.equal(result.topic.length, 4);
      assert(!result.topic.some(x => x.startsWith('AlmanacLeaf-')));
      assert.deepEqual(result.again, result.topic);
      assert.equal(result.plain.length, 5);
      assert.match(result.plain[4], /^AlmanacLeaf-/);
      assert.equal(new Set(result.plain).size, 5);
      assert.deepEqual(errors, []);
      console.log(engine.name(), '按下立即准备 React，专题四份，转到普通月历只补日签；触屏、修饰键、中键、省流量均不触发');
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
