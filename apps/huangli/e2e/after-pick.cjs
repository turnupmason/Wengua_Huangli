/**
 * 「定好以后」那张卡里能量的几样（第 33 批第 10 组）：句子里带按钮的行距、清单方框对中线、点一下自己挪没挪、宽屏分栏。
 * node e2e/after-pick.cjs http://127.0.0.1:5180   开发服务器要用 HUANGLI_DEV_ENTITLEMENT=member 起。资料全是虚构的。
 */
const { webkit } = require('playwright');
const BASE = (process.argv[2] || 'http://127.0.0.1:5180').replace(/\/$/, '');
const info = { a: '2026-12-23' }, seed = {
  'huangli.jia.v2': { cur: 0, sets: [{ engaged: true, birth: '1995-06-18', nvBirth: '1997-11-02', name: '我家', self: '男' }] },
  'huangli.picked.v1': { jiaqu: ['2027-05-15'], banjia: ['2027-03-06'] },
  'huangli.picked.info.v1': { 'jiaqu|2027-05-15': { ...info, t: '次吉', s: 'x', o: '2027-05-24', w: 1 }, 'banjia|2027-03-06': info },
};
const WED = '#/pick?e=jiaqu&m=2027-05&d=2027-05-15&lz=0', MOVE = '#/pick?e=banjia&m=2027-03&d=2027-03-06';
const bad = [], check = (ok, say) => { console.log(ok ? '好' : '不对', say); if (!ok) bad.push(say); };

(async () => {
  const b = await webkit.launch();
  const open = async (hash, { w = 402, h = 675, fs = '' } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, timezoneId: 'Asia/Shanghai', locale: 'zh-CN' });
    await c.clock.install({ time: new Date('2026-12-24T10:00:00+08:00') });
    await c.addInitScript((s) => { for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, { ...seed, ...(fs ? { 'huangli.fs': fs } : {}) });
    const p = await c.newPage();
    await p.goto(`${BASE}/${hash}`, { waitUntil: 'load' });
    await p.locator('.next-prep label').first().waitFor({ timeout: 30000 });
    await p.waitForTimeout(1200);
    return p;
  };

  // 10：「删好了」那行带着按钮，不把行距撑开
  for (const fs of ['', '超大']) {
    const p = await open(WED, { fs });
    const gaps = await p.evaluate(() => { const e = [...document.querySelectorAll('.next-thing p')].find((x) => /手机日历里还有原来/.test(x.textContent)); if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const ys = [...new Set([...r.getClientRects()].filter((x) => x.height > 8).map((x) => Math.round((x.top + x.bottom) / 2)))].sort((a, b) => a - b).filter((y, i, a) => !i || y - a[i - 1] > 6); return [ys.slice(1).map((y, i) => y - ys[i]), parseFloat(getComputedStyle(e).lineHeight)]; });
    check(gaps && gaps[0].length > 0 && gaps[0].every((g) => Math.abs(g - gaps[1]) <= 2), `10 带按钮的那段行距（${fs || '标准'}）${JSON.stringify(gaps)}`);
    await p.context().close();
  }

  // 21：方框中线对着头一行字，四种字号差不过 1 像素
  for (const fs of ['', '大', '特大', '超大']) {
    const p = await open(MOVE, { fs });
    const off = await p.evaluate(() => [...document.querySelectorAll('.next-prep label')].map((l) => { const i = l.querySelector('input').getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(l.querySelector('span')); const t = r.getClientRects()[0]; return Math.round(((i.top + i.bottom) / 2 - (t.top + t.bottom) / 2) * 10) / 10; }));
    check(off.length > 3 && off.every((x) => Math.abs(x) <= 1), `21 方框对中线（${fs || '标准'}）最多差 ${Math.max(...off.map(Math.abs))}`);
    await p.context().close();
  }

  // 33：勾一下、开一下折叠，点的那颗自己不挪
  for (const [name, hash] of [['婚礼', WED], ['搬家', MOVE]]) {
    const p = await open(hash), box = p.locator('.pick-fixed input[type=checkbox], .pick-fixed summary'), moved = [];
    for (let i = 0; i < await box.count(); i++) {
      const r = await box.nth(i).evaluate(async (e) => { if (!e.getClientRects().length) return null; e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((f) => setTimeout(f, 120)); const a = e.getBoundingClientRect().top, t = (e.closest('label') ?? e).textContent.trim().slice(0, 14); e.click(); await new Promise((f) => setTimeout(f, 450)); return e.isConnected ? [t, Math.round(e.getBoundingClientRect().top - a)] : [t, 0]; }).catch(() => null);
      if (r && Math.abs(r[1]) >= 2) moved.push(r);
    }
    check(!moved.length, `33 ${name}卡：${await box.count()} 颗点一遍，挪了的 ${JSON.stringify(moved)}`);
    await p.context().close();
  }

  // 34：宽屏清单放得下才分两栏（一栏不到十六个字的排一栏，next.css）、每段不拆开；手机一栏；电脑上超大字也不撑出卡片
  for (const [w, h, fs = ''] of [[402, 675], [1024, 768], [1280, 800], [1440, 900], [1280, 800, '超大']]) {
    const p = await open(MOVE, { w, h, fs });
    const r = await p.evaluate(() => { const ls = [...document.querySelectorAll('.next-prep label')].map((l) => l.getBoundingClientRect()), box = document.querySelector('.next-prep').getBoundingClientRect(); return { cols: new Set(ls.map((x) => Math.round(x.left))).size, used: (Math.max(...ls.map((x) => x.right)) - box.left) / box.width, out: [...document.querySelectorAll('.pick-fixed .next-thing :is(p, div, ul, li, label, button)')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > document.querySelector('.pick-fixed').getBoundingClientRect().right - 10).map((e) => e.className + e.textContent.slice(0, 10)).slice(0, 3), over: document.documentElement.scrollWidth - innerWidth }; });
    check((w < 900 || fs ? r.cols === 1 : r.cols <= 2 && r.used > 0.6) && r.over <= 0 && !r.out.length, `34 ${w} 宽${fs}：${r.cols} 栏，用到 ${Math.round(r.used * 100)}% ${r.out}`);
    await p.context().close();
  }
  await b.close();
  console.log(bad.length ? `不过 ${bad.length} 处` : '全过');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
