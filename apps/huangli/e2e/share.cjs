/**
 * 分享的端到端（第六轮 E 区，Playwright）。先起两个开发服务器（会员、免费）：
 *   HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5431
 *   HUANGLI_DEV_ENTITLEMENT=free   npx vite --host 127.0.0.1 --port 5432
 * 再跑：node e2e/share.cjs http://127.0.0.1:5431 http://127.0.0.1:5432 [截图目录]
 * 会员复制链接 → 免费打开（落地页说明、要留意短码）→ 刷新还在（E-21）→ 改等级说「分享内容未通过核对」（E-02）；
 * 带新人生肖的网址打开不丢（E-08）；分享图先出预览（E-11）；加一行字超长有提示（E-34）；
 * 安葬落地页先给结论（E-35）；海外打开当天的链接不说已经过去（根因⑥）。iPhone 17、16e、17 Pro Max（WebKit）与 Chromium 390、1280 各走一遍，查横向溢出与 pageerror。
 */
const pw = require('playwright');
const M = process.argv[2] || 'http://127.0.0.1:5431';
const F = process.argv[3] || 'http://127.0.0.1:5432';
const shots = process.argv[4] || '';
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok -', m); };

async function ctxOf(engine, dev, w, tz = 'Asia/Shanghai') {
  const browser = await pw[engine].launch();
  const base = dev ? { ...pw.devices[dev] } : { viewport: { width: w, height: 900 } };
  if (engine === 'webkit') delete base.isMobile;
  const ctx = await browser.newContext({ ...base, locale: 'zh-CN', timezoneId: tz });
  await ctx.addInitScript(() => {
    window.__clip = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__clip.push(t); }, write: async (items) => { for (const it of items) window.__clip.push(await (await it.getType('text/plain')).text()); } }, configurable: true });
    navigator.canShare = () => false;
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => { if (!/due to access control checks/.test(String(e))) errors.push(String(e)); }); // WebKit 换页时把没取完的请求记成这句
  return { browser, page, errors };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
const body = (page) => page.evaluate(() => document.body.innerText);
const btn = (page, name) => page.getByRole('button', { name, exact: true }).last();
// 复审 g1-45 以后「复制链接」单独成卡、出来得早：结论出来后页面会自动滚到那一天（fix15 T10），等滚动停了再点，免得点在移动中的按钮上
const settle = (page) => page.waitForFunction(() => new Promise((r) => { let y = scrollY, n = 0; const t = setInterval(() => { if (scrollY === y) { if (++n > 4) { clearInterval(t); r(true); } } else { y = scrollY; n = 0; } }, 100); }));

(async () => {
  for (const [engine, dev, w] of [['webkit', 'iPhone 17', 0], ['webkit', 'iPhone 16e', 0], ['webkit', 'iPhone 17 Pro Max', 0], ['chromium', null, 390], ['chromium', null, 1280]]) {
    const tag = dev || `${engine}-${w}`;
    // 会员：出行 12/18 复制链接、看分享图预览、加一行字
    const a = await ctxOf(engine, dev, w);
    await a.page.goto(M + '/#/pick?e=chuxing&m=2026-12&d=2026-12-18');
    await a.page.waitForSelector('.alm-verdict');
    await settle(a.page); await btn(a.page, '复制链接').click();
    await a.page.waitForFunction(() => window.__clip.length > 0);
    const link = await a.page.evaluate(() => window.__clip.at(-1));
    const q = new URLSearchParams(link.split('?')[1]);
    assert(/^gj(\.|$)/.test(q.get('h')) && link.length < 260, `${tag}: 链接只带「要留意」短码（h=${q.get('h')}，长 ${link.length}）`);
    await btn(a.page, '分享图片').click();
    await a.page.waitForSelector('.share-preview img');
    assert(await a.page.isVisible('text=手机上长按图片也能存'), `${tag}: 分享图先出预览（E-11）`);
    assert(!(await overflow(a.page)), `${tag}: 预览不横向溢出`);
    if (shots) await a.page.screenshot({ path: `${shots}/share-preview-${tag}.png` });
    await btn(a.page, '关闭').click();
    await a.page.getByLabel('图上加一行字（选填）').fill('小美美甲 · 开业大吉 · 欢迎新老顾客光临 · 地址某某路某号 · 电话 000-0000 1234'); // 第九轮 S6：图上放两行（40 字），超过才提示
    assert(/超出 \d+ 个字/.test(await body(a.page)), `${tag}: 加一行字超长有提示，不悄悄截（E-34）`);
    assert((await a.page.getByLabel('图上加一行字（选填）').inputValue()).endsWith('1234'), `${tag}: 粘贴的字不被截掉`);
    await a.page.getByLabel('图上加一行字（选填）').fill('');
    assert(!a.errors.length, `${tag}: 会员页没有 pageerror ${a.errors.join(';')}`);
    await a.browser.close();

    // 免费打开：落地页一句说明、要留意、刷新还在、改等级
    const b = await ctxOf(engine, dev, w);
    const fl = link.replace(M, F);
    await b.page.goto(fl);
    await b.page.waitForSelector('text=要留意：这天是忌远行回家的日子（归忌）');
    const t = await body(b.page);
    // 空白浏览器没填「我家」，不能宣称分享人提供过家人的出生年（第八轮 S1）。
    assert(!q.has('j') && (t.match(/这是分享的人那边算好的结论/g) ?? []).length === 1 && !/按自己家里的情况|分享人是按他家|这是分享人那边算好的结果/.test(t), `${tag}: 落地页说明只一句（E-07、E-12、E-14）`);
    await b.page.reload();
    await b.page.waitForSelector('text=要留意：这天是忌远行回家的日子（归忌）');
    assert((await b.page.evaluate(() => location.hash)).includes('s='), `${tag}: 刷新后分享卡还在、地址不改（E-21）`);
    if (shots) await b.page.screenshot({ path: `${shots}/landing-${tag}.png` });
    await b.page.goto(fl.replace(/v=[^&]+/, 'v=' + encodeURIComponent('大吉')));
    await b.page.waitForSelector('text=分享内容未通过核对，暂不显示原结论');
    assert(true, `${tag}: 等级改成不存在的值，说「分享内容未通过核对」（E-02）`);
    // 空等级也要停在分享卡，不能自动滚到页面下方另一份本地结论。
    await b.page.goto(F + '/#/pick?e=titou&m=2026-12&d=2026-12-12&v=&s=abc');
    await b.page.waitForSelector('.alm-snap .is-error');
    await b.page.waitForSelector('.alm-side .leaf-sum');
    await b.page.waitForTimeout(500);
    const message = await b.page.locator('.alm-snap .is-error').filter({ hasText: '分享内容未通过核对' }).boundingBox();
    assert(message && message.y >= 0 && message.y + message.height <= b.page.viewportSize().height && !(await b.page.locator('.alm-snap .seal').count()), `${tag}: 空等级分享保留首屏提示，不显示原等级`);
    // 免费页切日时，等日签就绪再复制；请求失败不能只复制一个标题和链接。
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    const dayURL = '**/api/almanac/day?d=2026-12-24*';
    await b.page.route(dayURL, async (route) => {
      await held;
      await route.fulfill({ status: 503, body: 'unavailable' });
    });
    await b.page.goto(F + '/#/pick?e=chuxing&m=2026-12&d=2026-12-24');
    const copy = b.page.locator('.alm-share-card').getByRole('button', { name: '复制文字', exact: true }) /* 复审 g1-45 */;
    await b.page.waitForSelector('text=正在读取这天的宜忌');
    assert(await copy.isDisabled(), `${tag}: 通用宜忌尚未就绪时禁止复制`);
    release();
    const retry = b.page.getByRole('button', { name: '重试' }).first(); // 一页只给一处重试，不在分享卡里（D-0046）
    await retry.waitFor();
    assert(await copy.isDisabled(), `${tag}: 日签错误时可重试，不复制空正文`);
    await b.page.unroute(dayURL);
    await retry.click();
    await b.page.waitForSelector('.alm-side .leaf-yiji', { state: 'attached' }); await settle(b.page);
    await copy.click();
    await b.page.waitForFunction(() => window.__clip.some(t => typeof t === 'string' && t.includes('这天通用的宜忌')));
    assert(await b.page.evaluate(() => window.__clip.some(t => typeof t === 'string' && t.includes('12月24日') && t.includes('这天通用的宜忌'))), `${tag}: 重试后日期与宜忌一并复制`);
    // 带新人生肖的网址
    await b.page.goto(F + '/#/pick?e=dinghun&m=2027-02&d=2027-02-08&b=%E5%8D%AF&g=%E8%BE%B0');
    await b.page.waitForSelector('select[aria-label="男方生肖"]');
    await b.page.waitForTimeout(800);
    assert((await b.page.inputValue('select[aria-label="男方生肖"]')) === '辰' && (await b.page.inputValue('select[aria-label="女方生肖"]')) === '卯' && (await b.page.evaluate(() => location.hash)).includes('b='), `${tag}: 新人生肖打开不丢（E-08）`);
    assert(!(await overflow(b.page)), `${tag}: 落地页不横向溢出`);
    assert(!b.errors.length, `${tag}: 落地页没有 pageerror ${b.errors.join(';')}`);
    await b.browser.close();

    // 安葬落地页：先给结论，坐山收成一行（E-35）
    const c = await ctxOf(engine, dev, w);
    await c.page.addInitScript((origin) => {
      if (location.origin !== origin) return;
      localStorage.setItem('huangli.wang', JSON.stringify('1955-02-10'));
      localStorage.setItem('huangli.fen', JSON.stringify('子'));
    }, new URL(M).origin);
    await c.page.goto(M + '/#/pick?e=anzang&m=2026-12&d=2026-12-12');
    await c.page.waitForSelector('.alm-verdict');
    await settle(c.page); await btn(c.page, '复制链接').click();
    await c.page.waitForFunction(() => window.__clip.length > 0);
    const al = (await c.page.evaluate(() => window.__clip.at(-1))).replace(M, F);
    assert(new URLSearchParams(al.split('?')[1]).get('fz') === '1', `${tag}: 选了坐山，分享标记与资料一致`);
    await c.page.goto(al);
    await c.page.waitForSelector('text=这是分享的人按过世的人（或主祭的人）的出生年和坟背靠的方向（坐山）算的', { timeout: 15000 });
    assert(await btn(c.page, '填一下').isVisible() && !(await c.page.isVisible('text=坟背靠的方向（坐山，选填）')), `${tag}: 安葬落地页坐山收成一行（E-35、E-13）`);
    await c.browser.close();

    // 海外（洛杉矶）打开今天的链接（根因⑥）
    const d = await ctxOf(engine, dev, w, 'America/Los_Angeles');
    const today = await d.page.evaluate(() => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; });
    await d.page.goto(`${F}/#/pick?e=chuxing&m=${today.slice(0, 7)}&d=${today}&v=%E5%B9%B3&s=x`);
    await d.page.waitForSelector('text=有人分享给你的日子');
    await d.page.waitForTimeout(500);
    assert(!(await d.page.isVisible('text=这一天已经过去了')), `${tag}: 海外打开当天的链接不说已经过去`);
    await d.browser.close();
  }
  // E-33：合婚分享图实际解码，不依赖二维码在图上的位置。与 qrcheck.py 一样需安装 opencv-python。
  {
    const e = await ctxOf('chromium', null, 390);
    await e.page.addInitScript((j) => localStorage.setItem('huangli.jia.v2', j), JSON.stringify({ cur: 0, sets: [{ name: '我们家', engaged: true, birth: '1994-08-12', nvBirth: '1996-03-15' }] }));
    await e.page.goto(M + '/#/tuisuan/hehun');
    await e.page.locator('button[type=submit]').first().click(); // 「我家」填过两人生日的，打开就已经填好
    // 第六轮回归 E-11：合婚页也先出预览，点「存成图片」才下载；u2：下载后不说「已保存」
    await btn(e.page, '分享图片').click();
    await e.page.waitForSelector('.share-preview img');
    assert(true, '合婚页分享图片先出预览（E-11）');
    const [dl] = await Promise.all([e.page.waitForEvent('download'), btn(e.page, '存成图片').click()]);
    await e.page.waitForSelector('text=图片已存到「下载」里');
    assert(!(await e.page.isVisible('text=图片已保存')), '下载后不说「已保存」（u2）');
    const png = require('fs').readFileSync(await dl.path());
    const decode = require('node:child_process').execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-c', `
import sys, cv2, numpy as np
img = cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(), dtype=np.uint8), cv2.IMREAD_COLOR)
small = cv2.resize(img, (540, int(img.shape[0] * 540 / img.shape[1])))
compressed = cv2.imdecode(cv2.imencode('.jpg', small, [cv2.IMWRITE_JPEG_QUALITY, 50])[1], 1)
for picture in [img, compressed]:
    print(cv2.QRCodeDetector().detectAndDecode(picture)[0])
`], { input: png, encoding: 'utf8' }).trim().split(/\r?\n/);
    assert(decode.length === 2 && decode.every((url) => url === M + '/#/tuisuan/hehun'), '合婚分享图原图和压缩图均能扫码回到合婚页（E-33）');
    await e.browser.close();
  }
  // 第六轮回归：订婚不带套名（E-10）；安葬分享不说房子朝向、「和我家的配合」、操作说明（新发现 1、2）；一个人不说「家里人」（新发现 5）
  {
    const copied = async (sets, url, ls = {}) => {
      const f = await ctxOf('chromium', null, 390);
      await f.page.addInitScript(([j, o]) => { localStorage.setItem('huangli.jia.v2', j); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, JSON.stringify(v)); }, [JSON.stringify({ cur: 0, sets }), ls]);
      await f.page.goto(M + url);
      await f.page.waitForSelector('.alm-verdict');
      await btn(f.page, '复制文字').click();
      await f.page.waitForFunction(() => window.__clip.length > 0);
      const t = await f.page.evaluate(() => window.__clip.at(-1));
      await f.browser.close();
      return t;
    };
    const a = await copied([{ name: '我们俩', engaged: true, birth: '1998-05-20', nvBirth: '2000-08-16', nanName: '阿哲', nvName: '小雨', lead: '丈夫', noHouse: true }], '/#/pick?e=dinghun&m=2027-02&d=2027-02-08');
    assert(/新郎属虎，新娘属龙/.test(a) && !/我们俩|阿哲|小雨/.test(a), '订婚分享不带「我家」套名（E-10）');
    const b = await copied([{ name: '我们家', birth: '1988-05-20', nvBirth: '1990-08-12', nanName: '张磊', nvName: '小芳', lead: '丈夫', shan: '子' }], '/#/pick?e=anzang&m=2026-12&d=2026-12-12', { 'huangli.wang': '1955-02-10', 'huangli.fen': '子' });
    assert(!/房子朝向|和我家的配合|填了过世的人的生日|家里的情况/.test(b), '安葬分享不说房子朝向、「和我家的配合」、操作说明（新发现 1、2）');
    const c = await copied([{ name: '我', single: true, sex: '男', birth: '1994-03-01', noHouse: true }], '/#/pick?e=chuxing&m=2026-12&d=2026-12-18');
    assert(!/家里人/.test(c), '一个人用时分享不说「家里人」（新发现 5）');
    assert(!/\$|undefined|NaN|\[object|[{}]/.test(a + b + c), '分享文字不露代码残留');
  }
  console.log('share e2e: all ok');
})().catch((e) => { console.error(e); process.exit(1); });
