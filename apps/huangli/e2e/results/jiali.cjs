/** 这一周、过年安排、人情账、过得顺不顺、留一份、反馈、账号弹层：各走到「填了以后」。 */
const { SEED } = require('../screens.cjs'); const { HEAVY } = require('./wode.cjs');
const must = (ok, why) => { if (!ok) throw new Error(why); };
const text = (page, sel = 'main') => page.locator(sel).first().innerText();
const B = (page, name) => page.getByRole('button', { name, exact: true });
module.exports = [
  { name: '结果-这一周-定了八件事', hash: '#/zhou', ls: HEAVY, run: async (page, { settle }) => {
    await settle(page); const rows = await page.locator('.shun-page .home-rows li').evaluateAll((xs) => xs.map((li) => ({ own: [...li.querySelectorAll('b a')].map((a) => a.textContent.split('，')[0]), lines: [...li.querySelectorAll(':scope > span > span')].map((s) => s.textContent), w: Math.min(...[...li.querySelectorAll('b a')].map((a) => a.getBoundingClientRect().width), 99) })));
    must(rows.length >= 6, '没排出一周'); must(rows.some((r) => r.own.length), '定好的事没写进这一周');
    for (const r of rows) for (const o of r.own) must(!r.lines.includes(`${o}的日子`), `「${o}」底下又跟了一行「${o}的日子」`);
    must(rows.every((r) => r.w >= 44), '定好的事那个字太小，点不中');
  } },
  { name: '结果-过年安排-选了廿四送灶', hash: '#/guonian', ls: SEED.TWO, run: async (page, { settle }) => {
    await settle(page); await B(page, '廿四').click(); await settle(page);
    const t = await text(page); must(/1月31日/.test(t) && !/北方小年/.test(t), '选了廿四还列着廿三那天');
  } },
  { name: '结果-人情账-记了两笔再细看', hash: '#/renqing', ls: {}, run: async (page, { settle }) => {
    const put = async (who, n) => { await page.getByLabel('谁').fill(who); await page.getByLabel(/多少元/).fill(n); await B(page, '记下').click(); await settle(page); };
    await put('二姨', '１０００'); must(/记下了：二姨，收 ?1,000 ?元/.test(await text(page, '.home-form [role=status]')), '全角数字没认');
    await B(page, '送出的').click(); await put('二姨', ''); await put('大学室友王小明同学啊', '200');
    await page.getByRole('button', { name: '细看，二姨的' }).click(); await settle(page);
    const t = await text(page); must(/一共 ?2 ?位/.test(t) && /收 ?1,000 ?元/.test(t) && /送了礼/.test(t), '两笔没列全');
    // 每一笔：日期、什么事、多少钱各成一小段（不拆成「过年红｜包」），不压到「删掉」；「删掉」两个字不拆成两行
    const segs = await page.locator('.home-rows li small .nobr').evaluateAll((xs) => xs.map((e) => { const b = e.getBoundingClientRect(), btn = e.closest('small').querySelector('button'), k = btn.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(btn); return { t: e.textContent, hit: b.right > k.left + 0.5 && b.bottom > k.top + 0.5 && b.top < k.bottom - 0.5, cut: r.getBoundingClientRect().height > parseFloat(getComputedStyle(btn).fontSize) * 1.9 }; }));
    must(segs.length >= 6 && !segs.some((x) => x.hit), `一笔里的字压到了「删掉」：${segs.filter((x) => x.hit).map((x) => x.t).join('｜')}`); must(!segs.some((x) => x.cut), '「删掉」被拆成了两行');
    must(await page.locator('.home-rows li').first().evaluate((li) => { const b = li.querySelector(':scope > button').getBoundingClientRect(), n = li.querySelector('b').getBoundingClientRect(); return b.left > n.right && b.top < n.bottom + 30; }), '「收起」没在名字右边');
  } },
  { name: '结果-人情账-十五位', hash: '#/renqing', ls: HEAVY, run: async (page, { settle }) => { await settle(page); must((await page.locator('.home-rows > li').count()) === 15, '没列全'); } },
  { name: '结果-顺不顺-点了顺再写一句', hash: '#/shun', ls: SEED.ME, run: async (page, { settle }) => {
    await B(page, '顺').click(); await settle(page); await page.getByLabel('写一句（选填）').fill('签了合同'); await B(page, '记下').click(); await settle(page);
    const t = await text(page); must(/记了 ?1 ?天/.test(t) && /签了合同/.test(t), '点了顺、写了一句，页面上没有');
    // 「黄历说」那行一样一样折行：「办事顺」不拆成「办事｜顺」
    await page.locator('.shun-page .home-rows small > .nobr').nth(1).waitFor({ timeout: 8000 }); // 网慢时先是「正在取…」一块
    const cut = await page.locator('.shun-page .home-rows small > .nobr').evaluateAll((xs) => xs.filter((e) => { const cs = getComputedStyle(e); return e.offsetHeight > (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5) * 1.5; }).map((e) => e.textContent));
    must((await page.locator('.shun-page .home-rows small > .nobr').count()) > 1 && !cut.length, `「黄历说」那行有一样被拆成两行：${cut.join('｜')}`);
  } },
  { name: '结果-顺不顺-记了四十五天', hash: '#/shun', ls: HEAVY, run: async (page, { settle }) => {
    await settle(page); const says = await page.locator('.shun-page p > .nobr').allInnerTexts();
    must(says.some((x) => /^不顺 ?\d+ ?天。$/.test(x.trim())), '「不顺几天」没单独成一小句'); must(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '页面被撑宽了');
    // 日历格里的小字、全年图的月份：跟着字号设置走（最小一档字号，不另写 12）；窄屏超大字时格里的小字可以收一点，但两个字要放得进格子
    const small = await page.evaluate(() => { const probe = document.querySelector('.shun-page').appendChild(document.createElement('i')); probe.style.fontSize = 'var(--fs-xs)'; const want = parseFloat(getComputedStyle(probe).fontSize); probe.remove(); const px = (e) => parseFloat(getComputedStyle(e).fontSize);
      return { want, year: [...document.querySelectorAll('.shun-year span')].map(px), cal: [...document.querySelectorAll('.shun-cal > button small')].filter((e) => e.textContent).map((e) => ({ fs: px(e), out: Math.round(e.scrollWidth - e.parentElement.clientWidth), t: e.textContent })) }; });
    must(small.year.length > 0 && small.year.every((x) => x === small.want), `全年图月份不是最小一档字号（${small.want}）：${[...new Set(small.year)].join('、')}`);
    must(small.cal.length > 0 && small.cal.every((x) => x.fs >= 12 && x.fs <= small.want), `日历格小字的字号不对（该在 12 到 ${small.want} 之间）：${[...new Set(small.cal.map((x) => x.fs))].join('、')}`);
    const out = small.cal.filter((x) => x.out > 0); must(!out.length, `日历格里的字出了格子：${out.slice(0, 3).map((x) => `${x.t} 多 ${x.out}px`).join('、')}`);
  } },
  { name: '结果-留一份-存了一份', hash: '#/cunfen', ls: HEAVY, run: async (page, { settle }) => {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), B(page, '存一份').click()]); await settle(page);
    must(/上次存：2026年12月24日/.test(await text(page)), '存完没说上次哪天存的');
    if (dl) { const j = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8')); must(j.jia && j.items, '存下的文件里没有资料'); }
  } },
  { name: '结果-留一份-选了认不出的文件', hash: '#/cunfen', ls: SEED.FULL, run: async (page, { settle }) => {
    await page.getByLabel('从文件找回：选存过的文件').setInputFiles({ name: '别的.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') }); await settle(page);
    must(/这个文件认不出来/.test(await text(page)), '坏文件没说认不出来'); must(/定好的日子 ?3 ?个/.test(await text(page)), '坏文件把原来的弄没了');
  } },
  { name: '结果-反馈-写了一句再复制', hash: '#/fankui', ls: SEED.ME, run: async (page, { settle }) => {
    await B(page, '复制这段话').click(); await settle(page); must(/先写一句/.test(await text(page, '.home-form [role=alert]')), '空着没拦');
    await page.context().grantPermissions(['clipboard-write']).catch(() => {}); // 按压自查用的 Chromium 无头时不让写剪贴板，先给上；WebKit 不认这一项，照旧
    await B(page, '看不懂').click(); await page.getByLabel('想说的').fill('今天这句看不懂'); await B(page, '复制这段话').click(); await settle(page);
    const t = await text(page); must(/复制好了|没能复制。字放在下面了/.test(t) && /(不带生日|都不带)/.test(t), '复制以后没说复制好了，也没把字摆出来'); // 真 Safari 里程序点的不算手指点，会拦下来
  } },
  { name: '结果-账号-点开登录', hash: '#/wode', ls: SEED.FULL, run: async (page, { settle }) => {
    await page.locator('.mine-acct').click(); await settle(page); await page.getByRole('button', { name: '获取验证码' }).click(); await settle(page);
    const t = await page.getByRole('dialog').innerText(); must(/先填邮箱/.test(t) && /换设备前先存一份/.test(t), '空着邮箱没拦，或没说资料只在这台设备上');
    const box = page.getByLabel('邮箱地址'); await box.fill('jia'); await box.fill(''); await settle(page); must(!/先填邮箱/.test(await page.getByRole('dialog').innerText()), '填起来了，红字还在'); // 图上留的是刚点开的样子，不留故意按空的那句红字
  } },
  { name: '结果-设置-打开', hash: '#/today', ls: SEED.FULL, run: async (page, { settle }) => {
    await page.getByRole('button', { name: /^设置：/ }).click(); await settle(page);
    // 「完成」不能盖住上面哪一行，整张要在屏里
    const bad = await page.locator('.app-fs-menu').evaluate((m) => {
      m.scrollTop = m.scrollHeight; // 超大字、矮屏一屏放不下的，滑到底再看
      const r = m.getBoundingClientRect(), done = m.querySelector('.app-fs-done').getBoundingClientRect();
      const under = [...m.querySelectorAll('button, a, select')].filter((e) => !e.matches('.app-fs-done')).filter((e) => e.getBoundingClientRect().bottom > done.top + 1).map((e) => e.innerText || e.ariaLabel);
      return [...under.map((t) => '「完成」盖住：' + t), ...(r.left < -1 || r.right > innerWidth + 1 ? ['左右出屏'] : []), ...(r.bottom > innerHeight + 1 && m.scrollHeight <= m.clientHeight + 1 ? ['底下出屏又滚不动'] : [])];
    });
    must(bad.length === 0, bad.join('；'));
  } },
  { name: '结果-账号-开通卡头一眼', hash: '#/wode?join=1', ls: SEED.FULL, run: async (page, { settle }) => {
    await settle(page); must((await page.locator('.acct-pitch').count()) > 0, '开通卡没出来');
    await page.getByRole('dialog').evaluate((d) => { for (const e of [d, ...d.querySelectorAll('*')]) if (e.scrollTop) e.scrollTop = 0; });
  } },
  { name: '结果-账号-开通卡收钱那几步', hash: '#/wode?join=1', ls: SEED.FULL, run: async (page, { settle }) => {
    // 没登录、没开会员的人点「开通」：试用怎么收钱那几步，逐字量落在哪一行。路径「我的」›「我的账号」›「管理订阅」两行以内、每一段不拆；几个短词、邮箱不从中间断
    await page.route('**/api/entitlement', (r) => r.fulfill({ json: { status: 'free', signedIn: false } })); await page.reload(); await settle(page);
    const steps = await page.locator('.acct-steps ol li').evaluateAll((lis) => lis.map((li) => { const out = []; const w = document.createTreeWalker(li, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) for (let i = 0; i < n.nodeValue.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (b.width > 0) { const y = Math.round(b.top); (out.find((x) => Math.abs(x.y - y) < 6) || out[out.push({ y, s: '' }) - 1]).s += n.nodeValue[i]; } } return out.map((x) => x.s.replace(/[\u2060\u200b]/g, '')); }));
    must(steps.length >= 3, `开通卡没出那几步（${steps.length}）`);
    const whole = (rows, word) => rows.some((r) => r.includes(word));
    for (const rows of steps) for (const word of ['当天不扣钱', '以前到', '「我的」›', '「我的账号」›', '「管理订阅」', '24 小时', '苹果账户', '30 天内', '取消，', 'support@', 'wengualabs.com']) if (rows.join('').includes(word)) must(whole(rows, word), `「${word}」从中间折了：${rows.join('／')}`);
    const path = steps.find((rows) => rows.join('').includes('「管理订阅」'));
    if (path) { const used = path.filter((r) => /「我的」›|「我的账号」›|「管理订阅」/.test(r)).length; must(used <= 2, `取消续费的路径占了 ${used} 行：${path.join('／')}`); }
    must(await page.getByRole('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth + 1), '开通卡被撑宽');
    // 两张卡（先试 7 天、会员有什么）里的字都在卡片里面：320 宽超大字「本月逐日吉凶与入选理由」把那一列撑宽过，七处伸到边框外
    const out = await page.getByRole('dialog').evaluate((d) => { const bad = []; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const card = n.parentElement.closest('.acct-steps, .acct-plan'); if (!card || !n.nodeValue.trim() || !n.parentElement.checkVisibility()) continue; const cs = getComputedStyle(card), inner = card.getBoundingClientRect().right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight); const r = document.createRange(); r.selectNodeContents(n); if ([...r.getClientRects()].some((b) => b.width > 0 && b.right > inner + 0.5)) bad.push(n.nodeValue.trim().slice(0, 12)); } return bad; });
    must(out.length === 0, `开通卡里有字伸到卡片外：${out.join('、')}`);
    const gains = await page.evaluate(() => (document.documentElement.dataset.fs === '3' ? 1 : 3)); // 超大字先摆一样，两档价钱才露得出来（AccountSheet 的 firstN）
    must((await page.locator('.acct-pitch > .acct-perks li').count()) === gains, `开通卡头一眼没出 ${gains} 样好处`);
    // 从顶上开；头一眼就有价钱、怎么试、一颗实底；登录要点了才来（大屏 2）
    const top = await page.getByRole('dialog').evaluate((d) => { const b = d.querySelector('.acct-body').getBoundingClientRect(), y = (q) => d.querySelector(q).getBoundingClientRect(); return { at: d.querySelector('.acct-body').scrollTop, ask: y('.acct-ask').top >= b.top, go: y('.acct-primary').bottom <= innerHeight, price: y('.acct-plan-price').top < y('.acct-bar').top, solid: d.querySelectorAll('.acct-primary').length, form: !!d.querySelector('input') }; });
    must(top.at === 0 && top.ask && top.go && top.price && top.solid === 1 && !top.form, `开通卡头一眼不对：${JSON.stringify(top)}`);
    // 滚到底再拍：价钱、试用、条款、隐私、恢复购买（App 里在同一屏；网页登录后才有）一样不缺（苹果审核看的就是这一屏）
    const all = await page.getByRole('dialog').evaluate((d) => { const b = d.querySelector('.acct-body'); b.scrollTop = b.scrollHeight; return d.textContent.replace(/[\u2060\u200b]/g, ''); });
    for (const w of ['5.99', '29.99', '免费试 7 天', '使用条款', '隐私政策', '登录']) must(all.replace(/\u00a0/g, ' ').includes(w), `开通卡里没有「${w}」`);
  } },
];
