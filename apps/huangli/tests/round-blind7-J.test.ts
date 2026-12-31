import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ownNamesIn, setLang, toFanFor } from '../src/domain/fanti';
import { BOOKS } from '../src/domain/dianjiBooks';

const tw = toFanFor('tw'), hk = toFanFor('hk'), any = toFanFor('');

it('样式里写的字（content）不经过简转繁：繁体不一样的，同一个文件里都另写了一条（y47f-1）', () => {
  const css: string[] = [];
  const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.css')) css.push(p); } };
  walk(join(__dirname, '../src'));
  const miss: string[] = [];
  for (const f of css) {
    const t = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...t.matchAll(/([^{};]+)\{[^{}]*content:\s*([^;}]*[\u4e00-\u9fff][^;}]*)/g)].map((m) => [m[1].trim(), m[2].trim()]);
    for (const [sel, said] of rules) {
      const want = any(said).replace('保存', '儲存');
      if (want === said || sel.includes(':lang(zh-Hant)')) continue;
      const cls = sel.match(/\.[\w-]+/g)?.at(-1); // 说的是哪一样：最后一个类名
      if (!rules.some(([s, x]) => (s.includes(':lang(zh-Hant)') && (!cls || s.includes(cls)) || s.startsWith('@bottom')) && x === want)) miss.push(`${f.split('/src/')[1]} ${sel} ${said}`);
    }
  }
  expect(css.length).toBeGreaterThan(10);
  expect(miss).toEqual([]);
});

describe('书名只换字形，不换说法（y47f-2）', () => {
  it('台湾「起名」写「取名」，书名里照原书', () => {
    expect(tw('给孩子起名')).toBe('給孩子取名');
    expect(tw('给孩子起个好名字')).toBe('給孩子取個好名字');
    for (const f of [tw, hk]) expect(f('《五行起名详解》《宝宝起名实用宝典》《易经与起名》《起名指南》')).toBe('《五行起名詳解》《寶寶起名實用寶典》《易經與起名》《起名指南》');
  });
  it('典籍每一部的书名，台湾、香港都只是字形不同', () => {
    const same = (s: string) => s.replace(/裏/g, '裡').replace(/着/g, '著');
    const titles = Object.values(BOOKS).map((b) => b.title.replace(/[《》]/g, ''));
    expect(titles.length).toBeGreaterThan(30);
    for (const t of titles) for (const f of [tw, hk]) for (const s of [t, `《${t}》`]) expect(same(f(s)), s).toBe(any(s));
  });
});

it('教人点手机按钮的，照繁体 iPhone 的叫法；台湾、香港不同的分开（y40m-2、y47f-10）', () => {
  for (const f of [tw, hk]) {
    expect(f('再点「添加小组件」')).toBe('再點「加入小工具」');
    expect(f('点「自定」，选「锁定屏幕」')).toBe('點「自訂」，選「鎖定畫面」');
  }
  const s = '请在 iPhone「设置」里苹果账户的「订阅」里取消续费', c = '在弹出的单子里选「日历」；没有的话先「存储到“文件”」，再到「文件」里点开它';
  expect(tw(s)).toBe('請在 iPhone「設定」裡 Apple 帳號的「訂閱」裡取消續訂');
  expect(hk(s)).toBe('請在 iPhone「設定」裏 Apple 帳戶的「訂閱」裏取消續訂');
  expect(tw(c)).toBe('在彈出的單子裡選「行事曆」；沒有的話先「儲存到『檔案』」，再到「檔案」裡點開它');
  expect(hk(c)).toContain('選「日曆」');
});

it('手机是简体、只在 App 里选了繁体的：引号里的手机按钮照手机上的字，一个不改；别的照常是繁体', () => {
  for (const r of ['', 'tw', 'hk'] as const) { // 人在台湾、香港的也一样
    const f = toFanFor(r, { ui: true, hans: true }), g = (s: string) => f(s).replace(/裏/g, '裡');
    expect(g('点左上角「编辑」，再点「添加小组件」，搜「黄历」')).toBe('點左上角「编辑」，再點「添加小组件」，搜「黄历」');
    expect(g('长按锁屏，点「自定」，选「锁定屏幕」')).toBe('長按鎖屏，點「自定」，選「锁定屏幕」');
    expect(g('往下翻，点「添加到主屏幕」，再点右上角「添加」。')).toBe('往下翻，點「添加到主屏幕」，再點右上角「添加」。');
    expect(g('在 iPhone「设置」里苹果账户的「订阅」里取消')).toBe('在 iPhone「设置」裡蘋果帳戶的「订阅」裡取消');
    expect(g('到手机「设置」里找到「问卦•黄历」，打开「日历」再点一次')).toBe('到手機「设置」裡找到「问卦•黄历」，打開「日历」再點一次');
    expect(g('没有的话先「存储到“文件”」，再到「文件」里点开它')).toBe('沒有的話先「存储到“文件”」，再到「文件」裡點開它');
    expect(g('点右上角的「设置」')).toBe('點右上角的「設定」'); // App 自己的按钮，屏上就是繁体
    expect(g('文件里是 3月15日')).toBe('檔案裡是 3月15日'); // 同一个框里「文件裡」「檔案裡」两样（y22f-10）
  }
});

describe('自己填的名字、事名、备注，照原样不转（y38f-11）', () => {
  const none = (more: Record<string, unknown>, kept: unknown = null, info: unknown = null) => ownNamesIn(null, null, JSON.stringify(kept), JSON.stringify(info), Object.fromEntries(Object.entries(more).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))).sort();
  it('家里的日子、人情账、TA、做七、每天那句、问过的事，和「我家」一样留着', () => {
    expect(none({
      'family.v1': [{ kind: 'birth', name: '长辈22' }, { kind: 'god', name: '村里的老祖' }, { kind: 'other', name: '小汤圆学会走路' }],
      'gifts.v1': { a: { who: '陈东风' } }, 'ta.v1': { name: '小张' }, 'zuoqi.who': ['2026-12-01', '陈伯'], 'shun.v1': { '2026-12-01': { n: '东西找着了' } }, 'donenote.v1': { x: '钓了三条鱼' }, 'shareNote.kaiye': '东门铺子开张，欢迎来坐', asks: [{ q: '阿伟会回来吗' }],
    }, { next: [{ name: '还阿强的钱', date: '2027-01-01' }, { name: '水电验收', date: '2027-01-01', hash: '#/today' }] }, { 'kaoshi|2027-01-01': { n: '小军面试\t领证' } })).toEqual(['长辈22', '村里的老祖', '小汤圆学会走路', '陈东风', '小张', '陈伯', '东西找着了', '钓了三条鱼', '东门铺子开张，欢迎来坐', '阿伟会回来吗', '还阿强的钱', '小军面试'].sort());
  });
  it('App 自己的叫法、到处写着的称呼照常转：全站的「媽媽」「裝修開工」不跟着变回简体', () => {
    expect(none({ 'family.v1': [{ kind: 'birth', name: '妈妈' }, { kind: 'god', name: '观世音菩萨' }, { kind: 'other', name: '结婚纪念日' }], 'gifts.v1': { a: { who: '亲友' } }, 'ta.v1': { name: '对象' } }, null, { 'a|1': { n: '装修开工' }, 'b|1': { n: '开业开张' }, 'c|1': { n: '换锁' } })).toEqual([]);
  });
  it('坏记录不挡别的', () => {
    expect(ownNamesIn('{', '3', '[null]', null, { 'family.v1': '{"a":1}', 'gifts.v1': '{"a":{"who":"陈东风"}}' })).toEqual(['陈东风']);
  });
  it('页面上：标题、正文、断成几段的，同一个名字都是原样', () => {
    localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'a', kind: 'birth', name: '长辈22', m: 1, d: 2 }]));
    document.body.innerHTML = '<h2>长辈22的生日</h2><p><span>还有 3 天是</span><span>长辈</span><span>22的</span><span>生日，</span><span>请长辈吃饭</span></p>';
    setLang('fan', false);
    expect(document.body.textContent).toBe('长辈22的生日還有 3 天是长辈22的生日，請長輩吃飯');
    setLang('jian', false); localStorage.clear(); document.body.innerHTML = '';
  });
});

it('「周」：（週六）、12 週、週幾都转，四周、周公、抓周不动；「设置」都写「設定」，「設置障礙」不动（y49m-14）', () => {
  for (const f of [tw, hk, toFanFor('', { ui: true }), toFanFor('', { ui: true, hans: true })]) {
    expect(f('1月23日（周六）、2月7日（周日）')).toBe('1月23日（週六）、2月7日（週日）');
    expect(f('满 12 周了，面试选周几，过三四周，两周后，五周')).toBe('滿 12 週了，面試選週幾，過三四週，兩週後，五週');
    expect(f('四周有遮挡，周公，抓周，周全')).toBe('四周有遮擋，周公，抓周，周全');
    expect(f('设置')).toBe('設定');
    expect(f('点右上角的「设置」，打印设置')).toMatch(/^點右上角的「設定」，列印設定$/);
    expect(f('自己设置的障碍，设置百官')).toBe('自己設置的障礙，設置百官');
  }
});

describe('断行把一个词拆在两段里，照整个词转（y47f-12、y47f-15）', () => {
  afterEach(() => { setLang('jian', false); document.body.innerHTML = ''; });
  const show = (...parts: string[]) => { document.body.innerHTML = `<p>${parts.map((x) => `<span>${x}</span>`).join('')}</p>`; };
  it('「理｜发」写「理髮」；长短变了的写在前一段，不重复；换回简体照原样', () => {
    show('对「', '<span>理</span><span>发</span>', '」：在主屏', '幕上看');
    setLang('fan', false);
    expect(document.body.textContent).toBe('對「理髮」：在主畫面上看');
    setLang('jian', false);
    expect(document.body.textContent).toBe('对「理发」：在主屏幕上看');
  });
  it('只改了后一段，前一段跟着重转', async () => {
    show('理', '发');
    setLang('fan', false);
    expect(document.body.textContent).toBe('理髮');
    document.querySelectorAll('span')[1].firstChild!.nodeValue = '发展';
    await new Promise((r) => setTimeout(r));
    document.querySelectorAll('span')[1].firstChild!.nodeValue = '由';
    await new Promise((r) => setTimeout(r));
    expect(document.body.textContent).toBe('理由');
  });
  it('不在同一句里的（按钮、链接）不拼在一起认', () => {
    document.body.innerHTML = '<p>理<button>发出去</button></p>';
    setLang('fan', false);
    expect(document.body.textContent).toBe('理發出去');
  });
});
