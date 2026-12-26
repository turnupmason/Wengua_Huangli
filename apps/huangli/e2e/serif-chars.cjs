/**
 * 收一遍宋体字：首页两年每天、选日子每件事、各页打开时，用到宋体的字有哪些，写进 scripts/ui-font-chars.json，
 * 由 scripts/build-ui-fonts.py 收进常用字文件。少收一个字，手机要多下一整片（约 60 KB），iPhone 还会从别的粗细里借，一句里忽粗忽细。
 * 用法：node e2e/serif-chars.cjs <会员版地址> [天数]；要 Playwright（Chromium）。收来的字往文件里添；要从头收，先删那个文件。
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { STATES, open } = require('./screens.cjs');
const [BASE = 'http://127.0.0.1:5983/huangli/app', DAYS = '760'] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const EVENTS = [...fs.readFileSync(path.join(root, 'src/domain/almanacShared.ts'), 'utf8').matchAll(/\{ id: '([a-z0-9]+)', label: '/g)].map((m) => m[1]);
const FILE = path.join(root, 'scripts/ui-font-chars.json');
const got = new Set(fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : '');
const heavy = new Map();
const grab = (page) => page.evaluate(() => {
  const out = new Set(), big = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode()); ) if (n.data.trim() && /^"?Wengua/.test(getComputedStyle(n.parentElement).fontFamily)) {
    for (const c of n.data) out.add(c);
    // 特粗那份只收数字和宜忌：别处写了 700 以上，手机上会从半粗里借字，要改成 600
    if (+getComputedStyle(n.parentElement).fontWeight > 600 && !/^[\d宜忌]+$/.test(n.data.trim())) big.add(`${n.parentElement.closest('[class]').className}｜${n.data.trim().slice(0, 12)}`);
  }
  return [[...out].join(''), [...big]];
}).then(([t, big]) => { for (const c of t) got.add(c); for (const x of big) heavy.set(x.split('｜')[0], x); });
(async () => {
  const b = await chromium.launch();
  const day = (i) => new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10);
  const jobs = [];
  // 首页：没填的、填了的各走一遍
  for (const st of STATES.filter((s) => /^今日-(新来|填了生日|有事)/.test(s.name))) for (let k = 0; k < 4; k++) jobs.push(async () => {
    const { page, ctx } = await open(b, BASE, st);
    for (let i = k; i < +DAYS; i += 4) {
      const d = day(i);
      await page.evaluate((h) => { location.hash = h; }, `#/today?d=${d}`);
      await page.waitForFunction((n) => document.querySelector('.leaf-day')?.textContent?.trim() === n && document.querySelector('.leaf-sum') && !document.querySelector('.leaf-wait'), String(+d.slice(8)), { timeout: 15000 }).catch(() => console.log('没载入', d));
      await page.clock.runFor(300); await grab(page);
    }
    await ctx.close();
  });
  for (let k = 0; k < 4; k++) jobs.push(async () => {
    const { page, ctx } = await open(b, BASE, STATES.find((s) => s.name === '选日子-婚嫁'));
    for (const e of +DAYS ? EVENTS.filter((_, i) => i % 4 === k) : []) { await page.evaluate((h) => { location.hash = h; }, `#/pick?e=${e}`); await page.waitForTimeout(700); await page.clock.runFor(1500); await page.waitForTimeout(300); await grab(page); }
    await ctx.close();
  });
  for (const st of STATES.filter((s) => s.name !== '典籍-一本' /* 书里的字太杂，用到再下 */)) jobs.push(async () => { const { page, ctx } = await open(b, BASE, st); await grab(page); await ctx.close(); });
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < jobs.length) { const f = jobs[i++]; await f().catch(f) /* 机器忙时一屏超时，再走一次 */; } }));
  await b.close();
  const list = [...got].filter((c) => c.trim() && !/[A-Za-z]/.test(c)).sort().join('');
  fs.writeFileSync(FILE, JSON.stringify(list) + '\n');
  console.log(list.length, '个字');
  if (heavy.size) console.log('不该用特粗的：\n' + [...heavy.values()].join('\n'));
})();
