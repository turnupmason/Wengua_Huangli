// 端到端：今日页首屏四样（总评、冲不冲你、好时辰、宜第一行）在 WebKit iPhone 上都在底栏以上（机型见 e2e/devices.cjs，HL_DEVICES 可加 iPhone 18 系列）（第六轮 H-01，D-0023 第 18 点）；
// 另查海外几条（O-02、O-03、O-04、O-08）。用法：node e2e/today-fold.cjs http://127.0.0.1:5180 <输出目录>；有一条不过退出码 1。
// 需要 Playwright（WebKit）。开发服务器用会员模式（HUANGLI_DEV_ENTITLEMENT=member）。
const { webkit } = require('playwright');
const { deviceList } = require('./devices.cjs');
// 第十一轮：真 Safari 里 17、17 Pro 屏高 714、底栏顶边 653，17 Pro Max 屏高 796、底栏 735（Playwright 自带的机型没这么矮），本机按这两个尺寸预筛；HL_DEVICES 另设的照设的
// APP=1：量 App 那一版（e2e/app-serve.cjs 发的构建）。App 里没有 Safari 的地址栏，整屏都是页面；灵动岛 62、横条 34 由 app-serve 换进样式
if (process.env.APP) process.env.HL_DEVICES ||= 'iPhone 17 和 17 Pro（App）=402x874x874,iPhone 17 Pro Max（App）=440x956x956';
process.env.HL_DEVICES ||= 'iPhone 17 和 17 Pro=402x714x874,iPhone 17 Pro Max=440x796x956';
const DEVS = Object.fromEntries(deviceList().map((d) => [d.name, d.desc]));
const fs = require('fs');
const [BASE = 'http://127.0.0.1:5180', OUT = 'e2e-out'] = process.argv.slice(2);
// HL_FS=标准|大|特大|超大：按这一档字号量（U-13）；不设为标准
const FS = process.env.HL_FS || '标准';
const U = BASE.replace(/\/$/, '') + '/';
fs.mkdirSync(OUT, { recursive: true });
// 虚构的「我家」
const JIAS = {
  一个人: { name: '我', single: true, sex: '男', birth: '1998-05-16' },
  带孩子长辈: { name: '我', single: true, sex: '男', birth: '2002-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }, { name: '姥爷', year: 1963 }] },
  夫妻孕妇: { name: '我们家', birth: '1990-03-02', nvBirth: '1997-08-09', lead: '妻子', pregnant: true, shan: '子', kids: [{ name: '大宝', birth: '2021-06-01' }] },
  // 第十一轮：真机查出的最满一屏——夫妻、三个孩子
  夫妻三个孩子: { name: '我们家', birth: '1988-02-20', nvBirth: '1990-07-15', lead: '丈夫', self: '女', kids: [{ name: '老大', birth: '2014-06-01' }, { name: '老二', birth: '2018-03-09' }, { name: '老三', birth: '2023-10-01' }] },
};
if (!process.env.HL_HEAVY) JIAS.没填 = null;
// 两条同日的倒数＋另外一条（虚构），每一组都带着量；HL_NOPICK=1 不带
const PICKED = process.env.HL_NOPICK ? null : JSON.stringify({ banjia: ['2027-02-12'], anchuang: ['2027-02-12'], chuxing: ['2027-03-06'] });
const DAYS = ['2026-12-13', '2026-12-22', '2026-12-31', '2027-01-05', '2027-02-04', '2027-02-06'];
// HL_HEAVY=1：J-17 的重资料（虚构）＋常看满 5 件，换这几天量
if (process.env.HL_HEAVY) {
  for (const k of Object.keys(JIAS)) delete JIAS[k];
  JIAS['夫妻孩子本命年孕妇'] = { name: '我们家', birth: '1987-04-10', nvBirth: '1996-09-03', pregnant: true, kids: [{ name: '大宝', birth: '2014-06-01' }] };
  JIAS['姐姐家'] = { name: '姐姐家', birth: '1988-02-20', nvBirth: '1990-07-15', lead: '妻子', kids: [{ name: '宝宝', birth: '2026-10-01' }], elders: [{ name: '婆婆', year: 1960 }] };
  DAYS.splice(0, DAYS.length, '2026-12-13', '2026-12-22', '2027-02-06', '2027-02-08');
}
// HL_DAYS=2027-01-05,…：只量这几天（调字号时省时间）
if (process.env.HL_DAYS) DAYS.splice(0, DAYS.length, ...process.env.HL_DAYS.split(','));
const fails = [];
const log = [];
async function ctx(opts) {
  const browser = await webkit.launch();
  const c = await browser.newContext({ ...(DEVS[opts.dev] || Object.values(DEVS)[0]), locale: 'zh-CN', timezoneId: opts.tz || 'Asia/Shanghai', ...(process.env.APP ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' } : {}) });
  if (process.env.APP) await c.addInitScript(require('./screens.cjs').NATIVE, { notify: 'granted' });
  // App 里头一天会就地问一次「每晚 9 点说一声…要不要」（TodayExtras.tsx 的 AskDaily），只那一天占地方。默认量平常的日子（当作早几天问过了）；HL_FIRSTDAY=1 量头一天
  if (process.env.APP && !process.env.HL_FIRSTDAY) await c.addInitScript(() => { localStorage.getItem('huangli.askremind.v1') ?? localStorage.setItem('huangli.askremind.v1', JSON.stringify({ daily: '2026-01-01' })); });
  await c.addInitScript(([j, hol, fs, heavy, picked]) => { if (picked) localStorage.setItem('huangli.picked.v1', picked); localStorage.setItem('huangli.fs', fs); if (heavy) localStorage.setItem('huangli.often', JSON.stringify(['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi'])); if (j) localStorage.setItem('huangli.jia.v2', j); if (hol) localStorage.setItem('huangli.holiday', JSON.stringify(hol)); }, [opts.jia ? JSON.stringify({ cur: 0, sets: [opts.jia] }) : null, opts.hol || null, FS, !!process.env.HL_HEAVY, PICKED]);
  const p = await c.newPage();
  await p.clock.setFixedTime(new Date(opts.time));
  p.on('pageerror', (e) => /access control checks/.test(e.message) || fails.push(`pageerror ${p.url()} ${e.message}`)); // 换页时掐掉的请求，WebKit 也报这句，不算
  return { browser, p };
}
const go = async (p, url) => { await p.goto(U + url, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500); };
const four = (p) => p.evaluate(() => {
  const nav = document.querySelector('.app-tabbar');
  const H = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : innerHeight;
  const b = (el) => (el ? Math.round(el.getBoundingClientRect().bottom) : null);
  const yi = document.querySelector('.leaf-yiji .is-yi li') || document.querySelector('.leaf-yiji .is-yi .none');
  let yiLine = null;
  if (yi) { const r = document.createRange(); r.selectNodeContents(yi.firstChild || yi); const rs = r.getClientRects(); yiLine = Math.round((rs[0] || yi.getBoundingClientRect()).bottom); }
  return { H: Math.round(H), 总评: b(document.querySelector('.leaf-sum')), 冲不冲: b(document.querySelector('.leaf-chong-top')) ?? (/冲/.test(document.querySelector('.leaf-sum')?.textContent || '') ? b(document.querySelector('.leaf-sum')) : null) /* 冲你的那天，总评那句先说了 */, 好时辰: b(document.querySelector('.leaf-hours')), 宜第一行: yiLine, 横向: document.documentElement.scrollWidth - innerWidth };
});
(async () => {
  const jobs = [];
  for (const dev of Object.keys(DEVS)) for (const [jn, jia] of Object.entries(JIAS)) for (const d of DAYS) for (const h of (process.env.HL_TIMES || '10:00,01:30').split(',') /* HL_TIMES=08:30,19:30 换钟点量 */) jobs.push([dev, jn, jia, d, h]);
  const one = async ([dev, jn, jia, d, h], browser, p) => {
    await go(p, `#/today?d=${d}`);
    if (!(await p.waitForSelector('.leaf-hours', { timeout: 20000 }).then(() => true, () => false))) throw new Error('没载入'); // 本机接口忙，连不上：重开，不当成「看不到」
    // 填了生日的，「今天对你」要真的出来了才量
    if (jia && !(await p.locator('.fm-four button, .fm-slow, .fm-side' /* 四件都不急的那天只有一句；夫妻没说谁拿手机的，先问 */).first().waitFor({ timeout: 8000 }).then(() => true, () => false))) throw new Error('「今天对你」没出来'); // 机器忙没算完：重开再量
    // HL_SAID=1：头一天那句问话点了「好」以后再量（2026-12-24 起点完和问话一样高，下面不跳）；这一屏没出问话的记一笔
    let said = '';
    if (process.env.HL_SAID) { if (await p.locator('.fm-remind.is-ask .is-main').count()) { await p.click('.fm-remind.is-ask .is-main'); await p.waitForSelector('.fm-remind[role=status]', { timeout: 8000 }); said = ' 点了「好」'; } else said = ' 没出问话'; }
    const f = await four(p);
    // J-18：冲煞那块里的小按钮（改我家、还有…的提醒）点按区不压好时辰的点按区
    const lap = await p.evaluate(() => { const h = document.querySelector('.today-page .leaf-hours > button')?.getBoundingClientRect(); if (!h) return 0; return Math.max(0, ...[...document.querySelectorAll('.today-page .leaf-chong-top button')].map((b) => { const r = b.getBoundingClientRect(); return r.left < h.right && r.right > h.left ? Math.round(r.bottom - h.top) : 0; })); });
    if (lap > 0) fails.push(`${dev} ${jn} ${d} ${h} J-18 冲煞小按钮压住好时辰 ${lap}px`);
    // U-13 取舍：标准、大保四样；特大保前三样（总评、冲不冲、好时辰），超大保总评、冲不冲（常看满 5 件可折 3 行），其余往下一滑
    const miss = ['总评', '冲不冲', ...(FS === '超大' ? [] : ['好时辰']), ...(['特大', '超大'].includes(FS) ? [] : ['宜第一行'])].filter((k) => f[k] === null || f[k] > f.H);
    const line = `${dev} ${jn} ${d} ${h}${said} ${JSON.stringify(f)} ${miss.length ? '✗ 看不到：' + miss.join('、') : '✓'}`;
    log.push(line);
    if (miss.length || f.横向 > 0) { fails.push(line); await p.screenshot({ path: `${OUT}/fold-${dev.replace(/ /g, '')}-${jn}-${d}-${h.replace(':', '')}.png` }); }
    // 常看的几件：U-2 起一件不收，四件＋编辑、全部在手机上折成两行；超过两行算错
    const rows = await p.evaluate(() => { const bs = [...document.querySelectorAll('.today-hero .today-quick > div > button')].filter((b) => !b.hidden && b.getClientRects().length); return new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))).size; });
    if (rows > (FS === '超大' ? 3 : 2)) fails.push(`${dev} ${jn} ${d} 常看的一排折成 ${rows} 行`);
  };
  const run = async (j) => {
    for (let k = 1; k <= 3; k++) {
      let c, t;
      try {
        c = await ctx({ dev: j[0], jia: j[2], time: `${j[3]}T${j[4]}:00+08:00` });
        return await Promise.race([one(j, c.browser, c.p), new Promise((_, no) => { t = setTimeout(() => no(new Error('一分半没量完')), 90000); })]);
      } catch (e) { if (k === 3) fails.push(`${j[0]} ${j[1]} ${j[3]} ${j[4]} 三次都没打开：${String(e.message).split('\n')[0]}`); }
      finally { clearTimeout(t); void c?.browser.close().catch(() => {}); }
    }
  };
  await Promise.all(Array.from({ length: 5 }, async () => { for (let j; (j = jobs.shift()); ) await run(j); })); // 五个一起跑，一个一个来要二十分钟；再多，本机的接口会连不上
  log.sort(); fails.sort();
  // O-02、O-04：洛杉矶看冬至；时辰盘下说「当地」指你所在地
  {
    const { browser, p } = await ctx({ tz: 'America/Los_Angeles', time: '2026-12-21T19:00:00-08:00' });
    await go(p, '#/today?d=2026-12-22');
    const t = await p.innerText('body');
    if (!/北京历书日期：12月22日[，·] ?冬至，做冬按这一天/.test(t)) fails.push('O-04 洛杉矶冬至没写「北京历书日期……做冬按这一天」'); // 072e3f3 起的说法；主线 2026-12-21 起不用「 · 」拼
    if (!/时辰按你所在地的钟点排/.test(t) /* 51da7ad4 起的说法 */ || !/以后全部按北京时间/.test(t) /* 第十一轮 r12-3：今日页改的是全部，写明白 */) fails.push('O-02 时辰盘下没说「当地」指你所在地，或没有改按北京时间的入口');
    await browser.close();
  }
  // O-01：洛杉矶 12/6 晚上，北京 12/7 上午交大雪
  {
    const { browser, p } = await ctx({ tz: 'America/Los_Angeles', time: '2026-12-06T20:00:00-08:00' });
    await go(p, '#/today');
    const t = await p.innerText('body');
    if (!/北京时间明天 10:53 交大雪，就是当地今天 18:53/.test(t)) fails.push('O-01 洛杉矶 12/6 晚上没写当地今天已交大雪');
    await browser.close();
  }
  // O-03：洛杉矶下午打开当天的分享，不说「已经过去了」
  {
    const { browser, p } = await ctx({ tz: 'America/Los_Angeles', time: '2026-12-09T15:00:00-08:00' });
    await go(p, '#/pick?e=banjia&m=2026-12&d=2026-12-09&v=上吉&hs=申');
    if (/这一天已经过去了/.test(await p.innerText('body'))) fails.push('O-03 当地当天的分享说「已经过去了」');
    await browser.close();
  }
  // O-08：标美国假日，12/25 格子写圣诞
  {
    const { browser, p } = await ctx({ tz: 'America/New_York', time: '2026-12-09T10:00:00-05:00', hol: 'us' });
    await go(p, '#/pick?e=chuxing&m=2026-12');
    const cell = await p.locator('.alm-cell:not(.is-out)').filter({ has: p.locator('b', { hasText: /^25日?$/ }) /* 日子格写「25日」 */ }).first().innerText().catch(() => '');
    if (!/圣诞/.test(cell)) fails.push(`O-08 美国假日 12/25 格子没写圣诞：${cell.replace(/\n/g, ' ')}`);
    await browser.close();
  }
  fs.writeFileSync(`${OUT}/today-fold.txt`, log.join('\n') + '\n\n' + (fails.length ? 'not ok\n' + fails.join('\n') : 'ok'));
  console.log(fails.length ? `not ok ${fails.length}\n${fails.join('\n')}` : `ok（${log.length} 个首屏状态，${FS}字号，${FS === '超大' ? '总评、冲不冲' : FS === '特大' ? '总评、冲不冲、好时辰' : '四样'}都在底栏以上；海外 4 项）`);
  process.exit(fails.length ? 1 : 0);
})();
