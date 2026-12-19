/**
 * 第六轮回归后修复（规则组第二轮）界面回归：照回归组 rF、rA、rC 的原步骤打开页面，查该有、不该有、只能出现一次的说法。
 * 用法：node e2e/round10-gz.cjs <会员服务器> <免费服务器> [输出目录]（开发服务器：HUANGLI_DEV_ENTITLEMENT=member / free）
 * 每条在 Chromium 390 跑；带 webkit 的另在 WebKit iPhone 17 跑，带 wide 的另在 Chromium 1280 跑。所有页面都查：
 * 不露代码残留（$、undefined、NaN、[object、{、}）、横向溢出、pageerror。ONLY=编号,编号 只跑这几条。
 */
const pw = require('playwright');
const fs = require('fs');
const [mBase = 'http://127.0.0.1:5180', fBase = mBase, out = '.'] = process.argv.slice(2);
const TT = { name: '我们家', birth: '1976-08-10', nvBirth: '1978-08-10', lead: '丈夫', kids: [{ name: '团团', birth: '2014-08-01' }] };
const ONE = { name: '我', single: true, sex: '男', birth: '1990-05-01', shan: '子' };
const C = [
  // A-03：月忌、杨公忌对理发、洗浴、看病、剃胎头不列「✕ 不利」、不说「已按老规矩降一等」
  { id: 'A03-muyu', url: '#/pick?e=muyu&m=2026-12&d=2026-12-13', not: [/✕ 这天是月忌日/], webkit: true },
  { id: 'A03-titou1229', url: '#/pick?e=titou&m=2026-12&d=2026-12-29', not: [/✕ 这天逢杨公忌/, /已按老规矩降一等/] },
  { id: 'A03-qiuyi1229', url: '#/pick?e=qiuyi&m=2026-12&d=2026-12-29', has: [/这一天对「求医就诊」：上吉/], not: [/杨公忌日（老说法里一年十几个不宜办大事的日子），已降一等/, /已按老规矩降一等/] },
  { id: 'A03-titou1231', url: '#/pick?e=titou&m=2026-12&d=2026-12-31', has: [/这一天对「理发剃头」：凶/, /老通书说这天逢「受死日」/, /卷十说月忌日宜/], not: [/✕ 这天是月忌日/] },
  { id: 'A03-titai0210', url: '#/pick?e=titai&m=2027-02&d=2027-02-10', has: [/这一天对「剃胎头」：大凶/], not: [/✕ 这天是月忌日/] },
  // F-45、F-101：横幅不露「$」
  { id: 'F-45a', url: '#/pick?e=anmen&m=2026-12', jia: ONE, has: [/一整年都不宜安门、破土/] },
  { id: 'F-45b', url: '#/pick?e=nibi&m=2026-12', jia: ONE, has: [/一整年都不宜泥壁粉刷、破土/] },
  { id: 'F-101', url: '#/pick?e=dongtu&m=2026-12', jia: ONE, has: [/一整年都不宜破土、动工/], webkit: true },
  // F-01、新发现 1：降一等只说一次
  { id: 'F-01', url: '#/pick?e=chuxing&m=2026-12&d=2026-12-18', jia: TT, not: [/要留意：这天是忌回家的日子/, /所以降了一等。\s*要留意：[^\n]*降一等/] },
  { id: 'N1', url: '#/pick?e=banjia&m=2026-12&d=2026-12-26', jia: { name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1962-03-10', nvBirth: '1964-11-02', lead: '丈夫' }, not: [/要留意：[^\n]*已降一等/] },
  // F-03：最该避开的一天不说「照常可以办」
  { id: 'F-03b', url: '#/pick?e=kaiye&m=2027-02', not: [/「大凶」[^\n]*照常可以办/] },
  // F-10：店铺整年的讲究只说一次
  { id: 'F-10', url: '#/pick?e=kaiye&m=2026-12&d=2026-12-18&p=小吃门面', jia: { name: '我', single: true, sex: '男', birth: '1996-05-01', places: [{ name: '小吃门面', shan: '子', shop: true }] }, not: [/另算：「小吃门面」坐的那一方（店门背后）今年逢岁破/] },
  // F-22：安葬一览不再「亡人或孝子属虎者不用」；时辰不叫「属虎的家人」
  { id: 'F-22', url: '#/pick?e=anzang&m=2026-12&d=2026-12-12', ls: { 'huangli.wang': '"1938-03-15"' }, not: [/亡人或孝子属虎者不用/, /属虎的家人/] },
  // F-23：填坐山时保留用户指定日期，同时提示当天与建议的日子
  { id: 'F-23', url: '#/pick?e=anzang&m=2027-01&d=2027-01-11', steps: [{ click: '知道墓碑背靠的方向' }, { select: { label: '坟背靠的方向', value: '午' }, wait: 2500 }], has: [/已按坟背靠的方向重新挑好，1月11日（周一）是「凶」，请避开；可优先考虑1月23日（周六）/], webkit: true },
  // F-31：按当前事项说明整月的降等规则，交节只影响时段
  { id: 'F-31', url: '#/pick?e=banjia&m=2027-01&d=2027-01-09', not: [/搬家逢忌回家的日子（归忌），交节当天/], has: [/搬家碰上往亡、气往亡、归忌的日子算差一些。/, /交节当天时段里只剩交节以后一两个能用的也算/] },
  // F-47：「为谁办」选了丈夫，详情写丈夫
  { id: 'F-47', url: '#/pick?e=kaoshi&m=2026-12&d=2026-12-16&w=丈夫', jia: TT, not: [/和你家很合/] },
  // F-54：安葬按过世的人
  { id: 'F-54', url: '#/pick?e=anzang&m=2026-12&d=2027-01-11', jia: { sex: '女', nanName: '蔡小姐', birth: '1990-07-15', single: true, name: '我' }, ls: { 'huangli.wang': '"1956-03-10"' }, not: [/和你家的配合：这天和过世的人/] },
  // F-58：十五剃胎头一览不再三条并列
  { id: 'F-58', url: '#/pick?e=titai&m=2027-02&d=2027-02-20', jia: { name: '我们家', birth: '1990-05-01', nvBirth: '1991-05-01', lead: '丈夫', kids: [{ name: '宝宝', birth: '2027-01-12' }] }, not: [/《鳌头通书》卷三剃头篇忌丙丁、建破、十五/, /农历十五剃头：大吉/] },
  // F-61：只按一方算只说一次
  { id: 'F-61', url: '#/pick?e=jiaqu&m=2027-03&d=2027-03-04&g=戌', has: [/只按新郎（属狗）一方算：不知道新娘的生肖/], once: [/只按新郎（属狗）一方算/] },
  // F-70：闭日不挂在「凶神」名下
  { id: 'F-70', url: '#/pick?e=titou&m=2026-12&d=2026-12-27', not: [/凶神轻重：偏重（闭日）/], has: [/逢闭日（建除十二日之一）/] },
  // F-83、F-29：退一步小字同一个开头只说一次
  { id: 'F-84', url: '#/pick?e=anzang&m=2026-12', ls: { 'huangli.fen': '"子"' }, steps: [{ click: '全年可办' }], not: [/坟背靠的方向（坐山）今年逢阴府太岁；坟背靠的方向（坐山）/] },
  // 第五轮 F-98：满月酒过了满月后 30 天的月份不自相矛盾
  { id: 'F-98', url: '#/pick?e=manyue&m=2027-03', jia: { name: '我们家', birth: '1990-05-01', nvBirth: '1991-05-01', lead: '丈夫', kids: [{ name: '小希', birth: '2026-11-28' }] }, not: [/本月剩下的日子没有宜办满月酒的了[^\n]*最近的好日子是3月/], has: [/满月后 30 天内办/] },
  // C-08：阿峰家室内装修 1/11 白天没有能用的时辰，不当相对好一点
  { id: 'C-08', url: '#/pick?e=zhuangxiu&m=2027-01', jia: { nanName: '阿峰', nvName: '小慧', birth: '1994-06-15', nvBirth: '1996-03-20', lead: '丈夫', shan: '午', name: '我们家' }, not: [/相对好一点：本月办「室内装修」的一天[^\n]*\n+1月11日/], webkit: true, wide: true },
  // A-33：室内装修 1/5 不说「可考虑」
  { id: 'A-33', url: '#/pick?e=zhuangxiu&m=2027-01&d=2027-01-05', not: [/对「室内装修」来说：平，可考虑/], has: [/对「室内装修」来说：平，但这件事的时段里没有能用的时辰/] },
  // 新发现 6：撕页冲到另一位只说一次
  { id: 'N6', url: '#/pick?e=qifu&m=2026-12&d=2026-12-26', jia: { name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1963-05-01', nvBirth: '1964-05-01', lead: '丈夫' }, not: [/这天冲妈妈（属龙）：办大事宜谨慎/] },
  // 新发现 7：免费考试没选为谁办，不说「填了我家的生日」
  { id: 'N7', url: '#/pick?e=kaoshi&m=2026-12', free: true, jia: { name: '我们家', birth: '1995-05-01', nvBirth: '1996-05-01', lead: '丈夫' }, not: [/填了「我家」的生日，会避开冲你生肖/] },
  // 新发现 8：免费安葬不把最近能用叫「最好的一天」
  { id: 'N8', url: '#/pick?e=anzang&m=2027-01', free: true, not: [/最好的一天是/], has: [/本月可优先考虑1月17日（周日），平，古书说法不一/, /更早的日子不优先选，原因是1月11日/] },
  // 新发现 10：语病
  { id: 'N10', url: '#/pick?e=kaoshi&m=2026-12&d=2026-12-16&w=丈夫', jia: TT, not: [/又有一处不利各降一等/] },
];
// 价钱里的 US$ 不算
const LEAK = /(?<![A-Z])\$|undefined|NaN|\[object|[{}]/;
(async () => {
  const errs = [];
  const fails = [];
  const res = [];
  let scenarios = 0;
  const browsers = { c: await pw.chromium.launch(), w: await pw.webkit.launch() };
  for (const k of C.filter((x) => !process.env.ONLY || process.env.ONLY.split(',').includes(x.id))) {
    scenarios++;
    for (const eng of ['c', ...(k.webkit ? ['w'] : []), ...(k.wide ? ['C'] : [])]) {
      const base = { locale: 'zh-CN', timezoneId: 'Asia/Shanghai' };
      const ctx = await browsers[eng === 'w' ? 'w' : 'c'].newContext(eng === 'w' ? { ...pw.devices['iPhone 17'], ...base } : { viewport: { width: eng === 'C' ? 1280 : 390, height: 900 }, ...base });
      const ls = { ...(k.ls || {}), ...(k.jia ? { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [k.jia] }) } : {}) };
      await ctx.addInitScript((ls) => { try { if (!sessionStorage.getItem('__g')) { for (const x in ls) localStorage.setItem(x, ls[x]); sessionStorage.setItem('__g', '1'); } } catch (e) {} }, ls);
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(`${k.id} ${eng} pageerror ${e.message}`));
      await p.goto((k.free ? fBase : mBase) + '/' + k.url, { waitUntil: 'networkidle' });
      await p.waitForTimeout(2200);
      let toast = '';
      for (const st of k.steps || []) {
        try {
          if (st.click) await p.getByText(st.click).first().click({ timeout: 4000 });
          else if (st.select) await p.getByLabel(st.select.label).first().selectOption(st.select.value, { timeout: 4000 });
          await p.waitForTimeout(st.wait || 1200);
          toast += (await p.locator('[role=status]').allInnerTexts()).join('\n');
        } catch (e) { fails.push(`${k.id} ${eng} 步骤没走通 ${JSON.stringify(st)}`); }
      }
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { if (!d.closest('.alm-zang')) d.open = true; }));
      await p.waitForTimeout(300);
      const t = `${await p.innerText('body')}\n${toast}`;
      fs.writeFileSync(`${out}/${k.id}-${eng}.txt`, t);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (k.id === 'F-23' && !p.url().includes('d=2027-01-11')) fails.push(`${k.id} ${eng} 改坐山时丢失用户选择的日期`);
      if (ov > 0) fails.push(`${k.id} ${eng} 横向溢出 ${ov}px`);
      const leak = LEAK.exec(t);
      if (leak) fails.push(`${k.id} ${eng} 露代码残留「${t.slice(Math.max(0, leak.index - 15), leak.index + 15).replace(/\n/g, ' ')}」`);
      for (const r of k.has || []) if (!r.test(t)) fails.push(`${k.id} ${eng} 缺：${r}`);
      for (const r of k.not || []) if (r.test(t)) fails.push(`${k.id} ${eng} 不该有：${r}`);
      for (const r of k.once || []) { const n = (t.match(new RegExp(r.source, 'g')) || []).length; if (n > 1) fails.push(`${k.id} ${eng} 说了 ${n} 遍：${r}`); }
      res.push(`${k.id} ${eng} ok`);
      await ctx.close();
    }
  }
  await browsers.c.close();
  await browsers.w.close();
  const all = [...fails, ...errs];
  fs.writeFileSync(`${out}/round10-gz-e2e.txt`, [...res, '', ...all].join('\n'));
  if (all.length) { console.log(all.join('\n')); process.exit(1); }
  console.log(`ok - 规则组第二轮界面回归 ${scenarios} 条全过`);
})();
