// 先执行 build:site。逐城市核对 UI 显示的等级与浏览器缓存的整份时辰数据。
// 优先选择窗口内各城市的夏令时切换日，否则选该区域时辰或等级与北京不同的日子。
const { chromium, webkit } = require('playwright');
const { readFileSync, readdirSync } = require('node:fs');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('只用本地服务器');
const [, id] = /var range = '[0-9-]+,[0-9-]+,([a-f0-9]+)'/.exec(readFileSync('dist/index.html', 'utf8'));
const dir = 'dist/daily/' + id + '/';
const files = readdirSync(dir);
const rows = files.filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().map(f => {
  const row = JSON.parse(readFileSync(dir + f, 'utf8'));
  const lean = JSON.parse(readFileSync(dir + 'leaf-' + f, 'utf8'));
  assert.equal(row.date + '.json', f);
  assert.deepEqual(lean, { rules: row.rules, leaf: row.leaf }, f);
  return row;
});
assert.equal(rows.length, files.filter(f => f.startsWith('leaf-')).length);
console.log(rows.length, '份精简宜忌与完整公开日签一致');
const zones = ['Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Taipei', 'Asia/Kuala_Lumpur', ...Object.keys(rows[0].local)];
async function run(engine) {
  const b = await engine.launch();
  try {
    for (const [i, zone] of zones.entries()) {
      const row = rows.find((r, k) => k && r.local[zone]?.offset !== rows[k - 1].local[zone]?.offset)
        || rows.find(r => r.local[zone]?.z || r.local[zone]?.days)
        || rows.find(r => r.leaf.jieqi) || rows[0];
      const { date } = row;
      const expected = { ...row, ...row.local[zone] };
      const width = [320, 360, 375, 390, 430][i % 5];
      const p = await b.newPage({ timezoneId: zone, locale: ['zh-CN', 'zh-HK', 'zh-TW'][i % 3],
        viewport: { width, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
      // 繁体手机曾在日期字体到达时把星期和干支移约 8px，比较首帧和字库就绪后的起点。
      await p.addInitScript(() => {
        const capture = () => {
          const el = document.querySelector('.leaf-week');
          if (el && document.querySelector('.leaf-yiji')) window.firstWeekX = el.getBoundingClientRect().x;
          else requestAnimationFrame(capture);
        };
        requestAnimationFrame(capture);
      });
      const errors = [], requests = [];
      p.on('pageerror', e => errors.push(e.message));
      p.on('request', r => requests.push(new URL(r.url())));
      await p.goto(base + '#/today?d=' + date, { waitUntil: 'domcontentloaded' });
      await p.locator('.leaf-hours button').first().waitFor();
      await p.locator('.today-quick .is-often b').nth(2).waitFor();
      await p.waitForFunction(d => Object.values(JSON.parse(localStorage.getItem('huangli.ziliao.v14') || '{}')).some(x => x.date === d), date);
      await p.waitForFunction(() => typeof window.firstWeekX === 'number');
      await p.evaluate(() => document.fonts.ready.then(() => undefined));
      const result = await p.evaluate(d => ({
        moved: Math.abs(document.querySelector('.leaf-week').getBoundingClientRect().x - window.firstWeekX),
        z: Object.values(JSON.parse(localStorage.getItem('huangli.ziliao.v14'))).find(x => x.date === d),
        // 全部不合适时按钮改为推荐别天；无可用时辰时显示「另挑」。原日期的等级仍在无障碍说明里。
        tiers: [...document.querySelectorAll('.today-quick .is-often')].map(button => {
          const desc = button.getAttribute('aria-description') ?? '';
          return [desc.split('：')[0], desc.match(/合看是([^，]+)/)?.[1]];
        }),
        width: document.documentElement.scrollWidth,
      }), date);
      assert.deepEqual(result.z, expected.z, zone + ' ' + date + ' 当地时辰');
      // 页面按吉凶重排。按事项一一对照，防止把相同的四个等级配给了错误的按钮。
      const ids = { 出行远行: 'chuxing', 出行遠行: 'chuxing', 理发: 'titou', 理髮: 'titou', 签约交易: 'qiyue', 簽約交易: 'qiyue', 搬家入宅: 'banjia' };
      const want = Object.fromEntries(expected.events.map((event, k) => [event, expected.days[0].tiers[k].tier]));
      const known = result.tiers.filter(([label, tier]) => ids[label] && tier);
      assert(known.length >= 3, zone + ' ' + JSON.stringify(result.tiers));
      for (const [label, tier] of known) assert(tier === want[ids[label]] || (tier === '不宜' && /凶/.test(want[ids[label]])) /* 理发不说「凶」 */, `${zone} ${date} ${label} ${tier} ${want[ids[label]]}`);
      assert.equal(result.width, width, zone + ' 横向溢出');
      assert.ok(result.moved < 1, zone + ' 日期字形切换后星期横移 ' + result.moved);
      assert.deepEqual(errors, []);
      assert.equal(requests.filter(u => u.pathname.includes('/daily/') && !u.pathname.includes('/first-')).length, 1);
      assert.ok(!requests.some(u => /\/(day|ziliao)$/.test(u.pathname) && u.searchParams.get('d') === date));
      console.log(engine.name(), zone, date, width, 'OK');
      await p.close();
    }
  } finally { await b.close(); }
}
(async () => { await run(chromium); await run(webkit); })().catch(e => { console.error(e); process.exitCode = 1; });
