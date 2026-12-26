/** 提醒（#/tixing）：网页订日历、App 里开了提醒以后、关了以后、系统里没允许通知。 */
const { SEED } = require('../screens.cjs'); const { HEAVY } = require('./wode.cjs');
const must = (ok, why) => { if (!ok) throw new Error(why); };
/** 装成在 App 里：有原生桥，通知用浏览器那一套（权限 perm）；排着的通知读得出来。 */
const NATIVE = (perm) => { window.CapacitorCustomPlatform = { name: 'ios' }; window.Capacitor = { isNativePlatform: () => true }; window.Notification = class { static get permission() { return localStorage.getItem('__perm') || perm; } static requestPermission() { localStorage.setItem('__perm', 'granted'); return Promise.resolve('granted'); } }; };
const app = async (page, settle, perm = 'default') => { await page.addInitScript(NATIVE, perm); await page.reload(); await settle(page); };
/** 手机里还排着的，按响的先后；不是开发服务器、读不到的给 null。 */
const pending = (page) => page.evaluate(async () => { try { const m = await import('/node_modules/.vite/deps/@capacitor_local-notifications.js'); return (await m.LocalNotifications.getPending()).notifications.sort((a, b) => new Date(a.schedule.at) - new Date(b.schedule.at)).map((n) => `${n.title}。${n.body}`); } catch { return null; } });
/** 「下一条会是这样」就是真排着的头一条（D-0047），一个字不差。 */
const sameAsFirst = async (page) => { const p = await pending(page), peek = (await page.locator('.remind-peek').innerText()).replace(/\s/g, ''); must(/^下一条会是这样/.test(peek), '没写「下一条会是这样」：' + peek); if (p) must(peek === '下一条会是这样' + p[0].replace(/\s/g, ''), `「下一条会是这样」不是真排着的头一条：\n  页面：${peek}\n  手机：${p[0]}`); return p; };
const all = async (page, settle, want) => { for (let i = (await page.getByRole('switch').count()) - 1; i >= 0; i--) { const w = page.getByRole('switch').nth(want ? (await page.getByRole('switch').count()) - 1 - i : i); if ((await w.count()) && (await w.isChecked()) !== want) { await w.click(); await settle(page); } } };
module.exports = [
  { name: '结果-提醒-网页订了初一十五和财神', hash: '#/tixing', ls: HEAVY, run: async (page, { settle }) => {
    await page.getByText(/^我拜的神/).first().click(); await page.getByRole('button', { name: '财神', exact: true }).click(); await settle(page);
    await page.getByText('别的日历：复制地址').click(); await settle(page);
    const u = new URL(await page.getByLabel('订阅地址').inputValue());
    must([...u.searchParams.keys()].every((k) => ['k', 'g', 'zao', 'tzn', 'lang'].includes(k)), '订阅地址里多了别的：' + u.search);
    must(u.searchParams.get('g') === '财神' && !/妈妈|爷爷|1990|1992|birth/.test(decodeURIComponent(u.search)), '订阅地址带了家里人的资料');
    must(/2月10日（周三）[^\n]*正月初五/.test(await page.locator('.remind-lines').innerText()), '财神哪天没列出来');
    await page.getByRole('button', { name: '复制', exact: true }).click(); await settle(page);
  } },
  { name: '结果-提醒-网页一样都没勾', hash: '#/tixing', ls: SEED.TWO, run: async (page, { settle }) => {
    while (await page.locator('.remind-feeds input:checked').count()) await page.locator('.remind-feeds input:checked').first().click();
    await settle(page); must(/先勾一样/.test(await page.locator('main').innerText()), '没勾的时候没说先勾一样');
  } },
  { name: '结果-提醒-App里只开每天一句', hash: '#/tixing', ls: { ...SEED.ME, 'huangli.remind.v1': { gods: ['财神'] } }, run: async (page, { settle }) => {
    await app(page, settle); must(/开了以后是这样/.test(await page.locator('.remind-peek').innerText()), '还没开就写「下一条」');
    await page.getByRole('switch', { name: /每天说一句/ }).click(); await settle(page);
    const p = await sameAsFirst(page);
    if (p) must(p.some((x) => /^周.，农历/.test(x) && /财神在/.test(x)), '拜财神的，每天那条没带财神方位');
  } },
  { name: '结果-提醒-App里全开了', hash: '#/tixing', ls: { ...HEAVY, 'huangli.remind.v1': { gods: ['财神'] } }, run: async (page, { settle }) => {
    await app(page, settle); await all(page, settle, true);
    const p = await sameAsFirst(page);
    if (p) { must(p.some((x) => /财神在/.test(x)), '拜财神的，每天那条没带财神方位'); must(p.length > 0 && p.length <= 60, `排着 ${p.length} 条`); must(!p.some((x) => /签到|积分|运势|幸运色/.test(x)), '提醒里有不该有的话'); }
  } },
  { name: '结果-提醒-App里开了又全关', hash: '#/tixing', ls: SEED.FULL, run: async (page, { settle }) => {
    await app(page, settle); await all(page, settle, true); const on = await pending(page); await all(page, settle, false); await settle(page);
    const off = await pending(page); if (on) must(on.length > 0 && off.length === 0, `开着排了 ${on.length} 条，全关以后还排着 ${off.length} 条`);
    must(!/下一条/.test(await page.locator('main').innerText()), '全关了还写着「下一条」');
  } },
  { name: '结果-提醒-App里系统没允许通知', hash: '#/tixing', ls: SEED.FULL, run: async (page, { settle }) => {
    await app(page, settle, 'denied'); await page.getByRole('switch').first().click(); await settle(page);
    must(/手机没允许通知/.test(await page.locator('[role=alert]').first().innerText()), '没说手机没允许通知');
  } },
];
