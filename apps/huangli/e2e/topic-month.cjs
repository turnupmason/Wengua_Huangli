// node e2e/topic-month.cjs http://127.0.0.1:端口/huangli/app/ （本地官网构建和月历 API）
const { chromium, webkit } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost','127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
const html = readFileSync('dist/index.html','utf8');
const files = JSON.parse(/window.__huangliMonthFiles = (\{[^;]+\});/.exec(html)[1]);
const month = Object.keys(files).sort()[4]; // 使用入口内置两个月之后的第一个月，确实覆盖独立文件和接口回退。
const day = month + '-15';
const dest = base + '#/pick?e=banjia&m=' + month + '&d=' + day;
async function run(browser, mode) {
  const p = await browser.newPage({ serviceWorkers: 'block', locale: 'zh-CN', timezoneId: 'Asia/Shanghai',
    viewport: {width:320,height:720}, isMobile: true, hasTouch: true });
  const calls = [], errors = [];
  // WebKit 在刷新、后退时，把取消掉的同源请求也报成「due to access control checks」；同源没有跨站可言，只放过这一种
  p.on('pageerror', e => { if (!/\/huangli\/(app\/)?api\/\S+ due to access control checks/.test(e.message)) errors.push(e.message); });
  p.on('request', req => calls.push(new URL(req.url()).pathname));
  if (mode === 'missing') await p.route('**/assets/month-*.json', r => r.fulfill({status:503}));
  if (mode === 'bad') await p.route('**/assets/month-*.json', r => r.fulfill({json:{month:'1998-06',cells:[]}}));
  // 拦截一直开着、只拒第一次：用 times:1 时，撤掉拦截那一刻还在路上的请求不会报出来，日签那条就对不上（第十一轮）
  let refused = 0;
  if (mode === 'retry') await p.route('**/assets/PickView-*.js', r => (refused++ ? r.continue() : r.abort()));
  if (mode === 'slow') await p.route('**/assets/month-*.json', async r => {
    await new Promise(done => setTimeout(done, 4200));
    await r.abort().catch(()=>{});
  });
  await p.goto(dest);
  const cell = p.locator('.alm-grid .alm-cell[data-date="' + day + '"]');
  const retry = p.locator('.alm-state[role=alert]').getByRole('button', {name:'重试'});
  await cell.or(retry).first().waitFor();
  if (await retry.isVisible()) await retry.click();
  await cell.first().waitFor();
  // 慢网时会先出现本机公历，原始月历到达并落盘后再核对接口次数，不能把首个格子当成联网完成。
  await p.waitForFunction(d => localStorage.getItem('huangli.month.v1')?.includes(d), day);
  const summary = () => [calls.filter(x=>/\/assets\/month-.*\.json$/.test(x)).length,calls.filter(x=>x.endsWith('/api/almanac/month')).length];
  const fallback = ['missing','bad','slow'].includes(mode);
  assert.equal(summary()[1], Number(fallback), mode + ' 月历接口次数');
  assert.equal(summary()[0],1,mode + ' 静态月历次数');
  // 专题指定日若在发布快照内，可提前读取当日精简宜忌。禁止误取整份日签或其他日期。
  const daily = calls.filter(x=>x.includes('/daily/'));
  const range = /var range = '([^']+)'\.split/.exec(html)?.[1].split(',');
  const leaf = range?.length === 3 && day >= range[0] && day <= range[1];
  assert.deepEqual(daily, leaf ? [new URL('daily/' + range[2] + '/leaf-' + day + '.json', base).pathname] : []);
  if (mode === 'normal') {
    assert.equal(calls.filter(x=>/\/PickView-[\w-]+\.js/.test(x)).length,1);
    assert(calls.findIndex(x=>x.includes('/month-')) < calls.findIndex(x=>x.endsWith('/api/entitlement')));
    const old = calls.length;
    await p.reload();
    await cell.first().waitFor();
    assert.equal(calls.slice(old).filter(x=>x.includes('/month-') || x.endsWith('/api/almanac/month')).length,0);
  }
  assert(p.url().includes('d='+day));
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),mode,summary(),day,'OK');
  await p.close();
}
(async()=>{
 for(const engine of [chromium,webkit]){
   const b=await engine.launch();
   try {for(const mode of ['normal','missing','bad','slow','retry']) await run(b,mode);}
   finally {await b.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
