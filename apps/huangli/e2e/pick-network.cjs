// node e2e/pick-network.cjs http://127.0.0.1:端口/huangli/app/ [截图目录]
// 使用本地官网构建和免费 API，拦截月历、离线计算和分享资源，不访问生产账号。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');
const base = new URL(process.argv[2]);
if (!['localhost','127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');
const html = readFileSync('dist/index.html','utf8');
const files = JSON.parse(/window.__huangliMonthFiles = (\{[^;]+\});/.exec(html)[1]);
const month = Object.keys(files).sort()[4]; // 使用入口内置两个月之后的第一个月，确实覆盖独立文件和接口回退。
const day = month + '-15';
const root = base.href + '#/pick?e=banjia';
// 小模块合并后农历库可能和交节模块同包。按库的实际内容定位，另断言未被首屏预载。
const lunar = readdirSync('dist/assets').find(x => {
  if (!x.endsWith('.js')) return false;
  const js = readFileSync('dist/assets/' + x, 'utf8');
  return js.includes('LunarYear') && js.includes('getDayYi') && js.includes('getJieQiTable');
});
assert(lunar, '需要能定位农历计算库');
assert(!html.includes(lunar), '首屏不能同步预载农历库');
const grid = '.alm-grid .alm-cell';
const cell = (p,d) => p.locator(grid+'[data-date="'+d+'"]');
const shots = process.argv[3];
async function exercise(engine) {
  const b = await engine.launch();
  const errors = [];
  const page = async (width=320) => {
    const p = await b.newPage({serviceWorkers:'block', locale:'zh-CN', timezoneId:'Asia/Shanghai',
      viewport:{width,height:780}, isMobile:true, hasTouch:true, colorScheme:width===320?'dark':'light'});
    p.setDefaultTimeout(14000);
    p.on('pageerror',e=>errors.push(e.message));
    return p;
  };
  try {
    const p = await page();
    const calls=[];
    p.on('request',r=>calls.push(new URL(r.url()).pathname));
    await p.route('**/assets/'+lunar, r=>r.abort());
    await p.addInitScript(()=>localStorage.setItem('huangli.month.v1', JSON.stringify({'other':[]})));
    await p.goto(root+'&d='+day);
    await cell(p,day).waitFor();
    assert.equal(calls.filter(x=>x.includes('/month-')).length,1);
    assert(!calls.some(x=>x.includes('shareImage-')||x.includes('shangma-')||x.includes('lunarManyue-')));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
    await cell(p,day).focus();
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.date),month+'-16');
    if(shots) await p.screenshot({path:path.join(shots,'qa8-'+engine.name()+'-calendar.png')});
    await p.close();
    console.log(engine.name(),'只带日期的链接、其他月缓存、农历库加载失败、键盘右移通过');

    const slow = await page(390);
    let release;
    const held = new Promise(resolve=>release=resolve);
    await slow.route('**/assets/month-*.json',async r=>{await held;await r.abort().catch(()=>{});});
    await slow.route('**/api/almanac/month**',async r=>{await held;await r.continue().catch(()=>{});});
    await slow.addInitScript(() => {
      // 从选日页面挂载开始量，排除浏览器启动和脚本下载时间。
      const check = new MutationObserver(() => {
        // 同一轮 DOM 提交里查两次 performance.now() 也可能相差 0.1 毫秒。
        // 直接断言首次观察到网格时就有可点日期。
        const grid = document.querySelector('.alm-grid');
        if (!grid) return;
        window.firstGridEnabled = !!grid.querySelector('.alm-cell:enabled');
        check.disconnect();
      });
      check.observe(document, { childList:true, subtree:true });
    });
    await slow.goto(root+'&m='+month);
    await cell(slow,day).waitFor();
    assert(!await slow.evaluate(()=>localStorage.getItem('huangli.month.v1')));
    assert.equal(await slow.evaluate(() => window.firstGridEnabled), true, '第一批可点日期应随月历一起出现');
    const position = () => cell(slow,day).evaluate(el => el.getBoundingClientRect().top + scrollY);
    const before = await position();
    await slow.waitForTimeout(1450);
    assert(Math.abs(await position() - before) < 1, '慢网提示不能推走公历格子');
    await cell(slow,day).click();
    await slow.waitForFunction(d=>location.hash.includes('d='+d),day);
    release();
    await slow.waitForFunction(d=>localStorage.getItem('huangli.month.v1')?.includes(d),day);
    assert(slow.url().includes('d='+day));
    const end = new Date(month+'-01T00:00:00Z');
    end.setUTCMonth(end.getUTCMonth()+1);
    const next = end.toISOString().slice(0,10);
    const last = new Date(+end-86400000).toISOString().slice(0,10);
    await cell(slow,last).focus();
    await slow.keyboard.press('ArrowRight');
    await slow.waitForFunction(d=>document.activeElement?.dataset.date===d,next);
    await slow.keyboard.press('Enter');
    await slow.waitForFunction(d=>location.hash.includes('d='+d),next);
    assert.equal(await slow.evaluate(()=>document.documentElement.scrollWidth),390);
    await slow.close();
    console.log(engine.name(),'月历挂起先选日、迟到数据保留选中日、键盘跨月回车通过');
    assert.deepEqual(errors,[]);
  } finally { await b.close(); }
}
(async()=>{for(const e of [chromium,webkit])await exercise(e);})().catch(e=>{console.error(e);process.exitCode=1;});
