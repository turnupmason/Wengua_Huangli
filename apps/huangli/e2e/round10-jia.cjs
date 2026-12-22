// 第六轮回归后修复（我家组 r10）：C 区不过与 rB、rC、rL 新发现的页面检查，另查页面不露代码残留（$ undefined NaN [object { }）。
// 用法：node e2e/round10-jia.cjs <会员URL> <免费URL>；iPhone 17（WebKit）逐条，另在 16e／17 Pro Max（WebKit）与 390、1280（Chromium）看溢出、pageerror。
const { webkit, chromium, devices } = require('playwright');
const [, , MEM = 'http://127.0.0.1:5441', FREE = 'http://127.0.0.1:5442'] = process.argv;
const one = (o) => ({ cur: 0, sets: [o] });
// 回归组 rC 的用户原资料（全部虚构）
const K12 = { name: '我', single: true, sex: '女', nanName: '小美', birth: '2001-05-20', noHouse: true, places: [{ name: '美甲店', shan: '子', shop: true }] };
const K14 = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: 'Amy', birth: '1995-03-12', nvBirth: '1997-06-18', lead: '妻子', noHouse: true, elders: [{ name: '妈妈', year: 1968 }] };
const X3 = { name: '我', single: true, sex: '女', birth: '1998-07-16', noHouse: true };
const K23 = { name: '我', single: true, sex: '女', nanName: '蔡小姐', birth: '1990-07-15', noHouse: true, elders: [{ name: '妈妈', year: 1960 }] };
const W4 = { name: '我们家', nanName: '老许', nvName: '阿芳', birth: '1991-04-12', nvBirth: '1993-08-20', lead: '丈夫', shan: '子', places: [{ name: '一店', shan: '酉', shop: true }, { name: '二店', shan: '巽', shop: true }] };
const W6 = { name: '我们家', nanName: '张磊', nvName: '小芳', birth: '1988-05-20', nvBirth: '1990-08-12', lead: '丈夫', shan: '子' };
const X4 = { name: '我', single: true, sex: '男', nanName: '小马', birth: '2001-08-15', noHouse: true, places: [{ name: '小吃门面', shan: '子', shop: true, partner: { name: '老刘', year: 1998 } }] };
const LEAK = ['undefined', 'NaN', '[object', '${', '{', '}'];

// [编号, 端口, 路径, 我家, 另存的本机键, 要有, 不能有, 正则不能有]
const S = [
  ['C-02', 'm', '#/pick?e=kaiye&m=2026-12&d=2026-12-18', one(K12), {}, ['小美（属蛇）'], ['的家人相'], []],
  // C-15：推荐的时辰不叫人避开
  ['C-15', 'm', '#/pick?e=kaiye&m=2026-12&d=2026-12-18', one(X4), {}, ['未时（13–15 点，下午）大吉', '古书叫相害（不碍事）', '古书叫相破（不碍事）'], [], [/按小吃门面挑时辰\s+[^\n]*介意的可避开/]],
  ['C-04', 'm', '#/pick?e=jiaqu&m=2027-01&d=2027-01-23', one(K14), {}, [], ['你家：戌时：古书按新娘'], [/时辰不要选[^。\n]*戌时（[^。\n]*戌时（/]],
  ['C-11', 'm', '#/pick?e=qiuyi&m=2026-12&d=2026-12-16', one(X3), {}, ['看病听医院安排'], ['挑个好时辰'], []],
  ['C-16', 'm', '#/pick?e=qiyue&m=2026-12', one(K12), {}, [], ['开业、签约按店铺（分店）的大门朝向排时辰'], []],
  ['C-18', 'm', '#/pick?e=anzang&m=2027-01&d=2027-01-11', one(K23), { 'huangli.wang': '"1956-03-10"', 'huangli.fen': '"午"' }, ['按过世的人挑时辰'], ['的家人相', '和生肖相', '按蔡小姐挑时辰', '房子朝向'], []],
  ['C-20', 'm', '#/pick?e=kaiye&m=2027-01&d=2027-01-05&p=二店', one(W4), {}, ['不用'], ['标的「大吉」', '不作数'], []],
  ['五C-16', 'm', '#/pick?e=anzang&m=2026-12&d=2026-12-18', one(W6), { 'huangli.wang': '"1955-02-10"', 'huangli.fen': '"子"' }, [], [], [/^午后能用的[^\n]*\n[^\n]*(寅|丑|子|亥)时/m]],
  ['rL-图例', 'm', '#/pick?e=chuxing&m=2027-01', one(X3), {}, [], ['搬家逢忌回家'], []],
  ['rB-空表单', 'f', '#/today', null, {}, [], [], []],
];

let fail = 0;
(async () => {
  const b = await webkit.launch();
  for (const [id, port, url, jia, ls, has, hasNot, reNot] of S) {
    const ctx = await b.newContext({ ...devices['iPhone 17'], locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await ctx.addInitScript(([j, l]) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      if (j) localStorage.setItem('huangli.jia.v2', JSON.stringify(j));
      for (const [k, v] of Object.entries(l)) localStorage.setItem(k, v);
    }, [jia, ls]);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(`${port === 'm' ? MEM : FREE}/${url}`);
    await p.waitForTimeout(3500);
    const bad = [];
    if (id === 'rB-空表单') {
      await p.getByRole('button', { name: /填生日，看冲不冲你/ }).click();
      await p.waitForTimeout(500);
      const t = await p.evaluate(() => document.body.innerText);
      if (t.includes('改好了')) bad.push('空表单写「改好了」');
      if (!(await p.getByRole('button', { name: '保存', exact: true }).isDisabled())) bad.push('空表单「保存」能点');
    }
    await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    // 判断和时辰可能分两次返回。后到的折叠内容也要展开再查。
    if (has.length) await p.waitForFunction(xs => {
      document.querySelectorAll('details:not([open])').forEach(d => { d.open = true; });
      return xs.every(x => document.body.innerText.includes(x));
    }, has, { polling: 250 });
    const txt = await p.evaluate(() => document.body.innerText);
    bad.push(...has.filter((s) => !txt.includes(s)).map((s) => `缺「${s}」`), ...hasNot.filter((s) => txt.includes(s)).map((s) => `不该有「${s}」`), ...reNot.filter((r) => r.test(txt)).map((r) => `不该有 ${r}`));
    const leak = LEAK.filter((w) => txt.includes(w));
    if (leak.length) bad.push(`代码残留：${leak.join(' ')}`);
    bad.push(...errs.map((e) => `pageerror ${e}`));
    console.log(bad.length ? `✗ ${id} ${bad.join('；')}` : `✓ ${id}`);
    fail += bad.length ? 1 : 0;
    await ctx.close();
  }
  await b.close();
  const pages = [['m', '#/pick?e=kaiye&m=2026-12&d=2026-12-18', one(K12)], ['m', '#/pick?e=anzang&m=2027-01&d=2027-01-11', one(K23)], ['f', '#/today', null]];
  for (const [eng, dev] of [[webkit, devices['iPhone 16e']], [webkit, devices['iPhone 17 Pro Max']], [chromium, { viewport: { width: 390, height: 844 } }], [chromium, { viewport: { width: 1280, height: 900 } }]]) {
    const br = await eng.launch();
    for (const [port, url, jia] of pages) {
      const ctx = await br.newContext({ ...dev, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
      await ctx.addInitScript((j) => { if (j && !localStorage.getItem('huangli.jia.v2')) localStorage.setItem('huangli.jia.v2', JSON.stringify(j)); }, jia);
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(String(e)));
      await p.goto(`${port === 'm' ? MEM : FREE}/${url}`);
      await p.waitForTimeout(2500);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 0 || errs.length) { fail++; console.log(`✗ 版式 ${eng.name()} ${dev.viewport?.width} ${url} 溢出 ${over} ${errs.join(' | ')}`); }
      await ctx.close();
    }
    await br.close();
  }
  console.log(fail ? `共 ${fail} 处不过` : '全部通过');
  process.exit(fail ? 1 : 0);
})();
