// 分享卡 site/huangli/img/og.png（1200×630，第十轮跟官网一套墨绿重做）。先跑 site-shots.cjs 出 hero.webp、pick.webp。
// 用法（在 apps/huangli 下，需 Playwright 与官网仓库的字体目录）：node ../../docs/site/og-shot.cjs <官网 fonts 目录>
// 改了文字，同步 site/huangli/index.html 的 og:image:alt。
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const img = resolve(__dirname, '../../site/huangli/img');
const data = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`;
const html = `<style>
@font-face { font-family: S; src: url(${data(resolve(process.argv[2], 'wengua-serif-heading.woff2'), 'font/woff2')}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; position: relative; overflow: hidden; background: linear-gradient(160deg, #24362f, #1d2c28 60%); color: #f1ebdd; font-family: 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif; }
.b { position: absolute; left: 76px; top: 68px; display: flex; gap: 16px; align-items: center; font: 34px S; letter-spacing: .04em; }
.b svg { width: 40px; height: 44px; fill: #d8bd86; }
h1 { position: absolute; left: 76px; top: 176px; font: 400 66px/1.36 S; }
p { position: absolute; left: 76px; top: 492px; font-size: 27px; color: #cfcabb; }
.ph { position: absolute; right: 84px; top: 58px; width: 340px; height: 640px; object-fit: cover; object-position: top; border: 7px solid #0d1513; border-radius: 36px; }
</style><div class="b"><svg viewBox="20 18 60 66"><rect x="20" y="18" width="7" height="66"/><rect x="20" y="18" width="13" height="7"/><rect x="39" y="18" width="41" height="7"/><rect x="73" y="18" width="7" height="66"/><rect x="35" y="38" width="12" height="6"/><rect x="53" y="38" width="12" height="6"/><rect x="35" y="51" width="30" height="6"/><rect x="35" y="64" width="30" height="6"/></svg>问卦•黄历</div>
<h1>搬家、领证、<br>开业、面试，<br>挑个好日子。</h1><p>没有广告 · 不用登录 · 每一天都说清为什么</p>
<img class="ph" src="${data(img + '/hero.webp', 'image/webp')}">`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: img + '/og.png' });
  await b.close();
})();
