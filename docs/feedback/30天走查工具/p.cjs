// 连用 30 天的小帮手：open(谁, 第几天, 选项)。day 1 = 2026-12-23
const { webkit } = require('D:/Wengua_Huangli/.claude/worktrees/mobile-ui/apps/huangli/node_modules/playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), ALT = process.env.LIU_URL;
// App 用首版那种包（不带小六壬、眼跳、解梦，5963／5964），网页用网页包（5961／5962）
const URLS = { member: 5961, free: 5962 }, urlOf = (w, app) => ALT || `http://127.0.0.1:${URLS[w] + (app ? 2 : 0)}/huangli/app/`;
const SIZE = { '17': [393, 653], '17pro': [402, 675], '17max': [440, 757], desk: [1280, 800] };
// 当自己在 iPhone App 里：通知、小组件、写进系统日历都记进 localStorage 的 _app.*，不真发
const SHELL = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), got = (k) => JSON.parse(localStorage.getItem(k) || '[]');
  const M = {
    LocalNotifications: { checkPermissions: () => ({ display: localStorage.getItem('_app.allow') || 'prompt' }), requestPermissions: () => { localStorage.setItem('_app.allow', 'granted'); return { display: 'granted' }; },
      getPending: () => ({ notifications: got('_app.notices').filter((n) => +new Date(n.schedule.at) > Date.now()) /* 响过的手机里就不算排着了（2026-12-24：原来照样算，App 每开一次又排一次，r31h-1 等「同一条响好几回」是这么来的） */ }), cancel: () => put('_app.notices', []), schedule: (o) => { put('_app.notices', o.notifications); return { notifications: o.notifications }; }, addListener: () => 'x', removeListener: () => {} },
    WidgetData: { set: (o) => localStorage.setItem('_app.widget', o.json) },
    CalendarAdd: { add: (o) => { put('_app.cal', [...got('_app.cal'), o]); return { saved: true }; }, addMany: (o) => put('_app.cal', [...got('_app.cal'), ...o.days]) },
  };
  window.CapacitorCustomPlatform = { name: 'ios', plugins: {} };
  window.Capacitor = { isNativePlatform: () => true, PluginHeaders: Object.entries(M).map(([name, m]) => ({ name, methods: Object.keys(m).map((x) => ({ name: x, rtype: x === 'addListener' ? 'callback' : 'promise' })) })), nativePromise: async (p, m, o) => M[p][m](o), nativeCallback: async (p, m, o) => M[p][m](o) };
};
exports.open = async (who, day, { where = 'free', app = false, web = false, home = false, at = '08:10', size = '17pro', dark = false, tz = 'Asia/Shanghai', off = '+08:00' } = {}) => {
  const dir = path.join(ROOT, who); fs.mkdirSync(path.join(dir, 'shots'), { recursive: true });
  const st = path.join(dir, 'state.json'), log = path.join(dir, 'days.json'), seen = fs.existsSync(log) ? JSON.parse(fs.readFileSync(log, 'utf8')) : [];
  const last = seen.at(-1); let wiped = false;
  if (last && day < last) throw new Error(`上次已到第 ${last} 天，日子不能倒着走`);
  // 网页版没加到主屏幕：Safari 满 7 天没打开就把这个网站存的东西清掉
  if (web && !home && last && day - last >= 7 && fs.existsSync(st)) { fs.renameSync(st, path.join(dir, `state-第${day}天前被清.json`)); wiped = true; }
  const [width, height] = SIZE[size], time = new Date(Date.parse(`2026-12-22T${at}:00${off}`) + day * 864e5);
  // 免费版、会员版是两个端口：换过去时把存的东西一起带上
  const kept = fs.existsSync(st) ? JSON.parse(fs.readFileSync(st, 'utf8')) : undefined; for (const o of kept?.origins ?? []) o.origin = new URL(urlOf(where, app)).origin;
  const b = await webkit.launch();
  const c = await b.newContext({ ...(size === 'desk' ? {} : { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)' + (app ? '' : ' Version/26.0 Mobile/15E148 Safari/604.1') }), viewport: { width, height }, deviceScaleFactor: 2, isMobile: size !== 'desk', hasTouch: size !== 'desk', colorScheme: dark ? 'dark' : 'light', locale: 'zh-CN', timezoneId: tz, storageState: kept, extraHTTPHeaders: { 'x-liu-now': time.toISOString() } }); // 服务器也按这一天算
  await c.clock.install({ time });
  if (app) await c.addInitScript(SHELL); else if (home) await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
  const p = await c.newPage(); p.setDefaultTimeout(20000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  console.log(`第 ${day} 天，${time.toLocaleString('zh-CN', { timeZone: tz })}${wiped ? '。Safari 已清掉这个网站存的资料' : ''}`);
  p.go = async (hash = '') => { await p.goto(urlOf(where, app) + hash, { waitUntil: 'load' }); await p.waitForTimeout(2500); };
  p.snap = async (n, full = false) => { const f = path.join(dir, 'shots', `第${day}天-${n}.png`); await p.screenshot({ path: f, fullPage: full }); return f; };
  p.see = async () => (await p.locator('body').innerText()).replace(/\n{2,}/g, '\n');
  p.done = async () => { await c.storageState({ path: st }); if (last !== day) seen.push(day); fs.writeFileSync(log, JSON.stringify(seen)); await b.close(); if (errs.length) console.log('页面报错', errs); };
  return p;
};
