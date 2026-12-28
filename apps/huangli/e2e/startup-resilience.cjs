// 本机托管 build:site，在弱网、文件损坏、已有资料与海外时区核对启动行为。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const base = new URL(process.argv[2]);
if (!['127.0.0.1','localhost'].includes(base.hostname)) throw Error('只用本地服务器');
const [,date,,id] = /var range = '([0-9-]+),([0-9-]+),([a-f0-9]+)'/.exec(readFileSync('dist/index.html','utf8'));
const url = base + '#/today?d=' + date;
const daily = '**/daily/' + id + '/' + date + '.json';
const options = { locale:'zh-CN', timezoneId:'Asia/Shanghai', serviceWorkers:'block', viewport:{ width:390, height:844 } };

async function checks(engine) {
  const b = await engine.launch();
  const errors = [];
  const page = async (extra = {}) => {
    const p = await b.newPage({ ...options, ...extra });
    p.on('pageerror', e => errors.push(e.message));
    return p;
  };
  const ready = async p => {
    await p.locator('.leaf-yiji').waitFor();
    await p.locator('.leaf-hours button').first().waitFor();
    await p.locator('.today-quick b').first().waitFor();
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth),390);
  };
  try {
    for (const kind of ['css','js']) {
      const p = await page();
      await p.route('**/assets/index-*.' + kind, r => r.abort(), { times:1 });
      await p.goto(url,{ waitUntil:'domcontentloaded' });
      const retry = p.getByRole('button',{ name:'重试', exact:true }).first();
      await retry.waitFor({timeout:18000});
      assert.equal(await p.locator('.app-head').count(),0);
      assert.ok((await retry.boundingBox()).height >= 44);
      await retry.click();
      await ready(p);
      await p.close();
      console.log(engine.name(), kind, '失败后重试保留日期');
    }
    for (const scenario of ['cold','bad','offline','overseas','fallback-zone','saved','late']) {
      if (engine === webkit && ['bad','late'].includes(scenario)) continue;
      const p = await page(scenario === 'overseas' ? {timezoneId:'America/New_York'} : scenario === 'fallback-zone' ? {timezoneId:'Asia/Kathmandu'} : {});
      const seen = [];
      p.on('request', r => seen.push(new URL(r.url())));
      if (scenario === 'saved') await p.addInitScript(() => localStorage.setItem('huangli.jia.v2',JSON.stringify({cur:0,sets:[{birth:'1985-06-12',shan:'子'}]})));
      if (scenario === 'bad') await p.route(daily, r => r.fulfill({json:{date, rules:'old', leaf:{date:'1901-02-19'}}}));
      if (scenario === 'offline') await p.route(daily, r => r.abort());
      if (scenario === 'late') await p.route(daily, async r => { await new Promise(done => setTimeout(done,5200)); await r.abort().catch(()=>{}); });
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await ready(p);
      const target = seen.filter(u => u.searchParams.get('d') === date);
      const count = suffix => target.filter(u => u.pathname.endsWith(suffix)).length;
      assert.equal(seen.filter(u => u.pathname.includes('/daily/') && !u.pathname.includes('/first-') /* 先摆的第一屏另算 */).length, scenario === 'saved' ? 0 : 1);
      assert.equal(count('/day'), ['cold','overseas','fallback-zone'].includes(scenario) ? 0 : 1);
      assert.equal(count('/ziliao'), ['cold','overseas'].includes(scenario) ? 0 : 1);
      if (scenario === 'fallback-zone') assert.ok(target.some(u => u.searchParams.get('tz') === '345'));
      const saved = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('huangli.days.v2') || '{}')).map(v=>v.date));
      assert.ok(saved.includes(date));
      await p.close();
      console.log(engine.name(), scenario, '日期与回退通过');
    }
    assert.deepEqual(errors,[]);
  } finally { await b.close(); }
}
(async()=>{ await checks(chromium); await checks(webkit); })().catch(e=>{console.error(e);process.exitCode=1});
