// 端到端：页面文字不露代码残留（第六轮回归后 BRIEF2 第 2 条，各组共用）。
// 今日、选日子（多件事、填不填我家）、日课单、推算、典籍，以及「复制文字」得到的分享文字里，
// 不得出现 `$`、`undefined`、`NaN`、`[object`、`{`、`}`。
// 用法：node e2e/no-code-leak.cjs http://127.0.0.1:5180 <输出目录> [另加的网址片段,逗号分隔]；有一处露出退出码 1。
// 需要 Playwright（Chromium）。开发服务器用会员模式（HUANGLI_DEV_ENTITLEMENT=member）。
const { chromium } = require('playwright');
const fs = require('fs');
const [BASE = 'http://127.0.0.1:5180', OUT = 'e2e-out', EXTRA = ''] = process.argv.slice(2);
const U = BASE.replace(/\/$/, '') + '/';
fs.mkdirSync(OUT, { recursive: true });
// 价格「US$5.99」里的 $ 是正文，不算残留（第七轮合并：免费端付费墙报了 140 条误报）
const LEAK = /(?<!US)\$|undefined|NaN|\[object|[{}]/;
// 虚构的「我家」：一对夫妻（以妻子为主）、孩子、长辈、新房、店铺
const JIA = JSON.stringify({ cur: 0, sets: [{ name: '我们家', nanName: '甲先生', nvName: '乙女士', birth: '1990-03-02', nvBirth: '1994-05-06', lead: '妻子', shan: '午', pregnant: true, kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }], places: [{ name: '新房', shan: '乾', newHome: true }, { name: '某某堂', shan: '子', shop: true }] }] });
const EV = ['titou', 'chuxing', 'banjia', 'kaiye', 'qiyue', 'kaoshi', 'qiuyi', 'dongtu', 'anmen', 'zhuangxiu', 'anchuang', 'manyue', 'titai', 'anzang', 'saomu', 'qifu', 'dinghun'];
const PAGES = [
  ...['2026-12-09', '2026-12-10', '2026-12-13', '2026-12-19', '2026-12-22', '2026-12-31', '2027-01-05', '2027-02-04', '2027-02-06'].map((d) => `#/today?d=${d}`),
  ...EV.flatMap((e) => [`#/pick?e=${e}&m=2026-12`, `#/pick?e=${e}&m=2027-01&d=2027-01-05`]),
  '#/pick?e=jiaqu&m=2027-01&b=亥&g=酉', '#/pick?e=jiaqu&m=2027-05&b=丑&g=戌&d=2027-05-24', '#/pick?e=saomu&m=2027-04&d=2027-04-05',
  '#/pro', '#/tuisuan', '#/tuisuan/hehun', '#/tuisuan/riqi', '#/tuisuan/zuoxiang', '#/tuisuan/zuoqi', '#/tuisuan/menshui', '#/tuisuan/xiaoliuren', '#/tuisuan/zhanyan', '#/tuisuan/shendan', '#/tuisuan/chuxing', '#/tuisuan/yingqin', '#/tuisuan/wenchang', '#/tuisuan/suyao', '#/tuisuan/guansha', '#/tuisuan/anzao', '#/tuisuan/xiufang', '#/tuisuan/donggong', '#/tuisuan/benming', '#/dianji',
  ...EXTRA.split(',').filter(Boolean),
];
(async () => {
  const fails = [];
  let n = 0;
  const browser = await chromium.launch();
  for (const jia of [null, JIA]) for (const w of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    if (jia) await ctx.addInitScript((j) => localStorage.setItem('huangli.jia.v2', j), jia);
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-12-09T10:00:00+08:00'));
    p.on('pageerror', (e) => fails.push(`pageerror ${p.url()} ${e.message}`));
    for (const u of PAGES) {
      await p.goto(U + u, { waitUntil: 'networkidle' }).catch(() => {});
      await p.waitForTimeout(700);
      // 折起来的也展开看（宜忌「展开全部」、「什么意思」、「几部书怎么说」）
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true))).catch(() => {});
      const t = await p.innerText('body').catch(() => '');
      n++;
      const bad = t.split('\n').filter((l) => LEAK.test(l));
      if (bad.length) fails.push(`${w} ${jia ? '我家' : '无我家'} ${u}：${bad.slice(0, 3).map((l) => l.slice(0, 120)).join(' ⏎ ')}`);
      // 分享文字：点「复制文字」读剪贴板
      const copy = p.getByRole('button', { name: /复制文字/ }).first();
      if (w === 390 && (await copy.count()) && /today|pick\?e=(titou|banjia|jiaqu|anzang)/.test(u)) {
        await copy.click({ force: true, timeout: 3000 }).catch(() => {});
        await p.waitForTimeout(500);
        const c = await p.evaluate(() => navigator.clipboard.readText().catch(() => '')).catch(() => '');
        if (c && LEAK.test(c.replace(/https?:\/\/\S+/g, ''))) fails.push(`分享文字 ${u}：${c.split('\n').filter((l) => LEAK.test(l.replace(/https?:\/\/\S+/g, ''))).slice(0, 2).join(' ⏎ ')}`);
      }
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(`${OUT}/no-code-leak.txt`, (fails.length ? 'not ok\n' + fails.join('\n') : 'ok') + `\n看了 ${n} 页`);
  console.log(fails.length ? `not ok ${fails.length}\n${fails.join('\n')}` : `ok（${n} 页没有代码残留）`);
  process.exit(fails.length ? 1 : 0);
})();
