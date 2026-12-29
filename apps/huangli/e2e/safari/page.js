// 在真 Safari 里跑的那一头（walk.cjs 把它和各走法拼成 /__walk/boot.js，插在页面最前面）。DEFS、FILES、TIDY 由 walk.cjs 填。
(() => {
  const NATIVE = location.protocol === 'capacitor:', HOST = NATIVE ? 'http://127.0.0.1:5198' : ''; // App 里没有网址栏，从哪一屏走起写在包里的 __walk0.js
  if (NATIVE && !location.search && window.__WALK) { location.replace('/?' + window.__WALK); return; }
  const q = new URLSearchParams(location.search); if (!q.has('walk')) return;
  const i = +q.get('walk'), step = +(q.get('step') || 1), set = q.get('set') || '标准', fsz = q.get('fs') || '', shots = +(q.get('shots') || 0);
  const process = { env: { W: String(innerWidth), APP: NATIVE ? '1' : '' }, argv: [] }, mods = {};
  const SHIM = { playwright: {}, path: { join: (...a) => a[a.length - 1], resolve: (...a) => a[a.length - 1] }, fs: { readdirSync: () => FILES, readFileSync: () => TIDY, mkdirSync() {}, writeFileSync() {}, existsSync: () => false } };
  const req = (p) => { if (SHIM[p]) return SHIM[p]; const k = p.replace(/^.*\//, ''); if (!mods[k]) { mods[k] = { exports: {} }; DEFS[k](mods[k], mods[k].exports, req, process, 'e2e'); } return mods[k].exports; };
  const { STATES } = req('screens.cjs'), { cases, settle: pwSettle, J } = req('result-audit.cjs'), LINE = req('line-start.cjs'), WORD = req('word-split.cjs'), TYPO = req('typo-audit.cjs'), TAP = req('tap-center.cjs'), BOX = req('box-out.cjs');
  const all = [...STATES, ...cases.map((c) => ({ ...c, ls: J(c.ls), at: c.at ?? '2026-12-24T10:05' }))].filter((c) => !NATIVE || !/(tuisuan\/(xiaoliuren|zhanyan|jiemeng)|[?&]b=B(086|097|101|102))/.test(c.hash) && !/^结果-提醒-网页/.test(c.name) /* App 里提醒走系统通知，没有订阅地址、日历那几格 */).filter((c) => NATIVE || !/^结果-提醒-App/.test(c.name) /* 网页里没有 App 那几格开关 */).filter((c) => !q.get('only') || q.get('only').split(',').some((o) => c.name.includes(o))), cur = all[i];
  const send = async (url, body) => { for (let k = 0; ; k++) try { return await fetch(HOST + '/__walk' + url, { method: 'POST', body }); } catch (e) { if (k === 4) throw e; await sleep(500); } }; // Safari 偶尔一下子连不上（Load failed），再送几次，不丢这一屏
  if (!cur) { void send(`/out?set=${encodeURIComponent(set)}`, '完'); document.title = '完'; return; }
  if (cur.hash && !location.hash) history.replaceState(null, '', location.pathname + location.search + cur.hash); // 头一屏、卡住重开的那一屏，外面给的地址不带页面
  // 放资料、拨钟：赶在 App 的脚本前面。钟从那一刻起照常走
  try { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(cur.ls)) localStorage.setItem(k, v); if (fsz) localStorage.setItem('huangli.fs', fsz); } catch { /* 无痕 */ }
  const D = Date, off = D.parse(cur.at + ':00+08:00') - D.now(); window.Date = class Date extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
  // 「要下载吗」「分享到哪」是系统弹的，没人点会盖住后面每一屏：当作存好、发好了
  const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (!this.hasAttribute('download')) click.call(this); };
  Object.defineProperty(navigator, 'share', { configurable: true, value: async () => {} });
  const errs = []; addEventListener('error', (e) => errs.push(e.message)); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason?.message ?? e.reason)));

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
  const seen = (e) => e.checkVisibility() && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden=true]');
  const textOf = (e) => { let s = ''; for (const n of e.childNodes) s += n.nodeType === 3 ? n.data : n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true' ? textOf(n) : ''; return s; };
  const label = (e) => { const by = e.getAttribute('aria-labelledby'); return norm(by ? by.split(' ').map((x) => document.getElementById(x)?.textContent ?? '').join(' ') : e.getAttribute('aria-label') || (e.labels?.length ? [...e.labels].map((l) => textOf(l)).join(' ') : '')); };
  const hit = (s, want, exact) => (want === undefined ? true : want instanceof RegExp ? want.test(s) : exact ? s === norm(want) : s.toLowerCase().includes(norm(want).toLowerCase()));
  const ROLE = { button: 'button, [role=button], input[type=submit], input[type=button]' /* summary 不算，和 Playwright 一样 */, link: 'a[href], [role=link]', group: 'fieldset, details, [role=group]', switch: '[role=switch]', dialog: 'dialog, [role=dialog]', combobox: 'select, [role=combobox]', checkbox: 'input[type=checkbox]:not([role]), [role=checkbox]', radio: 'input[type=radio], [role=radio]', navigation: 'nav, [role=navigation]', heading: 'h1, h2, h3, h4, h5, h6, [role=heading]', textbox: 'input:not([type]), input[type=text], input[type=search], input[type=date], input[type=time], textarea' /* 日期、时刻框 iPhone 上是系统滚轮，本机的 WebKit 是文字框：走法一样写 */, option: 'option, [role=option]', alert: '[role=alert]', status: '[role=status]', tab: '[role=tab]' };
  const css = (root, sel) => { const m = [...sel.matchAll(/:(has-text|text-is)\((["'])(.*?)\2\)/g)], vis = /:visible/.test(sel), clean = sel.replace(/:(has-text|text-is)\((["']).*?\2\)/g, '').replace(/:visible/g, ''); return [...root.querySelectorAll(clean)].filter((e) => (!vis || seen(e)) && m.every(([, k, , t]) => (k === 'text-is' ? norm(e.textContent) === norm(t) : norm(e.textContent).includes(norm(t))))); };
  const put = (e, v) => { Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(e, v); };
  const fire = (e, ...t) => { for (const x of t) e.dispatchEvent(/^focus/.test(x) ? new FocusEvent(x, { bubbles: true }) : new Event(x, { bubbles: true })); };
  // 系统的「允许通知吗」没人点，会一直盖着：平常一律当没允许。「结果-提醒-App…」几例走开关打开的样子，通知那一套全换成假的（不真排），允不允许看那一例怎么写
  const TIXING = NATIVE && /^结果-提醒-App/.test(cur.name), bell = { display: 'prompt', ask: 'granted', list: [] };
  const BELL = { checkPermissions: () => ({ display: bell.display }), requestPermissions: () => ({ display: (bell.display = bell.ask) }), getPending: () => ({ notifications: bell.list }), schedule: (o) => { bell.list = bell.list.concat(o.notifications); return o; }, cancel: (o) => { bell.list = bell.list.filter((x) => !o.notifications.some((y) => y.id === x.id)); return {}; } };
  if (NATIVE && window.Capacitor?.nativePromise) { const np = window.Capacitor.nativePromise; window.Capacitor.nativePromise = async (p, m, o) => (TIXING && p === 'LocalNotifications' && BELL[m] ? BELL[m](o) : m === 'requestPermissions' ? { display: 'denied' } : np(p, m, o)); }
  const skip = () => { throw new Error('跳过'); }; window.Buffer ??= { from: (s) => s };
  class L {
    constructor(find) { this.find = find; }
    async one() { for (let k = 0; k < 60; k++) { const a = this.find(); const e = a.find(seen) ?? (k > 20 ? a[0] : null); if (e) return e; await sleep(100); } throw new Error('找不到'); }
    sub(f) { return new L(() => this.find().flatMap((r) => f(r))); }
    locator(s, o = {}) { let l = this.sub((r) => css(r, s)); return o.has || o.hasText ? l.filter(o) : l; }
    getByRole(r, o = {}) { return this.sub((x) => [...x.querySelectorAll(ROLE[r] ?? `[role=${r}]`)].filter((e) => seen(e) && hit(label(e) || norm(textOf(e)), o.name, o.exact) && (o.checked === undefined || (e.checked ?? e.getAttribute('aria-checked') === 'true') === o.checked) && (o.pressed === undefined || (e.getAttribute('aria-pressed') === 'true') === o.pressed) && (o.expanded === undefined || (e.getAttribute('aria-expanded') === 'true') === o.expanded))); }
    getByLabel(t, o = {}) { return this.sub((x) => [...x.querySelectorAll('input, select, textarea, [aria-label], [aria-labelledby]')].filter((e) => label(e) && hit(label(e), t, o.exact))); }
    getByText(t, o = {}) { return this.sub((x) => [...x.querySelectorAll('*')].filter((e) => !/^(SCRIPT|STYLE)$/.test(e.tagName) && hit(norm(e.textContent), t, o.exact) && ![...e.children].some((c) => hit(norm(c.textContent), t, o.exact)))); }
    getByPlaceholder(t, o = {}) { return this.sub((x) => [...x.querySelectorAll('[placeholder]')].filter((e) => hit(e.placeholder, t, o.exact))); }
    filter({ hasText, has } = {}) { return new L(() => this.find().filter((e) => hit(norm(e.textContent), hasText) && (!has || has.find().some((c) => e.contains(c))))); }
    first() { return new L(() => this.find().slice(0, 1)); } last() { return new L(() => this.find().slice(-1)); } nth(n) { return new L(() => this.find().slice(n, n + 1)); }
    async all() { return this.find().map((e) => new L(() => [e])); } async count() { return this.find().length; }
    async click() { const e = await this.one(); e.scrollIntoView({ block: 'center' }); e.click(); await sleep(120); } tap() { return this.click(); }
    async fill(v) { const e = await this.one(); if (!/^(date|time|month)$/.test(e.type)) { e.focus(); fire(e, 'focusin'); } /* App 里一聚焦就弹系统滚轮，盖住后面每一屏 */ put(e, v); fire(e, 'input', 'change'); await sleep(60); }
    async selectOption(v) { const e = await this.one(); const want = typeof v === 'object' && v ? v.label ?? v.value ?? [...e.options][v.index]?.value : v; const o = [...e.options].find((x) => x.value === String(want)) ?? [...e.options].find((x) => norm(x.label) === norm(String(want))); if (!o) throw new Error('没有这一项 ' + want); put(e, o.value); fire(e, 'input', 'change'); await sleep(60); }
    async check() { const e = await this.one(); if (!(e.checked ?? e.getAttribute('aria-checked') === 'true')) e.click(); await sleep(60); } async uncheck() { const e = await this.one(); if (e.checked ?? e.getAttribute('aria-checked') === 'true') e.click(); await sleep(60); }
    async blur() { const e = await this.one(); e.blur(); fire(e, 'focusout'); await sleep(60); } async focus() { const e = await this.one(); e.focus(); fire(e, 'focusin'); }
    async press(k) { const e = await this.one(); e.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); if (k === 'Enter' && e.form) e.form.requestSubmit(); e.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })); }
    async innerText() { return (await this.one()).innerText; } async textContent() { return (await this.one()).textContent; } async inputValue() { return (await this.one()).value; } async getAttribute(n) { return (await this.one()).getAttribute(n); }
    async allInnerTexts() { return this.find().map((e) => e.innerText); } async allTextContents() { return this.find().map((e) => e.textContent); } async isDisabled() { const e = await this.one(); return e.matches(':disabled') || e.getAttribute('aria-disabled') === 'true'; } async isEnabled() { return !(await this.isDisabled()); } async setInputFiles(f) { const e = await this.one(), d = new DataTransfer(); d.items.add(new File([f.buffer], f.name, { type: f.mimeType })); e.files = d.files; fire(e, 'input', 'change'); await sleep(120); }
    async isVisible() { return this.find().some(seen); } async isChecked() { const e = await this.one(); return e.checked ?? e.getAttribute('aria-checked') === 'true'; }
    async evaluate(f, a) { return f(await this.one(), a); } async evaluateAll(f, a) { return f(this.find(), a); } async scrollIntoViewIfNeeded() { (await this.one()).scrollIntoView({ block: 'center' }); }
    async waitFor({ state = 'visible' } = {}) { for (let k = 0; k < 100; k++) { const v = this.find().some(seen); if (v === (state === 'visible' || state === 'attached')) return; await sleep(100); } throw new Error('等不到 ' + state); }
  }
  const root = new L(() => [document]); // 重开页面、拦网络这类步子只有 Playwright 能做，走到哪儿量到哪儿
  const page = Object.assign(root, { waitForTimeout: (ms) => sleep(Math.min(ms, 400)), clock: { runFor: (ms) => sleep(Math.min(ms, 250)), install() {} }, evaluate: async (f, a) => f(a), reload: async () => { if (!TIXING) skip(); }, route: skip, context: () => ({ grantPermissions: async () => {} }), waitForEvent: async () => null /* 下载、分享换成了假的，等不到文件：存没存好看页面上那句 */, addInitScript: async (_, perm) => { if (!TIXING) skip(); if (perm === 'denied') bell.display = bell.ask = 'denied'; }, on() {}, goto: async (u) => { location.hash = u.replace(/^[^#]*/, ''); await sleep(400); }, waitForFunction: async (f, a) => { for (let k = 0; k < 100; k++) { if (f(a)) return; await sleep(100); } throw new Error('等不到'); }, keyboard: { press: async (k) => document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })) } });
  // 还写着「正在……」的不算好了
  const still = async (max = 25000) => { const t0 = performance.now(); for (let last = -1, same = 0; performance.now() - t0 < max && same < 5;) { await sleep(180); const t = document.body.innerText, l = t.length + (document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(t) ? Math.random() * 1e6 : 0); same = l === last ? same + 1 : 0; last = l; } };
  const main = async () => {
    // 云端那台一下子没回，整页写着「暂时连不上」：点一次「重试」再走
    const again = async () => { const b = [...document.querySelectorAll('.app button')].find((e) => seen(e) && norm(e.textContent) === '重试'); if (b) { b.click(); await still(); } };
    await still(); await again(); const why = []; let stop = '';
    if (cur.run) { try { await Promise.race([cur.run(page, { settle: () => still(8000), J }), sleep(75000).then(() => { throw new Error('走了 75 秒没走完'); })]); } catch (e) { const m = String(e.message).split('\n')[0]; if (/（本来如此）$/.test(m)) stop = ' ' + m; else if (m !== '跳过') why.push('走不到：' + m); } await still(10000); await again(); }
    document.activeElement?.blur?.(); await document.fonts.ready;
    const slid = [...document.querySelectorAll('.app *')].filter((e) => (e.scrollWidth > e.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(e).overflowX)) || (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))).map((e) => [e, e.scrollLeft, e.scrollTop]); // 点一遍会把横滑的一排带到最右端、把开通卡滚到底：截图前放回去
    const l = LINE.measure(LINE.TOKEN), KIND = { bad: '行首括号没顶格', tight: '括号贴住前一个字', split: '引号里、时辰名拆行', lone: '箭头落单', end: '开括号在行尾', cell: '一句话被弹性盒拆开', word: '不拆的词拆了', thin: '竖条', orphan: '末行一个字', loose: '标点没收半个字', right: '靠右的括号空半格' };
    for (const [k, t] of Object.entries(KIND)) if (l[k]?.length) why.push(`${t}：${l[k].slice(0, 6).join(' ／ ')}${l[k].length > 6 ? ` …共${l[k].length}` : ''}`);
    why.push(...WORD.measure(WORD.HERO).filter((x) => x.hero).map((x) => `显眼的大字拆词：${x.w} ${x.blk}`), ...TYPO.judge(TYPO.measure()), ...(await TAP.check(page)).map((x) => '点字的正中点错：' + x), ...errs.map((e) => '页面报错：' + e));
    why.push(...BOX.measure().map((x) => '字伸出去：' + x));
    const wide = document.documentElement.scrollWidth - innerWidth; if (wide > 0) why.push(`整页横着能滑 ${wide}：${[...document.querySelectorAll('.app *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.checkVisibility() && Math.max(r.right, r.left + e.scrollWidth) > innerWidth + 1; }).slice(-3).map((e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}「${norm(e.value ?? e.textContent).slice(0, 12)}」`).join('、')}`); // 点名是谁撑出去的
    const info = `${innerWidth}×${innerHeight} ${Intl.DateTimeFormat().resolvedOptions().timeZone} 行首括号${l.start}${l.odd ? ` 读偏${l.odd}` : ""}${stop}`;
    await send(`/out?set=${encodeURIComponent(set)}`, `${why.length ? '✗' : '✓'} ${i} ${cur.name}（${info}）${why.map((x) => '\n   ' + x).join('')}`);
    for (const [e, x, y] of slid) { e.scrollLeft = x; e.scrollTop = y; }
    if (!shots) return; // 开着弹层的（开通卡），底下那页滚不动，滚的是弹层里那一块；原来四张拍的都是同一眼，条款、恢复购买看不见
    const sheet = [...document.querySelectorAll('dialog[open], [role=dialog]')].filter((d) => d.checkVisibility()).flatMap((d) => [d, ...d.querySelectorAll('*')]).find((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    const el = sheet ?? document.scrollingElement, vh = sheet ? sheet.clientHeight - 40 : innerHeight - 170;
    const n = shots === 1 ? 1 : Math.min(40, Math.max(1, Math.ceil((el.scrollHeight - (sheet ? 40 : 170)) / vh))); // 40 段以内拍到底（超大字的长页二十来段；整部书全展开的几十屏，不拍全）
    for (let k = 0; k < n; k++) { el.scrollTop = k * vh; await sleep(350); await send(`/shot?f=${encodeURIComponent(`${set}-${String(i).padStart(3, '0')}-${cur.name}-${k + 1}`)}`); }
  };
  addEventListener('load', async () => { try { await main(); } catch (e) { await send(`/out?set=${encodeURIComponent(set)}`, `✗ ${i} ${cur.name} 量的时候出错：${e.message} ${String(e.stack).split('\n')[1] ?? ''}`); }
    q.set('walk', String(i + step)); const nx = all[i + step]; location.replace(`${location.pathname}?${q}${nx ? nx.hash : ''}`); });
})();
