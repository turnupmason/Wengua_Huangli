/**
 * 段尾单字与渲染残字自查（2026-12-14 入库）：一段话最后一行只剩一两个字、页面出现「[object」「undefined」「NaN」、整页横向溢出，都算问题。
 *   node e2e/orphan-audit.cjs http://127.0.0.1:5180            App：今日 2 天、全部 112 件事的选日子、推算、日课单、典籍
 *   node e2e/orphan-audit.cjs http://127.0.0.1:5260/huangli/ site   官网介绍页（静态文件）
 * 环境变量：WIDTHS（默认 320,390,768,1280）、LOCALES（默认 zh-CN,zh-HK＝简、繁）、FS（App 字号：标准／大／特大／超大，默认标准）、
 *   ONLY（只跑路径含这个字串的页）、JOBS（并发页数，默认 4）。有问题时退出码 1。需要 Playwright。
 */
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const BASE = process.argv[2];
const SITE = process.argv[3] === 'site';
const WIDTHS = (process.env.WIDTHS || '320,390,768,1280').split(',').map(Number);
const LOCALES = (process.env.LOCALES || 'zh-CN,zh-HK').split(',');
const FS = process.env.FS || '';
const JOBS = Number(process.env.JOBS || 4);
if (!BASE) throw new Error('用法：node e2e/orphan-audit.cjs <网址> [site]');

function appPages() {
  const src = readFileSync(resolve(__dirname, '../src/domain/almanacShared.ts'), 'utf8');
  const list = src.slice(src.indexOf('export const EVENT_LIST'), src.indexOf('];', src.indexOf('export const EVENT_LIST')));
  const hidden = /HIDDEN_EVENTS[^=]*=\s*\[([^\]]*)\]/.exec(src)[1];
  const ids = [...list.matchAll(/id: '(\w+)'/g)].map((m) => m[1]).filter((id) => !hidden.includes(`'${id}'`));
  if (ids.length < 100) throw new Error(`只读到 ${ids.length} 件事，EVENT_LIST 格式变了？`);
  return ['#/today?d=2026-12-24', '#/today?d=2027-01-05', ...ids.map((e) => `#/pick?e=${e}&m=2027-01`), '#/tuisuan', '#/tuisuan/qiming', '#/tuisuan/hehun', '#/tuisuan/menshui', '#/pro', '#/dianji'];
}
const PAGES = (SITE ? [''] : appPages()).filter((p) => !process.env.ONLY || p.includes(process.env.ONLY));

/** 在页面里跑：找最后一行只有一两个字的段落（从行首起排的才算），以及残字、横向溢出。 */
function scan() {
  const out = [];
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.push(`横向溢出 ${document.documentElement.scrollWidth}`);
  const bad = /\[object |\bundefined\b|\bNaN\b/.exec(document.body.innerText);
  if (bad) out.push(`残字「${bad[0]}」`);
  for (const el of document.querySelectorAll('p, small, li, dd, dt, h1, h2, h3, h4, summary, button, a, td, span.alm-row, figcaption')) {
    if (!el.getClientRects().length || el.closest('.sr,[hidden],[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    if (/(flex|grid)/.test(cs.display) || /^inline/.test(cs.display)) continue;
    // 只看这一块自己排的字：块级子元素（卡片标题等）里的字另算
    const own = (t) => { if (t.parentElement.closest('select')) return false; for (let a = t.parentElement; a && a !== el; a = a.parentElement) if (!/^inline/.test(getComputedStyle(a).display)) return false; return true; };
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const chars = [];
    while (walker.nextNode()) { const t = walker.currentNode; if (own(t)) for (let i = 0; i < t.data.length; i++) if (t.data[i].trim() && t.data[i] !== '⁠') chars.push([t, i]); }
    if (chars.length < 8) continue;
    const rect = ([t, i]) => { const rg = document.createRange(); rg.setStart(t, i); rg.setEnd(t, i + 1); return rg.getClientRects()[0] ?? null; };
    // 按字的中线认行：繁体字常落到后备字体，同一行的字上沿能差好几像素
    const mid = (r) => (r.top + r.bottom) / 2;
    const lr = rect(chars.at(-1));
    if (!lr) continue;
    const last = mid(lr); const tol = lr.height / 2;
    let k = 0;
    for (let j = chars.length - 1; j >= 0; j--) { const r = rect(chars[j]); if (!r || Math.abs(mid(r) - last) > tol) break; k++; }
    if (k > 2 || k >= chars.length) continue;
    const ctl = chars.at(-1)[0].parentElement.closest('summary, button, a'); // 「原话」这类两个字的按钮自己占一行，不算断字
    if (ctl && ctl !== el && el.contains(ctl) && ctl.textContent.replace(/[\s⁠]/g, '').length === k) continue;
    const first = rect(chars[chars.length - k]); const box = el.getBoundingClientRect();
    if (first.left - (box.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)) > 24) continue; // 不是从行首起排（右对齐、续在图标后）
    out.push(`段尾 ${k} 字：${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''}「…${el.textContent.trim().slice(-16)}」末行「${chars.slice(-k).map(([t, i]) => t.data[i]).join('')}」，上一行末「${chars.slice(-k - 6, -k).map(([t, i]) => t.data[i]).join('')}」`);
  }
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const jobs = [];
  for (const locale of LOCALES) for (const w of WIDTHS) for (const pg of PAGES) jobs.push({ locale, w, pg });
  let problems = 0; let done = 0;
  const ctxs = new Map();
  const ctxFor = async (locale, w) => {
    const key = `${locale}${w}`;
    if (!ctxs.has(key)) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, locale, timezoneId: 'Asia/Shanghai' });
      await ctx.addInitScript((fs) => { try { localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' })); if (fs) localStorage.setItem('huangli.fs', fs); } catch {} }, FS);
      ctxs.set(key, ctx);
    }
    return ctxs.get(key);
  };
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      let page;
      try {
        page = await (await ctxFor(job.locale, job.w)).newPage();
        await page.goto(SITE ? BASE : `${BASE}/${job.pg}`, { waitUntil: 'networkidle', timeout: 90000 });
        await page.waitForTimeout(SITE ? 300 : 1200);
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        await page.waitForTimeout(300);
        for (const x of await page.evaluate(scan)) { problems++; console.log(`${job.locale} ${job.w} ${job.pg || BASE}  ${x}`); }
      } catch (e) { problems++; console.log(`${job.locale} ${job.w} ${job.pg}  打不开：${e.message.split('\n')[0]}`); }
      await page?.close().catch(() => {});
      if (++done % 100 === 0) console.error(`… ${done} 页`);
    }
  };
  await Promise.all(Array.from({ length: JOBS }, worker));
  console.log(`共 ${problems} 处（${done} 页次）`);
  await browser.close();
  process.exit(problems ? 1 : 0);
})();
