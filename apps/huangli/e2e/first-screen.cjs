// 头一回来先摆的那一屏（scripts/build-first.ts）和接上来的真页面是不是一模一样：node e2e/first-screen.cjs <打包后的地址> [正则] [截图目录]
// 主脚本故意晚到；换过去前后各照一张，逐像素比。另走三样：等的时候点了，换过去补点一下；填过生日的不先摆；脚本下不来，说得出「重试」
const [TZ, OFF, LANG = 'zh-CN'] = (process.env.AT || 'Asia/Shanghai +08:00').split(' '); // 别的时区：AT='America/New_York -05:00'
const { chromium, webkit } = require('playwright'); const fs = require('fs'), assert = require('node:assert/strict');
const [,, base, re = '.', dir] = process.argv, only = new RegExp(re);
const PAGES = ['#/today', '#/pick', ...['titou', 'banjia', 'kaiye', 'qiyue', 'chuxing', 'jiaqu', 'kaoshi', 'zhuangxiu', 'dinghun', 'qiuyi'].map((e) => `#/pick?e=${e}`), '#/pick?e=jiaqu&lz=1'];
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const TIMES = [`${day(0)}T10:05:30`, `${day(1)}T01:20:00`, `${day(2)}T16:40:00`, `${day(5)}T19:30:00`, `${day(9)}T22:10:00`];
const SIZES = [[402, 874], [320, 568], [440, 956], [375, 667]];
(async () => {
  if (dir) fs.mkdirSync(dir, { recursive: true });
  let bad = 0; const say = (ok, t) => { bad += !ok; console.log(`${ok ? '✓' : '✗'} ${t}`); };
  const cb = await chromium.launch(), eye = await cb.newPage(); // 比图用
  for (const type of [chromium, webkit]) {
    const b = await type.launch();
    const open = async (hash, at, [width, height], ls = {}, late = 1500) => {
      const ctx = await b.newContext({ viewport: { width, height }, hasTouch: true, ...(type === chromium ? { isMobile: true } : {}), timezoneId: TZ, locale: LANG, serviceWorkers: 'block', reducedMotion: 'reduce', extraHTTPHeaders: { 'x-liu-now': new Date(`${at}${OFF}`).toISOString() } /* 免费预告只答今天前后两天：接口（开发服务器）的钟也拨过去 */ }), p = await ctx.newPage(); p.errs = [];
      p.on('pageerror', (e) => p.errs.push(e.message));
      await p.clock.install({ time: new Date(`${at}${OFF}`) });
      await p.addInitScript((o) => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, ls);
      await p.route(/\/assets\/index-[^/]*\.js/, async (r) => { if (late < 0) return r.abort(); await new Promise((k) => setTimeout(k, late)); await r.continue().catch(() => {}); });
      await p.goto(`${base}/${hash}`, { waitUntil: 'commit' });
      return p;
    };
    for (const [n, hash] of PAGES.entries()) for (const [i, at] of TIMES.entries()) {
      const size = SIZES[(n + i) % SIZES.length], name = `${type.name()} ${hash} ${at.slice(5, 16)} ${size.join('×')}`;
      if (!only.test(name)) continue;
      const p = await open(hash, at, size);
      try {
        await p.locator('#first main').waitFor({ timeout: 5000 }); await p.waitForTimeout(150);
        const a = await p.screenshot(), t0 = Date.now(), box = await p.evaluate(() => document.querySelector('#first .app').getBoundingClientRect().bottom);
        while (await p.evaluate(() => !!document.querySelector('#first')) && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 30)); // 自己隔 30 毫秒问一回。WebKit 里前面那张截图会把页面拖住两三秒（不截图是 0.3–1.1 秒），这个数只用来看有没有拖到 8 秒兜底才换
        const ms = Date.now() - t0, c = await p.screenshot();
        const diff = await eye.evaluate(async ([x, y]) => {
          const px = async (s) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob()), v = new OffscreenCanvas(i.width, i.height).getContext('2d'); v.drawImage(i, 0, 0); return v.getImageData(0, 0, i.width, i.height); };
          const [m, k] = [await px(x), await px(y)]; let d = 0, top = 1e9, end = 0, left = 1e9, line = 0, most = 0;
          for (let q = 0; q < m.data.length; q += 4) if (Math.abs(m.data[q] - k.data[q]) + Math.abs(m.data[q + 1] - k.data[q + 1]) > 24) { d++; const r = Math.floor(q / 4 / m.width); line = r - end > 3 ? 1 : line + 1; most = Math.max(most, line); top = Math.min(top, r); left = Math.min(left, q / 4 % m.width); end = Math.max(end, r); }
          return { d, top, end, left, most };
        }, [a.toString('base64'), c.toString('base64')]);
        if (dir && diff.d) { fs.writeFileSync(`${dir}/first-${bad}-a.png`, a); fs.writeFileSync(`${dir}/first-${bad}-b.png`, c); }
        // 几个字的边上深浅差一点不算（「展开全部 22 项」真页面是三段字、先摆的是一段，半个像素的描边不同，肉眼看不出）：一行字不到 200 点
        say(diff.most < 200 && ms < 8000 && !p.errs.length, `${name}：${diff.d ? `差 ${diff.d} 点（第 ${diff.top}–${diff.end} 行、左 ${diff.left}，先摆的到 ${Math.round(box)}）` : '一样'}，${ms} 毫秒后换上${p.errs.length ? `，报错 ${p.errs[0]}` : ''}`);
      } catch (e) { say(false, `${name}：${String(e.message).split('\n')[0]}`); }
      await p.context().close();
    }
    if (only.test('点')) {
      const p = await open('#/today', TIMES[0], SIZES[0]);
      await p.locator('#first .app-tabbar a', { hasText: '推算' }).dispatchEvent('click');
      assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.boot-main p')).visibility), 'visible');
      await p.waitForFunction(() => location.hash === '#/tuisuan' && !document.querySelector('#first'), null, { timeout: 15000 });
      say(!p.errs.length, `${type.name()} 等的时候点「推算」，换上就过去`); await p.context().close();
      const q = await open('#/today', TIMES[0], SIZES[0], { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1996-06-15' }] }) });
      await q.locator('.leaf-sum').first().waitFor(); say(!(await q.evaluate(() => window.__first)), `${type.name()} 填过生日的不先摆`); await q.context().close();
      const r = await open('#/today', TIMES[0], SIZES[0], {}, -1);
      await r.locator('#first main').waitFor(); const again = r.locator('.boot-main p button'); await again.waitFor(); await r.waitForTimeout(200);
      say(await again.isVisible() && await r.evaluate(() => { const x = document.querySelector('.boot-main p button').getBoundingClientRect(); return document.elementFromPoint(x.x + 20, x.y + 20)?.tagName; }) === 'BUTTON', `${type.name()} 脚本下不来，「重试」点得着`); await r.context().close();
    }
    await b.close();
  }
  await cb.close();
  console.log(bad ? `${bad} 处不对` : '都一样'); process.exitCode = bad ? 1 : 0;
})();
