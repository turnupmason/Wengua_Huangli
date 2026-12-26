/**
 * 「回到刚才」「撤回」不盖东西（2026-12-24：十来个人报过它压住「放进手机日历」「保存」「换成这天」「放弃修改」……）。
 *   node e2e/pill-clear.cjs http://127.0.0.1:6521 [只跑名字含这几个字的；「=名字,名字」只跑这几屏；--names 列出名字]
 * 每一屏每隔半屏跳一次让它出来，标准字号、320 宽、超大字号各量一遍；报过的地方再照原路点一遍。量的是：
 *   1. 「回到刚才」：小小一颗（高 40 左右），水平居中，离底栏 12px；底下没有一颗颗的钮、要填的格子、月历的格子，也没有字；底下空着的也不许不出（2026-12-25）；
 *   2. 「撤回」：底栏上面靠右的一颗，自己有实底、不透着底下的字，钮整颗在里头；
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
  s('走-理发', '#/pick?e=titou&m=2026-12&d=2026-12-27', SEED.ME), ['!$就定这天', '[data-date="2026-12-30"]', '[type=button]:text-matches("^换成(?!列表)")', '换一天', '[data-date="2026-12-27"]', '*看这天', '$[type=button]:text-matches("^换成(?!列表)")'],
  s('走-签合同', '#/pick?e=qiyue&n=签合同&m=2027-01&d=2027-01-04'), ['!$就定这天', '[data-date="2027-01-29"]', '再加一天'],
  s('走-看病', '#/pick?e=qiuyi&n=近视手术&m=2026-12&d=2026-12-24'), ['$就定这天'],
  s('走-出门', '#/pick?e=chuxing&m=2027-01&d=2027-01-14'), ['!$就定这天'],
  s('走-领证', '#/pick?e=jiaqu&m=2027-02&d=2027-02-26&lz=1', LZ), ['!$就定这天'],
  s('走-婚礼', '#/pick?e=jiaqu&m=2027-09&d=2027-09-11', { ...LZ, 'huangli.lingzheng': 'false' }), ['!$就定这天'],
  s('走-挪床', '#/pick?e=anchuang&n=挪床&m=2027-01&d=2027-01-23', SEED.ME), ['!$就定这天', '[data-date="2027-01-01"]', '看这天'],
  s('走-先放着', '#/pick?e=banjia&m=2027-03&d=2027-03-06', SEED.ME), ['*看这天', '$先放着，到时问我'],
  s('走-看候选', '#/pick?e=banjia&m=2027-03&d=2027-03-06', SEED.ME), ['*看候选', '看全年'],
  s('走-改我家', '#/today', SEED.ME), ['!改我家'],
  s('走-今日下个初一十五', '#/today', SEED.ME), ['!下个初一十五'],
  s('走-去掉一样', '#/wode', SEED.FULL), ['.home-acts button:text-matches("^(看全部|去掉哪)")', '*[aria-label^="去掉"]'],
];
/** 推算、典籍……算出结果以后的长页（没算的那一屏多半不够跳）：走法用 e2e/results/ 里现成的，每样工具取头一种。 */
const DONE = fs.readdirSync(`${__dirname}/results`).filter((f) => f.endsWith('.cjs')).map((f) => require(`./results/${f}`)[0]).map((c) => ({ ...s(c.name, c.hash, c.ls, c.at), go: c.run }));
const settle = async (page, n = 80) => { for (let i = 0, last = -1, same = 0; i < n && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length + (document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(document.body.innerText) ? Math.random() * 1e6 : 0)); same = l === last ? same + 1 : 0; last = l; } };
/** 屏上有别的浮条、铺满屏的弹层、正在打字：「回到刚才」收着，走了再出来；「撤回」过几秒就没机会了，摆在浮条上面。 */
const BARS = { 浮条: 'left:12px;right:12px;bottom:84px;height:62px', 弹层: 'inset:0' };
const SIZES = [['标准', 402, '0'], ['320', 320, '0'], ['超大', 402, '3'], ['电脑', 1280, '0']].filter(([n]) => !process.env.SIZES || process.env.SIZES.includes(n));

/** 量一眼：出来没有、压住谁；没出来的，底下是不是真有东西（free：空着）。不借用 src/ui/shelf.ts，各算各的。 */
const LOOK = () => {
  const box = document.querySelector('.feel-box'), pill = box?.querySelector('.feel-pill');
  if (!pill) return { on: false, why: '没有' };
  const undo = pill.tagName !== 'BUTTON', on = box.classList.contains('is-on'), p = pill.getBoundingClientRect(), b = box.getBoundingClientRect(), bad = [], hit = [];
  const tab = document.querySelector('.app-tabbar')?.getBoundingClientRect(), y = tab?.height ? tab.top : innerHeight;
  const say = (e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 16);
  // 收进省略号、横着滑出去、页头底下的看不见，不算
  const seen = (e, r) => { if (e.closest('.feel-box, .app-tabbar, .app-skip, .sr, details:not([open]) > :not(summary)') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (s.overflow !== 'visible' && s.display !== 'contents') { const c = q.getBoundingClientRect(); if (c.right <= Math.max(r.left, p.left) + 1 || c.left >= Math.min(r.right, p.right) - 1 || c.bottom <= Math.max(r.top, p.top) + 1 || c.top >= Math.min(r.bottom, p.bottom) - 1) return false; } } return true; };
  const d = on ? 1.5 : -1, over = (r) => r.left < p.right - d && r.right > p.left + d && r.top < p.bottom - d && r.bottom > p.top + d; // 边上刚碰着的：出来的不算压着，没出来的也不算空着
  for (const e of document.querySelectorAll('button, a, summary, input, select, textarea, label, [role=button], .is-tap > li')) {
    const r = e.getBoundingClientRect(); if (!r.width || ![...e.getClientRects()].some(over) || !seen(e, r)) continue; const s = getComputedStyle(e);
    if (/INPUT|SELECT|TEXTAREA/.test(e.tagName) || r.width < innerWidth * 0.6 || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || (s.borderTopWidth !== '0px' && s.borderBottomWidth !== '0px')) hit.push(say(e));
  }
  // 底下也不许有字（App 实拍 31）
  for (const w = document.createTreeWalker(document.querySelector('.app'), NodeFilter.SHOW_TEXT); w.nextNode();) { const n = w.currentNode; if (!n.nodeValue.trim() || !n.parentElement) continue; const t = document.createRange(); t.selectNodeContents(n); const r = [...t.getClientRects()].find(over); if (r && seen(n.parentElement, r)) hit.push(`字：${n.nodeValue.trim().slice(0, 12)}`); }
  const bars = [...document.querySelectorAll('.app *')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.height || e.closest('.feel-box, .app-tabbar') || r.top >= y - 1 || r.bottom <= b.top + 1) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.pointerEvents !== 'none' && (s.position === 'fixed' || (s.position === 'sticky' && s.bottom !== 'auto')); });
  if (!on) return { on, why: '收着', free: !undo && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && !hit.length && !bars.length && !document.querySelector('.alm-jia[open] .alm-jia-bar, .alm-pick-done, .today-often-bar, .pro-toast, .keep-tip') };
  if (p.right > innerWidth - 15 || p.left < 0 || p.top < 0 || p.bottom > y + 0.5) bad.push(`钮出了界 ${[p.left, p.top, p.right, p.bottom].map(Math.round)}`);
  if (undo) { if (!/^rgb\(/.test(getComputedStyle(pill).backgroundColor) || p.top < b.top - 0.5 || p.bottom > b.bottom + 0.5) bad.push('「撤回」那一条透着底下的字'); if (bars.some((e) => { const r = e.getBoundingClientRect(); return r.top < b.bottom - 1 && r.bottom > b.top + 1; })) bad.push(`撞上浮条「${say(bars[0])}」`); }
  else {
    for (const h of hit) bad.push(`盖着「${h}」`);
    if (bars.length) bad.push(`有浮条还出来「${say(bars[0])}」`);
    if (Math.abs(p.left + p.right - document.documentElement.clientWidth) > 3) bad.push('没居中'); if (Math.abs(y - p.bottom - 12) > 1) bad.push(`离底栏 ${y - p.bottom}`); if (p.height > 48 || p.width > innerWidth * 0.6) bad.push(`太大 ${Math.round(p.width)}×${Math.round(p.height)}`);
  }
  return { on, h: Math.round(p.height), bad: [...new Set(bad)] };
};
/** 点一颗按钮、跳到 y：和页面自己跳的走同一条路（Feel.tsx 听的是整页的点按）。 */
const JUMP = (y) => { const b = document.createElement('button'); b.onclick = () => window.scrollTo({ top: y, behavior: 'instant' }); document.querySelector('.app').append(b); b.click(); setTimeout(() => b.remove(), 300); /* 点的那颗没了就不给「回到刚才」（Feel.tsx）：等它看过再收 */ };
/** 点一颗「去掉」：删一样本机记着的，冒出来的「已去掉……撤回」要宽一倍。 */
const OFF = () => { localStorage.setItem('huangli.who:qa', '1'); const b = document.createElement('button'); b.ariaLabel = '去掉这一条'; b.onclick = () => localStorage.removeItem('huangli.who:qa'); document.querySelector('.app').append(b); b.click(); b.remove(); };
const UNDO = () => { [...document.querySelectorAll('.feel-box button')].find((b) => b.textContent === '撤回')?.click(); return localStorage.getItem('huangli.who:qa') === '1'; };

(async () => {
  const ALL = [...STATES, ...FIXED, ...DONE], ways = WAYS.flatMap((x, i) => (Array.isArray(x) ? [] : [{ ...x, steps: WAYS[i + 1] }])), want = (x) => !ONLY || (ONLY[0] === '=' ? ONLY.slice(1).split(',').includes(x.name) : x.name.includes(ONLY));
  if (ONLY === '--names') return void console.log([...ALL, ...ways, { name: '规矩' }].map((x) => x.name).join('\n'));
  const br = await webkit.launch(), make = br.newContext.bind(br), sum = { n: 0, on: 0, no: 0, tall: 0 }, wrong = [], skip = [];
  br.newContext = async (o) => { const c = await make(o); await c.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; }); return c; }; // 开发服务器上有人改代码，页面会整页重来；这里不接那条线
  /** 打开一屏、照 go 量、关掉。半路断了的从头再来，三回都不成才算不对。 */
  const run = async (st, opt, go) => {
    for (let k = 0; ; k++) {
      const got = { n: 0, on: 0, no: 0, tall: 0 }, bad = [], line = []; let o;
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
            if (r.free) { await page.clock.runFor(500); await page.waitForTimeout(60); r = await page.evaluate(LOOK); } // 机器忙，滑动的那一声晚到，还在等停稳
            if (r.on && r.bad.length) { const was = r.bad; await page.clock.runFor(200); await page.waitForTimeout(20); r = await page.evaluate(LOOK); if (!r.bad?.length) skip.push(`${where}：页面正变时闪了一下 ${was[0]}`); }
            if (r.on) { got.on++; got.tall = Math.max(got.tall, r.h); for (const x of r.bad) bad.push(`${where}：${x}`); if (r.bad.length && OUT) await page.screenshot({ path: `${OUT}/坏-${where.replace(/[^\p{L}\p{N}-]+/gu, '_')}.png` }); } else { got.no++; if (r.free) bad.push(`${where}：底下空着却没出来`); }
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
        first = false; must(!(await page.$('.feel-box .feel-pill')), `${where}：点了别处（去掉、撤回）还在`);
        await JUMPTO(page, from); await beat(100); await page.evaluate(JUMP, y); await beat();
        const hid = await page.evaluate(() => new Promise((done) => { addEventListener('scroll', () => done(!document.querySelector('.feel-box.is-on')), { once: true }); window.scrollBy(0, 37); }));
        must(hid, `${where}：滑着的时候没收`);
        await beat(); const still = await look(`${where}+37`);
        await pass(3100); if (still) must(!(await page.$('.feel-box .feel-pill')), `${where}：看得见 3 秒没收`);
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
      if (mark === '*' && far > 0.9 /* 免费的、电脑上两栏的，有的跳不到一屏 */) must(on || (await page.evaluate(LOOK)).why === '收着', `${where}：跳了 ${far.toFixed(1)} 屏没出来`); if (mark === '!' && w < 900) must(!on, `${where}：不该出来`);
    }
  }));

  if (want({ name: '规矩' })) await run(s('规矩', '#/wode', SEED.FULL), { height: 700 }, async ({ page, must, beat, pass, shot, look }) => {
    let y = 100; const jump = async () => { await JUMPTO(page, 1500); await beat(100); await page.evaluate(JUMP, y); await beat(); };
    for (; y < 600 && (await jump(), !(await page.evaluate(LOOK)).on); y += 30); // 找一处底下空着的
    const put = (css) => page.evaluate((c) => { const d = document.createElement('div'); d.id = 'qa-bar'; d.style.cssText = `position:fixed;z-index:30;background:#fff;${c}`; d.textContent = '一周没来，Safari 会清掉'; document.querySelector('.app').append(d); }, css), take = () => page.evaluate(() => document.getElementById('qa-bar')?.remove());
    for (const [name, css] of Object.entries(BARS)) { await put(css); await jump(); must(!(await look('规矩')), `规矩：有${name}还出来`); await take(); await beat(); must(await look('规矩'), `规矩：${name}走了没出来`); await pass(3100); }
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'qa-bar'; i.style.cssText = 'position:fixed;top:90px;left:9px;width:90px'; document.querySelector('.app').append(i); i.focus({ preventScroll: true }); });
    await jump(); must(!(await look('规矩')), '规矩：正在打字还出来'); await take(); await beat(); must(await look('规矩'), '规矩：打完字没出来');
    await put(BARS.浮条); await page.getByRole('button', { name: /^(去掉哪一件|看全部 \d+ 件)/ }).first().evaluate((e) => e.click()); await beat(); await page.locator('[aria-label^="去掉"]').first().evaluate((e) => e.click()); await beat(); must(await look('规矩'), '规矩：有浮条时「撤回」没出来'); await shot('规矩-撤回和浮条'); await take();
  });

  await br.close();
  console.log(`量了 ${sum.n} 处：出来的 ${sum.on}（钮最高 ${sum.tall}px），没出来的 ${sum.no}；不对的 ${wrong.length} 处`);
  for (const x of skip) console.log('  另记', x);
  process.exit(wrong.length ? 1 : 0);
})();
