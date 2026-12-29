// 端到端：竖排红单长馆址（第九轮 x19-UI2：装修入伙专业版五件、馆址约 82 字曾排成两页）。
// 用虚构委托 e2e/fixtures/weituo-zhuangxiu-5.json，馆址 16～100 字逐档量：要一页、整段馆址都在纸内（不被 overflow 截掉）。
// 用法：node e2e/red-long-addr.cjs http://127.0.0.1:5180 [输出目录]；有一条不过退出码 1。开发服务器用会员模式。
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [BASE = 'http://127.0.0.1:5180', OUT = 'e2e-out'] = process.argv.slice(2);
const exp = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/weituo-zhuangxiu-5.json'), 'utf8'));
const unit = '广东省东莞市南城区某某大道某某花园某某栋某某号铺（虚构）';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const fails = [];
  for (const n of [16, 40, 60, 82, 100]) {
    const addr = unit.repeat(5).slice(0, n);
    const cs = exp.commissions.map((c) => ({ ...c, addr, finals: c.finals.map((v) => ({ ...v, addr })) }));
    const c = cs[0];
    const ver = c.finals.at(-1).version;
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((v) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('huangli.pro.v1', v); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(cs));
    const p = await ctx.newPage();
    await p.goto(`${BASE.replace(/\/$/, '')}/#/pro?c=${c.id}`, { waitUntil: 'networkidle' });
    await p.click(`#pro-client-${ver}`);
    const red = p.locator('label:has-text("竖排红单") input');
    if (!(await red.isChecked())) await red.check();
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const body = document.querySelector('.ps-red-body');
      const a = document.querySelector('.ps-red .ps-address');
      const pr = body.getBoundingClientRect(), ar = a?.getBoundingClientRect();
      return { pages: document.querySelectorAll('.ps-red').length, inside: !!ar && ar.left >= pr.left - 1 && ar.right <= pr.right + 1 && ar.top >= pr.top - 1 && ar.bottom <= pr.bottom + 1, text: a?.textContent.replace(/\u2060/g, '') ?? '' };
    });
    const ok = r.pages === 1 && r.inside && r.text.endsWith(addr.slice(-6));
    console.log(`馆址 ${n} 字：${r.pages} 页，${r.inside ? '整段在纸内' : '有截掉'} ${ok ? '✓' : '✗'}`);
    if (!ok) { fails.push(n); await p.screenshot({ path: `${OUT}/red-addr-${n}.png`, fullPage: true }); }
    await ctx.close();
  }
  await b.close();
  console.log(fails.length ? `not ok：馆址 ${fails.join('、')} 字` : 'ok');
  process.exit(fails.length ? 1 : 0);
})();
