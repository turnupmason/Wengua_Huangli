/** 典籍：走到具体一篇、检索出结果、从别处跳进来再回去（第三十批第 6 组）。走不到、对不上的直接算不过。 */
const { SEED } = require('../screens.cjs');
const e = encodeURIComponent;
const book = (b, d, more = '') => `#/dianji/book?b=${b}${d ? `&d=${e(d)}` : ''}${more}`;
const search = (q) => `#/dianji/search?q=${e(q)}`;
const text = (page) => page.evaluate(() => document.querySelector('main')?.innerText ?? document.body.innerText);
const must = async (page, re, why) => { for (let i = 0; i < 40; i++) { if (re.test(await text(page))) return; await page.clock.runFor(250); await page.waitForTimeout(250); } throw new Error(why); }; // 书大、机器忙，等它载完
const mustNot = async (page, re, why) => { if (re.test(await text(page))) throw new Error(why); };
const found = async (page, { settle }) => { for (let i = 0; i < 20 && !/共 \d+ 处|没找到/.test(await text(page)); i++) await settle(page); };
/** 会员才看得到的篇：服务器说是免费版，就该见到开通卡（见不到才算不过）；是会员，照走里面的。 */
const paid = (run) => async (page, x) => {
  await x.settle(page);
  if ((await page.evaluate(() => fetch('/api/entitlement').then((r) => r.json()).then((j) => j.status).catch(() => 'member'))) === 'member') return run(page, x);
  await must(page, /其余篇目、全文检索与推算工具为会员内容/, '免费版打开会员篇，没有见到开通卡');
};
module.exports = [
  { name: '典籍-首页按事先读', hash: '#/dianji', ls: SEED.ME, run: async (page, x) => {
    await x.settle(page); await page.getByRole('button', { name: '出门远行' }).click(); await page.clock.runFor(400);
    if (!(await page.locator('.dj-guide.is-on a').count())) throw new Error('点了「出门远行」没有给先读的篇目');
    const rows = await page.evaluate(() => new Set([...document.querySelectorAll('.dj-guide-tabs button')].map((b) => b.offsetTop)).size);
    if (rows !== 1) throw new Error(`「按事先读」折成了 ${rows} 行`);
  } },
  { name: '典籍-只看有原文的', hash: '#/dianji', ls: SEED.ME, run: async (page, x) => {
    await x.settle(page); await page.getByRole('button', { name: '只看有原文的' }).click(); await page.clock.runFor(400);
    const n = await page.locator('.dj-books a').count(); const all = await page.locator('.dj-books a .dj-tag.is-free').count();
    if (!n || n !== all) throw new Error(`只看有原文的：${n} 部里 ${all} 部标着有原文`);
  } },
  { name: '典籍-玉匣记白话讲解', hash: book('B018'), ls: SEED.ME, run: async (page, x) => {
    await x.settle(page); await must(page, /讲什么[\s\S]*核心方法[\s\S]*作者/, '「这本书」没有先说讲什么');
    await mustNot(page, /换成简体看/, '简体的白话讲解露出了「换成简体看」');
    await page.getByRole('button', { name: /^目录/ }).first().click(); await page.clock.runFor(400);
    await page.locator('.dj-toc-sheet li button').nth(3).click(); await page.clock.runFor(400);
  } },
  { name: '典籍-梦林玄解原文换简体', hash: book('B102', 'knowledge/minsu/B102-01-卷一-天象部一.md'), ls: SEED.ME, run: paid(async (page, x) => {
    await x.settle(page); await page.getByRole('button', { name: '换成简体看' }).click(); await page.clock.runFor(400);
    await must(page, /看繁体原文/, '换成简体后没有换回去的按钮');
  }) },
  { name: '典籍-素问原句和白话', hash: book('B051', 'knowledge/yunqi/B051/04a-卷七.md'), ls: SEED.ME, run: paid(async (page, x) => {
    await x.settle(page);
    const r = await page.evaluate(() => ({ yuan: document.querySelectorAll('.dj-md .dj-yuan').length, dup: [...document.querySelectorAll('.dj-reader h2, .dj-reader h3')].filter((h) => h.textContent.trim() === '卷七').length }));
    if (!r.yuan) throw new Error('『』里的原句没有单独的样子'); if (r.dup > 1) throw new Error('篇名「卷七」印了两遍');
  }) },
  { name: '典籍-协纪全部表格逐行读', hash: book('B007', 'dianji/B007-表.md'), ls: SEED.ME, run: paid(async (page, x) => {
    await x.settle(page); const b = page.getByRole('button', { name: '逐行读' }).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await page.clock.runFor(400);
  }) },
  { name: '典籍-接着读', hash: book('B018'), ls: { ...SEED.ME, 'dj-read-docs-v1': { 'dianji/B018.md': [120, 42] } }, run: async (page, x) => {
    await x.settle(page); await page.getByRole('link', { name: /上次读到 42%/ }).click(); await x.settle(page);
    if (!/[?&]l=120/.test(await page.evaluate(() => location.hash))) throw new Error('「接着读」没有跳到上次那一行');
  } },
  { name: '典籍-检索搬家', hash: search('搬家'), ls: SEED.ME, run: async (page, x) => {
    await found(page, x); await must(page, /共 \d+ 处/, '搜「搬家」没有结果'); await must(page, /要给搬家入宅挑日子/, '搜一件事没有指到选日子');
    await mustNot(page, /只看梦书|用解梦查/, '搜用事还拿梦书打头');
  } },
  { name: '典籍-检索干支', hash: search('甲子'), ls: SEED.ME, run: async (page, x) => {
    await found(page, x); await must(page, /下一个甲子日是 2027 年 2 月 14 日/, '搜干支没有给下一个这样的日子'); await must(page, /共 \d+ 处/, '搜「甲子」没有结果');
  } },
  { name: '典籍-检索不到', hash: search('阿凡达'), ls: SEED.ME, run: async (page, x) => {
    await found(page, x); await must(page, /没找到/, '应当没找到'); await must(page, /常见的用事名[\s\S]*嫁娶/, '搜不到时没有给常见的叫法');
  } },
  { name: '典籍-从检索点进一处再回结果', hash: search('入宅'), ls: SEED.ME, run: async (page, x) => {
    await found(page, x); await page.locator('.dj-hits a').first().click(); await x.settle(page);
    if (!(await page.locator('.dj-md mark').count())) throw new Error('点进去没有标出搜的词');
    await page.getByRole('link', { name: '回到检索结果' }).first().click(); await x.settle(page);
    if (!/dianji\/search/.test(await page.evaluate(() => location.hash))) throw new Error('回不到检索结果');
  } },
  { name: '典籍-从今日出处跳进来再回去', hash: '#/today', ls: SEED.ME, run: async (page, x) => {
    await x.settle(page); await page.evaluate((h) => { location.hash = h; }, book('B018', 'dianji/B018.md', `&s=${e('居家与器用')}`)); await x.settle(page);
    const at = await page.evaluate(() => { const h = document.querySelector('.dj-md .dj-hit'); return h ? Math.round(h.getBoundingClientRect().top) : -1; });
    if (at < 0 || at > 400) throw new Error(`没有落在「居家与器用」那一节（标题在 ${at}）`);
    await page.locator('.dj-reading').getByRole('link', { name: '回今日' }).click(); await x.settle(page);
    if (!/^#\/today/.test(await page.evaluate(() => location.hash))) throw new Error('「回今日」没有回到今日');
    // 再前进回到这篇：那条「回今日」还在（记在这条历史记录上）
    await page.evaluate(() => history.forward()); await x.settle(page);
    if (!(await page.locator('.dj-reading').getByRole('link', { name: '回今日' }).count())) throw new Error('前进回到书页，「回今日」没了');
  } },
  { name: '典籍-梦林玄解卷十一全部展开', hash: book('B102', 'knowledge/minsu/B102-11-卷十一-政事部二.md'), ls: SEED.ME, run: paid(async (page, x) => {
    await x.settle(page); const b = page.locator('.dj-fold-all button'); await b.scrollIntoViewIfNeeded(); await b.click();
    if ((await b.textContent()) !== '正在展开…') throw new Error('点了「全部展开」没有马上说「正在展开…」');
    await x.settle(page);
    if (/正在展开/.test(await b.textContent())) throw new Error('一直停在「正在展开…」');
    const [open, all] = await page.evaluate(() => [document.querySelectorAll('details.dj-sec[open]').length, document.querySelectorAll('details.dj-sec').length]);
    if (open < Math.min(all, 10)) throw new Error(`没有都展开：${open}／${all}`);
  }) },
  { name: '典籍-择吉术没有录入页码', hash: book('B083', 'knowledge/zeri/B083-择吉术-2-吉日与协纪.md'), ls: SEED.ME, run: paid(async (page, x) => {
    await x.settle(page); await mustNot(page, /PDF|g_[A-Z]|新章标题|第一部分结束/, '《择吉术》分册二还露着录入时的页码或记号');
    await must(page, /奇门遁甲占事|吉日选择术/, '《择吉术》分册二的小节名没显示出来');
  }) },
];
