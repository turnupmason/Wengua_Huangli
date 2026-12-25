/** 界面自查共用：要看的每一屏（虚构资料）和打开它的办法。时间一律用假钟，截图才可比。 */
const J = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const jia = (x) => ({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', ...x }] } });
const ME = jia({ birth: '1996-06-15', single: true });
const TWO = jia({ birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子', head: '丈夫' });
const FULL = { ...TWO, 'huangli.picked.v1': { zhuangxiu: ['2026-12-26'], titou: ['2027-01-11'], banjia: ['2027-03-06'] }, 'huangli.after.v1': { '理发|2026-12-20': 'done' }, 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 28 }, { id: 'b', kind: 'god', name: '财神', m: 1, d: 5 }, { id: 'c', kind: 'wed', name: '结婚', m: 5, d: 20, solar: true }] };
const N = '2026-12-24T10:05';
const s = (name, hash, ls = {}, at = N) => ({ name, hash, ls: J(ls), at });
const APP = !!process.env.APP; // 对着 App 那一版（e2e/app-serve.cjs）走：装成 iOS 壳，没有小六壬、眼跳耳鸣占、解梦
const TOOLS0 = ['wojia', 'qiming', 'hehun', 'yingqin', 'wenchang', 'guansha', 'zuoxiang', 'menshui', 'anzao', 'xiufang', 'donggong', 'suyao', 'benming', 'riqi', 'nianjing', 'zuoqi', 'shendan', 'chuxing', 'jiemeng', 'xiaoliuren', 'zhanyan'];
const TOOLS = APP ? TOOLS0.slice(0, 18) : TOOLS0;
exports.SEED = { ME, TWO, FULL }; // 别的走查脚本也用这几份虚构资料
exports.STATES = [
  s('今日-新来', '#/today'), s('今日-填了生日', '#/today', ME), s('今日-有事', '#/today', FULL), s('今日-半夜', '#/today', ME, '2027-01-04T01:15'), s('今日-别的日子', '#/today?d=2027-01-05', ME),
  s('选日子-没选事', '#/pick'), s('选日子-理发', '#/pick?e=titou', ME), s('选日子-搬家', '#/pick?e=banjia', FULL), s('选日子-婚嫁', '#/pick?e=jiaqu&m=2027-10', TWO), s('选日子-安葬', '#/pick?e=anzang', TWO), s('选日子-考试', '#/pick?e=kaoshi'), s('选日子-点开一天', '#/pick?e=qiyue&d=2026-12-29', ME),
  s('推算', '#/tuisuan', ME), ...TOOLS.map((t) => s(`推算-${t}`, `#/tuisuan/${t}`, TWO)),
  s('留一份', '#/cunfen', FULL), s('日课单', '#/pro'), s('典籍', '#/dianji'), s('典籍-一本', '#/dianji/book?b=B013', ME),
  s('我的-新来', '#/wode'), s('我的-有事', '#/wode', FULL), s('提醒', '#/tixing', FULL), s('这一周', '#/zhou', ME), s('过年安排', '#/guonian', ME, '2027-01-20T10:05'), s('人情账', '#/renqing', FULL), s('过得顺不顺', '#/shun', FULL),
];
exports.TOOLS = TOOLS;
/**
 * 装成 iOS 壳：Capacitor 认成 iOS，原生插件（内购、提醒、日历、Apple 登录、小组件、轻震）回假结果，不碰真账号、真付款。
 * window.__native.log 记下页面调了什么；window.__native.st 可以改：tap '#/…'（点通知打开的，要跳到哪页）、notify 'prompt'|'granted'|'denied'（问了以后变成 ask）、ask、cal 'ok'|'cancel'|'denied'|'old'、offers 'ok'|'none'|'fail'、buy 'ok'|'cancel'|'fail'、restore、apple 'ok'|'cancel'|'fail'、wechat。
 */
exports.NATIVE = (st0) => {
  const st = { notify: 'prompt', ask: 'granted', cal: 'ok', offers: 'ok', buy: 'ok', restore: false, apple: 'cancel', wechat: false, pending: [], ...st0 }, log = [];
  const fail = (m, code) => Promise.reject(Object.assign(new Error(m), code ? { code } : {}));
  const pkg = (id, rc, price, unit) => ({ identifier: rc, product: { identifier: id, priceString: price, introPrice: st.trial === false ? null : { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1 }, subscriptionPeriod: unit } });
  const info = () => ({ customerInfo: { entitlements: { active: st.member ? { huangli_member: { identifier: 'huangli_member', isActive: true } } : {} }, managementURL: 'https://apps.apple.com/account/subscriptions' } });
  const P = {
    LocalNotifications: { checkPermissions: () => ({ display: st.notify }), requestPermissions: () => ({ display: (st.notify = st.ask) }), getPending: () => ({ notifications: st.pending }), schedule: (o) => { st.pending = o.notifications; return o; }, cancel: () => ({}), addListener: () => 'l1', removeListener: () => ({}) },
    Purchases: { configure: () => ({}), logIn: () => info(), getOfferings: () => (st.offers === 'fail' ? fail('offline') : { all: st.offers === 'none' ? {} : { huangli: { availablePackages: [pkg('huangli.member.monthly', '$rc_monthly', '$5.99', 'P1M'), pkg('huangli.member.yearly', '$rc_annual', '$29.99', 'P1Y')] } } }), purchasePackage: () => (st.buy === 'ok' ? (st.member = true, info()) : Promise.reject(Object.assign(new Error('purchase'), { userCancelled: st.buy === 'cancel' }))), restorePurchases: () => (st.member = st.member || st.restore, info()), getCustomerInfo: () => info() },
    AppleSignIn: { authorize: () => (st.apple === 'ok' ? { identityToken: 'x.y.z' } : fail(st.apple === 'cancel' ? '已取消登录。' : 'The operation couldn’t be completed.', st.apple === 'cancel' ? 'canceled' : undefined)) },
    WechatSignIn: { available: () => ({ available: st.wechat }), authorize: () => fail('已取消登录。', 'canceled') },
    WidgetData: { set: () => ({}) }, Haptic: { play: () => ({}) },
    CalendarAdd: { add: () => (st.cal === 'old' ? fail('unavailable') : { saved: st.cal === 'ok' }), addMany: () => (st.cal === 'denied' ? fail('没有日历权限。', 'denied') : st.cal === 'old' ? fail('没能加进日历，请再试一次。') : {}) },
  };
  window.CapacitorCustomPlatform = { name: 'ios' };
  window.__native = { st, log };
  window.Capacitor = { isNativePlatform: () => true, PluginHeaders: Object.entries(P).map(([name, m]) => ({ name, methods: Object.keys(m).map((k) => ({ name: k, rtype: k === 'addListener' ? 'callback' : 'promise' })) })),
    // 点通知把 App 从头打开：原生把那一下留着，页面一挂上监听就补发（retainUntilConsumed）
    nativeCallback: (plugin, method, o, cb) => { log.push([plugin, method, o]); if (st.tap && o.eventName === 'localNotificationActionPerformed') setTimeout(() => cb({ actionId: 'tap', notification: { extra: { hash: st.tap } } })); return 'l1'; },
    nativePromise: async (plugin, method, o) => { log.push([plugin, method, o]); const f = P[plugin]?.[method]; if (!f) throw new Error(plugin + '.' + method + ' 没装'); return f(o); } };
  // 页面在 App 里的地址是 capacitor://localhost：开页头一段脚本靠它加 .native
  new MutationObserver((_, ob) => { if (document.documentElement) { document.documentElement.classList.add('native'); ob.disconnect(); } }).observe(document, { childList: true });
};
/** 假的登录会话（e2e/app-serve.cjs 的 /__sb 认它）：虚构账号，不连真服务。 */
exports.SIGNED = { 'wengua.auth.v1': { access_token: 'qa', refresh_token: 'qa', token_type: 'bearer', expires_in: 9e8, expires_at: 4e9, user: { id: 'qa-app', email: 'jia@example.test', app_metadata: { provider: 'email' }, user_metadata: {}, aud: 'authenticated' } } };
exports.open = async (browser, base, st, { width = 402, height = 874, dark, fs, scale = 1, extra, native } = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700 && browser.browserType().name() === 'chromium', hasTouch: width < 700, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', colorScheme: dark ? 'dark' : 'light', serviceWorkers: 'block', ...(APP ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' } : {}) });
  const page = await ctx.newPage(); if (APP) await page.addInitScript(exports.NATIVE, native ?? {}); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.clock.install({ time: new Date(`${st.at}:00+08:00`) });
  await page.addInitScript(([o, f]) => { try { for (const [k, v] of Object.entries(o)) localStorage.getItem(k) ?? localStorage.setItem(k, v); if (f) localStorage.setItem('huangli.fs', f); } catch { /* 无痕 */ } }, [{ ...st.ls, ...extra }, fs]);
  // NOAPI=1 取不到资料、NOAPI=wait 一直没回：看各屏断网、慢网时什么样
  const off = process.env.NOAPI; if (off) await page.route(/\/(api|kb)\//, (r) => (off === 'wait' ? undefined : r.abort()));
  await page.goto(`${base}/${st.hash}`);
  // 还写着「正在算、正在按你排、正在打开……」的不算好了
  const len = () => page.evaluate(() => document.body.innerText.length + (document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(document.body.innerText) ? Math.random() * 1e6 : 0));
  await page.waitForTimeout(400);
  for (let i = 0, last = -1, same = 0; i < (off ? 60 : 240) && same < 4; i++) { await page.clock.runFor(400); await page.waitForTimeout(150); const l = await len(); same = l === last ? same + 1 : 0; last = l; }
  return { page, ctx, errs };
};
