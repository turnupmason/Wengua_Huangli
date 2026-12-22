/**
 * fix15 td5（第七轮：今日、选日子、分享、付费入口）逐条照试用者原复现走（iPhone 17 WebKit 为主，时钟固定 2026-12-11 北京）。
 * 用法：node e2e/round15-td5.cjs <会员地址> <免费地址> <输出目录> [--report]（--report 只记录不失败，改前取证用）
 */
const fs = require('node:fs');
const path = require('node:path');
const { webkit, chromium, devices } = require('playwright');

const M = process.argv[2] || 'http://127.0.0.1:5581';
const F = process.argv[3] || 'http://127.0.0.1:5582';
const out = process.argv[4] || '.';
const report = process.argv.includes('--report');
fs.mkdirSync(out, { recursive: true });
const I17 = devices['iPhone 17'];
const J = {
  // u3「我们俩」（准备结婚）
  u3: { cur: 0, sets: [{ birth: '1998-05-20', nvBirth: '1999-08-15', lead: '丈夫', nanName: '阿哲', nvName: '小林', noHouse: true, places: [{ name: '新房', shan: '乾' }], kids: [{ name: '外甥', birth: '2026-11-20' }], elders: [{ name: '阿哲妈妈', year: 1972 }], pregnant: true, name: '我们俩', engaged: true }] },
  k22: { cur: 0, sets: [{ name: '我', single: true, sex: '男', birth: '1999-08-15', noHouse: true }] },
  k18: { cur: 0, sets: [{ birth: '1992-05-20', nanName: '李建国', nvName: '王丽', nvBirth: '1994-03-08', lead: '丈夫', shan: '子', places: [{ name: '新房', shan: '酉', newHome: true }], kids: [{ name: '李小宝', birth: '2026-11-12', sex: '男', time: '08:30' }], elders: [{ name: '爷爷', year: 1964 }, { name: '奶奶', year: 1966 }], name: '我们家' }] },
  k21: { cur: 0, sets: [{ name: '我们家', nanName: '阿傑', nvName: 'Jessica', lead: '妻子', birth: '1992-09-10', nvBirth: '1994-05-06', shan: '子', places: [{ name: '新房', shan: '乾', newHome: true }], elders: [{ name: '婆婆', year: 1966 }] }] },
  u5: { cur: 0, sets: [{ name: '我们家', birth: '1987-04-28', nvBirth: '1989-03-03', lead: '丈夫', shan: '子', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1938 }] }] },
  n1: { cur: 0, sets: [{ sex: '女', birth: '2006-05-20', noHouse: true, kids: [{ name: '团团', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1950 }], name: '我自己', single: true }] },
};
const results = [];
const check = (id, ok, info) => { results.push({ id, ok: !!ok, info }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} ${String(info).slice(0, 200)}`); };
let wk, cr;
async function open(base, hash, jk, o = {}) {
  const b = o.chromium ? cr : wk;
  const ctx = await b.newContext({ ...(o.chromium ? { viewport: { width: 390, height: 844 } } : I17), locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
  await ctx.addInitScript(([j]) => {
    const t0 = new Date('2026-12-11T10:00:00+08:00').getTime(); const RD = Date; const off = t0 - RD.now();
    globalThis.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [RD.now() + off])); } static now() { return RD.now() + off; } };
    try { if (j && !sessionStorage.getItem('td5')) { localStorage.setItem('huangli.jia.v2', JSON.stringify(j)); sessionStorage.setItem('td5', '1'); } } catch {}
    try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true }); Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch {}
  }, [J[jk] ?? null]);
  if (o.slow) await ctx.route('**/api/almanac**', async (r) => { await new Promise((x) => setTimeout(x, o.slow)); await r.continue(); });
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push(String(e)));
  await page.goto(base + '/' + hash);
  return { ctx, page };
}
const text = (p, sel = 'main') => p.locator(sel).first().innerText();
const copy = async (p) => { await p.locator('main button:has-text("复制文字")').first().click(); await p.waitForTimeout(700); await p.waitForFunction(() => !!window.__copied); return p.evaluate(() => window.__copied); };

(async () => {
  wk = await webkit.launch();
  cr = await chromium.launch();
  try {
    // T1 官网「开通会员」：#/pick?join=1 开通卡 4 秒内画出来（不只是在 DOM 里）。照 u3 原样：冷启动浏览器、不预置任何东西、
    // 不先 waitFor（可见性检查会逼 WebKit 重画），等 4 秒直接截；和不带 join 的选日子页一样就是没画出来。改前 WebKit 约一半次数没画出来，连跑 4 次
    for (const [eng, n] of [['webkit', 4], ['chromium', 1]]) {
      const shot = async (hash) => {
        const own = await (eng === 'chromium' ? chromium : webkit).launch();
        const ctx = await own.newContext({ ...(eng === 'chromium' ? { viewport: { width: 390, height: 844 } } : I17), locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
        const page = await ctx.newPage();
        await page.goto(F + '/' + hash);
        await page.waitForTimeout(4000);
        const s = await page.screenshot();
        await own.close();
        return s;
      };
      const ref = await shot('#/pick');
      let painted = 0;
      for (let k = 0; k < n; k++) { const a = await shot('#/pick?join=1'); if (!a.equals(ref)) painted++; if (k === 0) fs.writeFileSync(path.join(out, `T1-join-${eng}.png`), a); }
      check(`T1 join=1 开通卡 4 秒内画出来（${eng}）`, painted === n, `${painted}/${n} 次画出来`);
    }
    // T2 婚嫁 3/19 冲新娘
    {
      const { ctx, page } = await open(M, '#/pick?e=jiaqu&m=2027-03&d=2027-03-19', 'u3');
      await page.waitForTimeout(5000);
      const t = await text(page);
      const c = await copy(page);
      check('T2 页面不说冲新娘「只作提醒」', !/冲小林（属兔）：只作提醒|小林（属相相冲/.test(t) && /小林（已算进上面「婚嫁」的等级）/.test(t), (t.match(/家里属兔的：[^\n]*/) ?? [''])[0]);
      // 第八轮 T10：自用页采用「我家」称呼，对外分享仍隐去双方姓名。
      check('T2 本机时辰与理由按填写的称呼显示', /和小林（属兔）的生肖相冲/.test(t) && /小林出生年/.test(t), '');
      check('T2 分享不降两次、不带名字', /新娘/.test(c) && !/小林|阿哲/.test(c) && !/，降一等/.test(c), (c.match(/几部古书合看[^\n]*/) ?? [''])[0]);
      await ctx.close();
    }
    // T3 婚嫁 8/16：盘上未时标「不推荐」，文字不说「时辰盘上也没有不凶的」
    {
      const { ctx, page } = await open(M, '#/pick?e=jiaqu&m=2027-08&d=2027-08-16', 'u3');
      await page.waitForTimeout(5000);
      const t = await text(page);
      const wei = await page.evaluate(() => [...document.querySelectorAll('.zl-clock li')].find((li) => li.innerText.includes('未时'))?.innerText ?? '');
      check('T3 文字与时辰盘一致', !/十二个时辰都不合适|时辰盘上也没有不凶的/.test(t) && /不推荐/.test(wei), wei.replace(/\n/g, ' '));
      await ctx.close();
    }
    // T4 今日「出远门」跟常看出行的等级走（k22：2/8 次吉、12/23 平）
    for (const [d, jk] of [['2027-02-08', 'k22'], ['2026-12-23', null], ['2027-02-08', null]]) {
      const { ctx, page } = await open(M, `#/today?d=${d}`, jk);
      await page.waitForTimeout(4500);
      const t = await text(page);
      const tier = await page.locator('.today-quick button.is-often').filter({ hasText: '出远门' }).locator('b').innerText();
      check(`T4 ${d} ${jk ?? '不填'} 出行${tier}`, /^(上吉|次吉|平|凶|大凶)$/.test(tier) && (/凶/.test(tier) || !/不宜出远门/.test(t)), (t.match(/出远门\n[^\n]*/) ?? [''])[0].replace(/\n/g, ' '));
      await ctx.close();
    }
    // T5 归忌日今日分享提归忌；12/26 往亡「合起来只降一等」不再出现
    {
      const { ctx, page } = await open(M, '#/today?d=2026-12-18', 'k22');
      await page.waitForTimeout(4500);
      const c = await copy(page);
      // 第八轮 D9：分享写清出发与回程的区别。
      check('T5 12/18 页面提归忌，分享说明回程另挑', /归忌/.test(await text(page)) && /今天出门可以，回家、回程的另挑一天/.test(c), (c.match(/[^\n]*回程[^\n]*/) ?? [''])[0]);
      await ctx.close();
      const r = await open(M, '#/pick?e=chuxing&m=2026-12&d=2026-12-26', 'k22');
      await r.page.waitForTimeout(5000);
      const t = await text(r.page);
      check('T5 12/26 详情不说「合起来只降一等」', !/合起来只降一等/.test(t) && /不宜办，[^\n]*逢往亡日[^\n]*气往亡日/.test(t) && /和我很合也抵不掉/.test(await copy(r.page)), (t.match(/逢往亡日[^\n]*/) ?? [''])[0]);
      await r.ctx.close();
    }
    // T6 断网：常看的等级用存过的；没存过写「连上网后显示」
    {
      const { ctx, page } = await open(M, '#/today', 'k22');
      await page.waitForTimeout(4500);
      await ctx.setOffline(true);
      await page.locator('button[aria-label="后一天"]').first().click();
      await page.waitForTimeout(2500);
      const hero = await text(page, '.today-hero');
      check('T6 断网翻到明天：常看仍有等级', /出远门\s*(上吉|次吉|平|凶|大凶|另挑|看别天|(\d+月)?\d+日[好平])/.test(hero), hero.replace(/\n/g, ' ').slice(0, 80));
      await ctx.close();
      const r = await open(M, '#/today', 'k22');
      await r.page.waitForTimeout(800);
      await r.ctx.setOffline(true);
      await r.page.evaluate(() => { location.hash = '#/today?d=2027-03-20'; });
      await r.page.waitForTimeout(3000);
      const h2 = await text(r.page, '.today-hero').catch(() => '');
      check('T6 断网、没存过：写连上网后显示', /连上网后显示/.test(h2) || /网络断了/.test(await text(r.page)), h2.replace(/\n/g, ' ').slice(0, 120));
      await r.ctx.close();
    }
    // T7 交节日 1/5：先说宜忌按十二月；出远门不再另说「只避申、酉时」
    {
      const { ctx, page } = await open(M, '#/today?d=2027-01-05', 'k18');
      await page.waitForTimeout(4500);
      const t = await text(page);
      check('T7 1/5 交节说法与抬头辛丑月一致', /辛丑月/.test(t) && /宜忌按十二月看/.test(t) && !/白天仍按十一月，22:10 以后按十二月算/.test(t), (t.match(/22:10 交小寒：[^\n]*/) ?? [''])[0]);
      check('T7 1/5 出远门不另说只避申酉', !/出远门[^\n]*\n[^\n]*再避开申、酉时/.test(t), (t.match(/出远门\n[^\n]*/) ?? [''])[0].replace(/\n/g, ' '));
      await ctx.close();
    }
    // T8 推荐的好时辰不叫人避开（今日 12/11 何家同类；不填我家）
    {
      const { ctx, page } = await open(M, '#/today?d=2026-12-23', null);
      await page.waitForTimeout(4500);
      const t = await text(page);
      const c = await copy(page);
      check('T8 首屏与时辰卡不再「出远门避开」推荐的时辰', !/出远门避开|出远门的避开/.test(t) && !/出远门的避开/.test(c), (t.match(/好时辰：[^\n]*/) ?? [''])[0]);
      await ctx.close();
    }
    // T9 慢网：按我家的没到之前不先显示通用总评
    {
      const { ctx, page } = await open(M, '#/today', 'k18', { slow: 3000, chromium: true });
      await page.waitForTimeout(2500);
      const early = await text(page, '.leaf-sum').catch(() => '');
      await page.waitForTimeout(9000);
      const late = await text(page, '.leaf-sum').catch(() => '');
      check('T9 慢网先说「正在按…排」，到了再出总评', (/正在按/.test(early) || early === late) && !/正在按/.test(late), `${early.slice(0, 40)} → ${late.slice(0, 40)}`);
      await ctx.close();
    }
    // T10 从今日常看点进选日子：滚到那一天
    {
      const { ctx, page } = await open(M, '#/today?d=2026-12-11', 'k22');
      await page.waitForTimeout(4000);
      await page.locator('.today-hero button.is-often').first().click();
      await page.waitForTimeout(6000);
      const top = await page.evaluate(() => { const el = document.querySelector('.alm-side .leaf-sum'); return el ? el.getBoundingClientRect().top : 99999; });
      check('T10 点常看进来，那一天的结论在第一屏', top > 0 && top < 874, `结论 top=${Math.round(top)}`);
      await ctx.close();
    }
    // T12 同一天宜栏「按新房另算」不随搬家页、安床页换主事人
    {
      const lines = [];
      for (const e of ['banjia', 'anchuang']) {
        const { ctx, page } = await open(M, `#/pick?e=${e}&m=2027-01&d=2027-01-23`, 'k21', { chromium: true });
        await page.waitForTimeout(5000);
        // 只比对本事项的总评。日签另列的订婚等事项按各自的事主算。
        const t = await text(page, '.alm-verdict');
        lines.push(t);
        await ctx.close();
      }
      check('T12 安床页不再「为阿傑办的事，最多只算凶」、不再按阿傑另算', /和Jessica（属狗）的生肖三合/.test(lines[1]) && /冲阿傑（属猴）/.test(lines[1]) && !/为阿傑办的事/.test(lines[1]) && !/主要因为这天和阿傑的生肖（属猴）相冲/.test(lines[1]), lines[1].slice(0, 120));
    }
    // T19、T20 冲不主事的家人
    {
      const { ctx, page } = await open(M, '#/pick?e=kaoshi&m=2026-12&d=2026-12-16', 'n1', { chromium: true });
      await page.waitForTimeout(5000);
      const t = await text(page);
      check('T19 考试详情不提冲团团（冲煞一栏照列）', !/冲团团（属马）[，：]/.test(t) && /家里属马的：团团/.test(t), (t.match(/对「考试面试」来说[^\n]*/) ?? [''])[0]);
      await ctx.close();
      const a = await open(M, '#/today?d=2027-01-05', 'u5');
      await a.page.waitForTimeout(4500);
      const ta = await text(a.page);
      const b = await open(M, '#/pick?e=chuxing&m=2027-01&d=2027-01-05', 'u5', { chromium: true });
      await b.page.waitForTimeout(5000);
      const tb = await text(b.page);
      const S = '这天正冲奶奶（戊寅年生，属虎）：当天留意即可';
      check('T20 今日、选日子同一句', ta.includes(S) && tb.includes(S), '');
      await a.ctx.close();
      await b.ctx.close();
    }
  } finally {
    await wk.close();
    await cr.close();
  }
  fs.writeFileSync(path.join(out, 'round15-td5.json'), JSON.stringify(results, null, 1));
  const bad = results.filter((r) => !r.ok);
  console.log(`\n${results.length - bad.length}/${results.length} ok`);
  if (bad.length && !report) process.exit(1);
})();
