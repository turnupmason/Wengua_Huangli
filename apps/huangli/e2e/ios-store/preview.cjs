/**
 * 商店图那几屏先在本机看一眼（浏览器装成 iOS 壳，只算预看，成品一律用真模拟器的图）：
 *   APP=1 node e2e/ios-store/preview.cjs <App 版地址，见 e2e/app-serve.cjs> <输出目录> [名字含,…] [fan]
 */
process.env.APP = '1';
const { webkit } = require('playwright'), fs = require('node:fs'), path = require('node:path');
const { NATIVE } = require('../screens.cjs'), { SCENES, inject } = require('./scenes.cjs');
const [,, base, out, only = '', fan] = process.argv;
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await webkit.launch(); let bad = 0;
  const todo = SCENES.filter((x) => !only || only.split(',').some((k) => x.name.includes(k))); // 四屏一起拍
  await Promise.all([0, 1, 2, 3].map(async () => { for (let s; (s = todo.shift());) {
    const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, hasTouch: true, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', colorScheme: s.dark ? 'dark' : 'light', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });
    if (s.free) await ctx.addCookies([{ name: 'au', value: 'free', url: base }]);
    const page = await ctx.newPage(); await page.addInitScript(NATIVE, {});
    const said = new Promise((r) => page.route('**/__walk/out*', (x) => { r(x.request().postData()); return x.fulfill({ status: 204 }); }));
    await page.addInitScript(inject(s, { fan: fan === 'fan', api: base }));
    await page.goto(base + '/');
    const t = await Promise.race([said, page.waitForTimeout(90000).then(() => '等了 90 秒没停稳')]);
    await page.screenshot({ path: path.join(out, `${s.name}${fan === 'fan' ? '-繁' : ''}.png`) }); fs.writeFileSync(path.join(out, `${s.name}.txt`), t);
    console.log(s.name, t.split('\n')[0]); if (!t.startsWith('好了')) bad++;
    await ctx.close();
  } }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
