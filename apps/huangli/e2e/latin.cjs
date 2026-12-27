// 端到端：逐页找页面上看得见的英文字母（创始人 2026-12-16「跟你说不要用英文」）。
// 走今日、选日子几件事及详情、推算每一项的表单和结果、日课单、典籍首页、检索和每一部书。起名的拼音（.qm-py 等）不算。
// 用法：node e2e/latin.cjs http://127.0.0.1:5180 [宽度]；会员、免费两种开发服务器各跑一次。有英文退出码 1。
const { webkit } = require('playwright');
const [BASE0 = 'http://127.0.0.1:5180', W = '402'] = process.argv.slice(2);
const BASE = BASE0.replace(/\/$/, '');
const EVENTS = ['banjia', 'jiaqu', 'kaiye', 'anzang', 'titou', 'qifu', 'chuxing', 'dongtu', 'ruxue', 'qiming'];
const OK = /^(zh|ch|sh|[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+)$/; // 拼音（带声调的才算拼音）由下面的选择器另外放过

function scan() {
  const out = new Set();
  const skip = (e) => e.closest('script, style, .qm-py, .qm-pinyin, [data-pinyin], [hidden], [aria-hidden=true]') || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden';
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement; if (!el || skip(el)) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    // 登录提供方使用官方名称，仍检查同屏其他文字和占位符。
    if (/^(通过 Apple 登录|通过 Google 登录)$/.test(n.data.trim())) continue;
    // 公司名、软件名；外国节日前面写了中文名的
    if (/六月节[（；]\s*Juneteenth/.test((el.closest('p, li, td, small, div') ?? el).textContent.replace(/\u200b/g, '')) && /^Juneteenth/.test(n.data)) continue;
    for (const m of n.data.replace(/Wengua Labs LLC|Safari/g, (x) => ' '.repeat(x.length)).matchAll(/[A-Za-z][A-Za-z.\-]*/g)) out.add(`${m[0]}｜${n.data.trim().slice(Math.max(0, m.index - 12), m.index + m[0].length + 12)}`);
  }
  for (const e of document.querySelectorAll('input[placeholder], textarea[placeholder]')) { const p = e.getAttribute('placeholder'); if (/[A-Za-z]/.test(p) && !skip(e)) out.add(`placeholder｜${p}`); }
  for (const e of document.querySelectorAll('option')) if (/[A-Za-z]/.test(e.textContent) && !e.closest('[hidden]')) out.add(`option｜${e.textContent.trim().slice(0, 40)}`);
  return [...out];
}

(async () => {
  const browser = await webkit.launch();
  const ctx = await browser.newContext({ viewport: { width: +W, height: 900 }, locale: 'zh-CN', timezoneId: 'America/Denver' });
  await ctx.addInitScript(() => localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' })));
  const page = await ctx.newPage();
  const bad = new Map();
  const check = async (label) => {
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await page.waitForTimeout(300);
    for (const k of await page.evaluate(scan)) if (!OK.test(k.split('｜')[0])) bad.set(k, (bad.get(k) || new Set()).add(label));
  };
  const go = async (hash) => { await page.goto(`${BASE}/${hash}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200); };
  for (const d of ['', '?d=2026-12-24']) { await go(`#/today${d}`); await check(`今日${d}`); }
  // 弹层：字号与简繁、登录、我家
  for (const [sel, label] of [['.app-aa', '字号面板'], ['header button:has-text("登录")', '登录'], ['button:has-text("填生日")', '我家']]) {
    await go('#/today'); const b = page.locator(sel).first();
    if (await b.count()) { await b.click().catch(() => {}); await page.waitForTimeout(1200); await check(label); }
  }
  await go('#/pick?e=banjia&m=2027-01');
  const share = page.locator('button:has-text("分享")').first();
  if (await share.count()) { await share.click().catch(() => {}); await page.waitForTimeout(2500); await check('分享预览'); }
  await go('#/pro'); const nw = page.locator('.pro-new button, button:has-text("新建")').first();
  if (await nw.count()) { await nw.click().catch(() => {}); await page.waitForTimeout(1500); await check('日课单 新建'); }
  for (const e of EVENTS) {
    await go(`#/pick?e=${e}&m=2027-01`); await check(`选日子 ${e}`);
    const cand = page.locator('.alm-list li:nth-child(2) button').first();
    if (await cand.count()) { await cand.click().catch(() => {}); await page.waitForTimeout(1500); await check(`选日子 ${e} 详情`); }
  }
  await go('#/tuisuan'); await check('推算首页');
  const ids = await page.$$eval('.dj-tools a', (as) => as.map((a) => a.getAttribute('href').replace('#/tuisuan/', '')));
  for (const id of ids) {
    await go(`#/tuisuan/${id}`); await check(`推算 ${id}`);
    const run = page.locator('form.pro-form button[type=submit]').first();
    if (!(await run.count())) continue;
    for (const sel of await page.locator('form.pro-form select').all()) if ((await sel.inputValue()) === '' && (await sel.locator('option').count()) > 1) await sel.selectOption({ index: 1 });
    for (const inp of await page.locator('form.pro-form :is(input[type=text], input:not([type]):not([inputmode=numeric])), form.pro-form textarea').all()) if (!(await inp.isDisabled()) && !(await inp.inputValue())) await inp.fill('张').catch(() => {});
    for (const inp of await page.locator('form.pro-form input[type=date]').all()) if (!(await inp.inputValue())) await inp.fill('2015-05-01');
    await run.click().catch(() => {}); await page.waitForTimeout(2500);
    await check(`推算 ${id} 结果`);
  }
  for (const h of ['#/pro', '#/dianji', '#/dianji/search?q=嫁娶']) { await go(h); await check(h); }
  const books = await page.evaluate(async () => { const r = await fetch('/api/knowledge/index'); const j = await r.json(); return j.fields.flatMap((f) => f.books.map((b) => b.id)); });
  for (const b of books) { await go(`#/dianji/book?b=${b}`); await check(`典籍 ${b}`); }
  await browser.close();
  for (const [k, v] of bad) console.log('✗', k, '〔' + [...v].slice(0, 4).join('、') + (v.size > 4 ? ` 等 ${v.size} 页` : '') + '〕');
  console.log(bad.size ? `共 ${bad.size} 处` : 'ok');
  process.exit(bad.size ? 1 : 0);
})();
