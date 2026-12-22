// fix16 B1（第七轮修复后独立回归）：选日子——冲合、婚嫁、结论说法，照回归组原复现走页面（资料全部虚构）。
// 用法：node e2e/round16-b1.cjs <会员URL>；iPhone 17（WebKit），时钟定在 2026-12-11 09:20（北京）。另查页面不露代码残留、无 pageerror。
const { webkit, devices } = require('playwright');
const [, , MEM = 'http://127.0.0.1:5621'] = process.argv;
const one = (o, cur = 0) => ({ cur, sets: Array.isArray(o) ? o : [o] });
const J13 = { birth: '1988-06-12', nvBirth: '1994-03-20', lead: '妻子', places: [{ name: '新房', shan: '子', newHome: true }], kids: [{ name: '宝宝', birth: '2027-05-20' }], pregnant: true, elders: [{ name: '婆婆', year: 1962 }], name: '我们家' };
const J20 = { birth: '1965-08-20', nvBirth: '1968-02-10', nanName: '爸爸', nvName: '媽媽', lead: '丈夫', shan: '午', places: [{ name: '五金行', shan: '酉', shop: true, partner: { name: '阿伯', year: 1962 } }], elders: [{ name: '外婆', year: 1940 }], name: '爸媽家', kids: [{ name: '小姪子', birth: '2026-11-20', sex: '男' }] };
const K18 = { name: '我们家', birth: '1992-05-20', nvBirth: '1994-03-08', nanName: '李建国', nvName: '王丽', lead: '丈夫', shan: '子', kids: [{ name: '李小宝', birth: '2026-11-12', sex: '男', time: '08:30' }], elders: [{ name: '爷爷', year: 1964 }, { name: '奶奶', year: 1966 }, { name: '姥爷', year: 1963 }, { name: '姥姥', year: 1968 }], places: [{ name: '新房', shan: '酉', newHome: true }] };
const JIE = { name: '姐姐家', nanName: '姐夫', nvName: '姐姐', birth: '1986-04-04', nvBirth: '1988-10-10', lead: '妻子', shan: '子', kids: [{ name: '宝宝', birth: '2026-11-20', sex: '男' }], elders: [{ name: '奶奶', year: 1940 }], places: [{ name: '奶茶店', shan: '卯', shop: true, partner: { name: '老李', year: 1985 } }] };
const ME17 = { sex: '女', birth: '1995-02-04', nanName: '美玲', time: '06:00', tz: 'America/New_York', single: true, name: '我' };
const BJ17 = { name: '表姐家', birth: '1991-05-05', nvBirth: '1993-07-07', nanName: '表姐夫', nvName: '表姐', lead: '丈夫', kids: [{ name: '小米', birth: '2026-11-25' }], places: [{ name: '奶茶店', shan: '卯', shop: true, partner: { name: '阿强', year: 1990 } }] };
const S16 = [{ birth: '2002-03-10', nanName: '小宇', nvName: '小雪', nvBirth: '2001-08-15', noHouse: true, engaged: true, name: '我们家' }, { name: '爸妈家', birth: '1972-06-02', nvBirth: '1974-09-18', nanName: '爸爸', nvName: '妈妈', lead: '妻子', shan: '子', elders: [{ name: '奶奶', year: 1948 }], places: [{ name: '爸妈小卖部', shan: '酉', shop: true, partner: { name: '张叔', year: 1970 } }, { name: '新房', shan: '午', newHome: true }] }];
const AMY = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: 'Amy', birth: '1995-03-12', nvBirth: '1997-06-18', lead: '妻子', elders: [{ name: '妈妈', year: 1968 }], noHouse: true };
const X18A = { sex: '男', birth: '1998-08-16', time: '09:30', noHouse: true, single: true, name: '我' };
const X19 = { birth: '1990-06-18', nvBirth: '1992-09-03', lead: '妻子', nanName: '老公', nvName: '晓晴', shan: '子', kids: [{ name: '糯米', birth: '2026-11-14', sex: '女', time: '08:30' }], elders: [{ name: '婆婆', year: 1963 }, { name: '公公', year: 1961 }], name: '我们家' };
const S0 = { sex: '女', birth: '1999-06-18', tz: 'Asia/Hong_Kong', single: true, name: '我', shan: '子', places: [{ name: '新屋', shan: '巽', newHome: true }] };
const JJ = { name: '家姐家', birth: '1993-04-12', time: '09:30', tz: 'America/Los_Angeles', nvBirth: '1995-08-08', nvTz: 'Asia/Hong_Kong', nanName: '姐夫', nvName: '家姐', lead: '妻子', shan: '午', places: [{ name: '家姐花店', shan: '卯', shop: true, partner: { name: '阿May', year: 1990 } }], elders: [{ name: '阿媽', year: 1970 }, { name: '阿爸', year: 1968 }], kids: [{ name: 'BB', birth: '2027-04-01' }], pregnant: true };
const U5 = [{ name: '我们家', birth: '1987-04-28', nvBirth: '1989-03-03', lead: '丈夫', shan: '子', places: [{ name: '二店', shan: '酉', shop: true }, { name: '三店', shan: '卯', shop: true, partner: { name: '老钱', year: 1981 } }], kids: [{ name: '小宝', birth: '2026-11-20' }] }];
const X11A = { sex: '女', birth: '1995-10-20', single: true, name: '我' };
const SUN = { name: '孙老师家', engaged: true, nanName: '孙老师', nvName: '小林', birth: '1995-04-04', nvBirth: '1996-09-09', nvTz: 'America/New_York', lead: '妻子', noHouse: true };
const U2 = { name: '我们家', nanName: '老陈', nvName: '阿珠', birth: '1968-04-12', nvBirth: '1970-09-09', lead: '丈夫', shan: '子', places: [{ name: '某某店', shan: '子', shop: true }], elders: [{ name: '妈妈', year: 1940 }] };
const U3 = { birth: '1998-05-20', nvBirth: '1999-08-15', lead: '丈夫', nanName: '阿哲', nvName: '小林', noHouse: true, places: [{ name: '新房', shan: '乾' }], kids: [{ name: '外甥', birth: '2026-11-20' }, { name: '表姐的宝宝', birth: '2027-04-01' }], elders: [{ name: '阿哲妈妈', year: 1972 }], pregnant: true, name: '我们俩', engaged: true };
const K4 = [{ name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1962-03-15', nvBirth: '1964-08-20', lead: '丈夫', shan: '酉' }, { name: '我自己', single: true, nanName: 'Leo', sex: '男', birth: '1991-07-02', shan: '酉' }, { birth: '1996-05-05', nvBirth: '1997-10-10', lead: '妻子', name: '表弟婚事', engaged: true }];
const W1 = { nanName: '阿杰', nvName: '小唐', birth: '1990-08-20', nvBirth: '2001-03-15', lead: '妻子', shan: '酉', elders: [{ name: '婆婆', year: 1965 }, { name: '公公', year: 1963 }, { name: '妈妈', year: 1972 }, { name: '爸爸', year: 1970 }], engaged: true, name: '我们家' };
const K21 = { name: '王家', nanName: '王先生', nvName: '王太太', lead: '丈夫', birth: '1990-03-03', nvBirth: '1992-06-20', shan: '午', places: [{ name: '新屋', shan: '子', newHome: true }], elders: [{ name: '奶奶', year: 1950 }] };
const ELD = [{ name: '张大爷', year: 1958 }, { name: '张大娘', year: 1960 }, { name: '姥爷', year: 1950 }, { name: '姥姥', year: 1952 }];
const K13 = [{ name: '张哥家', nanName: '张哥', nvName: '张嫂', birth: '1982-05-10', nvBirth: '1984-08-20', lead: '丈夫', shan: '子', elders: ELD, kids: [{ name: '张家老二', birth: '2027-05-20' }], pregnant: true }, { name: '王姐家', single: true, sex: '女', nanName: '王姐', birth: '1975-03-02', shan: '酉' }, { name: '李老板新房', single: true, sex: '男', nanName: '李老板', birth: '1990-11-11', shan: '巽', places: [{ name: '李老板店', shan: '寅', shop: true, partner: { name: '小周', year: 1988 } }] }, { name: '赵叔家', nanName: '赵叔', nvName: '赵婶', birth: '1965-06-06', shan: '午' }, SUN];
const M5 = [{ name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1962-08-08', nvBirth: '1964-10-10', lead: '丈夫', shan: '子', places: [{ name: '新房', shan: '卯', newHome: true }] }, { name: '我们俩', engaged: true, nanName: 'Kevin', nvName: 'Amy', birth: '1999-06-12', nvBirth: '2000-02-04', noHouse: true, lead: '丈夫' }];
const K11 = { name: '我们俩', nanName: '阿哲', nvName: '小雨', birth: '1998-05-20', nvBirth: '2000-08-16', lead: '丈夫', noHouse: true, engaged: true };
const LEAK = ['undefined', 'NaN', '[object', '${', '{', '}'];
const TW = { locale: 'zh-TW', timezoneId: 'Asia/Taipei' };
const HK = { locale: 'zh-HK', timezoneId: 'Asia/Hong_Kong' };
const count = (t, s) => t.split(s).length - 1;
const seg = (t, a) => { const i = t.indexOf(a); return i < 0 ? '' : t.slice(i, t.indexOf('\n', i)); };

// [编号, 路径, 我家, 另存的本机键, 环境, 检查(全文, 复制文字) → 不对的说明]
const S = [
  ['B1-02a 满月酒冲妻子', '#/pick?e=manyue&m=2027-06&d=2027-06-18', one(J13), {}, {}, (t) => [!t.includes('孩子妈妈要到场，介意的可以另挑') && '最吉卡缺「孩子妈妈要到场」', /要到场的，?可以另挑|妻子不主事/.test(t) && '仍「要到场的可以另挑」或「妻子不主事」']],
  ['B1-02b 安葬冲媽媽', '#/pick?e=anzang&m=2026-12&d=2026-12-18', one(J20), { 'huangli.wang': '"1938-05-07"', 'huangli.fen': '"卯"' }, TW, (t) => [!t.includes('這天沖媽媽（屬猴），但不是最重的正沖，當天留意就行（喪事按過世的人看）') && '未区分普通冲与正冲或未说明按逝者看', /媽媽不主事，只作提醒，要去的可以另挑/.test(t) && '仍「要去的可以另挑」']],
  ['B1-02c 入职冲王丽', '#/pick?e=shangren&m=2026-12&d=2026-12-20', one(K18), {}, {}, (t) => [!t.includes('这天冲王丽（属狗）；她去办的点上面选人；下面是通用结论') && '未交代选人和通用结论', t.includes('王丽也要去的') && '仍「王丽也要去的」']],
  ['B1-02d 签约正冲宝宝', '#/pick?e=qiyue&m=2027-01&d=2027-01-21', one(JIE), {}, {}, (t) => [/宝宝不主事，只作提醒，要去的可以另挑/.test(t) && '仍叫宝宝「要去的可以另挑」']],
  ['B1-03 婚嫁选别人生肖冲表姐', '#/pick?e=jiaqu&m=2027-05&d=2027-05-12&b=丑&g=子', one([ME17, BJ17], 1), {}, { timezoneId: 'America/Toronto' }, (t) => [/表姐不主事，只作提醒，要去的可以另挑/.test(t) && '仍叫表姐另挑', !t.includes('婚嫁按下面选的新人生肖算') && '未说明婚期按新人定', !t.includes('新郎（属鼠）') && '新郎生肖不符', !t.includes('新娘（属牛）') && '新娘生肖不符']],
  ['B1-04 装修冲又刑妈妈', '#/pick?e=zhuangxiu&m=2027-03&d=2027-03-06', one(S16, 1), {}, {}, (t) => [t.includes('和妈妈（属虎）相刑（只提醒）') && '冲妈妈的那天又说相刑']],
  ['B1-05 婚嫁六合又相破', '#/pick?e=jiaqu&m=2027-06&d=2027-06-16', one(AMY), {}, {}, (t) => [/不因这个六合升等|，按六合算，相/.test(t) && '旧句式仍在', count(t, '既六合又相破') > 1 && `「既六合又相破」说了 ${count(t, '既六合又相破')} 遍`]],
  ['B1-06a 推荐时辰相刑', '#/pick?e=qiyue&m=2026-12&d=2026-12-17', one(X18A), {}, {}, (t) => [!t.includes('有点不顺，古书叫相刑') && '缺「有点不顺」', /只是和你（属虎）相刑（只作提醒/.test(t) && '仍「只是和你相刑」']],
  ['B1-06c 安床埋儿时', '#/pick?e=anchuang', one(X19), {}, {}, (t) => [t.includes('对以后的子女不利') && '仍「对以后的子女不利」', !t.includes('避开申时（15–17 点，下午）：按《剋择讲义》看晓晴的出生年不利') && '缺时辰、当事人或出处']],
  ['B1-07 最吉卡正冲阿爸', '#/pick?e=banjia&m=2027-01&d=2027-01-23', one([S0, JJ], 1), {}, HK, (t) => [!/要留意：[^\n]*正沖阿爸/.test(t) && '最吉卡没提正冲阿爸']],
  ['B1-08 签约没选店铺', '#/pick?e=qiyue&m=2027-01', one(U5), {}, {}, (t) => [t.includes('合伙人老钱') && '仍按合伙人老钱提醒']],
  ['B1-10 婚嫁煞贡', '#/pick?e=jiaqu&m=2027-05&d=2027-05-24', one(AMY), {}, {}, (t) => [t.includes('升官') && '婚嫁仍说升官']],
  ['B1-10 出行煞贡', '#/pick?e=chuxing&m=2026-12&d=2026-12-18', one({ name: '我', single: true, sex: '男', birth: '2003-08-15', noHouse: true }), {}, {}, (t) => [t.includes('升官') && '出行仍说升官']],
  ['B1-11 俗忌先后', '#/pick?e=jiaqu&m=2027-05&b=亥', one(X11A), {}, {}, (t) => [t.includes('5月24日、5月3日') && '日子没按先后']],
  ['B1-11 两个逢', '#/pick?e=jiaqu&m=2027-08', one(SUN), {}, {}, (t) => [/逢丙子年生的女方逢/.test(t) && '仍「逢…逢」']],
  ['B1-12 未来整月', '#/pick?e=jiaqu&m=2027-04&b=亥', one(X11A), {}, {}, (t) => [t.includes('本月剩下的日子') && '仍「本月剩下的」']],
  ['B1-14 婚凶年只到立春', '#/pick?e=jiaqu&m=2027-02&b=酉', one(U2), {}, {}, (t) => [t.includes('这一年整体降一等') && '仍「这一年整体降一等」', !t.replace(/\s/g, '').includes('年份按立春换年（约2月4日）') && '缺立春换年边界', !t.includes('逢婚凶年、太岁冲的日子照样能办，只在同样好的日子里排在后面') && '未说明同级排序']],
  ['B1-15 复制文字时辰一句', '#/pick?e=jiaqu&m=2027-01&d=2027-01-23', one(U3), {}, {}, (t, c) => [!c && '没取到复制文字', c && count(c, '时辰不要选') > 1 && `复制文字「时辰不要选」${count(c, '时辰不要选')} 遍`, c && /已有丑/.test(c) && '复制文字仍「已有丑」']],
  ['B1-16 最近那天写年份', '#/pick?e=jiaqu&m=2027-01', one(K4, 2), {}, {}, (t) => [/最近能办的一天是6月16日/.test(t) && '没写年份']],
  ['B1-17 宜栏逐项挂凶', '#/pick?e=jiaqu&m=2027-10&d=2027-10-17', one(W1), {}, {}, (t) => [count(t, '按这件事合看：') > 1 && `宜栏仍逐项挂 ${count(t, '按这件事合看：')} 个`]],
  ['B1-18 只知新娘妨夫月', '#/pick?e=jiaqu&m=2027-01&b=寅', null, {}, {}, (t) => [!t.includes('妨夫月') && '没注妨夫月']],
  ['B1-19 套名', '#/pick?e=jiaqu&m=2027-08', one(K13, 4), {}, {}, (t) => [t.includes('「我家·') && '套名仍夹在书名号里']],
  ['B1-21 宜忌一样又另算', '#/pick?e=shangren&m=2027-02&d=2027-02-18', one(K13), {}, {}, (t) => [/宜忌和上面一样[^\n]*\n[^\n]*\n?[^\n]*这一行按/.test(t) && '「一样」「另算」同在', t.includes('按「张哥家」看，宜忌和上面一样') && '旧句仍在']],
  ['B1-23 为谁办小雨', '#/pick?e=titou&m=2026-12&d=2026-12-12&w=妻子', one(K11), {}, {}, (t) => [t.includes('对阿哲（属虎）不太合适') && '给小雨看仍说「对阿哲不太合适」']],
  ['B1-24 赵叔家婚嫁', '#/pick?e=jiaqu&m=2027-08', one(K13, 3), {}, {}, (t) => [t.includes('只按一方算') && '仍「只按一方算」', !t.includes('婚嫁按下面选的新人生肖算') && '缺说明']],
];
// 两页比对：[编号, 页 A, 页 B, 我家, 取哪一句]
const PAIRS = [
  ['B1-20 搬家页、安床页按新屋另算同一张名单', '#/pick?e=banjia&m=2027-01&d=2027-01-23', '#/pick?e=anchuang&m=2027-01&d=2027-01-23', one(K21), (t) => seg(t, '宜的几件已按王先生属马、王太太属猴和「新屋」').replace(/挑过，.*$/, '')],
  ['B1-22 学手艺、认亲结拜页通用句同一句', '#/pick?e=xueyi&m=2027-02&d=2027-02-06', '#/pick?e=jiebai&m=2027-02&d=2027-02-06', one(M5), (t) => seg(t, '通用说法（不论办什么事，').replace(/^.*?看上面那句）：/, '').replace(/。.*$/, '')],
];

let fail = 0;
const open = async (b, jia, ls, env) => {
  const ctx = await b.newContext({ ...devices['iPhone 17'], locale: 'zh-CN', timezoneId: 'Asia/Shanghai', ...env });
  await ctx.addInitScript(([j, l]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    if (j) localStorage.setItem('huangli.jia.v2', JSON.stringify(j));
    for (const [k, v] of Object.entries(l)) localStorage.setItem(k, v);
    try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true }); Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch (e) { /* 照旧 */ }
  }, [jia, ls]);
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-12-11T09:20:00+08:00'));
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  return { ctx, p, errs };
};
const load = async (p, url) => {
  await p.goto(`${MEM}/${url}`, { waitUntil: 'domcontentloaded' });
  if (url.includes('&d=')) await p.locator('.alm-verdict').first().waitFor({ state: 'attached' });
  else await p.locator('.alm-grid .alm-cell:enabled').first().waitFor();
  await p.waitForTimeout(url.includes('&d=') ? 1000 : 6000);
  await p.evaluate(() => { document.querySelectorAll('details').forEach((d) => (d.open = true)); [...document.querySelectorAll('button')].filter((x) => /^(展开全部|点开看全部|看全部)/.test(x.textContent || '')).forEach((x) => x.click()); });
  await p.waitForTimeout(500);
  return p.evaluate(() => document.body.innerText);
};
(async () => {
  const b = await webkit.launch();
  for (const [id, url, jia, ls, env, check] of S) {
    const { ctx, p, errs } = await open(b, jia, ls, env);
    let t = await load(p, url);
    if (id.startsWith('B1-18')) {
      await p.waitForFunction(() => document.body.innerText.includes('妨夫月'));
      t = await p.evaluate(() => document.body.innerText);
    }
    let c = '';
    if (/&d=/.test(url)) {
      const btn = p.locator('button:has-text("复制文字"), button:has-text("複製文字")').first();
      if (await btn.count()) { await btn.click().catch(() => {}); await p.waitForTimeout(800); c = (await p.evaluate(() => window.__copied)) || ''; }
    }
    const bad = check(t, c).filter(Boolean);
    const leak = LEAK.filter((w) => t.includes(w));
    if (leak.length) bad.push(`代码残留：${leak.join(' ')}`);
    bad.push(...errs.map((e) => `pageerror ${e}`));
    console.log(bad.length ? `✗ ${id} ${bad.join('；')}` : `✓ ${id}`);
    fail += bad.length ? 1 : 0;
    await ctx.close();
  }
  for (const [id, a, bUrl, jia, pick] of PAIRS) {
    const got = [];
    for (const u of [a, bUrl]) { const { ctx, p } = await open(b, jia, {}, {}); got.push(pick(await load(p, u))); await ctx.close(); }
    const ok = got[0] && got[0] === got[1];
    console.log(ok ? `✓ ${id}` : `✗ ${id}：\n  ${got[0]}\n  ${got[1]}`);
    fail += ok ? 0 : 1;
  }
  await b.close();
  console.log(fail ? `共 ${fail} 条不过` : '全部通过');
  process.exit(fail ? 1 : 0);
})();
