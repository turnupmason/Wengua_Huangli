// 本地免费 API：同一天从普通月历和指定日期进入，正文、链接、繁简体必须一致。
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.argv[2]);
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('仅供本地测试');

async function copy(b, locale, direct, dates, jia) {
  const p = await b.newPage({ locale, timezoneId: 'Asia/Tokyo', serviceWorkers: 'block',
    viewport: { width: 360, height: 780 }, reducedMotion: 'reduce' });
  const errors = [], details = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('request', r => { if (/\/DayDetail-[\w-]+\.js/.test(r.url())) details.push(r.url()); });
  // 第九轮 S5、修4：填了「我家」的，复制的宜忌两边都按我家调过
  if (jia) await p.addInitScript(j => localStorage.setItem('huangli.jia.v1', j), JSON.stringify(jia));
  await p.addInitScript(() => {
    window.copies = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => window.copies.push(text),
      write: async items => {
        for (const item of items) window.copies.push(await (await item.getType('text/plain')).text());
      },
    } });
  });
  // 让日签先到，按我家合看的等级晚到。不能在这个窗口复制一份贴着家庭标签的通用宜忌。
  let resume;
  if (jia) {
    const gate = new Promise(resolve => { resume = resolve; });
    await p.route('**/api/almanac/often', async route => {
      await gate;
      await route.continue();
    });
  }
  // 普通月历的复制在依据卡内；指定日期使用独立分享卡。两种入口都检查禁用状态与实际复制内容。
  const share = p.locator('.alm-side :is(.alm-basis, .alm-share-card)');
  const copyButtons = share.locator('.today-share button:enabled');
  const month = dates[0].slice(0, 7);
  await p.goto(base.href + '#/pick?m=' + month + (direct ? '&d=' + dates[0] : ''));
  for (const [i, date] of dates.entries()) {
    const cell = p.locator('.alm-cell[data-date="' + date + '"]');
    await cell.waitFor();
    if (await cell.getAttribute('aria-pressed') !== 'true') await cell.press('Enter');
    await p.locator('.alm-cell[data-date="' + date + '"][aria-pressed=true]').waitFor();
    if (jia && i === 0) {
      await share.locator('[role=status]').filter({ hasText: '正在核对我家的宜忌' }).waitFor();
      assert.equal(await copyButtons.count(), 0);
      resume();
    }
    await copyButtons.last().press('Enter');
    await p.waitForFunction(n => window.copies.length > n, i);
    assert((await p.evaluate(n => window.copies[n], i)).includes('/s/all/' + date)); // 第十一轮起分享用带标题的短地址
  }
  assert.equal(details.length, Number(direct));
  assert.deepEqual(errors, []);
  const copies = await p.evaluate(() => window.copies);
  await p.close();
  return copies;
}
(async () => {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const [locale, jia] of [['zh-CN'], ['zh-HK'], ['zh-CN', { birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' }]]) {
        const dates = ['2027-01-15', '2027-01-31', '2027-01-01', '2027-01-15'];
        const plain = await copy(b, locale, false, dates, jia);
        assert.deepEqual(plain, await copy(b, locale, true, dates, jia));
        if (jia) assert(plain.every(t => t.includes('按我家调过')));
        console.log(engine.name(), locale, jia ? '我家' : '', dates.length, '次切日，普通月历与指定日期复制逐字一致');
      }
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
