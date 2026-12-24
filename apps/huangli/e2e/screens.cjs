/** 界面自查共用：要看的每一屏（虚构资料）和打开它的办法。时间一律用假钟，截图才可比。 */
const J = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const jia = (x) => ({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', ...x }] } });
const ME = jia({ birth: '1996-06-15', single: true });
const TWO = jia({ birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子', head: '丈夫' });
const FULL = { ...TWO, 'huangli.picked.v1': { zhuangxiu: ['2026-12-26'], titou: ['2027-01-11'], banjia: ['2027-03-06'] }, 'huangli.after.v1': { '理发|2026-12-20': 'done' }, 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 28 }, { id: 'b', kind: 'god', name: '财神', m: 1, d: 5 }, { id: 'c', kind: 'wed', name: '结婚', m: 5, d: 20, solar: true }] };
const N = '2026-12-24T10:05';
const s = (name, hash, ls = {}, at = N) => ({ name, hash, ls: J(ls), at });
const TOOLS = ['qiming', 'hehun', 'yingqin', 'wenchang', 'guansha', 'zuoxiang', 'menshui', 'anzao', 'xiufang', 'donggong', 'suyao', 'benming', 'riqi', 'nianjing', 'zuoqi', 'shendan', 'chuxing', 'jiemeng', 'xiaoliuren', 'zhanyan'];
exports.SEED = { ME, TWO, FULL }; // 别的走查脚本也用这几份虚构资料
exports.STATES = [
  s('今日-新来', '#/today'), s('今日-填了生日', '#/today', ME), s('今日-有事', '#/today', FULL), s('今日-半夜', '#/today', ME, '2027-01-04T01:15'), s('今日-别的日子', '#/today?d=2027-01-05', ME),
  s('选日子-没选事', '#/pick'), s('选日子-理发', '#/pick?e=titou', ME), s('选日子-搬家', '#/pick?e=banjia', FULL), s('选日子-婚嫁', '#/pick?e=jiaqu&m=2027-10', TWO), s('选日子-安葬', '#/pick?e=anzang', TWO), s('选日子-考试', '#/pick?e=kaoshi'), s('选日子-点开一天', '#/pick?e=qianyue&d=2026-12-29', ME),
  s('推算', '#/tuisuan', ME), ...TOOLS.map((t) => s(`推算-${t}`, `#/tuisuan/${t}`, TWO)),
  s('留一份', '#/cunfen', FULL), s('日课单', '#/pro'), s('典籍', '#/dianji'), s('典籍-一本', '#/dianji/book?b=B013', ME),
  s('我的-新来', '#/wode'), s('我的-有事', '#/wode', FULL), s('提醒', '#/tixing', FULL), s('这一周', '#/zhou', ME), s('过年安排', '#/guonian', ME, '2027-01-20T10:05'), s('人情账', '#/renqing', FULL), s('过得顺不顺', '#/shun', FULL),
];
exports.TOOLS = TOOLS;
exports.open = async (browser, base, st, { width = 402, height = 874, dark, fs, scale = 1, extra } = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: width < 700 && browser.browserType().name() === 'chromium', hasTouch: width < 700, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', colorScheme: dark ? 'dark' : 'light', serviceWorkers: 'block' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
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
