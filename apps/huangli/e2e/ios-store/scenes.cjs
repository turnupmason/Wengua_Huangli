/**
 * App Store 商店图拍哪几屏（docs/ios/APP_STORE.md「配图」）。真模拟器（.github/workflows/ios-store.yml → shoot.sh）和本机预看（preview.cjs）用同一份：
 * inject() 给出一段脚本，App 开页前塞进去（DEBUG 包认环境变量 HUANGLI_JS，AppleSignIn.swift），它自己拨钟、放虚构资料、开到那一屏、点开、停稳，再告诉外面可以截了。
 *
 * 「今天」是 2027-03-29（周一）9:41，搬家定在 2027-04-17（周六，三月十一）。为什么是这两天：
 *   1. 同一天 4 月 17 日，搬家上吉（3 部书说宜、没有说忌的），开业平（3 宜 1 忌），理发凶：一个日子讲清「办什么事要看什么事的宜忌」，和官网介绍页、文案是同一个例子；
 *   2. 四月搬家有两天上吉、一天是周末，月历上看得清；离清明、交节日都不挨着，画面上没有额外的提醒；
 *   3. 「今天」本身黄道日、不冲家里人，还有 19 天，倒数和办事清单都用得上。
 * 判定改了、这些对不上时 tests/round40-18.test.ts 会先红。资料全是虚构的。
 */
const NOW = '2027-03-29T09:41', DAY = '2027-04-17';
const FAMILY = { cur: 0, sets: [{ name: '我家', birth: '1990-06-15', nvBirth: '1991-09-12', shan: '子', lead: '丈夫', self: '女', kids: [{ name: '大宝', birth: '2018-05-20' }], elders: [{ name: '爸爸', year: 1956 }] }] };
const COUPLE = { cur: 0, sets: [{ name: '我们', birth: '1998-08-20', nvBirth: '2000-06-06', lead: '丈夫', self: '女', engaged: true }] };
/** 第 10 张只存爸爸和孩子：填了自己生日，首屏会多出「和人、办事、花钱、出门」四格，苹果审核容易当成看运势的（4.3），商店图上不放。 */
const ELDERS = { cur: 0, sets: [{ name: '我家', kids: FAMILY.sets[0].kids, elders: FAMILY.sets[0].elders }] };
const PICKED = { banjia: [DAY] };
const SHEET = {
  id: '20270329-0001', type: 'ruzhai', createdAt: '2027-03-29T01:41:00.000Z', office: '某某堂', master: '某师傅', client: '甲先生', couple: null, print: { client: true, couple: true }, from: '2027-04', months: 2, finals: [],
  items: ['banjia', 'anchuang'], shan: { shan: '子', jian: '' }, zhuBirth: '1990-06-15', nvBirth: '1991-09-12',
  choices: { banjia: { date: DAY, hour: '未时（13–15 点，下午）', hourFrom: 'pick' }, anchuang: { date: DAY, hour: '酉时（17–19 点，傍晚）', hourFrom: 'pick' } },
};
/** 图只露到屏幕上面 853 点（store-shots.cjs 的手机框切在底栏上面）：滚到的位置都挑在一行字、一排月历刚好露完的地方（2026-12-29 逐张看过）。
 * member: 图上标「会员」（审核指南 2.3.2）。act 在页面里跑：h.to 滚到、h.tap 点、h.still 等停稳。繁体也走这几步，文字简繁都要认。 */
const SCENES = [
  { name: '1-诸书对照', member: true, hash: `#/pick?e=kaiye&m=2027-04&d=${DAY}`, act: async (h) => { await h.to(/^每部[书書]怎[么麼][说說]/, 150); await h.tap(/^每部[书書]怎[么麼][说說]/); await h.to(/^每部[书書]怎[么麼][说說]/, 77); } },
  { name: '2-最好的一天', free: true, hash: '#/pick?e=banjia&m=2027-04', act: async (h) => { await h.to(/^4月有 2 天好日子$/, 140); } },
  { name: '3-月历', member: true, hash: '#/pick?e=dinghun&m=2027-06', jia: COUPLE, act: async (h) => { await h.to('.alm-cal', 126); } },
  { name: '4-冲到谁', free: true, hash: `#/pick?e=banjia&m=2027-04&d=${DAY}`, jia: FAMILY, act: async (h) => { await h.to(/^[对對]「搬家入宅」/, 293); } },
  { name: '6-典籍', free: true, hash: '#/today', act: async (h) => { location.hash = '#/dianji'; await h.wait(1500); await h.still(); await h.tap(/^[开開][业業]$/); } }, // App 冷启动一律先进今日页，再转过去；「结婚」头一条是当代著作，图上用「开业」
  { name: '7-办事清单', free: true, hash: '#/pick?e=banjia&m=2027-04', jia: FAMILY, picked: PICKED },
  { name: '8-分享图', free: true, hash: '#/today', jia: FAMILY, picked: PICKED, act: async (h) => { await h.tap(/^分享[图圖]片$/); await h.wait(2500); } },
  { name: '9-日课单', member: true, hash: `#/pro?c=${SHEET.id}`, sheet: SHEET, act: async (h) => { await h.tap(/^定稿$/); await h.tap('#pro-client-1'); await h.tap(/^[竖豎]排[红紅][单單]$/); await h.wait(2500); await h.to(/^放大[阅閱][读讀]$/, 131); /* 单子整张露全，上面那排勾选也整排露着 */ } },
  { name: '10-今日深色', free: true, dark: true, hash: '#/today', jia: ELDERS, picked: PICKED, act: async (h) => { await h.to(/^搬家[还還]有/, 180); } },
];
/** 在页面里跑的那一段（整段转成字符串塞进去，不能用外面的变量）。 */
function boot({ now, ls, hash, act, free, done }) {
  if (self !== top) return; // 排红单用的小框里不跑：再跑一遍会把刚存的单子清掉
  const D = Date, off = new D(now + ':00+08:00').getTime() - D.now();
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
  const net = window.fetch.bind(window); // 免费版的屏问另一台开发服务器；回话还是回这一台
  if (free) window.fetch = (u, o) => net(typeof u === 'string' ? u.replace(':5198', ':5199') : u, o);
  localStorage.clear(); sessionStorage.clear();
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  history.replaceState(null, '', location.pathname + hash);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const text = (e) => e.textContent.trim();
  const h = {
    wait,
    find: (re) => typeof re === 'string' ? document.querySelector(re) : [...document.querySelectorAll('main *, body *')].filter((e) => re.test(text(e)) && e.checkVisibility()).pop(),
    still: async () => { for (let i = 0, last = '', same = 0; i < 150 && same < 5; i++) { const t = document.body.innerText + scrollY, busy = document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(t) || document.fonts.status !== 'loaded'; same = !busy && t === last && t.length > 60 ? same + 1 : 0; last = t; await wait(300); } },
    // 找到文字那一格，滚到离屏幕顶上 top 点的地方
    to: async (re, top) => { const e = h.find(re); if (!e) throw new Error('没找到 ' + re); window.scrollTo({ top: Math.max(0, e.getBoundingClientRect().top + scrollY - top), behavior: 'instant' }); await h.still(); h.at = scrollY; },
    tap: async (re) => { const e = h.find(re); if (!e) throw new Error('没找到 ' + re); (e.closest('button,a,summary,label') ?? e).click(); await h.still(); },
  };
  const say = (t) => net(done, { method: 'POST', body: t }).catch(() => {});
  addEventListener('load', async () => {
    try { await wait(800); await h.still(); if (act) await act(h); document.activeElement?.blur?.(); await wait(1600); if (h.at !== undefined && Math.abs(scrollY - h.at) > 5) throw new Error(`滑到 ${Math.round(h.at)} 又回到 ${Math.round(scrollY)}`); /* 云端 Mac 慢时滑动会被弹回顶上，拍成别的屏 */ const bad = /.{0,12}([连連]不上|[没沒][连連]上|[没沒][读讀取]到|重[试試]$|再[试試]一次).{0,8}/m.exec(document.body.innerText); if (bad) throw new Error('屏上有报错：' + bad[0]); await say('好了\n' + document.body.innerText); }
    catch (e) { await say('没拍成：' + e.message + '\n' + document.body.innerText); }
  });
}
const inject = (s, { fan, done, api } = {}) => {
  const ls = { 'huangli.jia.v2': s.jia, 'huangli.picked.v1': s.picked, 'huangli.pro.v1': s.sheet && [s.sheet], 'huangli.zt': fan ? 'fan' : undefined, ...s.ls };
  const o = { now: NOW, ls: Object.fromEntries(Object.entries(ls).filter(([, v]) => v !== undefined)), hash: s.hash, free: s.free, done: `${api}/__walk/out?set=${encodeURIComponent(s.name + (fan ? '-繁' : ''))}` };
  return `(${boot.toString()})({...${JSON.stringify(o)}, act: ${s.act ? s.act.toString() : 'null'}})`;
};
module.exports = { NOW, DAY, FAMILY, COUPLE, SHEET, SCENES, inject };
// node scenes.cjs list → 每行「名字 深|浅」；node scenes.cjs <名字> [fan] → 那段脚本
if (require.main === module) {
  const [,, name, fan] = process.argv;
  process.stdout.write(name === 'list' ? SCENES.map((s) => `${s.name} ${s.dark ? 'dark' : 'light'}`).join('\n') + '\n' : inject(SCENES.find((s) => s.name === name), { fan: fan === 'fan', api: 'http://127.0.0.1:5198' }));
}
