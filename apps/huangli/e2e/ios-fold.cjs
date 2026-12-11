// 首屏四样（总评、冲不冲你、好时辰、宜第一行）在 **iOS 模拟器里的真 Safari** 上量（显示类结论以此为准；创始人 2026-12-10「必须要跟 iOS 软件环境一模一样」）。
// 只能在 Mac 上跑：Xcode 装好 iOS 模拟器；终端先执行一次 `safaridriver --enable`；Mac 的 Safari「开发」菜单勾「允许远程自动化」。
// 用法：npm i --no-save selenium-webdriver
//       node e2e/ios-fold.cjs <站点，如 http://192.168.x.x:5198/ 或 https://wengualabs.com/huangli/app/> [输出目录]
// 机型：IOS_DEVICES 环境变量（逗号分隔，名字照 Xcode 模拟器）；默认 iPhone 17、17 Pro、17 Pro Max（18 系列尺寸相同，结果同时代表 18，创始人 2026-12-11）。没有的机型记「缺」，不悄悄跳过。
// 限制：模拟器里的钟改不了，只量白天打开的样子；半夜那种状态看 today-fold.cjs（Mac 上 Playwright）。
const fs = require('fs');
const { execSync } = require('child_process');
let wd;
try { wd = require('selenium-webdriver'); } catch { console.error('先装：npm i --no-save selenium-webdriver'); process.exit(2); }
// 站点可写多个，逗号分隔（如会员、免费两个开发服务器：http://127.0.0.1:5198/,http://127.0.0.1:5271/）；结果里标第几个
const [BASE, OUT = 'ios-fold-out'] = process.argv.slice(2);
if (!BASE) { console.error('用法：node e2e/ios-fold.cjs <站点[,站点2]> [输出目录]'); process.exit(2); }
const BASES = BASE.split(',').map((b) => b.trim().replace(/#.*$/, '').replace(/\/?$/, '/'));
// 机型名对应的模拟器编号（同名多个取第一个），先开机再连 safaridriver：没开机时 safaridriver 报「找不到 Simulator.app」
const udidOf = (name) => {
  const all = JSON.parse(execSync('xcrun simctl list -j devices available').toString()).devices;
  for (const list of Object.values(all)) for (const d of list) if (d.name === name) return d.udid;
  return null;
};
fs.mkdirSync(OUT, { recursive: true });
const DEVS = (process.env.IOS_DEVICES || 'iPhone 17,iPhone 17 Pro,iPhone 17 Pro Max').split(',').map((s) => s.trim()).filter(Boolean);
// 虚构的「我家」（与 today-fold.cjs 同一套）
const JIAS = {
  无: null,
  一个人: { name: '我', single: true, sex: '男', birth: '1998-05-16' },
  带孩子长辈: { name: '我', single: true, sex: '男', birth: '2002-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }, { name: '姥爷', year: 1963 }] },
  夫妻孕妇: { name: '我们家', birth: '1990-03-02', nvBirth: '1997-08-09', lead: '妻子', pregnant: true, shan: '子', kids: [{ name: '大宝', birth: '2021-06-01' }] },
};
const DAYS = ['2026-12-13', '2026-12-22', '2026-12-31', '2027-01-05', '2027-02-04', '2027-02-06'];
const FOUR = `
  const nav = document.querySelector('.app-tabbar');
  const H = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : innerHeight;
  const b = (el) => (el ? Math.round(el.getBoundingClientRect().bottom) : null);
  const yi = document.querySelector('.leaf-yiji .is-yi li') || document.querySelector('.leaf-yiji .is-yi .none');
  let yiLine = null;
  if (yi) { const r = document.createRange(); r.selectNodeContents(yi.firstChild || yi); const rs = r.getClientRects(); yiLine = Math.round((rs[0] || yi.getBoundingClientRect()).bottom); }
  return { 屏宽: innerWidth, 屏高: innerHeight, H: Math.round(H), 总评: b(document.querySelector('.leaf-sum')), 冲不冲: b(document.querySelector('.leaf-chong-top')), 好时辰: b(document.querySelector('.leaf-hours')), 宜第一行: yiLine, 横向: document.documentElement.scrollWidth - innerWidth,
    残留: /\\$\\{|undefined|NaN|\\[object/.test(document.body.innerText),
    常看显示: [...document.querySelectorAll('.today-hero .today-quick > div > button')].filter((b) => !b.hidden && b.getClientRects().length).map((b) => b.innerText.replace(/\\s+/g, '')).join('、') };`;
// 逐页截图（视口），与首屏同一个真 Safari
const PAGES = [['#/pick?e=chuxing&m=2027-01', '选日子-出行'], ['#/pick?e=jiaqu&m=2027-03', '选日子-婚嫁'], ['#/pick?e=banjia&m=2027-01&d=2027-01-23', '选日子-搬家详情'], ['#/pick?e=anzang&m=2027-01', '选日子-安葬'], ['#/pro', '日课单'], ['#/tuisuan', '推算'], ['#/dianji', '典籍']];
const PAGE_CHECK = 'return { 横向: document.documentElement.scrollWidth - innerWidth, 残留: /\\$\\{|undefined|NaN|\\[object/.test(document.body.innerText) };';
const fails = [];
// 2026-12-11 云端第五次：卡在连 Safari 上 60 分钟一行没出。每一步先打一行、结果边跑边写，开机、连接、开页都设时限
fs.writeFileSync(`${OUT}/ios-fold.txt`, '');
const say = (s) => { console.log(s); fs.appendFileSync(`${OUT}/ios-fold.txt`, s + '\n'); };
const log = { push: say };
const within = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what}超过 ${ms / 1000} 秒`)), ms))]);
const first = (e) => String((e && e.message) || e).split('\n')[0];
(async () => {
  for (const dev of DEVS) {
    let driver;
    const udid = udidOf(dev);
    if (!udid) { log.push(`${dev} 缺（Xcode 里没有这个模拟器）`); fails.push(`${dev} 缺`); continue; }
    say(`== ${dev}（${udid}）开机…`);
    try { execSync(`xcrun simctl boot ${udid}`, { stdio: 'ignore', timeout: 120000 }); } catch { /* 已开机 */ }
    try { execSync(`xcrun simctl bootstatus ${udid} -b`, { stdio: 'ignore', timeout: 300000 }); } catch (e) { say(`${dev} 开机没等到：${first(e)}`); }
    say(`${dev} 已开机，连模拟器里的 Safari…`);
    let err = '';
    for (let i = 0; i < 3 && !driver; i++) {
      try {
        driver = await within(new wd.Builder().forBrowser('safari').withCapabilities({ browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': udid, 'safari:deviceName': dev }).build(), 120000, '连 Safari');
        await driver.manage().setTimeouts({ pageLoad: 45000, script: 20000 });
      } catch (e) { err = first(e); say(`${dev} 第 ${i + 1} 次连不上：${err}`); await new Promise((r) => setTimeout(r, 15000)); }
    }
    if (!driver) { log.push(`${dev} 连不上模拟器里的 Safari：${err}`); fails.push(`${dev} 连不上`); continue; }
    say(`${dev} 已连上`);
    try {
      for (const [bi, U] of BASES.entries()) for (const [jn, jia] of Object.entries(JIAS)) for (const d of DAYS) try {
        await driver.get(U + '#/today');
        await driver.executeScript((j) => { try { if (j) localStorage.setItem('huangli.jia.v2', j); else localStorage.removeItem('huangli.jia.v2'); } catch { /* 私密模式 */ } }, jia ? JSON.stringify({ cur: 0, sets: [jia] }) : null);
        await driver.get(U + `#/today?d=${d}`);
        await driver.navigate().refresh();
        await driver.sleep(2500);
        const f = await driver.executeScript(FOUR);
        const miss = ['总评', '冲不冲', '好时辰', '宜第一行'].filter((k) => f[k] === null || f[k] > f.H);
        const bad = miss.length || f.横向 > 0 || f.残留;
        const line = `${dev} 站点${bi + 1} ${jn} ${d} ${JSON.stringify(f)} ${bad ? '✗' + (miss.length ? ' 看不到：' + miss.join('、') : '') + (f.横向 > 0 ? ' 横向溢出' : '') + (f.残留 ? ' 页面露代码' : '') : '✓'}`;
        log.push(line);
        if (bad) fails.push(line);
        fs.writeFileSync(`${OUT}/${dev.replace(/ /g, '')}-站点${bi + 1}-${jn}-${d}.png`, await driver.takeScreenshot(), 'base64');
      } catch (e) { const line = `${dev} 站点${bi + 1} ${jn} ${d} 出错：${first(e)}`; say(line); fails.push(line); }
      for (const [path, label] of PAGES) {
        await driver.get(BASES[0] + path);
        await driver.sleep(3000);
        const t = await driver.executeScript(PAGE_CHECK);
        const line = `${dev} 页面 ${label} ${JSON.stringify(t)} ${t.横向 > 0 || t.残留 ? '✗' : '✓'}`;
        log.push(line);
        if (t.横向 > 0 || t.残留) fails.push(line);
        fs.writeFileSync(`${OUT}/${dev.replace(/ /g, '')}-页面-${label}.png`, await driver.takeScreenshot(), 'base64');
      }
    } finally { await within(driver.quit(), 30000, '关 Safari').catch(() => {}); try { execSync(`xcrun simctl shutdown ${udid}`, { stdio: 'ignore' }); } catch { /* 已关 */ } }
  }
  say(fails.length ? `\n不过 ${fails.length} 条` : '\n全部过');
  process.exit(fails.length ? 1 : 0);
})();
