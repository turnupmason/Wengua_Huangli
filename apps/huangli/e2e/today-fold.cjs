// 端到端：今日页首屏四样（总评、冲不冲你、好时辰、宜第一行）在 WebKit iPhone 上都在底栏以上（机型见 e2e/devices.cjs，HL_DEVICES 可加 iPhone 18 系列）（第六轮 H-01，D-0023 第 18 点）；
// 另查海外几条（O-02、O-03、O-04、O-08）。用法：node e2e/today-fold.cjs http://127.0.0.1:5180 <输出目录>；有一条不过退出码 1。
// 需要 Playwright（WebKit）。开发服务器用会员模式（HUANGLI_DEV_ENTITLEMENT=member）。
const { webkit } = require('playwright');
const { deviceList } = require('./devices.cjs');
const DEVS = Object.fromEntries(deviceList().map((d) => [d.name, d.desc]));
const fs = require('fs');
const [BASE = 'http://127.0.0.1:5180', OUT = 'e2e-out'] = process.argv.slice(2);
const U = BASE.replace(/\/$/, '') + '/';
fs.mkdirSync(OUT, { recursive: true });
// 虚构的「我家」
const JIAS = {
  一个人: { name: '我', single: true, sex: '男', birth: '1998-05-16' },
  带孩子长辈: { name: '我', single: true, sex: '男', birth: '2002-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }, { name: '姥爷', year: 1963 }] },
  夫妻孕妇: { name: '我们家', birth: '1990-03-02', nvBirth: '1997-08-09', lead: '妻子', pregnant: true, shan: '子', kids: [{ name: '大宝', birth: '2021-06-01' }] },
};
const DAYS = ['2026-12-12', '2026-12-22', '2027-01-05'];
const fails = [];
const log = [];
async function ctx(opts) {
  const browser = await webkit.launch();
  const c = await browser.newContext({ ...(DEVS[opts.dev] || Object.values(DEVS)[0]), locale: 'zh-CN', timezoneId: opts.tz || 'Asia/Shanghai' });
  await c.addInitScript(([j, hol]) => { if (j) localStorage.setItem('huangli.jia.v2', j); if (hol) localStorage.setItem('huangli.holiday', JSON.stringify(hol)); }, [opts.jia ? JSON.stringify({ cur: 0, sets: [opts.jia] }) : null, opts.hol || null]);
  const p = await c.newPage();
  await p.clock.setFixedTime(new Date(opts.time));
  p.on('pageerror', (e) => fails.push(`pageerror ${p.url()} ${e.message}`));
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
  return { H: Math.round(H), 总评: b(document.querySelector('.leaf-sum')), 冲不冲: b(document.querySelector('.leaf-chong-top')), 好时辰: b(document.querySelector('.leaf-hours')), 宜第一行: yiLine, 横向: document.documentElement.scrollWidth - innerWidth };
});
(async () => {
  for (const dev of Object.keys(DEVS)) for (const [jn, jia] of Object.entries(JIAS)) for (const d of DAYS) for (const h of ['10:00', '01:30']) {
    const { browser, p } = await ctx({ dev, jia, time: `${d}T${h}:00+08:00` });
    await go(p, `#/today?d=${d}`);
    const f = await four(p);
    const miss = ['总评', '冲不冲', '好时辰', '宜第一行'].filter((k) => f[k] === null || f[k] > f.H);
    const line = `${dev} ${jn} ${d} ${h} ${JSON.stringify(f)} ${miss.length ? '✗ 看不到：' + miss.join('、') : '✓'}`;
    log.push(line);
    if (miss.length || f.横向 > 0) { fails.push(line); await p.screenshot({ path: `${OUT}/fold-${dev.replace(/ /g, '')}-${jn}-${d}-${h.replace(':', '')}.png` }); }
    // 常看的几件一行：按钮所在那排不折行（杂项组 L-02 起放不下的整颗收起，收起的不算）
    const rows = await p.evaluate(() => { const bs = [...document.querySelectorAll('.today-hero .today-quick > div > button')].filter((b) => !b.hidden && b.getClientRects().length); return new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))).size; });
    if (rows !== 1) fails.push(`${dev} ${jn} ${d} 常看的一排折成 ${rows} 行`);
    await browser.close();
  }
  // O-02、O-04：洛杉矶看冬至；时辰盘下说「当地」指手机所在地
  {
    const { browser, p } = await ctx({ tz: 'America/Los_Angeles', time: '2026-12-21T19:00:00-08:00' });
    await go(p, '#/today?d=2026-12-22');
    const t = await p.innerText('body');
    if (!/冬至按北京的日期算，就是你这边日历上的这一天/.test(t)) fails.push('O-04 洛杉矶冬至没写「就是你这边日历上的这一天」');
    if (!/你手机所在地（当地）的钟点排/.test(t) || !/在国内办事？改按北京时间/.test(t)) fails.push('O-02 时辰盘下没说「当地」指手机所在地，或没有改按北京时间的入口');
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
    const cell = await p.locator('.alm-cell:not(.is-out)').filter({ has: p.locator('b', { hasText: /^25$/ }) }).first().innerText().catch(() => '');
    if (!/圣诞/.test(cell)) fails.push(`O-08 美国假日 12/25 格子没写圣诞：${cell.replace(/\n/g, ' ')}`);
    await browser.close();
  }
  fs.writeFileSync(`${OUT}/today-fold.txt`, log.join('\n') + '\n\n' + (fails.length ? 'not ok\n' + fails.join('\n') : 'ok'));
  console.log(fails.length ? `not ok ${fails.length}\n${fails.join('\n')}` : `ok（${log.length} 个首屏状态，四样都在底栏以上；海外 4 项）`);
  process.exit(fails.length ? 1 : 0);
})();
