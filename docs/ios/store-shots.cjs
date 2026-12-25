// App Store 配图与官网介绍页「打开是这个样子」的实拍（2026-12-22）。资料一律虚构，时间固定北京时间 2026-12-24 早上。
// 用法（在 apps/huangli 下）：
//   HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5243
//   HUANGLI_DEV_ENTITLEMENT=free npx vite --host 127.0.0.1 --port 5244     # 第 2 张拍免费版（HUANGLI_FREE_URL）
//   node ../../docs/ios/store-shots.cjs raw <输出目录>      # 原始画面 440×956，3 倍（6.9 寸 1320×2868）
//   node ../../docs/ios/store-shots.cjs store <输出目录>    # 用上一步的画面加标题，出商店尺寸
// ZT=fan 出繁体；ONLY=1,3 只拍几张。文案在 docs/ios/APP_STORE.md，两处一起改。
const { webkit } = require('playwright');
const { readFileSync } = require('node:fs');
const [, , mode, dir] = process.argv;
const B = process.env.HUANGLI_URL || 'http://127.0.0.1:5243';
const F = process.env.HUANGLI_FREE_URL || 'http://127.0.0.1:5244';
const zt = process.env.ZT === 'fan' ? 'fan' : 'jian';
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const JIA = { birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子', kids: [{ name: '大宝', birth: '2015-03-18' }] };
const to = (sel, gap = 70) => (p) => p.evaluate(([s, g]) => { const e = document.querySelector(s); if (!e) throw Error('没有 ' + s); scrollTo(0, e.getBoundingClientRect().top + scrollY - g); }, [sel, gap]);
const SHOTS = [
  ['3', '/#/pick?e=banjia&m=2027-04&d=' + (process.env.DAY || '2027-04-29'), false, async (p) => {
    await p.locator('.alm-basis-title', { hasText: /每部[书書]怎/ }).first().click(); await p.waitForTimeout(500);
    await p.evaluate(() => { const e = [...document.querySelectorAll('.alm-basis-title')].find((x) => /每部[书書]怎/.test(x.textContent)); scrollTo(0, e.getBoundingClientRect().top + scrollY - 80); });
  }],
  ['2', F + '/#/pick?e=banjia&m=2027-04', false],
  ['1', '/#/pick?e=banjia&m=2027-04', false, to('.alm-calnav, .alm-cal', 76)],
  ['5', '/#/today', false],
  ['4', '/#/pick?e=banjia&m=2027-04&d=2027-04-24', true, to('.leaf', 76)],
  ['6', '/#/tuisuan/wenchang', true, async (p) => {
    const d = p.locator('form.pro-form input[type=date]');
    await d.nth(0).fill('2015-03-18'); // 不填考试日：文昌日都是午日，古书对考试多说不宜，两套说法摆在一张图上像打架
    await p.click('form.pro-form button[type=submit]'); await p.waitForSelector('.dj-ans'); await to('.dj-ans')(p);
    await p.waitForFunction(() => !document.body.innerText.includes('正在挑')); // 等逐日核对完
  }],
  // 只给官网介绍页「打开就是这个样子」第三张用（app-dream），商店不出这张
  ['7', '/#/tuisuan/jiemeng?q=' + encodeURIComponent('梦见掉牙'), false, async (p) => {
    await p.click('form.pro-form button[type=submit]'); await p.waitForSelector('.dj-ans'); await to('.dj-ans', 90)(p);
  }],
].filter((s) => !only || only.includes(s[0]));
// 编号、标题、说明、标签（要会员的写明，App Store 审核指南 2.3.2）
const COPY = [
  ['1', '这本说宜，那本说忌，\n听谁的？', '八部古书合看，好日子替你标出来', '会员可看'],
  ['2', '点一件要办的事，\n先给你最好的一天', '搬家、结婚、开业等 117 件，免费、不用登录', ''],
  ['3', '哪部说宜、哪部说忌，\n摊开给你看', '这天两部说宜、一部说忌，合起来是「平」', '会员可看'],
  ['4', '填上家人生日，\n冲到谁，写给你看', '完整生日只存在你的手机上', '会员可看'],
  ['5', '今天宜什么、\n忌什么', '每天免费，不用登录，没有广告', ''],
  ['6', '起名、合婚、考试，\n先说结论，再说怎么做', '17 项推算，照古书推', '每项可免费试 1 次'], // App Store 首版 17 项（网页版 20）
];
(async () => {
  const b = await webkit.launch();
  if (mode === 'raw') {
    await Promise.all(SHOTS.map(async ([n, url, jia, go]) => {
      const c = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, colorScheme: 'light', locale: 'zh-CN', timezoneId: 'Asia/Shanghai', isMobile: true, hasTouch: true });
      await c.addInitScript(([j, z]) => { try { if (j) localStorage.setItem('huangli.jia.v1', JSON.stringify(j)); localStorage.setItem('huangli.zt', z); } catch {} }, [jia ? JIA : null, zt]);
      const p = await c.newPage();
      await p.clock.setFixedTime(new Date('2026-12-24T06:30:00+08:00'));
      await p.goto(/^http/.test(url) ? url : B + url); await p.waitForTimeout(4000);
      if (go) await go(p).catch((e) => console.log(n, e.message));
      await p.waitForTimeout(700);
      await p.screenshot({ path: `${dir}/raw-${zt}-${n}.png` });
      await c.close();
    }));
  }
  if (mode === 'store') {
    // 标题用系统的宋体（Mac 自带；App 自带的字体只含界面用字，缺字）
    const { toFan } = zt === 'fan' ? await import('../../apps/huangli/src/domain/fanti.ts') : { toFan: (x) => x };
    const c = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 });
    for (const [n, h, sub, tag] of COPY.filter((x) => !only || only.includes(x[0]))) {
      const p = await c.newPage();
      const img = readFileSync(`${dir}/raw-${zt}-${n}.png`).toString('base64');
      await p.setContent(`<style>
        *{box-sizing:border-box;margin:0}body{width:440px;height:956px;overflow:hidden;background:#f4ecd6;color:#1f1c17;font-family:${zt === 'fan' ? "'Songti TC'" : "'Songti SC'"},serif;text-align:center}
        body.d{background:#20352f;color:#faf5e7}
        h1{font-size:40px;line-height:1.3;font-weight:900;padding-top:52px;white-space:pre-line}
        p{font-size:20px;line-height:1.5;margin-top:12px;opacity:.86}
        i{display:inline-block;margin-top:10px;padding:1px 12px;border:1px solid;border-radius:99px;font-style:normal;font-size:15px;line-height:1.6;opacity:.8}
        img{position:absolute;left:44px;top:268px;width:352px;border-radius:34px;border:7px solid #1f1c17;box-shadow:0 24px 60px -20px #0007}
        .d img{border-color:#0c1613}
      </style><body class="${n === '1' ? 'd' : ''}"><h1>${toFan(h)}</h1><p>${toFan(sub)}</p>${tag ? `<i>${toFan(tag)}</i>` : ''}<img src="data:image/png;base64,${img}">`);
      await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((x) => x.decode())]));
      await p.screenshot({ path: `${dir}/store-${zt}-${n}.png` });
      await p.close();
    }
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
