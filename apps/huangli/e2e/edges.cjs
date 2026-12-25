/**
 * 极端情况逐屏查（第三十三批第 8 组）：node e2e/edges.cjs <地址> <方式> [页名正则]。只列不对的；有就退出码 1。JOBS= 几页一起开（默认 2）。
 *   net     接口回 500、空壳、半截、网页、连不上：每屏最多一处「重试」，点一次全好。NET=500|empty|null|half|html|abort 只试一种
 *   store   不让存、存满、每一项都存坏：打得开、不露代码。STORE=deny|full|bad 只试一种
 *   rich    名字 30 字带表情、60 件事、5 套「我家」：不横滑、不出界。W=320 FS=超大 DARK=1 FORCED=1 另加尺寸、字号、深色、强制颜色
 *   leak    名字、问的事、网址参数里塞脚本：不会跑；请求、控制台、标签上不带名字生日；没有第三方请求
 *   a11y    标题层级、没名字的按钮和图、指空的 aria、重复的 id、读不到却停得住的
 *   wechat  微信里存图、放日历、存一份：不下载、不说存好了
 */
const { webkit, chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const { STATES } = require('./screens.cjs');
const [,, base, mode, only = ''] = process.argv, env = process.env, SHOT = env.SHOT; // SHOT=目录：不对的截图留下
const day = (n) => new Date(Date.parse('2026-12-24T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// ---------------------------------------------------------------- 造的资料（全是虚构）
const LONG = '欧阳慕容诸葛司马上官夏侯令狐皇甫尉迟公孙轩辕宇文长孙独孤南宫甲', EN = 'Wolfeschlegelsteinhausenbergerdorff', EMO = '👨‍👩‍👧‍👦小糯米团子🍡', many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const EVS = ['titou', 'banjia', 'jiaqu', 'kaiye', 'qiyue', 'zhuangxiu', 'chuxing', 'anchuang', 'dongtu', 'kaoshi', 'anmen', 'yanke'], PICKED = Object.fromEntries(EVS.map((e, i) => [e, many(5, (k) => day(1 + i + k * 13)).sort()]));
const RICH = {
  'huangli.jia.v2': { cur: 0, sets: [{ name: LONG.slice(0, 12), birth: '1988-06-15', time: '09:30', nvBirth: '1990-03-03', nvTime: '23:40', nanName: LONG.slice(0, 10), nvName: 'Alexandria', shan: '子',
    kids: [{ name: '👶小糯米团子🍡', birth: '2019-05-06', sex: '女' }, { name: EN.slice(0, 8), birth: '2021-02-04', time: '10:00' }, { name: LONG.slice(0, 8), birth: '2022-08-08' }, { name: '小六', birth: '2027-03-15' }],
    elders: [{ name: '欧阳老太爷外公公', year: 1938, lunar: '12-30' }, { name: 'Grandma💐', year: 1941, lunar: '1-1' }], places: [{ name: '欧阳慕容记奶茶甜品分店', shan: '午', shop: true, partner: { name: LONG.slice(10, 18), year: 1985 } }, { name: 'NewHouse🏠', shan: '亥', newHome: true }] },
  ...[LONG.slice(0, 12), EMO, EN.slice(0, 12), '第5套'].map((name, i) => ({ name, birth: `198${i}-0${i + 1}-1${i}` }))] },
  'huangli.family.v1': many(24, (i) => ({ id: 'f' + i, kind: ['birth', 'ji', 'wed', 'move', 'open', 'other', 'god'][i % 7], name: [LONG.slice(0, 12), EMO, EN.slice(0, 12), '外婆'][i % 4], m: (i % 12) + 1, d: ((i * 7) % 29) + 1, from: `19${60 + i}-0${(i % 9) + 1}-1${i % 9}` })),
  'huangli.picked.v1': PICKED, 'huangli.picked.info.v1': Object.fromEntries(EVS.map((e, i) => [`${e}|${PICKED[e][0]}`, { n: [LONG.slice(0, 20), '👰‍♀️领证🎉', 'Graduation'][i % 3] }])),
  'huangli.kept.v1': { next: many(12, (i) => ({ name: ['信用卡还款', LONG.slice(0, 20), EN][i % 3] + i, date: day(3 + i * 4), hash: `#/today?d=${day(3 + i * 4)}` })) },
  'huangli.gifts.v1': Object.fromEntries(many(60, (i) => ['g' + i, { who: [LONG.slice(0, 12), '👵二姨', '阿强'][i % 3], ...(i % 2 ? { in: true } : {}), n: [99999999, 600, 88.88][i % 3], what: ['结婚', '过年红包'][i % 2], date: day(-i * 9) }])),
  'huangli.shun.v1': Object.fromEntries(many(400, (i) => [day(-i - 1), { v: [1, 0, -1][i % 3], ...(i % 9 ? {} : { n: '👍\n' + LONG }) }])),
  'huangli.asks': many(50, (i) => ({ q: [LONG + '能不能过', EN + EN][i % 2] + i, date: day(-i), time: '09:30', gong: ['大安', '留连', '速喜'][i % 3], at: day(-i) })), 'huangli.dreams': many(50, (i) => ({ q: ['梦见' + LONG, '梦见👻追我'][i % 2] + i, date: day(-i), head: '多半是心里惦记着' })),
  'huangli.ta.v1': { name: LONG.slice(0, 8), birth: '1991-04-05' },
};
// 记号「暗记」和这几个生日不许出现在请求、控制台、标签里
const X = '<img src=x onerror="__xss=1">', XS = '<svg onload=__xss=1>', SECRET = /暗记|1988-?06-?15|1990-?03-?03|2019-?05-?06|1991-?04-?05|1961-?02-?16|09:37|23:41/;
const EVIL = {
  'huangli.jia.v2': { cur: 0, sets: [{ name: XS, birth: '1988-06-15', time: '09:37', nvBirth: '1990-03-03', nvTime: '23:41', nanName: '暗记甲', nvName: '暗记乙', shan: '子', kids: [{ name: '暗记娃', birth: '2019-05-06' }], elders: [{ name: '暗记爷', year: 1938 }], places: [{ name: '暗记店', shan: '午', shop: true }] }] },
  'huangli.family.v1': [{ id: 'a', kind: 'birth', name: X, m: 1, d: 2, from: '1961-02-16' }, { id: 'b', kind: 'ji', name: '暗记婆', m: 11, d: 20 }], 'huangli.picked.v1': { titou: ['2026-12-28'] }, 'huangli.picked.info.v1': { 'titou|2026-12-28': { n: X } },
  'huangli.kept.v1': { next: [{ name: X, date: '2026-12-30', hash: 'javascript:__xss=1' }, { name: '暗记还款', date: '2026-12-29', hash: '#/today' }] }, 'huangli.gifts.v1': { g: { who: X, n: 600, what: '结婚', date: '2026-12-01' }, h: { who: '暗记姨', in: true, n: 88, what: X, date: '2026-12-02' } },
  'huangli.asks': [{ q: X + '能过吗', date: '2026-12-24', time: '09:30', gong: '大安', at: '2026-12-24' }], 'huangli.dreams': [{ q: '梦见' + X, date: '2026-12-24', head: X }], 'huangli.ta.v1': { name: '暗记他', birth: '1991-04-05' }, 'huangli.shun.v1': { '2026-12-23': { v: 1, n: X } },
};
const u = encodeURIComponent, URLS = [`#/pick?e=banjia&m=2027-01&n=${u(X)}&p=${u(X)}`, `#/today?d=${u(X)}`, `#/pick?m=${u(X)}`, `#/dianji/search?q=${u(X)}`, `#/tuisuan/${u(X)}`, `#/pro?c=${u(X)}`, `#/tuisuan/xiaoliuren?q=${u(X)}`, `#/today?jia=1&back=${u('javascript:__xss=1')}`, `#/pick?e=jiaqu&hs=${u(X)}&v=${u(X)}&f=${u(X)}`, `#/dianji/book?b=${u(X)}`, '#/%E0%A4%A', '#/today?d=%', '#/pick?e=%E0%A4%A']
  .map((hash, i) => ({ name: '网址' + (i + 1), hash, ls: {}, at: '2026-12-24T10:00', short: true }));
const BAD = ['', '{', 'null', '[]', '{}', '"x"', '7', '[null]', '[{}]', '{"a":null}', 'undefined', '{"sets":[null],"cur":0}', '{"2026-12-24":null}'];
const KEYS = Object.keys(eval('(' + /export const STORE_KEYS[^=]*= (\{[\s\S]*?\n\});/.exec(fs.readFileSync(path.join(__dirname, '../src/services/keep.ts'), 'utf8'))[1] + ')')).filter((k) => !/ent\.last/.test(k)).map((k) => k.replace(/^huangli\.ziliao\.v\*$/, 'huangli.ziliao.v14').replace('who:*', 'who:banjia').replace('shareNote.*', 'shareNote.x'));

// ---------------------------------------------------------------- 开一页
const str = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
async function open(b, st, { ls = {}, init, arg, route, ctx: more } = {}) {
  const w = +env.W || 402, ctx = await b.newContext({ viewport: { width: w, height: +env.H || 874 }, hasTouch: w < 700, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', serviceWorkers: 'block', colorScheme: env.DARK ? 'dark' : 'light', ...(env.FORCED ? { forcedColors: 'active' } : {}), ...more });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push('报错 ' + e.message.slice(0, 160)));
  await page.clock.install({ time: new Date(`${st.at}:00+08:00`) });
  await page.addInitScript(([o, f]) => { try { for (const [k, v] of Object.entries(o)) localStorage.getItem(k) ?? localStorage.setItem(k, v); if (f) localStorage.setItem('huangli.fs', f); } catch { /* 不让存 */ } }, [str({ ...st.ls, ...ls }), env.FS || '']);
  if (init) await page.addInitScript(init, arg); if (route) await page.route(/\/(api|kb|daily)\//, route);
  return { ctx, page, errs };
}
const settle = async (page, n = 14, step = 400) => { for (let i = 0; i < n; i++) { await page.clock.runFor(step).catch(() => {}); await page.waitForTimeout(110); } };
const look = (page) => page.evaluate(() => { const m = document.querySelector('main'), t = (m || document.body).innerText.trim(), shown = (x) => x.checkVisibility(); return { len: t.length, bad: [/这一页没打开/.test(t) && '整页没打开', !m && '没画出来', /undefined|NaN|\[object/.test(t) && '露出代码 ' + /.{0,12}(undefined|NaN|\[object).{0,12}/.exec(t)[0]].filter(Boolean), retry: [...document.querySelectorAll('button')].filter((x) => shown(x) && /重试/.test(x.innerText)).length }; });

// ---------------------------------------------------------------- 六种
const MODES = {
  async net(b, st) {
    const out = []; for (const how of env.NET ? [env.NET] : ['500', 'empty', 'null', 'half', 'html', 'abort']) {
      let on = true; const body = { 500: '{"error":"x"}', empty: '{}', null: 'null', html: '<html><body>请先登录 Wi-Fi</body></html>' };
      const { ctx, page, errs } = await open(b, st, { route: async (r) => { if (!on) return r.continue().catch(() => {}); if (how === 'abort') return r.abort(); if (how === 'half') { const x = await r.fetch().catch(() => null); if (!x) return r.abort(); const t = await x.text(); return r.fulfill({ status: 200, contentType: 'application/json', body: t.slice(0, t.length >> 1) }); } return r.fulfill({ status: how === '500' ? 500 : 200, contentType: how === 'html' ? 'text/html' : 'application/json', body: body[how] }); } });
      await page.goto(`${base}/${st.hash}`); await settle(page, 24, 1400); const a = await look(page); on = false;
      const btn = page.locator('button', { hasText: '重试' }).filter({ visible: true }).first(); if (await btn.count()) await btn.click(); else await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await settle(page, 20, 800); const z = await look(page); const say = [...a.bad, a.retry > 1 && `${a.retry} 处「重试」`, ...z.bad.map((x) => '好了以后' + x), z.retry && '点一次「重试」没全好', ...errs].filter(Boolean); if (say.length) out.push(`${how}：${say.join('，')}`); await done(ctx, page, st.name + '-' + how, say.length); }
    return out;
  },
  async store(b, st) {
    const out = []; for (const [how, v] of [['deny'], ['full'], ...BAD.map((x) => ['bad', x])].filter(([h]) => !env.STORE || h === env.STORE)) {
      const { ctx, page, errs } = await open(b, st, { arg: [how, KEYS, v], init: ([h, keys, x]) => {
        if (h === 'deny') for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } });
        if (h === 'full') Storage.prototype.setItem = () => { throw new DOMException('QuotaExceededError', 'QuotaExceededError'); };
        if (h === 'bad') for (const k of keys) localStorage.setItem(k, x);
      } });
      await page.goto(`${base}/${st.hash}`); await settle(page, 12); const a = await look(page), say = [...a.bad, a.len < 40 && '空白', ...errs].filter(Boolean); if (say.length) out.push(`${how}${v === undefined ? '' : ` ${v || '空字'}`}：${say.join('，')}`); await done(ctx, page, st.name + '-' + how, say.length); }
    return out;
  },
  async rich(b, st) {
    const { ctx, page, errs } = await open(b, st, { ls: RICH }); await page.goto(`${base}/${st.hash}`); await settle(page); const a = await look(page);
    const wide = await page.evaluate(() => { const W = document.documentElement.clientWidth, out = []; if (document.documentElement.scrollWidth > W + 1) out.push(`整页能横滑 ${document.documentElement.scrollWidth}/${W}`);
      for (const e of document.querySelectorAll('main *, header *, .app-tabbar *')) { const r = e.getBoundingClientRect(); if (e.children.length || !r.width || !r.height || !e.checkVisibility() || e.closest('.sr, [hidden], [aria-hidden=true]')) continue; let clip = false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) { clip = true; break; } if (!clip && (r.right > W + 1.5 || r.left < -1.5)) out.push(`出界「${e.innerText.slice(0, 20)}」${Math.round(r.left)}–${Math.round(r.right)}`); } return out.slice(0, 5); });
    const say = [...a.bad, ...wide, ...errs]; await done(ctx, page, st.name, say.length); return say;
  },
  async leak(b, st) {
    const say = new Set(), { ctx, page, errs } = await open(b, st, { ls: EVIL }); const dec = (t) => { try { return decodeURIComponent(t); } catch { return t; } };
    page.on('request', (r) => { const x = new URL(r.url()); if (/^http/.test(x.protocol) && x.origin !== new URL(base).origin) say.add('第三方请求 ' + x.origin); const m = SECRET.exec([dec(x.pathname + x.search), dec(r.postData() || ''), dec(r.headers().referer || '')].join(' ')); if (m) say.add(`请求里带出「${m[0]}」${x.pathname}`); });
    page.on('console', (m) => { const k = SECRET.exec(m.text()); if (k) say.add(`控制台带出「${k[0]}」`); }); page.on('dialog', (d) => { say.add('跳出对话框'); void d.dismiss(); });
    await page.goto(`${base}/${st.hash}`).catch(() => {}); await settle(page); await page.evaluate(() => document.querySelectorAll('main details:not([open])').forEach((d) => { d.open = true; })); await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({ ran: window.__xss, el: document.querySelectorAll('img[src="x"], svg[onload], a[href^="javascript:"]').length, title: document.title })), a = await look(page); if (r.ran || r.el) say.add('塞的脚本成了真的'); if (SECRET.test(r.title)) say.add('标签上带出 ' + r.title); if (a.len < (st.short ? 8 : 40)) say.add('空白');
    const all = [...say, ...a.bad, ...errs]; await done(ctx, page, st.name, all.length); return all;
  },
  async a11y(b, st) {
    const { ctx, page, errs } = await open(b, st); await page.goto(`${base}/${st.hash}`); await settle(page); await page.evaluate(() => document.querySelectorAll('main details:not([open])').forEach((d) => { d.open = true; })); await page.waitForTimeout(300);
    const say = await page.evaluate(() => { const vis = (e) => e.checkVisibility() && !e.closest('[aria-hidden=true],[inert],[hidden]'), txt = (e) => (e.innerText || e.textContent || '').replace(/[\u200b\s]+/g, ' ').trim(), out = [];
      const name = (e) => { const by = e.getAttribute('aria-labelledby'); if (by) return by.split(/\s+/).map((i) => document.getElementById(i)?.textContent ?? '').join(' ').trim(); if (e.getAttribute('aria-label')) return e.getAttribute('aria-label').trim(); if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) return [...(e.labels || [])].map(txt).join(' ') || e.title; if (e.tagName === 'IMG') return e.alt; const c = e.cloneNode(true); c.querySelectorAll('[aria-hidden=true]').forEach((x) => x.remove()); return (c.textContent || '').replace(/[\u200b\s]+/g, '') || e.title; };
      const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter(vis).map((h) => [+(h.getAttribute('aria-level') || h.tagName[1]), txt(h).slice(0, 16)]); const n1 = heads.filter(([l]) => l === 1).length; if (n1 !== 1) out.push(`${n1} 个一级标题`); heads.forEach(([l, t], i) => { if (i && l > heads[i - 1][0] + 1) out.push(`标题跳级 h${heads[i - 1][0]}→h${l}「${t}」`); });
      for (const e of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button]')) if (vis(e) && !name(e)) out.push('没名字 ' + e.outerHTML.slice(0, 90));
      for (const e of document.querySelectorAll('img, svg, canvas')) if (vis(e) && !e.closest('button,a,summary,[aria-label]') && e.getAttribute('alt') === null && !e.getAttribute('aria-label') && !e.querySelector('title')) out.push('图没说明 ' + e.outerHTML.slice(0, 70));
      for (const a of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for']) for (const e of document.querySelectorAll(`[${a}]`)) for (const i of e.getAttribute(a).split(/\s+/)) if (i && !document.getElementById(i)) out.push(`指空 ${a}=${i}`);
      const ids = {}; for (const e of document.querySelectorAll('[id]')) ids[e.id] = (ids[e.id] || 0) + 1; for (const [k, n] of Object.entries(ids)) if (n > 1) out.push(`id 重复 ${k}×${n}`);
      for (const e of document.querySelectorAll('[aria-hidden=true] :is(button,a[href],input,select,textarea), :is(button,a[href],input)[aria-hidden=true]')) if (e.checkVisibility() && e.tabIndex >= 0 && !e.closest('[inert]')) out.push('藏着却停得住 ' + e.outerHTML.slice(0, 80));
      for (const e of document.querySelectorAll('button button, a a, a button, button a, summary button, summary a')) if (vis(e)) out.push('按钮套按钮 ' + e.outerHTML.slice(0, 80));
      return [...new Set(out)]; });
    say.push(...errs); await done(ctx, page, st.name, say.length); return say;
  },
};
const done = async (ctx, page, name, bad) => { if (bad && SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name.replace(/[^\w\u4e00-\u9fa5-]/g, '') + '.png') }).catch(() => {}); } await ctx.close(); };

async function wechat() {
  const b = await chromium.launch(), out = [], ctx = { isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36 MicroMessenger/8.0.49.2600(0x28003133) WeChat/arm64 Weixin' };
  for (const [name, hash, ls, re, say, no] of [
    ['存图', '#/today', {}, /分享图片/, /长按图片/, /保存图片|下载/],
    ['放日历', '#/pick?e=banjia&m=2027-01&d=2027-01-08', { 'huangli.picked.v1': { banjia: ['2027-01-08'] } }, /放进手机日历/, /没能放进日历/, /已下载/],
    ['存一份', '#/cunfen', { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我', birth: '1990-05-05', single: true }] } }, /^存一份$/, /没能存下来/, /已发起下载|存好了/],
  ]) {
    const { ctx: c, page, errs } = await open(b, { hash, at: '2026-12-24T09:30' }, { ls, ctx }); let dl = 0; page.on('download', () => dl++); await page.goto(`${base}/${hash}`); await settle(page);
    const l = page.locator('button').filter({ hasText: re }).first(); await l.scrollIntoViewIfNeeded(); await l.click(); await settle(page, 10, 250); const t = await page.evaluate(() => document.body.innerText.replace(/[\u200b\u2060]/g, '')), kept = await page.evaluate(() => [localStorage.getItem('huangli.keep.saved'), JSON.parse(localStorage.getItem('huangli.picked.info.v1') ?? '{}')['banjia|2027-01-08']?.c].filter(Boolean));
    const bad = [!say.test(t) && `没说「${say.source}」`, no.test(t) && `还写着「${no.exec(t)[0]}」`, dl && '去下载了', kept.length && '记成存过 ' + kept, ...errs].filter(Boolean); if (bad.length) out.push(`${name}：${bad.join('，')}`); await c.close();
  }
  await b.close(); return out;
}

(async () => {
  if (mode === 'wechat') { const out = await wechat(); out.forEach((x) => console.log(x)); console.log(out.length ? `${out.length} 处不对` : '都对'); process.exit(out.length ? 1 : 0); }
  if (!MODES[mode]) { console.log('方式：net store rich leak a11y wechat'); process.exit(2); }
  const b = await webkit.launch(), q = [...STATES, ...(mode === 'leak' ? URLS : [])].filter((s) => new RegExp(only).test(s.name)), all = q.length; let bad = 0;
  await Promise.all(Array.from({ length: +env.JOBS || 2 }, async () => { while (q.length) { const s = q.shift(), say = await MODES[mode](b, s).catch((e) => ['查不成 ' + e.message.slice(0, 120)]); if (say.length) { bad++; console.log(`${s.name}｜${say.join('｜')}`); } } }));
  console.log(bad ? `${all} 屏里 ${bad} 屏不对` : `${all} 屏都对`); await b.close(); process.exit(bad ? 1 : 0);
})();
