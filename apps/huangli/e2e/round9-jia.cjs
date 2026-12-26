// 第六轮 B、C 区（我家组，D-0023）回归：称呼按角色取、我家表单、时辰说法与排列。
// 用法：node e2e/round9-jia.cjs <会员URL> <免费URL> [输出目录]
// 先按 iPhone 17（WebKit）逐条核对文字，再在 iPhone 16e／17／17 Pro Max（WebKit）与 390、1280（Chromium）看横向溢出与 pageerror。
const { webkit, chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , MEM = 'http://127.0.0.1:5441', FREE = 'http://127.0.0.1:5442', OUT = ''] = process.argv;
if (OUT) fs.mkdirSync(OUT, { recursive: true });

// 全部虚构
const one = (o) => ({ cur: 0, sets: [o] });
const SUSU = { name: '我', single: true, sex: '女', nanName: '苏苏', birth: '2000-08-15' };
const TANG = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: '小唐', birth: '1990-08-20', nvBirth: '2001-03-15', lead: '妻子', noHouse: true };
const K9 = { name: '我', single: true, sex: '男', birth: '2000-08-15', noHouse: true, places: [{ name: '工作室', shan: '子', shop: true, partner: { name: '老王', year: 1980 } }] };
const XM = { name: '我', single: true, sex: '女', nanName: '小美', birth: '2001-05-20', noHouse: true, places: [{ name: '美甲店', shan: '子', shop: true }] };
const FAM = { name: '我们家', nanName: '张磊', nvName: '小芳', birth: '1990-06-15', nvBirth: '1992-03-01', lead: '丈夫', shan: '子', kids: [{ name: '大宝', birth: '2021-05-01' }, { name: '二宝', birth: '2027-03-20' }] };
const HONG = { name: '我们俩', engaged: true, nanName: '阿宏', nvName: '小雯', birth: '1993-03-02', nvBirth: '1995-06-18', lead: '妻子', noHouse: true };
const open = (p) => p.locator('summary', { hasText: '我家' }).first().click();

// [编号, 端口, 路径, 我家, 动作, 要有的, 不能有的]
// 第九轮收尾 2026-12-21：主线设计复审后「建议填」并进标签同一行、「改我家›」不留空、时辰格两行写「前一天／23–1」、时辰禁忌合成「这天时辰不要选X时（老书说不吉；…）」，期望跟着改，意思不变
const S = [
  ['B-02', 'f', '#/today', null, async (p) => { await p.getByRole('button', { name: /填生日，看冲不冲你/ }).click(); await p.waitForTimeout(400); }, ['你的生日建议填', '更多：已婚或准备结婚'], ['第 1 位']],
  ['B-01', 'm', '#/pick?e=banjia', null, async (p) => { await open(p); await p.getByRole('button', { name: '准备结婚' }).click(); }, ['新郎的生日建议填', '新娘的生日'], ['第 1 位', '第 2 位']],
  ['B-21', 'm', '#/pick?e=banjia', null, async (p) => { await open(p); await p.getByRole('button', { name: '已婚' }).click(); }, ['还没填：填好点「保存」'], ['已保存']],
  ['B-05', 'm', '#/pick?e=kaoshi', one(FAM), null, ['这件事看去办的那个人，在上面选是谁；没选时下面是通用结论。'], ['还没选为谁办，先按']],
  ['B-12', 'm', '#/pick?e=titou&m=2026-12', one(FAM), null, ['大宝'], []],
  ['B-06', 'm', '#/today', one(SUSU), null, ['改我家›'], []],
  ['B-08', 'm', '#/pick?e=kaoshi&d=2026-12-31&w=妻子', one(HONG), null, [], ['和阿宏的出生年正面相冲', '和阿宏（属鸡）相破']],
  ['B-09', 'f', '#/pick?e=chuxing&m=2026-12&d=2026-12-18', one({ ...SUSU, nanName: undefined, name: '我自己', birth: '1990-06-15' }), null, ['不冲你（属马）'], ['「我自己」的人']],
  // 第九轮 K1（D-0024 第 23 条）：「我家」填了称呼的新人按名字叫，同一页不再混「新娘」「女方」
  ['B-15', 'm', '#/pick?e=jiaqu&m=2027-10&d=2027-10-17', one(TANG), null, ['小唐的生肖', '按《剋择讲义》看小唐的出生年不利', '这天时辰不要选辰时（老书说不吉；按《剋择讲义》看小唐的出生年）', '这天刑小唐的生肖'], ['古书说阿杰', '对小孩不利', '女方（', '对女方不利', '新娘', '新郎', '你家：女方']],
  ['B-16', 'm', '#/pick?e=titou&m=2026-12&d=2026-12-17', one(SUSU), null, [], ['和苏苏（属龙）相破、和苏苏（属龙）相破', '属龙的家人']],
  ['B-14', 'm', '#/pick?e=kaiye&m=2026-12&d=2026-12-18', one(K9), null, ['冲合伙人老王'], []],
  ['B-22', 'm', '#/pick?e=kaiye&m=2026-12&d=2026-12-18', one(XM), null, ['美甲店（店铺）大门朝南'], ['美甲店（店铺）大门朝南（老说法']],
  ['C-01', 'm', '#/pick?e=kaiye&m=2026-12&d=2026-12-18', one(XM), null, [], ['清早出发', '和房子坐向']],
  ['C-11', 'm', '#/pick?e=qiuyi&m=2026-12&d=2026-12-16', one(SUSU), null, ['看病听医院安排，不必择时'], []],
  ['C-19', 'm', '#/pick?e=dongtu&m=2027-01&d=2027-01-05', one(XM), null, ['前一天\n23–1'], []],
  ['C-06', 'm', '#/pick?e=kaiye&m=2027-01&d=2027-01-05', one(XM), null, ['跨交节'], ['交节以后能用的时辰只有', '22:10 后可用']], // 回归 C-06：这天亥时凶，不挂「后可用」
  ['u5', 'm', '#/pick?e=dinghun&m=2027-01&d=2027-01-14&g=卯', one({ name: '我们家', birth: '1987-08-08', nvBirth: '1989-08-08', lead: '丈夫', shan: '子' }), async (p) => { await p.reload(); await p.waitForTimeout(2500); }, [], []],
  // 第九轮修1 J1：日课单（卡、两日比较、定稿区、核对单）同一张单子只叫新郎、新娘；资料栏「新郎（男方）」「新娘（女方）」
  ['J1', 'm', '#/pro', null, async (p) => {
    const c = { id: '20261219-0901', type: 'marriage', createdAt: '2026-12-19T10:00:00+08:00', office: '某某堂（虚构）', master: '某师傅', client: '甲先生（虚构）', couple: { groom: '子', bride: '寅', groomGz: '丙子', brideGz: '戊寅' }, print: { client: true, couple: true }, from: '2028-01', months: 2, items: ['nacai', 'anchuang', 'jiaqu'], choices: { jiaqu: { date: '2028-01-18' }, nacai: { date: '2028-01-02' }, anchuang: { date: '2028-01-16' } }, finals: [] };
    await p.evaluate((x) => localStorage.setItem('huangli.pro.v1', JSON.stringify([x])), c);
    await p.goto(p.url().replace(/#.*$/, '#/pro?c=20261219-0901'));
    await p.reload(); // 列表在进页时读本机，种好委托后要重新载入
    const jq = p.locator('.pro-card', { has: p.locator('h3', { hasText: '嫁娶' }) });
    await jq.locator('.pro-cands li').nth(1).waitFor({ timeout: 20000 });
    for (const k of [0, 1]) await jq.locator('.pro-cands li').nth(k).getByRole('button', { name: '比较' }).click();
    await p.waitForTimeout(2500);
    await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    const page = await p.locator('main').innerText();
    const sure = p.locator('label.pro-sure input');
    if (await sure.count()) await sure.check();
    await p.click('#pro-review .pro-final');
    await p.waitForTimeout(2000);
    await p.locator('.pro-versions li').first().getByRole('button').nth(1).click();
    await p.waitForTimeout(2500);
    await p.evaluate((t) => document.body.insertAdjacentText('beforeend', t), page);
  }, ['新郎（男方）生肖', '新娘（女方）生肖', '两日比较', '核对单'], ['女方（', '女方的', '男方的', '按女方生肖', '事主', '嫁娶一项另', '男方生肖（']],

];

let fail = 0;
(async () => {
  const b = await webkit.launch();
  for (const [id, port, url, jia, act, has, hasNot] of S) {
    const ctx = await b.newContext({ ...devices['iPhone 17'], locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await ctx.addInitScript((j) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      if (j) localStorage.setItem('huangli.jia.v2', JSON.stringify(j));
    }, jia);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(`${port === 'm' ? MEM : FREE}/${url}`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(3000);
    if (act) await act(p);
    // 慢机上固定等几秒可能只读到「正在查询」，漏掉跨日时辰或误报没有冲合提示。
    if (port === 'm' && url.includes('&d=')) await p.locator('.alm-verdict').first().waitFor({ state: 'attached' });
    await p.waitForTimeout(1500);
    // 回归 rg2 N14（C-19）：时辰盘收进了折叠里，折叠打开后才长出里面的折叠——一层层打开，直到没有新的（「我家」编辑框不打开：里面的表单标签「新郎（阿杰）的生日」不是页面说法，B-15 照旧）
    for (let k = 0; k < 4; k++) { const n = await p.evaluate(() => { let n = 0; document.querySelectorAll('details:not([open])').forEach((d) => { if (d.closest('details.alm-jia')) return; d.open = true; n++; }); return n; }); if (!n) break; await p.waitForTimeout(500); }
    const txt = await p.evaluate(() => document.body.innerText);
    if (OUT) fs.writeFileSync(path.join(OUT, `${id}.txt`), `URL ${p.url()}\n---\n${txt}`);
    const bad = [...has.filter((s) => !txt.includes(s)).map((s) => `缺「${s}」`), ...hasNot.filter((s) => txt.includes(s)).map((s) => `不该有「${s}」`), ...errs.map((e) => `pageerror ${e}`)];
    if (id === 'B-12' && /为谁办：[^。]*二宝/.test(txt)) bad.push('还没出生的二宝进了「为谁办」');
    if (id === 'u5' && !p.url().includes('g=%E5%8D%AF') && !p.url().includes('g=卯')) bad.push('刷新后网址丢了 g=卯');
    if (id === 'u5' && /最好的时辰：[^\n]*酉时/.test(txt)) bad.push('只选男方属兔，最好的时辰仍有酉时');
    console.log(bad.length ? `✗ ${id} ${bad.join('；')}` : `✓ ${id}`);
    fail += bad.length ? 1 : 0;
    await ctx.close();
  }
  await b.close();
  // 版式：横向溢出、pageerror
  const pages = [['f', '#/today'], ['m', '#/pick?e=kaoshi&m=2026-12'], ['m', '#/pick?e=jiaqu&m=2027-10&d=2027-10-17'], ['m', '#/pick?e=qiuyi&m=2026-12&d=2026-12-16']];
  for (const [eng, dev] of [[webkit, devices['iPhone 16e']], [webkit, devices['iPhone 17']], [webkit, devices['iPhone 17 Pro Max']], [chromium, { viewport: { width: 390, height: 844 } }], [chromium, { viewport: { width: 1280, height: 900 } }]]) {
    const br = await eng.launch();
    for (const [port, url] of pages) {
      const ctx = await br.newContext({ ...dev, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
      await ctx.addInitScript((j) => { if (!localStorage.getItem('huangli.jia.v2')) localStorage.setItem('huangli.jia.v2', JSON.stringify(j)); }, one(FAM));
      const p = await ctx.newPage();
      const errs = [];
      p.on('pageerror', (e) => errs.push(String(e)));
      await p.goto(`${port === 'm' ? MEM : FREE}/${url}`, { waitUntil: 'domcontentloaded' });
      await p.waitForTimeout(2500);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const name = dev.viewport ? `${eng.name()} ${dev.viewport.width}` : `${eng.name()} ${dev.viewport?.width ?? ''}`;
      if (over > 0 || errs.length) { fail++; console.log(`✗ 版式 ${name} ${url} 溢出 ${over} ${errs.join(' | ')}`); }
      await ctx.close();
    }
    await br.close();
  }
  console.log(fail ? `共 ${fail} 处不过` : '全部通过');
  process.exit(fail ? 1 : 0);
})();
