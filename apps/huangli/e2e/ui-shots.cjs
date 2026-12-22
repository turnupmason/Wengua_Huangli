/**
 * 全站逐屏截图，给人工逐张审版面（2026-12-21 创始人「逐张查，UI 设计必须都满分」）。
 * 每个页面：打开 → 折叠一个一个点开 → 从顶到底一屏一屏截（扣掉顶栏、底栏，相邻两屏重叠 40px）。
 * 用法：node e2e/ui-shots.cjs <开发服务器> <输出目录> <设定名>
 *   设定：w375 | dark375 | big320 | fan375 | ipad768 | desk1280（宽、深浅色、字号、简繁见 SETS）
 * 页面清单见 PAGES；推算工具填好提交后截；日课单建一份虚构入宅日课到定稿后截。只用虚构资料。
 * LINT=1：不截图，改跑 e2e/ui-lint.js 版面自动检查，写 <输出目录>/<设定>/lint-<分片>.json；SHARD=1/4：只跑四分之一的页面，几个一起开。
 * 输出：<输出目录>/<设定>/<序号>-<页名>-<第几屏>.png，另写 index.txt（文件 → 地址）。
 */
const { webkit } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const [base, outRoot, setName] = process.argv.slice(2);
const SETS = {
  w375: { w: 375, h: 812, dark: false, fs: '标准', zt: 'jian' },
  dark375: { w: 375, h: 812, dark: true, fs: '标准', zt: 'jian' },
  big320: { w: 320, h: 640, dark: false, fs: '超大', zt: 'jian' },
  fan375: { w: 375, h: 812, dark: false, fs: '标准', zt: 'fan' },
  ipad768: { w: 768, h: 1024, dark: false, fs: '标准', zt: 'jian' },
  desk1280: { w: 1280, h: 860, dark: true, fs: '标准', zt: 'jian' },
};
const S = SETS[setName];
if (!S) throw new Error('设定名：' + Object.keys(SETS).join(' | '));
const JIA = { birth: '1988-04-12', nvBirth: '1990-09-03', shan: '子' }; // 虚构
const TOOLS = JSON.parse(fs.readFileSync(path.join(__dirname, 'ios-audit-routes.json'), 'utf8')).tools;
const PAGES = [
  { n: 'today', h: '/today?d=2027-01-05', r: '.leaf' },
  { n: 'today-jia', h: '/today?d=2027-01-05', r: '.leaf', jia: true },
  ...[['banjia', '2027-01'], ['jiaqu', '2027-02', '&b=卯&g=辰'], ['anzang', '2027-01'], ['titou', '2027-03'], ['kaiye', '2027-02'], ['chuxing', '2027-01'], ['qiyue', '2027-04'], ['dongtu', '2027-03']]
    .map(([e, m, x = '']) => ({ n: `pick-${e}`, h: `/pick?e=${e}&m=${m}${x}`, r: '.alm-verdict, .alm-day, .leaf-sum', jia: e === 'banjia' })),
  { n: 'pick-banjia-free', h: '/pick?e=banjia&m=2027-01', r: '.alm-day, .leaf-sum, .alm-verdict', free: true },
  { n: 'tuisuan', h: '/tuisuan', r: '.dj-tools a' },
  ...TOOLS.map((t) => ({ n: 'tool-' + t.split('/').pop(), h: t, r: 'form.pro-form button[type=submit]', tool: true })),
  { n: 'pro', h: '/pro', r: 'main' },
  { n: 'pro-job', h: '/pro', r: 'main', pro: true },
  { n: 'dianji', h: '/dianji', r: 'main' },
  { n: 'book-B007', h: '/dianji/book?b=B007', r: 'main' },
  { n: 'book-B080', h: '/dianji/book?b=B080&d=dianji%2FB080.md', r: 'main' },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const dir = path.join(outRoot, setName);
  fs.mkdirSync(dir, { recursive: true });
  const index = [];
  const b = await webkit.launch();
  const lint = process.env.LINT ? fs.readFileSync(path.join(__dirname, 'ui-lint.js'), 'utf8') : '';
  const found = [];
  const [sh, of] = (process.env.SHARD || '1/1').split('/').map(Number);
  const only = process.env.SHOT_ONLY ? new RegExp(process.env.SHOT_ONLY) : null;
  for (const [k, pg] of PAGES.entries()) {
    if ((only && !only.test(pg.n)) || k % of !== sh - 1) continue;
    const ctx = await b.newContext({ viewport: { width: S.w, height: S.h }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', colorScheme: S.dark ? 'dark' : 'light' });
    await ctx.addInitScript(([fsz, zt, jia]) => { localStorage.setItem('huangli.fs', fsz); localStorage.setItem('huangli.zt', zt); if (jia) localStorage.setItem('huangli.jia.v1', JSON.stringify(jia)); }, [S.fs, S.zt, pg.jia ? JIA : null]);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    const url = (pg.free ? base.replace(/:\d+$/, (m) => ':' + (Number(m.slice(1)) + 1)) : base) + '/#' + pg.h; // 免费：端口 +1 的免费开发服务器
    try {
      await p.goto(url);
      await p.waitForSelector(pg.r, { timeout: 40000 });
      await sleep(2500);
      if (pg.tool) {
        await p.evaluate(() => {
          const setVal = (el, v) => { const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
          for (const s of document.querySelectorAll('form.pro-form select')) if (s.value === '' && s.options.length > 1) setVal(s, s.options[1].value);
          for (const i of document.querySelectorAll('form.pro-form input[type=text], form.pro-form input:not([type]):not([inputmode=numeric]), form.pro-form textarea')) if (!i.disabled && !i.value) setVal(i, '梦见大水');
          for (const i of document.querySelectorAll('form.pro-form input[type=date]')) if (!i.value) setVal(i, '2015-05-01');
        });
        await sleep(200);
        await p.click('form.pro-form button[type=submit]');
        await p.waitForFunction(() => { const x = document.querySelector('.dj-result')?.innerText.trim(); return (x && !/^正在|^加载中/.test(x)) || document.querySelector('.dj-field-err')?.innerText.trim(); }, null, { timeout: 30000 }).catch(() => {});
        await sleep(1000);
      }
      if (pg.pro) {
        await p.getByRole('button', { name: /新建：入宅日[课課]/ }).first().click();
        await sleep(800);
        const ask = p.getByRole('button', { name: /替客[户戶]出[单單]/ });
        if (await ask.count()) { await ask.first().click(); await sleep(500); }
        await p.waitForSelector('#pro-info', { timeout: 20000 });
        for (const [l, v] of [[/[馆館][号號]/, '某某堂'], [/[师師]傅署名/, '某师傅'], [/客[户戶][称稱]呼/, '甲先生（虚构）']]) { // 繁体页面字是繁体
          const f = p.locator('.pro-form label', { hasText: l }).locator('input:not([type=checkbox]), select, textarea').first();
          if (await f.count()) await f.fill(v);
        }
        await p.waitForSelector('.pro-cands li', { timeout: 40000 });
        await sleep(800);
        const ding = p.locator('.pro-cands li button', { hasText: /定[为為]此日/ }).first();
        await (await ding.count() ? ding : p.locator('.pro-cands li button').first()).click();
        await sleep(800);
        const sure = p.locator('label.pro-sure input');
        if (await sure.count() && !(await sure.isChecked())) await sure.click();
        await p.locator('.pro-final').first().click().catch(() => {});
        await p.waitForSelector('.pro-versions li', { timeout: 20000 }).catch(() => {});
        await sleep(1000);
      }
      // 折叠一个一个点开（里层的外层开了才看得见）
      await p.evaluate(async () => {
        const seen = new Set();
        for (let round = 0; round < 4; round++) {
          const ds = [...document.querySelectorAll('details')].filter((d) => !seen.has(d) && d.offsetParent !== null);
          if (!ds.length) break;
          for (const d of ds) { seen.add(d); if (!d.open) { (d.querySelector(':scope > summary') ?? d).click(); await new Promise((r) => setTimeout(r, 80)); } }
          await new Promise((r) => setTimeout(r, 500));
          for (const d of ds) if (!d.open) d.open = true;
        }
        for (const b of document.querySelectorAll('button[aria-expanded="false"][aria-controls]')) { if (b.offsetParent && !b.closest('a, .app-head, .app-tabbar')) { b.click(); await new Promise((r) => setTimeout(r, 120)); } }
      });
      await sleep(1500);
      await p.evaluate(() => window.scrollTo(0, 0));
      await sleep(300);
      if (lint) { found.push(...(await p.evaluate(lint)).map((x) => ({ page: pg.n, ...x }))); await ctx.close(); process.stdout.write('.'); continue; }
      const { head, bar, total } = await p.evaluate(() => ({ head: document.querySelector('.app-head')?.getBoundingClientRect().bottom ?? 0, bar: innerHeight - (document.querySelector('.app-tabbar')?.getBoundingClientRect().top ?? innerHeight), total: document.documentElement.scrollHeight }));
      const step = Math.max(200, S.h - Math.max(0, head) - Math.max(0, bar) - 40);
      let y = 0, i = 0;
      while (true) {
        await p.evaluate((yy) => window.scrollTo(0, yy), y);
        await sleep(350);
        const f = `${String(k).padStart(2, '0')}-${pg.n}-${String(++i).padStart(2, '0')}.png`;
        await p.screenshot({ path: path.join(dir, f) });
        index.push(`${f}\t${pg.h}${pg.jia ? '（填了我家）' : ''}${pg.free ? '（免费）' : ''}`);
        if (y + S.h >= total || i >= 40) break;
        y += step;
      }
      if (errs.length) index.push(`${pg.n}\t报错：${errs.join('；').slice(0, 200)}`);
    } catch (e) {
      index.push(`${pg.n}\t截图中断：${String(e).slice(0, 160)}`);
    }
    await ctx.close();
    process.stdout.write('.');
  }
  if (lint) fs.writeFileSync(path.join(dir, `lint-${sh}.json`), JSON.stringify(found, null, 1));
  fs.writeFileSync(path.join(dir, `index${of > 1 ? '-' + sh : ''}.txt`), index.join('\n') + '\n');
  await b.close();
  console.log('\n' + setName, index.length);
})();
