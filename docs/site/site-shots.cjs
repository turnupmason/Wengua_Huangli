// 官网介绍页 site/huangli/img/ 的截图（2026-12-08，第三轮 N-01、N-02、N-07）：390 宽、2 倍、浅色；简体与繁体（-fan）各一套。
// 资料一律虚构（「我家」：1985-06-12 生，妻 1987-03-08，大门朝南）。pro.webp（出日课打印预览）不由本脚本拍。
// 用法（在 apps/huangli 下）：
//   HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5243
//   node ../../docs/site/site-shots.cjs <输出目录>        # 需 Playwright
//   python -c "import sys,os;from PIL import Image;d=sys.argv[1];[Image.open(os.path.join(d,f)).convert('RGB').save('../../site/huangli/img/'+f[:-4]+'.webp','WEBP',quality=80,method=6) for f in os.listdir(d) if f.endswith('.png')]" <输出目录>
// 选图的讲究：首屏用黄道吉日（2026-12-24）；场景卡不截满是 ✕ 的月历、不截合婚警告，截「最好的一天」与候选列表。
const { chromium } = require('playwright');
const B = process.env.HUANGLI_URL || 'http://127.0.0.1:5243';
const OUT = (process.argv[2] || '.') + '/';
const JIA = { birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子', kids: [{ name: '大宝', birth: '2027-01-07' }] };
(async () => {
  const b = await chromium.launch();
  for (const zt of ['jian', 'fan']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 1000 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'zh-CN' });
    await ctx.addInitScript(([j, z]) => { try { localStorage.setItem('huangli.jia.v1', JSON.stringify(j)); localStorage.setItem('huangli.zt', z); } catch {} }, [JIA, zt]);
    // box(p) 回 [上, 下]（页面坐标）
    const shot = async (name, url, box, now = '2026-12-08', fn) => {
      const p = await ctx.newPage();
      await p.clock.setFixedTime(new Date(now + 'T10:00:00'));
      await p.goto(B + url); await p.waitForTimeout(3000);
      if (fn) await fn(p);
      await p.waitForTimeout(600);
      const [top, bottom] = await p.evaluate(box);
      // 滚到截取区在视口里（顶栏下面），底栏是 fixed 的，截取区不碰它
      const sy = await p.evaluate((y) => { window.scrollTo(0, y); return window.scrollY; }, top - 80);
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${OUT}${name}${zt === 'fan' ? '-fan' : ''}.png`, clip: { x: 0, y: top - sy, width: 390, height: bottom - top } });
      console.log(zt, name, Math.round(bottom - top), await p.evaluate(() => document.documentElement.scrollWidth));
      await p.close();
    };
    // 今日：黄道吉日（2026-12-24 成日），从日期切换那一行起
    await shot('today', '/#/today', () => { const r = document.querySelector('.today-nav').getBoundingClientRect(); return [r.top + scrollY - 12, r.top + scrollY + 588]; }, '2026-12-24');
    // 搬家：本月最好的一天与「为什么不是其他日子」，不含最凶
    await shot('pick', '/#/pick?e=banjia&m=2027-01', () => { const a = document.querySelector('.alm-rank').getBoundingClientRect(); const w = document.querySelector('.alm-rank-row.is-worst').getBoundingClientRect(); return [a.top + scrollY - 16, w.top + scrollY - 6]; });
    // 婚嫁：候选列表，好的在前
    await shot('hunjia', '/#/pick?e=jiaqu&m=2027-10&b=%E5%B7%B3&g=%E8%BE%B0', () => { const r = document.querySelector('#candidates').getBoundingClientRect(); return [r.top + scrollY - 16, r.top + scrollY + 424]; });
    // 开业：候选列表（2027 年 4 月）
    await shot('kaiye', '/#/pick?e=kaiye&m=2027-04', () => { const r = document.querySelector('#candidates').getBoundingClientRect(); return [r.top + scrollY - 16, r.top + scrollY + 424]; });
    // 起名：林姓女孩配名
    await shot('qiming', '/#/tuisuan/qiming', () => { const h = [...document.querySelectorAll('h3,h4')].find((x) => /帮你配名字|幫你配名字/.test(x.textContent)); const r = h.getBoundingClientRect(); return [r.top + scrollY - 16, r.top + scrollY + 424]; }, '2026-12-08', async (p) => {
      await p.fill('input[placeholder="如：张、欧阳"], input[placeholder="如：張、歐陽"]', '林');
      await p.selectOption('select >> nth=0', '女');
      await p.fill('input[type=date]', '2027-01-07');
      await p.click('button[type=submit]'); await p.waitForTimeout(2500);
    });
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
