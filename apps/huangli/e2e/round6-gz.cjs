/**
 * 第六轮规则组（D-0023）界面回归：逐条打开用户复现的页面，查页面上该有、不该有的说法。
 * 用法：node e2e/round6-gz.cjs <会员服务器> <免费服务器> [输出目录]（开发服务器：HUANGLI_DEV_ENTITLEMENT=member / free）
 * 每条都在 Chromium 390 宽跑；带 webkit 标记的另在 WebKit iPhone 17 跑一遍。查横向溢出、pageerror。
 */
const pw = require('playwright');
const fs = require('fs');
const [mBase = 'http://127.0.0.1:5180', fBase = mBase, out = '.'] = process.argv.slice(2);
const J = {
  N3: { name: '我们家', birth: '1976-08-10', nvBirth: '1978-08-10', lead: '丈夫' },
  K18: { name: '我们家', birth: '1992-05-01', nvName: '王丽', nvBirth: '1994-08-01', lead: '丈夫', kids: [{ name: '小宝', birth: '2026-11-20' }] },
  K10: { name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1963-05-01', nvBirth: '1964-05-01', lead: '丈夫' },
  K21: { name: '我们家', nanName: '阿傑', nvName: 'Jessica', birth: '1992-05-01', nvBirth: '1993-05-01', lead: '妻子', places: [{ name: '新房', shan: '子' }] },
  K16: { sex: '男', birth: '2003-08-15', single: true, name: '我' },
  Y2: { name: '我', single: true, sex: '男', birth: '2000-05-14', shan: '乾', kids: [{ name: '外甥', birth: '2026-11-20' }] },
  W5: { name: '我们家', birth: '1990-05-01', nvBirth: '1991-05-01', lead: '丈夫', kids: [{ name: '小希', birth: '2026-11-28' }] },
  KID18: { name: '我们家', birth: '1990-05-01', nvBirth: '1991-05-01', lead: '丈夫', kids: [{ name: '宝宝', birth: '2026-11-20' }] },
  W2: { nanName: '阿峰', nvName: '小慧', birth: '1994-06-15', nvBirth: '1996-03-20', lead: '丈夫', shan: '午', name: '我们家' },
};
const C = [
  { id: 'F-01', url: '#/pick?e=chuxing&m=2026-12&d=2026-12-18', jia: J.N3, has: [/回老家、回程的另挑日子/], not: [/归忌日（《协纪》忌远回、归家），已降一等/], webkit: true },
  { id: 'F-05', url: '#/pick?e=kaoshi&m=2026-12', has: [/日子定了就照常去，挑个好时辰/] },
  { id: 'F-38', url: '#/pick?e=banjia&m=2026-12', jia: J.K16, has: [/最近的好日子是2027年/], webkit: true },
  { id: 'F-39', url: '#/pick?e=saomu&m=2027-04&d=2027-04-05', has: [/另外择日办「扫墓祭墓」的：/], not: [/这一天对「扫墓祭墓」：/] },
  { id: 'F-41', url: '#/pick?e=chengfu&m=2026-12', ls: { 'huangli.fen': '"子"' }, has: [/成服戴孝一般在过世当天或第二天就办/], not: [/坟背靠的方向（坐山，选填）/, /坟坐北（子山）/] }, // L-11 后的说法
  { id: 'F-46', url: '#/pick?e=jiaqu&m=2027-05&d=2027-05-24&b=辰&g=午', not: [/三年内升官/] },
  { id: 'J-07', url: '#/pick?e=manyue&m=2026-12&d=2026-12-14', has: [/铺筵设席的出处/], not: [/《玉匣记》「铺筵设席/] },
  { id: 'F-55', url: '#/pick?e=anzang&m=2026-12&d=2026-12-12', not: [/不论办什么事：吉利的一天/] },
  { id: 'F-79', url: '#/pick?e=manyue&m=2026-12', jia: J.W5, has: [/从满月到百日/] },
  { id: 'F-81', url: '#/pick?e=manyue&m=2026-12', has: [/宝宝哪天出生/] },
  { id: 'F-76', url: '#/pick?e=kaiye&m=2027-01', not: [/过年开市/] },
  { id: 'F-76b', url: '#/pick?e=kaiye&m=2027-02', has: [/过年开市/] },
  { id: 'F-78', url: '#/pick?e=dongtu&m=2026-12', not: [/破土动工：破土动工/] },
  { id: 'F-12', url: '#/pick?e=anzang&m=2026-12', has: [/知道墓碑朝向、过世的人的生日？点开填/], webkit: true },
  { id: 'F-91', url: '#/today?d=2027-10-17', has: [/看这天婚嫁/] },
  { id: 'A-26', url: '#/pick?e=titai&m=2026-12&d=2026-12-27', jia: J.Y2, has: [/升了一等/] },
  { id: 'H-03', url: '#/today?d=2026-12-13', has: [/理发平/] },
  { id: 'F-28', url: '#/pick?e=manyue&m=2026-12', jia: J.K18, has: [/冲王丽（属狗，不降等）/] },
  { id: 'F-56', url: '#/pick?e=anzang&m=2026-12', free: true, has: [/本月和下个月能用的日子/] },
  { id: 'A-05', url: '#/pick?e=banjia&m=2026-12&d=2026-12-26', jia: J.K10, not: [/降一等：这天和妈妈/, /冲另一位降一等/] },
  { id: 'F-54', url: '#/pick?e=anzang&m=2026-12&d=2026-12-12', ls: { 'huangli.wang': '"1938-03-15"' }, has: [/和过世的人（戊寅年生）的配合/], not: [/去世的人或孝子属虎的不要用这天/] },
  { id: 'F-60', url: '#/pick?e=titai&m=2026-12', jia: J.KID18, has: [/满月逢丁，前一天/] },
  { id: 'F-87', url: '#/pick?e=titou&m=2026-12', has: [/看全年可办的日子/] },
  { id: 'F-88', url: '#/pick?e=zhuangxiu&m=2027-01&d=2027-01-12', jia: J.W2, not: [/按老规矩也不因生肖相合升等/] },
  { id: 'F-03', url: '#/pick?e=titou&m=2026-12&d=2026-12-27', not: [/要留意：排序参考/, /偏重的一等/] },
  { id: 'F-02', url: '#/pick?e=kaiye&m=2027-01&d=2027-01-05', has: [/只有北京时间 22:10 以后能用/], not: [/本月最好：本月办「开业开张」|最吉：本月办「开业开张」最好的一天\s*1月5日/] },
  // D-0023 第 2 点：今日页交节当天（傍晚以后才交节）写「白天仍按上个月」；宜栏不列开业（7–19 点没有能用的时辰）
  { id: 'P2-today', url: '#/today?d=2027-01-05', has: [/宜忌按十二月看；白天（22:10 以前）的时辰仍按十一月算/] /* fix15 T7 */, webkit: true }, // 今日组（D-0023）把这句改成钟点写法
  // O-06：洛杉矶当地 6:10 已交小寒，白天能用，开业不封顶「平」；最吉卡的「要留意」也注当地时间；今日宜栏列开业
  { id: 'O-06', url: '#/pick?e=kaiye&m=2027-01&d=2027-01-05', tz: 'America/Los_Angeles', has: [/最吉：本月办「开业开张」最好的一天\s*1月5日/, /要留意：只有北京时间 22:10（当地 1月5日 6:10）以后能用/, /交节以后 7–19 点里能用的只有辰时/, /按你所在地的钟点，这天 7–11 点有能用的时辰，所以是「上吉」；在国内办（按北京时间）只算「平」/, /改按北京时间/], not: [/7–19 点办，这段时间里没有能用的时辰/], webkit: true },
  // L-11：坐山、归忌、四煞、凶煞说白话，括号留原名（理由、列表小标、时辰表、今日冲煞）
  { id: 'L-11a', url: '#/pick?e=chuxing&m=2026-12&d=2026-12-18', jia: J.K16, has: [/忌回家的日子（归忌）：回程另挑/, /逢忌回家的日子（归忌；《协纪》忌远回、归家）/], not: [/(^|[^（])归忌：/m, /逢归忌（/] },
  { id: 'L-11b', url: '#/pick?e=qiuyi&m=2026-12&d=2026-12-17', jia: { name: '我', single: true, sex: '男', birth: '1994-05-01' }, has: [/对你出生年小有不利（四煞），降了一等/, /这天对你（属狗）出生年小有不利（四煞日；/], not: [/「四煞」日/] },
  { id: 'L-11c', url: '#/pick?e=anzang&m=2026-12&d=2026-12-12', ls: { 'huangli.fen': '"子"' }, has: [/坟坐北（子山）/, /辰时（7–9 点） 大吉：和坟背靠的方向（坐山）相合/ /* 2026-12-19 钟点统一（原 07–09点，2026-12-17 起服务器已写 7–9 点）；本脚本这次没重跑 */], not: [/坟的坐山/], webkit: true },
  { id: 'L-11d', url: '#/today?d=2026-12-18', has: [/不吉的方位（凶煞）在/], not: [/。凶煞在/] },
  // 第七轮 C1：撕页宜忌照书按北京日期，不随时区变（宜栏不列开业）；常看的开业按当地钟点，并说一句
  { id: 'O-06t', url: '#/today?d=2027-01-05', tz: 'America/Los_Angeles', not: [/开业开张（开市）/] },
];
(async () => {
  const errs = [];
  const fails = [];
  const res = [];
  const browsers = { c: await pw.chromium.launch(), w: await pw.webkit.launch() };
  for (const k of C.filter((x) => !process.env.ONLY || process.env.ONLY.split(',').includes(x.id))) {
    for (const eng of k.webkit ? ['c', 'w'] : ['c']) {
      const ctx = await browsers[eng].newContext(eng === 'w' ? { ...pw.devices['iPhone 17'], locale: 'zh-CN', timezoneId: k.tz || 'Asia/Shanghai' } : { viewport: { width: 390, height: 844 }, locale: 'zh-CN', timezoneId: k.tz || 'Asia/Shanghai' });
      const ls = { ...(k.ls || {}), ...(k.jia ? { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [k.jia] }) } : {}) };
      await ctx.addInitScript((ls) => { try { if (!sessionStorage.getItem('__g')) { for (const x in ls) localStorage.setItem(x, ls[x]); sessionStorage.setItem('__g', '1'); } } catch (e) {} }, ls);
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(`${k.id} ${eng} pageerror ${e.message}`));
      await p.goto((k.free ? fBase : mBase) + '/' + k.url, { waitUntil: 'networkidle' });
      await p.waitForTimeout(2200);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { if (!d.closest('.alm-zang')) d.open = true; }));
      const t = await p.innerText('body');
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (ov > 0) fails.push(`${k.id} ${eng} 横向溢出 ${ov}px`);
      for (const r of k.has || []) if (!r.test(t)) fails.push(`${k.id} ${eng} 缺：${r}`);
      for (const r of k.not || []) if (r.test(t)) fails.push(`${k.id} ${eng} 不该有：${r}`);
      res.push(`${k.id} ${eng} ok`);
      await ctx.close();
    }
  }
  await browsers.c.close();
  await browsers.w.close();
  const all = [...fails, ...errs];
  fs.writeFileSync(`${out}/round6-gz-e2e.txt`, [...res, '', ...all].join('\n'));
  console.log(all.length ? all.join('\n') : `ok - 第六轮规则组界面回归 ${C.length} 条全过`);
  process.exit(all.length ? 1 : 0);
})();
