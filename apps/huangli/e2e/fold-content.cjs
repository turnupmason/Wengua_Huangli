/**
 * 每个折叠点开都得有东西（2026-12-20 创始人报：选日子当天详情「其他依据（原话、神煞）」点开是空的）。
 * 走今日、选日子（每件事 × 几天）、推算各工具、日课单、典籍首页，把页面上所有 <details> 逐个打开，
 * 查折叠里除了标题以外有看得见的字。也查 aria-expanded 开关点开后 aria-controls 指的那块不空。
 * 用法：node e2e/fold-content.cjs http://127.0.0.1:5871 [事项,事项] [天数]
 * 开发服务器要用会员（HUANGLI_DEV_ENTITLEMENT=member），否则当天详情只有免费预告。
 */
const { chromium } = require('playwright');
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
      if (!d.open) (s ?? d).click();
    }
    await new Promise((r) => setTimeout(r, 400));
    // 点了没开的（标题被页面接管）才直接设 open，免得和页面自己的开关打架
    for (const d of ds) if (!d.open) d.open = true;
    await new Promise((r) => setTimeout(r, 200));
    const textOf = (d) => [...d.childNodes].map((c) => (c.nodeType === 3 ? c.textContent.trim() : c.nodeType === 1 && c.tagName !== 'SUMMARY' && c.offsetHeight > 0 && getComputedStyle(c).visibility !== 'hidden' ? c.innerText.trim() : '')).join(''); // 裸文字也算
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

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const fails = [];
  const visit = async (hash, ready) => {
    await page.goto(`${BASE}/#${hash}`);
    await page.waitForSelector(ready, { timeout: 30000 }).catch(() => { fails.push(`${hash}：没等到 ${ready}`); console.log(`not ok - ${hash}：没等到 ${ready}`); });
    await page.waitForTimeout(600);
    let bad;
    try { bad = await emptyFolds(page); } catch (e) { bad = [`（检查中断：${String(e).slice(0, 60)}）`]; }
    for (const b of bad) { fails.push(`${hash}：「${b}」点开是空的`); console.log(`not ok - ${hash}：「${b}」点开是空的`); }
  };
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  for (let i = 0; i < DAYS; i++) await visit(`/today?d=${add(today, i * 5)}`, '.leaf');
  for (const e of events) for (let i = 0; i < DAYS; i++) {
    const d = add(today, i * 7 + 1);
    await visit(`/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}${e === 'jiaqu' ? '&b=卯&g=辰' : ''}`, '.alm-verdict, .alm-day'); // 婚嫁先要选好两人生肖才给结论
  }
  await visit('/pro', 'main');
  await visit('/dianji', 'main');
  await page.goto(`${BASE}/#/tuisuan`);
  await page.waitForSelector('.dj-tools a');
  const tools = await page.$$eval('.dj-tools a', (as) => as.map((a) => a.getAttribute('href').replace('#', '')));
  for (const t of tools) await visit(t, 'main');
  await browser.close();
  for (const e of errors.slice(0, 5)) console.log('pageerror -', e);
  console.log(`${fails.length ? 'FAIL' : 'ok'}：${events.length} 件事 × ${DAYS} 天、今日 ${DAYS} 天、${tools.length} 个推算工具；空折叠 ${fails.length} 处`);
  process.exit(fails.length || errors.length ? 1 : 0);
})();
