// 本机先试一遍 walk.cjs 走不走得通（Playwright 的 WebKit 当 Safari）：node e2e/safari/local.cjs <地址，已设 HUANGLI_WALK_OUT 的开发服务器> <那个目录> [查询串，如 set=试&only=合婚&shots=2]；环境变量 W、H 窗口宽高
const { webkit } = require('playwright'), fs = require('fs'), path = require('path'); const [,, base, dir, qs = 'set=试'] = process.argv;
(async () => {
  const b = await webkit.launch(), c = await b.newContext({ viewport: { width: +(process.env.W || 402), height: +(process.env.H || 714) }, hasTouch: true, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' }), p = await c.newPage(); fs.mkdirSync(path.join(dir, '图'), { recursive: true });
  const list = path.join(dir, '要截.txt'); let n = fs.existsSync(list) ? fs.readFileSync(list, 'utf8').split('\n').length - 1 : 0;
  await p.goto(`${base}/?walk=0&${qs}`).catch(() => {});
  const res = path.join(dir, `结果-${new URLSearchParams(qs).get('set')}.txt`), size = () => (fs.existsSync(res) ? fs.statSync(res).size : 0);
  for (let idle = 0, was = -1; idle < 600; idle++) {
    if (size() !== was) { was = size(); idle = 0; } // 不截图的，看结果还在不在往下写
    if (await p.title().catch(() => '') === '完') break;
    const l = fs.existsSync(list) ? fs.readFileSync(list, 'utf8').split('\n').slice(0, -1) : [];
    if (l.length > n) { const f = l[n++]; await p.screenshot({ path: path.join(dir, '图', f + '.png') }).catch(() => {}); fs.writeFileSync(path.join(dir, '截好', String(n)), ''); idle = 0; } else await new Promise((r) => setTimeout(r, 150));
  }
  await b.close();
})();
