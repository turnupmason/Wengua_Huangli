/**
 * 「回到刚才」「撤回」不盖东西（2026-12-24：十来个人报过它压住「放进手机日历」「保存」「换成这天」「放弃修改」……）。
 *   node e2e/pill-clear.cjs http://127.0.0.1:6521 [只跑名字含这几个字的；「=名字,名字」只跑这几屏；--names 列出名字]
 * 每一屏每隔半屏跳一次让它出来，标准字号、320 宽、超大字号各量一遍；报过的地方再照原路点一遍。量的是：
 *   1. 钮是不是整颗在不透明的那一条里：有一点在外头，就看压没压住字、按钮。那一条底下收着字、按钮的另数一个数，不算压住；
 *   2. 那一条的上沿（让上去了的，下沿也算）有没有切到半行字、半颗按钮；「回到刚才」那一条底下有没有盖住能点的（2026-12-25：正要点「就定这天」，被它压住 3 秒）；
 *   3. 和别的浮条、弹层撞没撞上，键盘弹着时出没出来；一滑收没收、停下再量一遍；看得见 3 秒收没收；点了回没回去、又冒没冒出来。
 * 「结果-」那几屏要会员地址（免费的走不到，会报「没量成」）。
 * 环境变量：OUT（留图的目录）、SIZES（只跑其中几种，如「标准」）、PAGES（同时开几页，默认 1）。有一处不对退出码 1。
 */
const { webkit } = require('playwright'), fs = require('fs');
const { STATES, SEED, open } = require('./screens.cjs');
const BASE = process.argv[2], ONLY = process.argv[3], OUT = process.env.OUT;
if (!BASE) throw new Error('用法：node e2e/pill-clear.cjs <网址> [只跑名字含这几个字的]');
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const s = (name, hash, ls = {}, at = '2026-12-24T10:05') => ({ name, hash, at, ls: Object.fromEntries(Object.entries(ls).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])) });
const set = (e, date, n) => ({ ...SEED.ME, 'huangli.picked.v1': { [e]: [date] }, ...(n ? { 'huangli.picked.info.v1': { [`${e}|${date}`]: { n, a: '2026-12-24' } } } : {}) });
const LZ = { ...SEED.TWO, 'huangli.couple': { bride: '巳', groom: '辰' }, 'huangli.lingzheng': 'true' };
/** 定好以后的卡：清单、放进手机日历、下一件都在上面，报得最多。 */
const FIXED = [
  s('定了-理发', '#/pick?e=titou&m=2026-12&d=2026-12-27', set('titou', '2026-12-27')), s('定了-就今天', '#/pick?e=qiuyi&d=2026-12-24', set('qiuyi', '2026-12-24', '近视手术')),
  s('定了-签合同', '#/pick?e=qiyue&m=2027-01&d=2027-01-04', set('qiyue', '2027-01-04', '签合同')), s('定了-出门', '#/pick?e=chuxing&m=2027-01&d=2027-01-14', set('chuxing', '2027-01-14')),
  s('定了-搬家', '#/pick?e=banjia&m=2027-03&d=2027-03-06', set('banjia', '2027-03-06')), s('定了-挪床', '#/pick?e=anchuang&m=2027-01&d=2027-01-23', set('anchuang', '2027-01-23', '挪床')),
  s('定了-领证', '#/pick?e=jiaqu&m=2027-02&d=2027-02-26&lz=1', { ...LZ, 'huangli.picked.v1': { jiaqu: ['2027-02-26'] }, 'huangli.picked.info.v1': { 'jiaqu|2027-02-26': { n: '领证', a: '2026-12-24' } } }), s('定了-婚礼', '#/pick?e=jiaqu&m=2027-09&d=2027-09-11', { ...LZ, 'huangli.lingzheng': 'false', 'huangli.picked.v1': { jiaqu: ['2027-09-11'] } }),
];
/**
 * 报过的地方照原路点（N16h-6、N04h-2、r06h-P3、r10h-11、r12h-5、r14h-3、r15h-7、r17h-7、r25h-P1、r31h-排14、r34h-6、05h-8……），窗口按真 Safari 去掉上下工具条的高。
 * 一步一步点，每一步停稳就量；「就定这天」点了，那颗钮就没了，回去是空的，不给「回到刚才」（Feel.tsx，e84fb477）；'*' 开头的点了以后「回到刚才」要出来，'!' 的这时不许出来；'$' 的点页上最后一颗（日签里的）。
 */
const WAYS = [
  s('走-理发', '#/pick?e=titou&m=2026-12&d=2026-12-27', SEED.ME), ['!$就定这天', '[data-date="2026-12-30"]', '换成这天', '换一天', '[data-date="2026-12-27"]', '*看这天', '$换成这天'],
  s('走-签合同', '#/pick?e=qiyue&n=签合同&m=2027-01&d=2027-01-04'), ['!$就定这天', '[data-date="2027-01-29"]', '再加一天'],
  s('走-看病', '#/pick?e=qiuyi&n=近视手术&m=2026-12&d=2026-12-24'), ['$就定这天'],
  s('走-出门', '#/pick?e=chuxing&m=2027-01&d=2027-01-14'), ['!$就定这天'],
  s('走-领证', '#/pick?e=jiaqu&m=2027-02&d=2027-02-26&lz=1', LZ), ['!$就定这天'],
  s('走-婚礼', '#/pick?e=jiaqu&m=2027-09&d=2027-09-11', { ...LZ, 'huangli.lingzheng': 'false' }), ['!$就定这天'],
  s('走-挪床', '#/pick?e=anchuang&n=挪床&m=2027-01&d=2027-01-23', SEED.ME), ['!$就定这天', '[data-date="2027-01-01"]', '看这天'],
  s('走-先放着', '#/pick?e=banjia&m=2027-03&d=2027-03-06', SEED.ME), ['*看这天', '$先放着，到时问我'],
  s('走-看候选', '#/pick?e=banjia&m=2027-03&d=2027-03-06', SEED.ME), ['*看候选', '看全年'],
  s('走-改我家', '#/today', SEED.ME), ['!改我家'],
  s('走-今日下个初一十五', '#/today', SEED.ME), ['*下个初一十五'],
  s('走-去掉一样', '#/wode', SEED.FULL), ['*[aria-label^="去掉"]'],
];
/** 推算、典籍……算出结果以后的长页（没算的那一屏多半不够跳）：走法用 e2e/results/ 里现成的，每样工具取头一种。 */
const DONE = fs.readdirSync(`${__dirname}/results`).filter((f) => f.endsWith('.cjs')).map((f) => require(`./results/${f}`)[0]).map((c) => ({ ...s(c.name, c.hash, c.ls, c.at), go: c.run }));
const settle = async (page, n = 80) => { for (let i = 0, last = -1, same = 0; i < n && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length + (document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(document.body.innerText) ? Math.random() * 1e6 : 0)); same = l === last ? same + 1 : 0; last = l; } };
/** 屏上有别的浮条、铺满屏的弹层、正在打字：「回到刚才」收着，走了再出来；「撤回」过几秒就没机会了，摆在浮条上面。 */
const BARS = { 浮条: 'left:12px;right:12px;bottom:84px;height:62px', 弹层: 'inset:0' };
const SIZES = [['标准', 402, '0'], ['320', 320, '0'], ['超大', 402, '3'], ['电脑', 1280, '0']].filter(([n]) => !process.env.SIZES || process.env.SIZES.includes(n));

/** 量一眼：出来没有、压住谁、切到谁。不借用 src/ui/shelf.ts，各算各的。 */
const LOOK = () => {
  const box = document.querySelector('.feel-box'), pill = box?.querySelector('.feel-pill');
  if (!pill) return { on: false, why: '没有' };
  const undo = pill.tagName !== 'BUTTON';
  if (!box.classList.contains('is-on')) return { on: false, why: '收着' };
  const p = pill.getBoundingClientRect(), b = box.getBoundingClientRect(), bad = [], H = innerHeight; let under = 0; // 那一条底下、钮的位置上收着几样字和按钮（看不见、点不到）
  const tab = document.querySelector('.app-tabbar')?.getBoundingClientRect();
  if (p.right > innerWidth - 15 || p.left < 0 || p.top < 0 || p.bottom > (tab?.height ? tab.top : H) + 0.5) bad.push(`钮出了界 ${[p.left, p.top, p.right, p.bottom].map(Math.round)}`);
  if (!/^rgb\(/.test(getComputedStyle(box).backgroundColor)) bad.push('那一条透着底下的字');
  const seen = (e) => !e.closest('.feel-box, .app-tabbar, .app-skip, .sr') && !e.closest('details:not([open]) > :not(summary)') && e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  // 收进省略号、横着滑出去的字看不见，不算
  const clips = new Map(), clipOf = (e) => { if (!e) return [-1e5, -1e5, 1e5, 1e5]; let c = clips.get(e); if (!c) { c = clipOf(e.parentElement); const s = getComputedStyle(e); if (s.overflow !== 'visible' && s.display !== 'contents' && e !== document.body && e !== document.documentElement) { const r = e.getBoundingClientRect(); c = [Math.max(c[0], r.left), Math.max(c[1], r.top), Math.min(c[2], r.right), Math.min(c[3], r.bottom)]; } clips.set(e, c); } return c; };
  const say = (t) => t.replace(/\s+/g, ' ').trim().slice(0, 16);
  const test = (r0, t, tap, c) => {
    const r = { left: Math.max(r0.left, c[0]), top: Math.max(r0.top, c[1]), right: Math.min(r0.right, c[2]), bottom: Math.min(r0.bottom, c[3]) }; r.width = r.right - r.left; r.height = r.bottom - r.top;
    if (r.width < 1.5 || r.height < 1.5 || r.bottom < 0 || r.top > H) return;
    if (!tap && r.top < b.top - 1.5 && r.bottom > b.top + 1.5) bad.push(`切到「${say(t)}」`);
    if (!tap && r.top < b.bottom - 1.5 && r.bottom > b.bottom + 1.5 && b.bottom < (tab?.height ? tab.top : H) - 2) bad.push(`下沿切到「${say(t)}」`);
    if (r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top) { under++; if (p.top < b.top - 0.5 || p.bottom > b.bottom + 0.5) bad.push(`压住「${say(t)}」`); }
  };
  const near = (r) => r.width && r.bottom > Math.min(b.top, p.top) - 2 && r.top < p.bottom; // 先挑这一段里的，快十倍
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n; (n = tw.nextNode());) if (n.data.trim()) { range.selectNodeContents(n); if (near(range.getBoundingClientRect()) && seen(n.parentElement)) for (const r of range.getClientRects()) test(r, n.data, false, clipOf(n.parentElement)); }
  // 按钮一律不许压；上沿切没切到的只看有边有底色的（没边的看里头的字，整张卡能点的也是）
  for (const e of document.querySelectorAll('button, a, summary, input, select, textarea, label, [role=button]')) { const r = e.getBoundingClientRect(); if (!near(r) || !seen(e)) continue; const s = getComputedStyle(e);
    if (!undo && r.height <= 64 && (/INPUT|SELECT|TEXTAREA/.test(e.tagName) || s.borderBottomWidth !== '0px' || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || (e.tagName === 'BUTTON' && r.width < innerWidth * 0.6)) && (r.top + r.bottom) / 2 < b.bottom && (r.top + r.bottom) / 2 > b.top) bad.push(`盖着能点的「${say(e.innerText || e.getAttribute('aria-label') || e.tagName)}」`);
    test(r, e.innerText || e.getAttribute('aria-label') || e.tagName, r.height > 64 || (!/INPUT|SELECT|TEXTAREA/.test(e.tagName) && s.borderBottomWidth === '0px' && s.backgroundColor === 'rgba(0, 0, 0, 0)'), clipOf(e.parentElement)); }
  for (const e of document.querySelectorAll('.app *')) { const r = e.getBoundingClientRect(); if (!r.height || e.closest('.feel-box, .app-tabbar') || r.left >= b.right || r.right <= b.left || r.top >= b.bottom - 1 || r.bottom <= b.top + 1) continue; const s = getComputedStyle(e); if (s.visibility !== 'hidden' && s.pointerEvents !== 'none' && (s.position === 'fixed' || (s.position === 'sticky' && s.bottom !== 'auto'))) bad.push(`撞上浮条「${say(e.innerText)}」`); }
  return { on: true, under, h: Math.round(b.height), bad: [...new Set(bad)] };
};
/** 点一颗按钮、跳到 y：和页面自己跳的走同一条路（Feel.tsx 听的是整页的点按）。 */
const JUMP = (y) => { const b = document.createElement('button'); b.onclick = () => window.scrollTo({ top: y, behavior: 'instant' }); document.querySelector('.app').append(b); b.click(); setTimeout(() => b.remove(), 300); /* 点的那颗没了就不给「回到刚才」（Feel.tsx）：等它看过再收 */ };
/** 点一颗「去掉」：删一样本机记着的，冒出来的「已去掉……撤回」要宽一倍。 */
const OFF = () => { localStorage.setItem('huangli.who:qa', '1'); const b = document.createElement('button'); b.ariaLabel = '去掉这一条'; b.onclick = () => localStorage.removeItem('huangli.who:qa'); document.querySelector('.app').append(b); b.click(); b.remove(); };
const UNDO = () => { [...document.querySelectorAll('.feel-box button')].find((b) => b.textContent === '撤回')?.click(); return localStorage.getItem('huangli.who:qa') === '1'; };

(async () => {
  const ALL = [...STATES, ...FIXED, ...DONE], ways = WAYS.flatMap((x, i) => (Array.isArray(x) ? [] : [{ ...x, steps: WAYS[i + 1] }])), want = (x) => !ONLY || (ONLY[0] === '=' ? ONLY.slice(1).split(',').includes(x.name) : x.name.includes(ONLY));
  if (ONLY === '--names') return void console.log([...ALL, ...ways, { name: '规矩' }].map((x) => x.name).join('\n'));
  const br = await webkit.launch(), make = br.newContext.bind(br), sum = { n: 0, on: 0, under: 0, no: 0, tall: 0 }, wrong = [], skip = [];
  br.newContext = async (o) => { const c = await make(o); await c.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; }); return c; }; // 开发服务器上有人改代码，页面会整页重来；这里不接那条线
  /** 打开一屏、照 go 量、关掉。半路断了的从头再来，三回都不成才算不对。 */
  const run = async (st, opt, go) => {
    for (let k = 0; ; k++) {
      const got = { n: 0, on: 0, under: 0, no: 0, tall: 0 }, bad = [], line = []; let o;
      try {
        o = await open(br, BASE, st, opt);
        const { page } = o, must = (ok, say) => { if (!ok) bad.push(say); };
        for (let i = 0; i < 40 && !(await page.$('.feel-box')); i++) { await page.clock.runFor(200); await page.waitForTimeout(100); } // 这一包首屏出完才下载
        await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
        await go({ page, line, must,
          // 假钟往前跳（每个定时器只响一回，比一下一下走快好几倍）：先跳到认出跳远了、画出来，再跳到停稳摆好
          beat: async (ms = 400) => { await page.clock.fastForward(150); await page.waitForTimeout(20); await page.clock.fastForward(ms); await page.waitForTimeout(20); },
          pass: async (ms) => { await page.clock.runFor(ms); await page.waitForTimeout(20); },
          shot: async (name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name.replace(/[^\p{L}\p{N}+-]+/gu, '_')}.png` }); },
          look: async (where) => {
            let r = await page.evaluate(LOOK); got.n++;
            // 页面正好在变（资料刚到）的那一下，钮 0.1 秒里会重摆：过 0.2 秒还不对的才算，闪过去的另记
            if (r.on && r.bad.length) { const was = r.bad; await page.clock.runFor(200); await page.waitForTimeout(20); r = await page.evaluate(LOOK); if (!r.bad?.length) skip.push(`${where}：页面正变时闪了一下 ${was[0]}`); }
            if (r.on) { got.on++; got.under += r.under > 0; got.tall = Math.max(got.tall, r.h); for (const x of r.bad) bad.push(`${where}：${x}`); if (r.bad.length && OUT) await page.screenshot({ path: `${OUT}/坏-${where.replace(/[^\p{L}\p{N}-]+/gu, '_')}.png` }); } else got.no++;
            line.push(r.on ? r.h : '×'); return r.on;
          } });
        for (const x in got) sum[x] = x === 'tall' ? Math.max(sum[x], got[x]) : sum[x] + got[x];
        wrong.push(...bad); console.log(st.name.padEnd(12), opt.size ?? '', line.join(' ')); for (const x of bad) console.log('  ✕', x);
        return;
      } catch (e) { if (k === 2) { wrong.push(st.name); console.log('  ✕', st.name, '没量成', String(e).split('\n')[0]); return; } } finally { await o?.ctx.close().catch(() => {}); }
    }
  };
  const each = async (list, go) => { const q = [...list]; await Promise.all(Array.from({ length: +process.env.PAGES || 1 }, async () => { for (let x; (x = q.shift());) await go(x); })); };
  const JUMPTO = (page, v) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), v);

  await each(ALL.filter(want), (st) => run(st, {}, async ({ page, must, beat, pass, shot, look }) => {
    if (st.go) { await st.go(page, { settle }); await settle(page); }
    let n = 0;
    for (const [size, w, fs0] of SIZES) {
      const vh = w > 900 ? 800 : 874;
      await page.setViewportSize({ width: w, height: vh }); await page.evaluate((f) => { document.documentElement.dataset.fs = f; }, fs0); await beat(300);
      const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      let first = true;
      for (let y = 0; y <= max; y += Math.round(vh * 0.47)) {
        const from = y + vh <= max ? y + vh : y - vh, where = `${st.name}｜${size}｜${y}`;
        if (from < 0) continue; // 不够跳一屏的
        await JUMPTO(page, from); await beat(100); await page.evaluate(JUMP, y); await beat();
        const on = await look(where), quick = first && on;
        if (quick) await shot(`${st.name}-${size}`);
        if (quick || n++ % 3 === 0) { // 宽一倍的「撤回」隔几处量一回
          await page.evaluate(OFF); await beat(); must(await look(`${where}撤回`), `${where}：「撤回」没出来`); if (quick) await shot(`${st.name}-${size}-撤回`);
          must(await page.evaluate(UNDO), `${where}：点了「撤回」没回来`); await beat();
        }
        if (!quick) continue;
        first = false; must((await page.evaluate(LOOK)).on, `${where}：撤回以后「回到刚才」没接着出来`);
        await page.evaluate(() => window.scrollBy(0, 37)); await page.waitForTimeout(40);
        must(!(await page.evaluate(LOOK)).on, `${where}：滑着的时候没收`);
        await beat(); await look(`${where}+37`);
        await pass(3100); must(!(await page.$('.feel-box .feel-pill')), `${where}：看得见 3 秒没收`);
        await JUMPTO(page, from); await beat(100); await page.evaluate(JUMP, y); await beat();
        if (!(await page.evaluate(LOOK)).on) continue;
        await page.evaluate(() => document.querySelector('.feel-box button').click()); await page.waitForTimeout(700); await pass(900);
        must(!(await page.$('.feel-box .feel-pill')), `${where}：点了以后没收，或又冒出来`);
      }
    }
  }));

  await each(ways.filter(want).flatMap((st) => SIZES.map((z) => [st, z])), ([st, [size, w, fs0]]) => run(st, { size, width: w, height: w > 900 ? 800 : w < 400 ? 568 : 700, fs: fs0 === '3' ? '超大' : undefined }, async ({ page, must, pass, shot, look }) => {
    for (const step of st.steps) {
      const [, mark, to] = /^([*!]?)\$?(.+)$/.exec(step), where = `${st.name}｜${size}｜${to}`, all = /^[.[]/.test(to) ? page.locator(to) : page.locator('button, a, summary').filter({ hasText: to }), seen = all.locator('visible=true'), el = /^[*!]?\$/.test(step) ? seen.last() : seen.first();
      await el.waitFor({ timeout: 4000 }).catch(() => {});
      if (!(await el.isVisible().catch(() => false))) { skip.push(`${where}：页上没有这颗，后面没走`); return; } // 免费的没有「看候选」、电脑两栏没有「看这天」
      await el.scrollIntoViewIfNeeded(); await page.evaluate(() => window.addEventListener('click', () => { window.__y0 = scrollY; }, { capture: true, once: true })); // 点之前自动化可能又滚了一下，按点到的那一刻算
      await el.click({ timeout: 5000 });
      for (let i = 0; i < 26 && !(await page.evaluate(LOOK)).on; i++) { await pass(100); await page.waitForTimeout(80); } // 一下一下走，和真的一样；资料回来才跳的也等得到
      await pass(100); // 页面还在变的，那一条 0.1 秒里重摆一次
      const on = await look(where), far = await page.evaluate(() => Math.abs(scrollY - window.__y0) / innerHeight); await shot(where);
      if (mark === '*' && far > 0.9 /* 免费的、电脑上两栏的，有的跳不到一屏 */) must(on, `${where}：跳了 ${far.toFixed(1)} 屏没出来（${(await page.evaluate(LOOK)).why}）`); if (mark === '!' && w < 900) must(!on, `${where}：不该出来`);
    }
  }));

  if (want({ name: '规矩' })) await run(s('规矩', '#/wode', SEED.FULL), { height: 700 }, async ({ page, must, beat, pass, shot, look }) => {
    const jump = async () => { await JUMPTO(page, 1500); await beat(100); await page.evaluate(JUMP, 200); await beat(); };
    const put = (css) => page.evaluate((c) => { const d = document.createElement('div'); d.id = 'qa-bar'; d.style.cssText = `position:fixed;z-index:30;background:#fff;${c}`; d.textContent = '一周没来，Safari 会清掉'; document.querySelector('.app').append(d); }, css), take = () => page.evaluate(() => document.getElementById('qa-bar')?.remove());
    for (const [name, css] of Object.entries(BARS)) { await put(css); await jump(); must(!(await look('规矩')), `规矩：有${name}还出来`); await take(); await beat(); must(await look('规矩'), `规矩：${name}走了没出来`); await pass(3100); }
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'qa-bar'; i.style.cssText = 'position:fixed;top:90px;left:9px;width:90px'; document.querySelector('.app').append(i); i.focus({ preventScroll: true }); });
    await jump(); must(!(await look('规矩')), '规矩：正在打字还出来'); await take(); await beat(); must(await look('规矩'), '规矩：打完字没出来');
    await put(BARS.浮条); await page.locator('[aria-label^="去掉"]').first().evaluate((e) => e.click()); await beat(); must(await look('规矩'), '规矩：有浮条时「撤回」没出来'); await shot('规矩-撤回和浮条'); await take();
  });

  await br.close();
  console.log(`量了 ${sum.n} 处：出来的 ${sum.on}（那一条最高 ${sum.tall}px，其中 ${sum.under} 处钮的位置底下收着字或按钮），没出来的 ${sum.no}；不对的 ${wrong.length} 处`);
  for (const x of skip) console.log('  另记', x);
  process.exit(wrong.length ? 1 : 0);
})();
