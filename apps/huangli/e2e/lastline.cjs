// 端到端：逐页找「段落最后一行只剩一两个字」和横向溢出（用 WebKit，和 iPhone Safari 同一个排版引擎）。
// 走今日（展开所有折叠）、选日子（几件事＋点开候选日）、推算每一项的结果、日课单首页、典籍首页与一部书；宽度 402（iPhone 17）、375、320、1440，另加 402 深色。
// 用法：node e2e/lastline.cjs http://127.0.0.1:5180 [只跑的宽度,逗号分隔]；开发服务器用会员模式。有问题退出码 1。需要 Playwright（含 webkit）。
const { webkit } = require('playwright');
const [BASE0 = 'http://127.0.0.1:5180', ONLY = ''] = process.argv.slice(2);
const BASE = BASE0.replace(/\/$/, '');
const EVENTS = ['banjia', 'jiaqu', 'kaiye', 'anzang', 'titou', 'qifu', 'chuxing', 'dongtu'];

// 在页面里跑：每个有自己文字的块，最后一行（不算标点）只有 1～2 个字、且整段不止一行的，报出来
function scan() {
  const PUNCT = /[\s。，、；：！？…—）」』》〉】（「『《〈【·\.,;:!?()\[\]"'“”‘’›‹>]/u;
  const out = [];
  const isBlock = (e) => /^(block|list-item|table-cell|flex|grid|flow-root)$/.test(getComputedStyle(e).display);
  for (const el of document.querySelectorAll('body *')) {
    if (!isBlock(el) || el.closest('svg, script, style, [hidden], [aria-hidden=true], input, select, textarea, button')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 40 || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
    // 只看最里层的块：里面还有块的（比如列表项里另起一段）跳过，那一段自己会被检查
    if ([...el.querySelectorAll('*')].some((c) => isBlock(c) && c.textContent.trim())) continue;
    if (el.querySelector('br')) continue; // 有意换行的（方位表「东北偏东<br>寅位」、平面图「房子正中<br>吉方」）不算
    // 只收自己的文字：跳过嵌套块里的
    const nodes = [];
    const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) { if (c.data.trim()) nodes.push(c); } else if (c.nodeType === 1 && !isBlock(c) && getComputedStyle(c).display !== 'none' && getComputedStyle(c).position !== 'absolute') walk(c); } };
    walk(el);
    const text = nodes.map((n) => n.data).join('');
    if (text.replace(/\s/g, '').length < 6) continue;
    const rg = document.createRange();
    let lastBottom = null, onLast = '', multi = false;
    outer: for (let k = nodes.length - 1; k >= 0; k--) {
      const n = nodes[k];
      for (let i = n.data.length - 1; i >= 0; i--) {
        const ch = n.data[i];
        if (/\s/.test(ch)) continue;
        rg.setStart(n, i); rg.setEnd(n, i + 1);
        const rc = rg.getClientRects()[0];
        if (!rc) continue;
        if (lastBottom === null) lastBottom = rc.bottom;
        if (Math.abs(rc.bottom - lastBottom) > rc.height / 2) { multi = true; break outer; }
        onLast = ch + onLast;
      }
    }
    const real = [...onLast.replace(/《[^《》]{1,6}》/gu, '书名')].filter((c) => !PUNCT.test(c)).length + (/《[^《》]{1,6}》/u.test(onLast) ? 1 : 0); // 书名整块算 3 个字（和 tidy 一致）
    if (multi && real > 0 && real <= 2) out.push({ el: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''), last: onLast, tail: text.trim().slice(-24), lastLine: onLast });
  }
  const over = document.documentElement.scrollWidth > window.innerWidth + 1;
  return { out, over };
}

(async () => {
  const widths = [[402, 'light'], [375, 'light'], [320, 'light'], [1440, 'light'], [402, 'dark']].filter(([w, s]) => !ONLY || ONLY.split(',').includes(`${w}${s === 'dark' ? 'd' : ''}`));
  const browser = await webkit.launch();
  const bad = new Map();
  for (const [w, scheme] of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', colorScheme: scheme });
    await ctx.addInitScript(() => localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' })));
    const page = await ctx.newPage();
    const tag = `${w}${scheme === 'dark' ? '深色' : ''}`;
    const check = async (label) => {
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await page.waitForTimeout(300);
      const { out, over } = await page.evaluate(scan);
      if (over) bad.set(`${label}｜横向溢出`, (bad.get(`${label}｜横向溢出`) || []).concat(tag));
      for (const o of out) { const k = `${label}｜${o.el}｜…${o.tail}｜末行「${o.lastLine}」`; bad.set(k, (bad.get(k) || []).concat(tag)); }
    };
    const go = async (hash, wait = 'networkidle') => { await page.goto(`${BASE}/${hash}`, { waitUntil: wait }); await page.waitForTimeout(1200); };
    for (const d of ['', '?d=2026-12-24', '?d=2027-01-23']) { await go(`#/today${d}`); await check(`今日${d}`); }
    for (const e of EVENTS) {
      await go(`#/pick?e=${e}&m=2027-01`); await check(`选日子 ${e}`);
      const cand = page.locator('.alm-list li:nth-child(2) button').first();
      if (await cand.count()) { await cand.click().catch(() => {}); await page.waitForTimeout(1500); await check(`选日子 ${e} 详情`); }
    }
    await go('#/tuisuan'); await check('推算首页');
    const ids = await page.$$eval('.dj-tools a', (as) => as.map((a) => a.getAttribute('href').replace('#/tuisuan/', '')));
    for (const id of ids) {
      await go(`#/tuisuan/${id}`);
      await check(`推算 ${id} 表单`);
      const run = page.locator('form.pro-form button[type=submit]').first();
      if (!(await run.count())) continue;
      for (const sel of await page.locator('form.pro-form select').all()) if ((await sel.inputValue()) === '' && (await sel.locator('option').count()) > 1) await sel.selectOption({ index: 1 });
      for (const inp of await page.locator('form.pro-form :is(input[type=text], input:not([type]):not([inputmode=numeric])), form.pro-form textarea').all()) if (!(await inp.isDisabled()) && !(await inp.inputValue())) await inp.fill((await inp.evaluate((e) => e.tagName)) === 'TEXTAREA' ? '梦见下雨' : '张');
      for (const inp of await page.locator('form.pro-form input[type=date]').all()) if (!(await inp.inputValue())) await inp.fill('2015-05-01');
      await run.click(); await page.waitForTimeout(2500);
      await check(`推算 ${id} 结果`);
    }
    for (const h of ['#/pro', '#/dianji', '#/dianji/search?q=嫁娶', '#/dianji/book?b=B007&d=dianji%2FB007.md', '#/dianji/book?b=B001&d=dianji%2FB001.md']) { await go(h); await check(h); }
    await ctx.close();
  }
  await browser.close();
  for (const [k, v] of bad) console.log('✗', k, '〔' + [...new Set(v)].join(' ') + '〕');
  console.log(bad.size ? `共 ${bad.size} 处` : 'ok');
  process.exit(bad.size ? 1 : 0);
})();
