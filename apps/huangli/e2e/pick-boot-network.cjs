// 在正式站构建暂扣 React，检查网络层顺序、丢失 load 事件和离开页面。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('仅限本地测试');
(async () => {
  const b = await chromium.launch();
  try {
    for (const mode of ['cached', 'deadline', 'changed', 'fast', 'dated', 'failed', 'cssFailed']) {
      const p = await b.newPage({locale:'zh-CN',serviceWorkers:'block'});
      const requests = [], errors = [];
      let resume;
      const hold = new Promise(r => {resume = r});
      try {
        await p.addInitScript(mode => Object.defineProperty(navigator,'connection',{value:{downlink:mode==='fast'?9:2,effectiveType:'4g'}}),mode);
        p.on('request', r => requests.push(new URL(r.url()).pathname));
        p.on('pageerror', e => errors.push(e.message));
        const reactEvents = [];
        for (const event of ['request', 'requestfailed', 'response']) {
          p.on(event, r => {
            if (new URL(r.url()).pathname.includes('/react-')) reactEvents.push(event);
          });
        }
        await p.route('**/assets/react-*.js', async r => {await hold;await (mode==='failed'?r.abort():r.continue()).catch(()=>{})});
        const leaf = () => requests.filter(s => s.includes('/AlmanacLeaf-')).length;
        if(mode==='cssFailed') await p.route('**/assets/index-*.css',r=>r.abort());
        const ready = p.waitForRequest('**/assets/PickView-*.js');
        await p.goto(base.href+'#/pick'+(mode==='dated'?'?d=2027-01-12':''),{waitUntil:'commit'});
        await ready;
        await p.waitForFunction(()=>document.querySelector('link[data-page-hint]'));
        if (mode==='fast'||mode==='dated') {
          await p.waitForFunction(()=>document.querySelector('link[href*="/AlmanacLeaf-"]'));
        } else {
          assert.equal(leaf(),0);
          if(mode==='changed')await p.evaluate(()=>location.hash='#/today');
          if(mode==='deadline')await p.waitForFunction(()=>document.querySelector('link[href*="/AlmanacLeaf-"]'));
          if(mode==='changed'){await p.waitForTimeout(1350);assert.equal(leaf(),0)}
        }
        if(mode!=='cssFailed') resume();
        if(mode==='failed'||mode==='cssFailed'){
          await p.locator('.boot-main [role=status] button').waitFor();
          await p.waitForTimeout(1300);
          assert.equal(leaf(),0);
        } else {
          await p.locator(mode==='changed'?'.today-hours':'.alm-grid').first().waitFor();
          await p.locator('.leaf-yiji').first().waitFor({state:'attached'});
          assert.equal(leaf(),1);
          assert.deepEqual(errors,[]);
        }
        const attempts = requests.filter(s => s.includes('/react-')).length;
        if (mode === 'failed') {
          // Chromium 可能在预载已经失败后才解析到 import。只允许失败后重试一次，
          // 不能并行重复请求，也不能有成功响应。正常路径仍严格要求只有一次请求。
          const aborted = ['request', 'requestfailed'];
          assert.deepEqual(reactEvents, attempts === 2 ? [...aborted, ...aborted] : aborted);
        } else {
          assert.equal(attempts, 1);
        }
        console.log(mode, 'React 请求', attempts, '次，响应', reactEvents.filter(e => e === 'response').length, '次，日签正文请求', leaf(), '次');
      } finally {resume();await p.close()}
    }
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
