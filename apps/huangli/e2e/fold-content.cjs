/**
 * 每个折叠点开都得有东西（2026-12-20 创始人报：选日子当天详情「其他依据（原话、神煞）」点开是空的）。
 * 走今日、选日子（每件事 × 几天）、推算各工具、日课单、典籍首页，把页面上所有 <details> 逐个打开，
 * 查折叠里除了标题以外有看得见的字。也查 aria-expanded 开关点开后 aria-controls 指的那块不空。
 * 用法：node e2e/fold-content.cjs http://127.0.0.1:5871 [事项,事项] [天数]
 * 开发服务器要用会员（HUANGLI_DEV_ENTITLEMENT=member），否则当天详情只有免费预告。
 * 另可设环境变量换场景（2026-12-21 创始人「所有折叠都点开查一遍」）：
 *   FC_ENGINE=webkit（iPhone 同引擎） FC_W=390（宽度） FC_LANG=zh-TW（繁体） FC_JIA=1（预填「我家」）
 *   FC_TEXT=文件  把页面上看得见的套话、拼接痕迹（「 · 」「——」「点开看」、空括号、重复标点、代码残留）逐条写进这个文件（不算失败，人工看）
 * 推算各工具填好提交后再查结果区的折叠；日课单建一份虚构入宅日课、定日、定稿后再查；典籍逐本打开。
 */
const playwright = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const BASE = (process.argv[2] || 'http://127.0.0.1:5180').replace(/\/$/, '');
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const DAYS = Number(process.argv[4] || 6);
const src = fs.readFileSync(path.join(__dirname, '../src/domain/almanacShared.ts'), 'utf8');
const hidden = new Set((/HIDDEN_EVENTS[^=]*=\s*\[([^\]]*)\]/.exec(src)?.[1] ?? '').match(/'(\w+)'/g)?.map((s) => s.slice(1, -1)) ?? []);
const events = [...src.slice(src.indexOf('EVENT_LIST'), src.indexOf('SHOW_LABEL')).matchAll(/id: '(\w+)'/g)].map((m) => m[1]).filter((id) => !hidden.has(id) && (!ONLY || ONLY.includes(id)));

/** 页面上每个折叠打开后：标题以外看得见的字。返回空的那些的标题。 */
const emptyFolds = (page) => page.evaluate(async () => {
  const bad = [];
  const seen = new Set();
  // 一层层打开（里层折叠打开外层后才看得见）
  for (let round = 0; round < 4; round++) {
    const ds = [...document.querySelectorAll('details')].filter((d) => !seen.has(d) && d.offsetParent !== null);
    if (!ds.length) break;
    for (const d of ds) {
      seen.add(d);
      // 照用户那样点标题（有的折叠在点开时才挂载内容）
      const s = d.querySelector(':scope > summary');
      // 一个一个点，隔一会儿（像人点那样）；同一刻连点多个，WebKit 会丢 toggle 事件，内容没挂上（2026-12-21 查明是脚本假报）
      if (!d.open) { (s ?? d).click(); await new Promise((r) => setTimeout(r, 80)); }
    }
    await new Promise((r) => setTimeout(r, 400));
    // 点了没开的（标题被页面接管）才直接设 open，免得和页面自己的开关打架
    for (const d of ds) if (!d.open) d.open = true;
    await new Promise((r) => setTimeout(r, 200));
    const textOf = (d) => [...d.childNodes].map((c) => (c.nodeType === 3 ? c.textContent.trim() : c.nodeType === 1 && c.tagName !== 'SUMMARY' && (c.offsetHeight > 0 || getComputedStyle(c).display === 'contents') && getComputedStyle(c).visibility !== 'hidden' ? c.innerText.trim() : '')).join(''); // 裸文字也算
    let empty = ds.filter((d) => d.isConnected && d.offsetHeight > 0 && d.open && !textOf(d)); // 点开后被整块换掉的（如「我家」轻量栏换成完整表单）不算
    // 有的折叠点开后才去取数据、挂表单：再等一会儿再看
    if (empty.length) { await new Promise((r) => setTimeout(r, 2000)); empty = empty.filter((d) => d.isConnected && d.offsetHeight > 0 && d.open && !textOf(d)); }
    for (const d of empty) bad.push((d.querySelector(':scope > summary')?.innerText ?? '(无标题)').trim().replace(/\s+/g, ' ').slice(0, 40));
  }
  // 合并留下的粘连：链接末尾的「›」后面紧跟着下一句正文（2026-12-20 今日页时辰盘说明）
  // 只查「› 链接后面紧跟的正文」：后面是另一颗按钮或链接（各自是胶囊、另成一块）不算
  for (const el of document.querySelectorAll('a, button')) {
    if (!el.offsetHeight || !/›\s*$/.test(el.textContent)) continue;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    w.currentNode = el; let n = null;
    while ((n = w.nextNode()) && el.contains(n));
    while (n && !n.textContent.trim()) n = w.nextNode();
    if (!n || n.parentElement.closest('a, button') || n.parentElement.closest('[hidden], [aria-hidden="true"]')) continue;
    // 看排出来的位置：下一段字的第一个字和「›」在同一行、紧挨着才算粘连（另起一行、另成一块的不算）
    const r = document.createRange(); const t0 = n.textContent.search(/\S/); r.setStart(n, t0); r.setEnd(n, t0 + 1);
    const a = [...el.getClientRects()].pop(), c = r.getClientRects()[0];
    const sameLine = a && c && Math.abs((c.top + c.bottom) / 2 - (a.top + a.bottom) / 2) < a.height / 2 && c.left >= a.right - 2 && c.left - a.right < 16;
    if (sameLine && /^[\u4e00-\u9fff]/.test(n.textContent.trim())) bad.push(`粘连：${el.textContent.trim().slice(-12)}${n.textContent.trim().slice(0, 12)}`);
  }
  // 套话、拼接痕迹：看得见的字里逐条摘出（带前后几个字）
  const TEXT = /[ \u00a0]·[ \u00a0]|——|点开看|點開看|点击|點擊|（）|。。|，。|、、|：。|，，|\.\.\.|undefined|NaN|\bnull\b|\[object/g;
  const words = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    const el = n.parentElement;
    if (!el || el.closest('script, style, [hidden], [aria-hidden="true"]') || !el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
    // 拼接痕迹常跨两个文字节点：取所在块的整段字
    const blk = el.closest('p, li, dd, dt, summary, h1, h2, h3, h4, label, button, a, td, th, small, span') || el;
    const t = blk.innerText;
    for (const m of t.matchAll(TEXT)) words.push(`${m[0]}｜${t.slice(Math.max(0, m.index - 14), m.index + m[0].length + 14).replace(/\s+/g, ' ')}`);
  }
  window.__fcWords = [...new Set(words)];
  // aria-expanded 开关
  for (const b of document.querySelectorAll('button[aria-expanded][aria-controls]')) {
    if (b.offsetParent === null) continue;
    if (b.closest('a')) continue;
    const at = location.href;
    if (b.getAttribute('aria-expanded') !== 'true') b.click();
    if (location.href !== at) break;
    await new Promise((r) => setTimeout(r, 200));
    const t = document.getElementById(b.getAttribute('aria-controls'));
    if (t && !t.innerText.trim()) bad.push(`开关：${b.innerText.trim().slice(0, 30)}`);
  }
  return bad;
});

const ENGINE = process.env.FC_ENGINE || 'chromium';
const W = Number(process.env.FC_W || 1280);
const LANG = process.env.FC_LANG || 'zh-CN';
// FC_PART：分段同时跑（一口气走完要四十分钟，浏览器内存也撑不住）：1/4…4/4 事项分四份，tool 今日、推算、日课单，book 典籍（book1/2 只走一半）；不给就全走
const PART = process.env.FC_PART || '';
const [pi, pn] = /^(\d)\/(\d)$/.exec(PART)?.slice(1).map(Number) ?? [];
const [bi, bn] = /^book(\d)\/(\d)$/.exec(PART)?.slice(1).map(Number) ?? [];
const on = (x) => !PART || PART === x || (x === 'book' && !!bn);
const words = new Map(); // 套话 → 出现的页面
(async () => {
  const browser = await playwright[ENGINE].launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: W < 700 ? 844 : 900 }, locale: LANG, timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', reducedMotion: 'reduce', isMobile: W < 700 && ENGINE !== 'firefox' && ENGINE !== 'webkit' ? true : undefined, hasTouch: W < 700 });
  if (process.env.FC_JIA) await ctx.addInitScript(() => { if (!localStorage.getItem('huangli.jia.v2') && !localStorage.getItem('huangli.jia.v1')) localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' })); });
  const errors = [];
  const open = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(String(e))); return p; };
  let page = await open();
  const fails = [];
  const visit = async (hash, ready) => {
    await page.goto(`${BASE}/#${hash}`);
    await page.waitForSelector(ready, { timeout: 30000 }).catch(() => { fails.push(`${hash}：没等到 ${ready}`); console.log(`not ok - ${hash}：没等到 ${ready}`); });
    await page.waitForTimeout(600);
    let bad;
    try { bad = await emptyFolds(page); } catch (e) { bad = [`（检查中断：${String(e).slice(0, 60)}）`]; }
    for (const w of await page.evaluate(() => window.__fcWords || []).catch(() => [])) { if (!words.has(w)) words.set(w, hash); }
    for (const b of bad) { fails.push(`${hash}：「${b}」点开是空的`); console.log(`not ok - ${hash}：「${b}」点开是空的`); }
  };
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  if (on('tool')) for (let i = 0; i < DAYS; i++) await visit(`/today?d=${add(today, i * 5)}`, '.leaf');
  if (!PART || pn) for (const e of events.filter((_, k) => !pn || k % pn === pi - 1)) for (let i = 0; i < DAYS; i++) {
    const d = add(today, i * 7 + 1);
    await visit(`/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}${e === 'jiaqu' ? '&b=卯&g=辰' : ''}`, e === 'kaoshi' ? '.pick-fixed-books, .pick-fixed, .alm-grid' /* 考试照常去，不给吉凶 */ : '.alm-verdict, .alm-day, .leaf-sum'); /* 免费版是撕页 .leaf-sum */ // 婚嫁先要选好两人生肖才给结论
  }
  if (on('tool')) await visit('/pro', 'main');
  await visit('/dianji', 'main');
  await page.goto(`${BASE}/#/tuisuan`);
  await page.waitForSelector('.dj-tools a');
  const tools = !on('tool') ? [] : await page.$$eval('.dj-tools a', (as) => as.map((a) => a.getAttribute('href').replace('#', '')));
  for (const t of tools) await visit(t, 'main');
  // 推算各工具：照 tools-all 填好提交，结果出来后再查一遍（结果区的折叠提交后才有）
  for (const t of tools) {
    await page.goto(`${BASE}/#${t}`);
    const run = page.locator('form.pro-form button[type=submit]').first();
    if (!(await run.waitFor({ timeout: 20000 }).then(() => true, () => false))) continue;
    for (const sel of await page.locator('form.pro-form select:visible:enabled').all()) if ((await sel.inputValue({ timeout: 3000 }).catch(() => null /* 上一格选完这格收起来了 */)) === '' && (await sel.locator('option').count()) > 1) await sel.selectOption({ index: 1 }).catch(() => {});
    for (const inp of await page.locator('form.pro-form :is(input[type=text], input:not([type]), textarea):visible:not([inputmode=numeric]):not([inputmode=decimal])').all()) if (!(await inp.isDisabled()) && !(await inp.inputValue())) await inp.fill('梦见大水').catch(() => {});
    for (const inp of await page.locator('form.pro-form input[type=date]:visible:enabled').all()) if (!(await inp.inputValue())) await inp.fill('2015-05-01').catch(() => {});
    await run.click().catch(() => {});
    await page.waitForFunction(() => { const x = document.querySelector('.dj-result')?.innerText.trim(); return (x && !/^正在|^加载中/.test(x)) || !!document.querySelector('.dj-field-err')?.innerText.trim(); }, null, { timeout: 30000 }).catch(() => {});
    let bad; try { bad = await emptyFolds(page); } catch (e) { bad = [`（检查中断：${String(e).slice(0, 60)}）`]; }
    for (const b of bad) { fails.push(`${t}（提交后）：「${b}」点开是空的`); console.log(`not ok - ${t}（提交后）：「${b}」点开是空的`); }
    for (const w of await page.evaluate(() => window.__fcWords || []).catch(() => [])) { if (!words.has(w)) words.set(w, t + '（提交后）'); }
  }
  // 日课单：建一份虚构入宅日课，候选出来后查一遍，定日、定稿后再查
  await page.goto(`${BASE}/#/pro`);
  if (on('tool') && await page.locator('text=新建：入宅日课').first().waitFor({ timeout: 20000 }).then(() => true, () => false)) {
    await page.locator('text=新建：入宅日课').first().click();
    const ask = page.getByRole('button', { name: '替客户出单' }); if (await ask.count()) await ask.first().click(); await page.locator('.pro-more').evaluate((d) => { d.open = true; }).catch(() => {}); // 第十一轮 r30-5：选填的默认收起
    const field = (label) => page.locator('.pro-form label', { hasText: label }).locator('input:not([type=checkbox]), select, textarea').first();
    await page.locator('#pro-info').waitFor({ timeout: 20000 }).catch(() => {});
    await field('馆号').fill('某某堂').catch(() => {}); await field('师傅署名').fill('某师傅').catch(() => {}); await field(/写给谁|客户称呼/).fill('甲先生（虚构）').catch(() => {});
    const cand = page.locator('.pro-cands li').first();
    if (await cand.waitFor({ timeout: 40000 }).then(() => true, () => false)) {
      const h = (await page.evaluate(() => location.hash)).replace('#', '');
      await visit(h, '.pro-cands li');
      await page.locator('.pro-cands li').first().getByRole('button', { name: '定为此日' }).click().catch(() => {});
      const sure = page.locator('label.pro-sure input'); if (await sure.count()) await sure.check().catch(() => {});
      await page.click('.pro-final').catch(() => {});
      await page.waitForSelector('.pro-versions li', { timeout: 20000 }).catch(() => {});
      await visit(h, '.pro-page');
    } else console.log('note - 日课单候选没出来，跳过');
  }
  // 典籍：逐本打开
  await page.goto(`${BASE}/#/dianji`);
  await page.waitForTimeout(1500);
  const books = !on('book') ? [] : [...new Set(await page.$$eval('a[href^="#/dianji/"]', (as) => as.map((a) => a.getAttribute('href').replace('#', ''))))].filter((_, k) => !bn || k % bn === bi - 1);
  for (const bk of books) { await page.close(); page = await open(); await visit(bk, 'main'); } // 一本换一页：全在一页里开，Chromium 到第四十几本内存撑爆
  if (process.env.FC_TEXT) fs.writeFileSync(process.env.FC_TEXT, [...words].map(([w, h]) => `${h}\t${w}`).join('\n') + '\n');
  console.log(`场景：${ENGINE} ${W} 宽 ${LANG}${process.env.FC_JIA ? ' 填了我家' : ''}；典籍 ${books.length} 本；套话痕迹 ${words.size} 条（不算失败）`);
  await browser.close();
  for (const e of errors.slice(0, 5)) console.log('pageerror -', e);
  console.log(`${fails.length ? 'FAIL' : 'ok'}：${events.length} 件事 × ${DAYS} 天、今日 ${DAYS} 天、${tools.length} 个推算工具；空折叠 ${fails.length} 处`);
  process.exit(fails.length || errors.length ? 1 : 0);
})();
