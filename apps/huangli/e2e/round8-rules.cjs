// 第八轮修复组 A（规则 1.40.0）：照各组原复现步骤走一遍，存截图与页面文字，改前改后各跑一次对照。
// 用法：NODE_PATH=…/node_modules node e2e/round8-rules.cjs <URL> <输出目录> <改前|改后>
// WebKit iPhone 17（402×874，isMobile、hasTouch），北京时间；资料全部虚构。
const { webkit, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const [, , URL0 = 'http://127.0.0.1:5851', OUT = 'r8-rules-shots', TAG = '改后'] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const one = (o) => ({ cur: 0, sets: [o] });
const X1 = { name: '我和阿杰', engaged: true, nanName: '阿杰', nvName: '我', birth: '1998-06-01', nvBirth: '2000-06-01', lead: '妻子', noHouse: true };
const M5 = { name: '我们俩', engaged: true, nanName: 'Kevin', nvName: 'Amy', birth: '1999-06-01', nvBirth: '2000-03-01', lead: '妻子', noHouse: true };
const Z5 = { name: '新房', engaged: true, nanName: '阿伟', nvName: '小雅', birth: '1993-03-02', nvBirth: '1995-06-18', lead: '妻子', shan: '子' };
const Z15 = { name: '婚事', engaged: true, nanName: '新郎', nvName: '新娘', birth: '1996-06-01', nvBirth: '1998-06-01', lead: '妻子', noHouse: true };
const K23 = { name: '我', single: true, sex: '女', nanName: '蔡小姐', birth: '1990-07-15', noHouse: true, elders: [{ name: '妈妈', year: 1960 }] };
// [编号, 路径, 我家, 另存的本机键, 截取的关键词（页面文字里含这些的行都记下）]
const S = [
  ['R1-1-x1-jiaqu-202703', '#/pick?e=jiaqu&m=2027-03', one(X1), {}, ['本月', '最近', '次吉', '上吉']],
  ['R1-2-m5-jiaqu-0522', '#/pick?e=jiaqu&m=2027-05&d=2027-05-22', one(M5), {}, ['归忌', '次吉', '凶', '不宜']],
  ['R1-k11-jiaqu-0616', '#/pick?e=jiaqu&m=2027-06&d=2027-06-16', one(X1), {}, ['婚凶年', '上吉', '凶', '归忌']],
  ['R2-1-zhuangxiu-202701', '#/pick?e=zhuangxiu&m=2027-01', null, {}, ['本月', '最近', '旧书讲究', '次吉']],
  ['R4-1-anchuang-0123', '#/pick?e=anchuang&m=2027-01&d=2027-01-23', null, {}, ['家有孕妇', '旧讲究', '降一等']],
  ['R6-1-z5-anchuang-202702', '#/pick?e=anchuang&m=2027-02', one(Z5), {}, ['最好', '最吉', '阿伟', '冲']],
  ['R7-qiyue-0205', '#/pick?e=qiyue&m=2027-02&d=2027-02-05', null, {}, ['除夕', '放假']],
  ['R8-kaiye-202708', '#/pick?e=kaiye&m=2027-08', null, {}, ['鬼月', '农历七月', '最好']],
  ['R11-2-rulian-202612', '#/pick?e=rulian&m=2026-12', null, {}, ['优先考虑', '寅日', '最近']],
  ['F50-anzang-202701', '#/pick?e=anzang&m=2027-01', null, {}, ['最近', '本月']],
  ['R13-4-z15-jiaqu-20280221', '#/pick?e=jiaqu&m=2028-02&d=2028-02-21', one(Z15), {}, ['巳时', '推荐', '相害', '相刑', '婚嫁不推荐']],
  ['R14-k23-today-1218', '#/today?d=2026-12-18', one(K23), {}, ['不太合适', '主要因为', '寿命']],
  ['D3-today-20270105', '#/today?d=2027-01-05', null, {}, ['交节前', '小寒', '按上个月']],
  ['D9-3-xiuchu-1218', '#/pick?e=xiuchu&m=2026-12&d=2026-12-18', null, {}, ['丙不修灶', '修厨房']],
];

(async () => {
  const b = await webkit.launch();
  const log = [];
  for (const [id, url, jia, ls, keys] of S) {
    const ctx = await b.newContext({ ...devices['iPhone 17'], viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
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
    await p.goto(`${URL0}/${url}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForTimeout(8000);
    await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    await p.waitForTimeout(300);
    const txt = await p.evaluate(() => document.body.innerText);
    const lines = txt.split('\n').filter((l) => keys.some((k) => l.includes(k))).slice(0, 25);
    await p.screenshot({ path: path.join(OUT, `${TAG}-${id}.png`), fullPage: false });
    fs.writeFileSync(path.join(OUT, `${TAG}-${id}.txt`), txt);
    log.push(`== ${TAG} ${id}${errs.length ? ` pageerror ${errs.join(' | ')}` : ''}\n${lines.join('\n')}`);
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, `${TAG}-summary.txt`), log.join('\n\n'));
  console.log(log.join('\n\n'));
})();
