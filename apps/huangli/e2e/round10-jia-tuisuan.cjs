// 第十轮我家组·推算：解梦、合婚、坐向三页在 iPhone 16e／17／17 Pro Max（WebKit）与 390、1280（Chromium）无横向溢出、无代码残留、无 pageerror。用法：node e2e/round10-jia-tuisuan.cjs <会员URL>
const { webkit, chromium, devices } = require('playwright');
const M = process.argv[2];
const w1 = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: '小唐', birth: '1990-08-20', nvBirth: '2001-03-15', noHouse: true };
const bama = { name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1962-08-20', nvBirth: '1964-11-03', shan: '午' };
(async () => {
  let bad = 0;
  for (const [eng, dev, nm] of [[webkit, devices['iPhone 16e'], '16e'], [webkit, devices['iPhone 17'], '17'], [webkit, devices['iPhone 17 Pro Max'], '17PM'], [chromium, { viewport: { width: 390, height: 844 } }, 'c390'], [chromium, { viewport: { width: 1280, height: 900 } }, 'c1280']]) {
    const b = await eng.launch();
    const ctx = await b.newContext({ ...dev, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    await ctx.addInitScript((j) => { if (!localStorage.getItem('huangli.jia.v2')) localStorage.setItem('huangli.jia.v2', JSON.stringify(j)); }, { cur: 0, sets: [w1, bama] });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    for (const [hash, act] of [
      ['/tuisuan/jiemeng', async () => { await p.locator('textarea').fill('梦见自己开新车撞到了墙，车没事'); await p.getByRole('button', { name: '解梦', exact: true }).click(); }],
      ['/tuisuan/hehun', async () => { await p.getByRole('button', { name: '看结果', exact: true }).click(); }],
      ['/tuisuan/zuoxiang', async () => { await p.getByRole('button', { name: '爸妈家', exact: true }).click(); await p.waitForTimeout(500); await p.getByLabel(/^要办的事/).and(p.locator('select')).selectOption({ label: '安床' }); await p.getByRole('button', { name: '看结果', exact: true }).click(); }],
    ]) {
      await p.goto(`${M}/#${hash}`); await p.waitForTimeout(3000);
      try { await act(); } catch (e) { errs.push(`动作 ${hash} ${String(e).slice(0, 80)}`); }
      await p.waitForTimeout(6000);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const t = await p.evaluate(() => document.body.innerText);
      const leak = ['$', 'undefined', 'NaN', '[object', '{', '}'].filter((x) => t.includes(x));
      if (over > 0 || leak.length) { bad++; console.log(`✗ ${nm} ${hash} 溢出 ${over} 残留 ${leak.join(' ')}`); }
    }
    if (errs.length) { bad++; console.log(`✗ ${nm} ${errs.join(' | ')}`); }
    await b.close();
  }
  console.log(bad ? `共 ${bad} 处不过` : '全部通过');
})();
