// 删死样式前后每个元素样子一不一样：
//   python scripts/dead-css.py <构建目录>/assets --write <删好的.css>
//   node e2e/css-same.cjs <构建后的地址> <删好的.css> [只看哪几页的正则]
// 同一页就地把入口样式换成删好的那份，逐个元素（带前后伪元素）比全部算出来的样式，再比一张整屏图；4 种宽 × 浅深色。
const { chromium } = require('playwright'); const fs = require('fs'), assert = require('assert');
const base = process.argv[2].replace(/\/$/, ''), css = fs.readFileSync(process.argv[3], 'utf8'), only = new RegExp(process.argv[4] || '');
const jia = { cur: 0, sets: [{ name: '甲', birth: '1990-05-05', nvBirth: '1991-06-06', shan: '子', kids: [{ name: '小乙', birth: '2020-03-03' }] }] };
const PAGES = ['#/today', '#/today?d=2026-02-17', '#/pick', '#/pick?e=banjia', '#/pick?e=jiaqu&m=2027-01&d=2027-01-08', '#/pick?e=lifa', '#/pro', '#/dianji', '#/tuisuan', '#/tuisuan/qiming', '#/tuisuan/hehun', '#/tuisuan/riqi?d=2026-12-27', '#/tuisuan/wojia', '#/wode', '#/tixing', '#/renqing', '#/cunfen'].filter((h) => only.test(h));
const snap = () => {
  const out = [], all = [...document.querySelectorAll('body, body *')].filter((e) => !/^(SCRIPT|STYLE|LINK)$/.test(e.tagName));
  for (const el of all) for (const ps of [null, '::before', '::after']) { const s = getComputedStyle(el, ps); if (ps && s.content === 'none') { out.push(''); continue; } let t = ''; for (const p of s) t += `${p}:${s.getPropertyValue(p)};`; out.push(t); }
  return { out, who: all.flatMap((e) => ['', '::before', '::after'].map((p) => `${e.tagName.toLowerCase()}.${String(e.getAttribute('class') ?? '').replace(/ /g, '.')}${p}`)) };
};
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  for (const [w, h, scheme] of [[402, 874, 'light'], [402, 874, 'dark'], [320, 640, 'light'], [768, 1024, 'light'], [1280, 900, 'light'], [1280, 900, 'dark']]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', serviceWorkers: 'block' });
    await c.addInitScript((j) => { localStorage.setItem('huangli.jia.v2', j); }, JSON.stringify(jia));
    for (const hash of PAGES) {
      const p = await c.newPage(); await p.goto(`${base}/${hash}`); await p.waitForTimeout(2500);
      await p.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}' });
      const a = await p.evaluate(snap), pa = await p.screenshot();
      await p.evaluate((t) => { const l = [...document.querySelectorAll('link[rel=stylesheet]')].find((x) => /\/index-/.test(x.href)); const s = document.createElement('style'); s.textContent = t.replace(/url\((?!data:|["']?(?:data|http|\/))(["']?)/g, (m, q) => `url(${q}${new URL('.', l.href)}`); l.after(s); l.disabled = true; window.__swap = (on) => { s.disabled = !on; l.disabled = on; }; }, css);
      await p.waitForTimeout(300);
      let z = await p.evaluate(snap), pz = await p.screenshot(), b0 = a, pb = pa; n++;
      // 不一样的先换回原来的再比一遍：数据晚到、字体晚到自己变的不算
      const cmp = () => (b0.out.length !== z.out.length ? [`元素 ${b0.out.length} → ${z.out.length}`] : b0.out.map((x, i) => (x === z.out[i] ? '' : `${b0.who[i]} ${x.split(';').filter((y) => !z.out[i]?.includes(y + ';')).slice(0, 2).join(' ')}`)).filter(Boolean));
      for (let k = 0; k < 3 && (cmp().length || !pb.equals(pz)); k++) {
        await p.waitForTimeout(1500); await p.evaluate(() => window.__swap(false)); await p.waitForTimeout(200); b0 = await p.evaluate(snap); pb = await p.screenshot();
        await p.evaluate(() => window.__swap(true)); await p.waitForTimeout(200); z = await p.evaluate(snap); pz = await p.screenshot();
      }
      const diff = cmp(), no = diff.length || !pb.equals(pz); bad += !!no;
      if (no) console.log('✗', w, scheme, hash, `${diff.length} 处不同`, diff.slice(0, 3).join('｜'), pb.equals(pz) ? '图一样' : '图不同');
      await p.close();
    }
    console.log(`${w} ${scheme} 看完`); await c.close();
  }
  await b.close(); assert.equal(bad, 0); console.log(`${n} 屏删前删后一样`);
})();
