/** 点了「就定这天」以后 6 秒里，页面自己动没动：每 100 毫秒量一次屏中间那块离屏顶多高，挪过 4 就算不对。node e2e/after-set.cjs http://127.0.0.1:5180（会员） */
const { webkit } = require('playwright');
const BASE = (process.argv[2] || 'http://127.0.0.1:5180').replace(/\/$/, '');
const CASES = ['#/pick?e=titou&m=2026-12&d=2026-12-27', '#/pick?e=banjia&m=2027-03&d=2027-03-06', '#/pick?e=chuxing&m=2027-01&d=2027-01-14', '#/pick?e=qiuyi&n=近视手术&m=2026-12&d=2026-12-24', '#/pick?e=jiaqu&m=2027-09&d=2027-09-11'];
(async () => {
  const b = await webkit.launch(); let bad = 0;
  for (const w of [402, 320]) for (const hash of CASES) {
    const c = await b.newContext({ viewport: { width: w, height: 675 }, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
    await c.addInitScript(() => { localStorage.setItem('huangli.lingzheng', 'false'); localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ engaged: true, birth: '1995-06-18', nvBirth: '1997-11-02', name: '我家', self: '男' }] })); });
    await c.clock.install({ time: new Date('2026-12-24T10:00:00+08:00') });
    const p = await c.newPage();
    try {
      await p.goto(`${BASE}/${hash}`, { waitUntil: 'load' });
      const btn = p.getByRole('button', { name: /^就定这天/ }).first();
      await btn.waitFor({ timeout: 40000 }); await p.waitForTimeout(1500);
      await btn.click();
      await p.waitForTimeout(700); // 点完该停到的地方停好，从这时起不许再动
      const r = await p.evaluate(async () => {
        const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2), y0 = scrollY, t0 = e.getBoundingClientRect().top; let far = 0, when = 0;
        for (let i = 0; i < 60; i++) { await new Promise((s) => setTimeout(s, 100)); const d = e.isConnected ? Math.abs(e.getBoundingClientRect().top - t0) : Math.abs(scrollY - y0); if (d > far) { far = d; when = i * 100; } }
        return { far: Math.round(far), when, y0: Math.round(y0), y1: Math.round(scrollY), text: e.textContent.slice(0, 16) };
      });
      const ok = r.far <= 4; if (!ok) bad++;
      console.log(ok ? '好' : '不对', w, hash, JSON.stringify(r));
    } catch (e) { bad++; console.log('不对', w, hash, String(e).slice(0, 160)); }
    await c.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
