/**
 * App 才有的弹层和原生那几样，逐个点到再看（2026-12-24；e2e/app-walk.cjs 只走各页打开时的样子）：
 * 设置菜单、账号弹层（没登录、登录后免费、登录后会员）、开通卡各种回法（查到价、查不到、点了取消、失败、恢复购买）、
 * Apple 登录取消与失败、提醒的三种权限、断网、三样的老地址、搜三样、横屏。虚构账号，不连真服务、不走真付款。
 * node e2e/app-flows.cjs http://127.0.0.1:6443 <输出目录> [名字含]   环境变量 W H FS DARK 同 app-walk。有不对的退出码 1。
 */
process.env.APP = '1';
const { webkit } = require('playwright'); const fs = require('fs');
const { open, SIGNED } = require('./screens.cjs'); const { look, chrome, ARGS } = require('./app-walk.cjs');
const [,, BASE, OUT = '.', only = ''] = process.argv; if (!BASE) throw new Error('用法：node e2e/app-flows.cjs <网址> <输出目录> [名字含]');
const W = +(process.env.W || 402), H = +(process.env.H || 874);
const J = (o = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
// 页面的钟走得比真的快三倍：机器忙时页面会先等过头、写「没取到」，按钮就一直不来（「看一周-问了不给」点不到就是这样）。看到「重试」点一次再等。
const settle = async (page, again = 2) => { for (let i = 0, last = -1, same = 0; i < 240 && same < 3; i++) { await page.clock.runFor(400); await page.waitForTimeout(120); const l = await page.evaluate(() => document.body.innerText.length + (document.querySelector('[aria-busy=true]') || /正在.{1,14}…/.test(document.body.innerText) ? Math.random() * 1e6 : 0)); same = l === last ? same + 1 : 0; last = l; } const retry = page.locator('.alm-state.is-error button', { hasText: '重试' }).first(); if (again && await retry.isVisible().catch(() => false)) { await retry.click(); await settle(page, again - 1); } };
const tap = (text) => async (page) => { await page.getByRole('button', { name: text }).first().click(); };
const ME = { 'huangli.jia.v1': { name: '我', single: true, sex: '男', birth: '1998-05-16' } };
const sheet = '.acct-body, .acct-sheet, [role=dialog]';
/** must：这一屏一定要有的话；not：一定不能有的。in：只看这一块里的字（默认整页）。 */
const FLOWS = [
  { name: '首次启动-脚本还没到', hash: '', boot: true, must: [/问卦•黄历/], not: [/登录|官网/] },
  { name: '设置菜单', hash: '#/today', run: tap(/^设置/), in: '.app-fs-menu', must: [/深浅色/, /提醒与小组件/, /字号/, /繁體/], not: [/日历提醒/] },
  { name: '账号-没登录', hash: '#/account', free: true, in: sheet, must: [/通过 Google 登录/, /登录问卦/, /通过 Apple 登录/, /邮箱/], not: [/约合|银行卡|Stripe|网页/] },
  { name: '开通-没登录', hash: '#/today?join=1', free: true, in: sheet, must: [/开通会员/, /恢复购买/, /已有账号，登录/, /不登录也能开通/, /隐私政策/, /先免费试 7 天，第 8 天起按/, /至少提前 24 小时取消，不收钱/, /比按月付省/, /苹果账户/, /不想续，提前至少 24 小时到 iPhone「设置」里苹果账户的「订阅」取消，就不收钱/, /使用条款/], not: [/Google|约合|银行或卡组织|Stripe|网页版|微信支付|期间取消不收钱|在那之前取消不收钱|登录问卦/] },
  { name: '开通-没登录-去登录', hash: '#/today?join=1', free: true, run: tap(/^已有账号，登录$/), in: sheet, must: [/登录问卦/, /会员跟着账号走/, /通过 Apple 登录/], not: [/比按月付省|先登录，再确认付款/] },
  { name: '开通-从登录单', hash: '#/account', free: true, run: tap(/^不登录，开通会员或恢复购买$/), in: sheet, must: [/我的账号/, /免费版/, /恢复购买/, /\$29\.99 \/ 年/, /已有账号，登录/], not: [/没登录|退出登录|删除账号|网页/] },
  // 不登录直接付款（审核指南 5.1.1(v)）；假的开发服务器一直说免费，所以停在「正在同步」，不催再付一回
  { name: '开通-没登录-付款', hash: '#/today?join=1', free: true, native: { buy: 'ok' }, run: tap(/^免费试 7 天$/), in: sheet, must: [/已收到订阅记录，正在同步会员状态/], not: [/登录问卦|免费试 7 天|undefined/] },
  { name: '开通-没登录-点了取消', hash: '#/today?join=1', free: true, native: { buy: 'cancel' }, run: tap(/^免费试 7 天$/), in: sheet, must: [/免费试 7 天/, /\$29\.99 \/ 年/], not: [/登录问卦|失败|未完成|没成|出错/] },
  { name: '开通-登录后-免费', hash: '#/today?join=1', signed: true, free: true, in: sheet, must: [/开通会员/, /\$29\.99 \/ 年/, /免费试 7 天/], not: [/登录问卦/] },
  { name: '开通-登录后-试用过了', hash: '#/today?join=1', signed: true, free: true, native: { trial: false }, in: sheet, must: [/开通会员/, /开通当天按 \$29\.99 \/ 年 扣款/], not: [/登录问卦|免费试 7 天/] },
  { name: '开通-登录后-已是会员', hash: '#/today?join=1', signed: true, native: { member: true }, must: [/看周六/], not: [/登录问卦|开通会员|比按月付省/] }, // 已是会员的不用再开通，自己收起来
  { name: '锁卡-试用那一句', hash: '#/pick?e=qiyue&d=2026-12-29', free: true, ls: ME, run: async (page) => { await page.locator('.pick-benefits > summary').click(); }, in: '.alm-lock', must: [/至少提前 24 小时取消，不收钱/], not: [/在那之前取消不收钱|约合/] },
  { name: 'Apple 登录-点了取消', hash: '#/account', free: true, native: { apple: 'cancel' }, run: tap(/通过 Apple 登录/), in: sheet, must: [/通过 Apple 登录/], not: [/未完成|请重试|失败/] },
  { name: 'Apple 登录-没成', hash: '#/account', free: true, native: { apple: 'fail' }, run: tap(/通过 Apple 登录/), in: sheet, must: [/登录未完成，请重试。/] },
  { name: '账号-免费-查到价', hash: '#/account', signed: true, free: true, in: sheet, must: [/免费版/, /\$29\.99 \/ 年/, /\$5\.99 \/ 月/, /免费试 7 天/, /恢复购买/, /使用条款/, /隐私政策/, /App Store 处理/, /删除账号/], not: [/约合|银行卡|Stripe|网页|官网已选|开发测试/] },
  { name: '账号-免费-试用过了', hash: '#/account', signed: true, free: true, native: { trial: false }, in: sheet, must: [/开通当天按 \$29\.99 \/ 年 扣款，随时可取消/, /\$5\.99 \/ 月/], not: [/免费试 7 天|先免费试/] },
  { name: '账号-免费-查不到价', hash: '#/account', signed: true, free: true, native: { offers: 'none' }, in: sheet, must: [/价钱没取到/, /重新查价/, /可在 iPhone「设置」里苹果账户的「订阅」里取消/], not: [/免费试 7 天/, /订阅管理页/] },
  { name: '账号-免费-没连上商店', hash: '#/account', signed: true, free: true, native: { offers: 'fail' }, in: sheet, must: [/重新查价/] },
  { name: '开通-点了取消', hash: '#/account', signed: true, free: true, native: { buy: 'cancel' }, run: tap(/^免费试 7 天$/), in: sheet, must: [/年度会员/], not: [/失败|未完成|没成|出错/] },
  { name: '开通-没成', hash: '#/account', signed: true, free: true, native: { buy: 'fail' }, run: tap(/^免费试 7 天$/), in: sheet, must: [/[\u4e00-\u9fa5]/], not: [/purchase|undefined|Error/] },
  { name: '恢复购买-没有记录', hash: '#/account', signed: true, free: true, run: tap(/恢复购买/), in: sheet, must: [/没有|未找到|没查到/], not: [/undefined|Error/] },
  { name: '账号-会员', hash: '#/account', signed: true, native: { member: true }, run: async (page) => { await page.getByText('取消续费、退款和收据').click(); }, in: sheet, must: [/会员/, /退出登录/, /删除账号/, /App Store 购买请在 iPhone「设置」里苹果账户的「订阅」里取消续费/], not: [/网页购买|Stripe|银行卡/, /退款由 Apple 处理/ /* 上一句说过退款找 Apple 了 */] },
  { name: '存一份-登录后', hash: '#/cunfen', signed: true, ls: ME, must: [/存成一个文件/], not: [/问过的事|我的梦|换浏览器/] },
  { name: '提醒-还没问过', hash: '#/tixing', ls: { ...ME, 'huangli.remind.v1': { moon: true } }, native: { notify: 'prompt' }, must: [/还没允许通知，开了也收不到/, /去允许/] },
  { name: '提醒-不允许', hash: '#/tixing', ls: { ...ME, 'huangli.remind.v1': { moon: true } }, native: { notify: 'denied' }, must: [/手机没允许通知/, /打开手机设置/] },
  { name: '提醒-允许了', hash: '#/tixing', ls: { ...ME, 'huangli.remind.v1': { moon: true } }, native: { notify: 'granted' }, must: [/放到桌面和锁屏/], not: [/没允许通知|还没问过/] },
  { name: '提醒-问了不给', hash: '#/tixing', ls: ME, native: { notify: 'prompt', ask: 'denied' }, run: async (page) => { await page.getByRole('switch').first().click(); }, must: [/手机没允许通知/] },
  // D-0047 交主线 B3：别处开提醒、加日历被拒，话后面也有「打开手机设置」
  { name: '头一天-问了不给', hash: '#/today', ls: ME, native: { notify: 'prompt', ask: 'denied' }, run: async (page) => { await page.locator('.fm-remind.is-ask .is-main').click(); }, in: '.fm-remind', must: [/手机没允许通知/, /打开手机设置/] },
  { name: '看一周-问了不给', hash: '#/zhou', ls: ME, native: { notify: 'prompt', ask: 'denied' }, run: tap(/每周日晚上提醒我看下周/), must: [/手机没允许通知/, /打开手机设置/] },
  { name: '理发-问了不给', hash: '#/pick?e=titou&m=2026-12&d=2026-12-27', ls: { ...ME, 'huangli.picked.v1': { titou: ['2026-12-27'] }, 'huangli.remind.v1': { picked: true } }, native: { notify: 'prompt', ask: 'denied' }, run: async (page) => { await page.getByRole('group', { name: '下回理发提醒' }).getByRole('button', { name: '好' }).click(); }, must: [/手机没允许通知/, /打开手机设置/] },
  { name: '神诞-问了不给', hash: '#/tuisuan/shendan', native: { notify: 'prompt', ask: 'denied' }, run: async (page) => { await page.getByRole('button', { name: '查一查' }).click(); await settle(page); await page.getByRole('button', { name: '初一、十五前一晚提醒我' }).first().click(); }, must: [/手机没允许通知/, /打开手机设置/] },
  { name: '我的-日历不给', hash: '#/wode', ls: { ...ME, 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 28 }] }, native: { cal: 'denied' }, run: tap(/加到日历/), must: [/手机没允许加日历/, /打开手机设置/], not: [/都加到日历了/] },
  { name: '做七-日历不给', hash: '#/tuisuan/zuoqi', native: { cal: 'denied' }, run: async (page) => { await page.locator('.dj-tool form input').first().fill('2026-12-20') /* Windows 上的 WebKit 没有日期框，是文字框；真机是滚轮 */; await page.getByRole('button', { name: '排日期' }).click(); await settle(page); await page.getByRole('button', { name: '加到日历' }).click(); }, in: '.dj-share', must: [/手机没允许加日历/, /打开手机设置/] },
  { name: '三样的老地址-小六壬', hash: '#/tuisuan/xiaoliuren', must: [/开门、安灶、动工方位/] },
  { name: '三样的老地址-解梦', hash: '#/tuisuan/jiemeng?my=1', must: [/开门、安灶、动工方位/] },
  { name: '三样的老地址-眼跳', hash: '#/tuisuan/zhanyan', must: [/开门、安灶、动工方位/] },
  // 存储满（full：往本机写一概报错）：点了都得说一声，不装作存下了
  { name: '存储满-填生日', hash: '#/today', full: true, run: async (page) => { await page.getByRole('button', { name: '填生日，看今天' }).click(); await page.locator('.fm-ask input').first().fill('1998-05-16'); await page.getByRole('button', { name: '看今天对你' }).click(); }, must: [/没能存下来，手机存储空间可能满了/], not: [/无痕|浏览器/] },
  { name: '存储满-开提醒', hash: '#/tixing', full: true, native: { notify: 'granted' }, run: async (page) => { await page.getByRole('switch').first().click(); }, must: [/没能存下来，手机存储空间可能满了/], not: [/无痕|浏览器/] },
  { name: '存储满-定日子', hash: '#/pick?e=banjia&d=2027-03-06', full: true, native: { notify: 'granted' }, run: tap(/^就定这天/), must: [/没能存下来|没存/], not: [/无痕|浏览器/] },
  // 冷启动点通知进来：接口一个都没回，也该已经在那天，不先摆一阵今日页（src/main.tsx 一启动就挂监听）
  { name: '点通知打开-网慢', hash: '', ls: ME, native: { tap: '#/pick?e=banjia&d=2027-03-06' }, hold: /\/api\//, must: [/搬家入宅/], not: [/看周六/] },
  { name: '反馈', hash: '#/fankui', must: [/[\u4e00-\u9fa5]/] },
  { name: '横屏-今日', hash: '#/today', ls: ME, w: 874, h: 402, safe: '0,21,62,62', must: [/[\u4e00-\u9fa5]/] },
  { name: '横屏-选日子', hash: '#/pick?e=banjia', ls: ME, w: 874, h: 402, safe: '0,21,62,62', must: [/[\u4e00-\u9fa5]/] },
  { name: '小屏-今日', hash: '#/today', ls: ME, w: 375, h: 667, safe: '20,0,0,0', top: 20, bottom: 0, must: [/[\u4e00-\u9fa5]/] },
  { name: '小屏-账号免费', hash: '#/account', signed: true, free: true, w: 375, h: 667, safe: '20,0,0,0', top: 20, bottom: 0, in: sheet, must: [/恢复购买/] },
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await webkit.launch(), all = [], tag = `${process.env.FS ? '-' + process.env.FS : ''}${process.env.DARK ? '-深' : ''}`;
  for (const f of FLOWS.filter((x) => x.name.includes(only))) {
    const w = f.w ?? W, h = f.h ?? H, bad = []; let t = '';
    const { page, ctx, errs } = await open(b, 'about:blank#', { name: f.name, hash: '', ls: {}, at: f.at ?? '2026-12-24T10:05' }, { width: w, height: h, fs: process.env.FS, dark: !!process.env.DARK, native: f.native });
    await ctx.addCookies([...(f.free ? [{ name: 'au', value: 'free', url: BASE }] : []), ...(f.safe ? [{ name: 'safe', value: f.safe, url: BASE }] : [])]);
    await page.addInitScript(([o, full]) => { try { for (const [k, v] of Object.entries(o)) localStorage.getItem(k) ?? localStorage.setItem(k, v); } catch { /* 无痕 */ } if (full) Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }, [J({ ...f.ls, ...(f.signed ? SIGNED : {}) }), !!f.full]);
    if (f.boot) await page.route(/\/assets\/index-[^/]*\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' })); // 回一个空脚本：停在开页那一屏（一直不回的话页面算没载完，截不了图）
    if (f.hold) await page.route(f.hold, () => {}); // 一直不回：慢网
    try { await page.goto(`${BASE}/${f.hash}`, f.boot ? { waitUntil: 'commit' } : {}); await page.waitForTimeout(f.boot ? 1500 : 600); if (f.hold) { for (let i = 0; i < 40 && !f.must.every((re) => re.test(t)); i++) { await page.waitForTimeout(250); t = (await page.evaluate(() => document.body.innerText)).replace(/[\u200b\u2060]/g, ''); } } /* 机器忙时脚本本身就慢：等该有的字出来，最多十秒 */ else if (!f.boot) await settle(page); if (f.run) { await f.run(page); await settle(page); } } catch (e) { bad.push('走不到：' + String(e.message).split('\n')[0]); }
    const text = (await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((x) => x.innerText).join('\n'), f.in ?? 'body').catch(() => '')).replace(/[\u200b\u2060]/g, '').replace(/\u00a0/g, ' '); // 排版垫的防拆字符、不断行的空格不算字
    if (f.in && !text) bad.push(`没有这一块：${f.in}`);
    for (const re of f.must ?? []) if (!re.test(text)) bad.push(`该有没有：${re}`);
    for (const re of f.not ?? []) { const m = re.exec(text); if (m) bad.push(`不该有：…${text.slice(Math.max(0, m.index - 16), m.index + 24).replace(/\s+/g, ' ')}…`); }
    const args = [f.top ?? (h < w ? 0 : ARGS[0]), f.bottom ?? (h < w ? 21 : ARGS[1]), ARGS[2], ARGS[3], ...(h < w ? [62, 62] : [])];
    bad.push(...await page.evaluate(look, args).catch((e) => ['量不了 ' + String(e).slice(0, 80)]), ...errs.map((e) => '脚本报错 ' + e.slice(0, 160)));
    fs.writeFileSync(`${OUT}/${f.name}${tag}.txt`, await page.evaluate(() => document.body.innerText).catch(() => ''));
    if (process.env.SHOT !== '0') { await page.evaluate(chrome, args).catch(() => {}); await page.screenshot({ path: `${OUT}/${f.name}${tag}.png`, timeout: 12000 }).catch((e) => bad.push('截不了图：' + String(e.message).split('\n')[0])); await page.evaluate(() => document.getElementById('au-chrome')?.remove()).catch(() => {}); await page.screenshot({ path: `${OUT}/${f.name}${tag}-全.png`, fullPage: true }).catch(() => {}); }
    console.log(`${bad.length ? '✗' : '✓'} ${f.name}${bad.map((x) => '\n   ' + x).join('')}`); all.push(...bad);
    await ctx.close();
  }
  await b.close();
  console.log(all.length ? `有 ${all.length} 条不对` : 'App 才有的弹层和原生那几样：都对');
  process.exit(all.length ? 1 : 0);
})();
