// 分享卡 site/huangli/img/og.png（1200×630，第十轮跟官网一套墨绿重做）。第十轮 p38-N1：不放手机截图——截图上有日期（1月23日），分享的是哪一天都带着它；只放标志与能选的事。
// 用法（在 apps/huangli 下，需 Playwright 与官网仓库的字体目录）：node ../../docs/site/og-shot.cjs <官网 fonts 目录>
// 字体：标题宋体用 <官网 fonts 目录>/wengua-serif-heading.woff2；产品名中间的「•」用本仓库 site/huangli/dot-*.woff2（官网那边的 wengua-dot-heading.woff2 就是这个文件抄过去的，旧检出里没有）。
// 改了文字，同步 site/huangli/index.html 的 og:image:alt。
const { chromium } = require('playwright');
const { readFileSync, readdirSync } = require('node:fs');
const { resolve } = require('node:path');
const img = resolve(__dirname, '../../site/huangli/img');
const dot = resolve(img, '..', readdirSync(resolve(img, '..')).find((f) => /^dot-.+\.woff2$/.test(f)));
const data = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`;
const html = `<style>
@font-face { font-family: S; src: url(${data(resolve(process.argv[2], 'wengua-serif-heading.woff2'), 'font/woff2')}); }
@font-face { font-family: D; src: url(${data(dot, 'font/woff2')}); unicode-range: U+2022; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; position: relative; overflow: hidden; background: linear-gradient(160deg, #24362f, #1d2c28 60%); color: #f1ebdd; font-family: 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif; }
.b { position: absolute; left: 76px; top: 68px; display: flex; gap: 16px; align-items: center; font: 34px D, S; letter-spacing: .04em; }
.b svg { width: 40px; height: 44px; fill: #d8bd86; }
h1 { position: absolute; left: 76px; top: 178px; font: 400 76px/1.36 S; }
.k { position: absolute; left: 76px; top: 412px; font: 400 32px/1.4 S; letter-spacing: .04em; color: #d8bd86; }
p { position: absolute; left: 76px; top: 500px; font-size: 27px; color: #cfcabb; }
.ev { position: absolute; right: 76px; top: 75px; width: 400px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.ev b { font: 400 36px S; text-align: center; padding: 13px 0; background: #fffdf7; color: #1d2c28; border-radius: 10px; }
</style><div class="b"><svg viewBox="20 18 60 66"><rect x="20" y="18" width="7" height="66"/><rect x="20" y="18" width="13" height="7"/><rect x="39" y="18" width="41" height="7"/><rect x="73" y="18" width="7" height="66"/><rect x="35" y="38" width="12" height="6"/><rect x="53" y="38" width="12" height="6"/><rect x="35" y="51" width="30" height="6"/><rect x="35" y="64" width="30" height="6"/></svg>问卦•黄历</div>
<h1>按要办的事，<br>挑个好日子。</h1><div class="k">八部择日书合看，每个结论都有出处</div><p>没有广告 · 不用登录 · 每月最好的一天免费看</p>
<div class="ev">${['结婚', '搬家', '开业', '签约', '出行', '提车', '装修', '理发', '面试', '领证'].map((x) => `<b>${x}</b>`).join('')}</div>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: img + '/og.png' });
  await b.close();
})();
