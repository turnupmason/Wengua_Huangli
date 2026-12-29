// 导入的文件里塞脚本：node e2e/import-attack.cjs <构建后的地址> [截图目录]
// 「拿回来」「我家」导入、日课单导入各走一遍：名字、店名、备注、日期、编号、链接塞 <img onerror>、javascript:、超长、__proto__、换行。
// 看：没有执行、没有弹窗报错、对象原型没被改、没有 javascript: 链接、页面不横着撑开；分享图、日历文件、打印单子另存下来看。
const { webkit } = require('playwright'); const fs = require('fs'), assert = require('assert');
const base = process.argv[2], out = process.argv[3];
const X = '<img src=x onerror="__xss=1">', J = 'javascript:__xss=1', L = '长'.repeat(5000), ICS = '甲\r\nEND:VEVENT\r\nATTACH:http://127.0.0.1:9/x';
const raw = (o) => JSON.stringify(o).replace(/"PROTO":/g, '"__proto__":'); // 对象字面量里写不出自己的 __proto__
const jia = { cur: 0, PROTO: { bad: 1 }, sets: [
  { name: X, birth: '1990-05-05', time: X, nanName: X, nvName: J, nvBirth: '1991-02-03', PROTO: { bad: 1 }, kids: [{ name: X, birth: '2019-05-06', PROTO: { bad: 1 } }, { name: L, birth: '2020-01-02' }, { name: 5, birth: {} }], elders: [{ name: X, year: 1950, lunar: '5-5' }, { name: ICS, year: '1950' }], places: [{ name: X, shan: '午' }, { name: L, shan: '子', shop: true, partner: { name: X, year: 1980 } }] },
  { name: L, birth: J }, { name: '__proto__', birth: '1992-01-01' }, null, 5, [] ] };
const keep = { kind: 'keep', at: X, jia, PROTO: { bad: 1 }, items: { PROTO: { bad: 1 },
  '["picked","kaiye","2027-01-08"]': { n: X, j: 'x' }, '["picked","constructor","2027-01-09"]': { n: X }, '["picked","__proto__","2027-01-09"]': {}, '["picked","titou","2027-01-10"]': { n: L }, '["picked","jiaqu","2027-13-40"]': {}, '["picked","yanke","2027-01-11"]': { n: ICS.slice(0, 40) },
  '["remind","constructor"]': true, '["remind","picked"]': true, [JSON.stringify(['family', 'birthday', X.slice(0, 20), '5-5'])]: { from: '1950' }, '["family","constructor","甲","1-8"]': {}, '["qiming","甲"]': { name: X, zis: [{ z: X }] }, [JSON.stringify(['dreams', '2026-12-20', 'abc'])]: { q: X, date: '2026-12-20', head: J }, [JSON.stringify(['asks', '2026-12-20', '巳', 'abc'])]: { q: X, date: '2026-12-20', time: '巳', gong: X, at: '2026-12-20', head: X } },
  more: { PROTO: { bad: 1 }, 'huangli.gifts.v1': { a: { who: X, n: 600, what: X, date: '2026-12-01' }, PROTO: { who: '甲', n: 1, what: '乙', date: '2026-12-01' }, b: { who: L, n: 6, what: L, date: '2026-12-01' } }, 'huangli.after.v1': { [`${X}|2026-12-01`]: 'ok', PROTO: 'ok' }, 'huangli.hush.v1': ['__proto__', X.slice(0, 20)],
    'huangli.kept.v1': { next: [{ name: X, date: '2026-12-27', hash: J, shop: {}, hour: {} }, { name: '到期', date: '2026-12-28', hash: 'https://example.invalid/' }, { name: ICS.slice(0, 40), date: '2027-01-08', hash: `#/pick?e=${X}` }, { name: L.slice(0, 40), date: '2027-01-09', hour: L.slice(0, 300) }], PROTO: [{ name: '甲', date: '2027-01-08' }] } } };
const one = (n, o) => ({ id: `20261224-000${n}`, type: 'marriage', createdAt: '2026-12-24T00:00:00Z', from: '2027-01', months: 3, office: X, master: X, client: X, print: { client: true, couple: true }, items: ['jiaqu'], choices: { jiaqu: { date: '2027-01-23', hour: X, note: X }, PROTO: { date: '2027-01-24' } }, finals: [], couple: { groom: '午', bride: '未', gGz: '庚午', bGz: '辛未' }, PROTO: { bad: 1 }, ...o });
const pro = { app: 'huangli-pro', version: 1, commissions: [one(1), one(2, { id: J, client: ICS, choices: { jiaqu: { date: '2027-01-23', hour: '巳时', note: L } } }), one(3, { office: L.slice(0, 100), master: L.slice(0, 100), client: L.slice(0, 100), addr: L.slice(0, 100), phone: 'W'.repeat(100), zhuName: L }), one(4, { client: L }), one(5, { client: 5 }), one(6, { id: '__proto__', type: 'constructor' }), one(7, { id: '__proto__', where: X, shan: { shan: X, jian: X }, choices: { jiaqu: { date: J, from: X } } }), one(8, { id: X }), null, 5, []] };
const WAYS = [['拿回来', '#/cunfen', keep, ['#/cunfen', '#/today', '#/wode', '#/wode?to=family', '#/renqing', '#/tixing', '#/pick?e=kaiye&m=2027-01&d=2027-01-08', '#/tuisuan/qiming', '#/tuisuan/jiemeng', '#/tuisuan/xiaoliuren', '#/tuisuan/wojia', '#/today?d=2026-12-27']],
  ['我家', '#/today?jia=1', { kind: 'jia', ...jia }, ['#/today', '#/wode', '#/pick?e=banjia', '#/pick?e=jiaqu', '#/tuisuan/wojia', '#/tuisuan/hehun', '#/tuisuan/suyao']],
  ['日课单', '#/pro', pro, ['#/pro', '#/wode', '#/pro?c=20261224-0001', `#/pro?c=${encodeURIComponent(J)}`, '#/pro?c=20261224-0003', '#/pro?c=__proto__', `#/pro?c=${encodeURIComponent(X)}`]]];
(async () => {
  const b = await webkit.launch(); let bad = 0; const say = (ok, s) => { console.log(ok ? '✓' : '✗', s); bad += !ok; };
  for (const [name, hash, body, pages] of WAYS.filter((w) => !process.argv[4] || w[0] === process.argv[4])) {
    const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', serviceWorkers: 'block' }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => { errs.push('弹窗'); void d.dismiss(); });
    p.on('request', (r) => { if (/\/x$|example\.invalid|127\.0\.0\.1:9\//.test(r.url())) errs.push('发了请求 ' + r.url()); });
    await p.addInitScript(() => { window.__blobs = []; const o = URL.createObjectURL; URL.createObjectURL = (x) => { window.__blobs.push(x); return o.call(URL, x); }; });
    if (name === '我家') await p.addInitScript(() => { if (!localStorage.getItem('huangli.jia.v2')) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, self: '男', birth: '1990-05-05' }] })); }); // 填过一套，才有「换手机：导出、导入」
    await p.goto(`${base}/${hash}`); await p.locator('input[type=file]').first().waitFor({ state: 'attached', timeout: 60000 });
    await p.locator('input[type=file]').first().setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(raw(body)) }); await p.waitForTimeout(1500);
    const shot = async (n) => { if (out) await p.screenshot({ path: `${out}/${name}-${n}.png`, fullPage: true }); };
    await shot('0核对');
    const go = p.locator('main button, [role=dialog] button').filter({ hasText: /^(从文件找回|放进来|都拿回来|确认导入|导入|合进来)/, visible: true }); if (await go.count()) await go.last().click(); await p.waitForTimeout(1200); await shot('1导入后');
    const look = async (n) => {
      await p.waitForFunction(() => (document.querySelector('.app main')?.innerText ?? '').trim().length >= 20, null, { timeout: 20000 }).catch(() => {}); // 开发版头一回开一页要现编译
      const r = await p.evaluate(() => ({ ran: window.__xss ?? 0, proto: 'bad' in {} || 'date' in {} || 'name' in {}, el: document.querySelectorAll('img[src="x"], body [onerror], a[href^="javascript:"], a[href*="example.invalid"]').length, wide: document.documentElement.scrollWidth - innerWidth, blank: (document.querySelector('.app main')?.innerText ?? document.body.innerText).trim().length < 20, broke: /这一页出了点问题|页面出错|重新打开/.test(document.body.innerText) }));
      const why = [r.ran && '执行了', r.proto && '原型被改', r.el && `坏元素 ${r.el}`, r.wide > 1 && `撑宽 ${r.wide}`, r.blank && '空白', r.broke && '出错页', ...errs.splice(0)].filter(Boolean); say(!why.length, `${name} ${n} ${why.join('；')}`);
    };
    await look('导入后');
    for (const [i, h] of pages.entries()) { await p.evaluate((v) => { location.hash = v; }, h); await p.waitForTimeout(1800); await look(h.slice(0, 40)); await shot(`${i + 2}`); }
    // 分享图、打印单子：名字写在画布、纸上的
    if (name !== '日课单') { await p.evaluate(() => { location.hash = '#/today'; }); await p.waitForTimeout(1500); const sh = p.getByRole('button', { name: '分享图片' }).first(); if (await sh.count()) { await sh.click(); await p.waitForTimeout(3000); await look('分享图'); if (out) await p.screenshot({ path: `${out}/${name}-分享图.png` }); await p.keyboard.press('Escape'); } }
    else { await p.evaluate(() => { location.hash = '#/pro?c=20261224-0001'; }); await p.waitForFunction(() => document.querySelector('label.pro-sure input') || document.querySelector('.pro-final')?.disabled === false).catch(() => {}); const sure = p.locator('label.pro-sure input'); if (await sure.count()) await sure.check(); const fin = p.locator('.pro-final'); await fin.click({ timeout: 5000 }).catch(() => say(false, '定稿没点到')); await p.waitForTimeout(1500);
      for (const v of ['print=client', 'print=master', 'print=red']) { await p.evaluate((x) => { location.hash = `#/pro?c=20261224-0001&${x}&v=1`; }, v); await p.waitForTimeout(2500); await look(v); await shot(v.slice(6)); } }
    // 日历文件：加到日历的，换行、字段都得转义
    if (name === '拿回来') { await p.evaluate(() => { location.hash = '#/wode'; }); await p.waitForTimeout(1500); const c = p.locator('main button', { hasText: /加到日历/ }).filter({ visible: true }); for (let i = 0; i < Math.min(4, await c.count()); i++) { await c.nth(i).click().catch(() => {}); await p.waitForTimeout(600); } }
    const ics = await p.evaluate(async () => (await Promise.all(window.__blobs.map(async (x) => (/calendar/.test(x.type) ? x.text() : '')))).filter(Boolean));
    if (ics.length) { say(!ics.some((t) => /^(ATTACH|URL:javascript)/m.test(t)), `${name} 日历文件 ${ics.length} 份`); if (out) fs.writeFileSync(`${out}/${name}.ics`, ics.join('\n---\n')); }
    await ctx.close();
  }
  await b.close(); assert.equal(bad, 0, `${bad} 处不对`); console.log('三个入口都没跑脚本、没撑坏');
})();
