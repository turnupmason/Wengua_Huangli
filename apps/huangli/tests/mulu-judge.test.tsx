// 典籍搜索整句问：有把握才直接答，没把握给三条，没有就说没有；跨在两个词中间的不算认出来；反着的动作不拿正着的答
// ALL=1 把每条题面、每句标过的问话都过一遍；平常抽着跑
process.env.TZ = 'Asia/Shanghai';
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOOKS } from '../src/domain/dianjiBooks';
import { kinAsk } from '../src/domain/kin';
import { goOf } from '../src/domain/muluAsk';
import { judge, muluFind, SURE, WEIGHT } from '../src/domain/muluFind';
import { SAYS, TITLES } from '../src/domain/muluTitles';
import { WENDA } from '../src/domain/muluWenda';
import { crossed } from '../src/domain/wordCut';
import { baseAns, SearchPage } from '../src/ui/dianji/DianjiBook';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  searchDianji: async (q: string) => ({ q, total: 0, offset: 0, hits: [], books: [], forms: [] }),
}));
Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); history.replaceState(null, '', '/'); sessionStorage.clear(); localStorage.clear(); });

const ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as never, NOW = new Date('2026-12-28T10:00:00'), every = process.env.ALL ? 1 : 0;
const base = (q: string) => baseAns(q, ALL, NOW), ask = (q: string) => judge(q, base(q), base, NOW, goOf);
const rows = WENDA.trim().split('\n').map((l) => { const i = l.indexOf(' | '), h = l.slice(0, i), q = h.replace(/ [>=].*$/, ''); return { qs: q.split('｜'), tail: h.slice(q.length), a: l.slice(i + 3) }; });
const flat = (e: Element) => (e.textContent ?? '').replace(/[\s\u200b\u2060]+/g, '');

describe('认词：跨在两个词中间的不算', () => {
  it('「今年家里」里没有「年家」，单说「年家」的有', () => {
    for (const s of ['今年家里要不要贴春联', '过年家里来客人', '明年家里要盖房']) expect(crossed(s, s.indexOf('年家'), 2), s).toBe(true);
    expect(crossed('年家是什么', 0, 2)).toBe(false);
    for (const [s, w] of [['宜嫁娶那天', '嫁娶'], ['冲煞怎么看', '冲煞'], ['今天宜入宅吗', '入宅'], ['月破那天能搬家吗', '月破']]) expect(crossed(s, s.indexOf(w), w.length), s).toBe(false);
    expect(base('今年家里有人生病能贴春联吗')?.say ?? '').not.toMatch(/一白|九紫/);
  });
});

describe('冲到自己属相，照实说', () => {
  it('冲兔、我属兔：说冲到了、怎么办；不同属相的说照常', () => {
    for (const q of ['冲兔煞东 我属兔', '今天写着冲兔煞东 我属兔要紧吗']) expect(ask(q).ans?.say, q).toMatch(/正好冲你.*换一天/);
    expect(ask('冲兔煞东 我属马').ans?.say).toMatch(/不冲属马/);
  });
});

describe('称呼一步一步推', () => {
  it('隔几层也答得出，说别的事的不抢', () => {
    for (const [q, a] of [['姑奶奶的儿子我叫什么', '表伯'], ['老公的弟弟的老婆怎么称呼', '弟妹'], ['老公的姑姑的女儿我该叫啥', '表姐妹'], ['表弟的孩子喊我什么', '表']]) expect(kinAsk(q)?.say, q).toContain(a);
    for (const q of ['小姑子当面怎么喊', '老公哥哥的孩子叫我什么', '小姨子的孩子叫我什么']) { expect(kinAsk(q), q).toBeNull(); expect(ask(q).ans?.say, q).not.toMatch(/表兄弟|你是男的/); }
    for (const q of ['舅舅的女儿结婚随多少', '妈妈的生日怎么过', '哥哥的孩子改名叫什么']) expect(kinAsk(q), q).toBeNull();
  });
});

describe('有把握才直接答', () => {
  it('几个数对得上，线不许放松', () => { expect(muluFind('过年贴福字').length).toBeGreaterThan(3); expect(WEIGHT).toHaveLength(47); expect(SURE).toBeGreaterThanOrEqual(0.88); });
  it('反着的动作：不拿正着的去答，三条里也不给', () => {
    for (const q of ['佛像不想供了怎么办', '财神像想请走怎么弄', '订婚黄了三金要退吗', '婚礼取消了红包要退吗', '家里的菩萨不供了放哪']) {
      const j = ask(q); expect([j.ans?.say, ...j.near.map((n) => ask(n).ans?.say)].filter(Boolean).join('\n'), q).toMatch(/送到|送回|退|收/);
      if (j.ans) expect(j.ans.say, q).not.toMatch(/^(?:能买|多拜财神|上香的桌子|「三金」一般是)/);
    }
  });
  it('点着名要的答话里没有，不直接答', () => {
    for (const q of ['闰月给爸妈买鞋是哪个省的习俗', '老家的舅公是哪一辈来着', '车牌尾号带9好不好']) { const a = ask(q).ans?.say; if (a) expect(a, q).toMatch(q.includes('舅公') ? /舅公|外婆|奶奶/ : q.includes('9') ? /9|九/ : /江苏|各地|地方/); }
  });
  it('三条不同义重复，点了都答得出', () => {
    for (const q of ['今年家里有人结婚能搬家吗', '奶奶刚走今年还能贴春联吗', '朋友生日送什么颜色的花']) {
      const { near } = ask(q); expect(near.length, q).toBeLessThanOrEqual(3); expect(new Set(near).size).toBe(near.length);
      expect(new Set(near.map((n) => (ask(n).ans ?? base(n))?.say)).size, q).toBe(near.length);
    }
  });
  it('每条题面点进去就是那条答话', () => {
    const miss: string[] = [];
    rows.forEach(({ qs, a }, i) => { if (!every && i % 60) return; const x = ask(qs[0]).ans, got = x?.say; if ((x?.sure === 9 && !/不用挑日子/.test(x.say)) || (got && muluFind(qs[0]).some((m) => m.n > 1.5 && m.row.as)) /* 总目录里也有这一问的，照那边答 */) return; // 算出来的（称呼、黄历上的词）自己有一句
      if (!got || (a[0] !== '=' && !a.startsWith('`') && !/\{/.test(a) && got.slice(0, 12) !== a.slice(0, 12))) miss.push(`${qs[0]} → ${got?.slice(0, 30) ?? '没答'}`); });
    expect(miss).toEqual([]);
  }, 900_000);
  it('没看过代码的人写的、逐条标过的问话：直接答的答错不过百分之三', () => {
    const lines = readFileSync('tests/fixtures/mulu-asks.tsv', 'utf8').trim().split(/\r?\n/).filter((l) => l[0] !== '~'); let said = 0; const wrong: string[] = [];
    lines.forEach((l, i) => { if (!every && i % 7) return; const [q, ...ok] = l.split('\t'), a = ask(q).ans; if (!a || a.sure === 9) return; const h = a.say.slice(0, 16); if (ok.includes(`?${h}`)) return; said++; if (!ok.includes(h)) wrong.push(`${q} → ${h}`); });
    expect(said).toBeGreaterThan(every ? 350 : 40); expect(wrong.length / said, wrong.join('\n')).toBeLessThanOrEqual(0.03);
  }, 900_000);
});

describe('问答表的写法', () => {
  it('题面不重复，没有书名号、内部词、数字空格，去处认得', () => {
    const seen = new Set<string>(), bad: string[] = [];
    for (const { qs, tail, a } of rows) {
      for (const q of qs) { if (seen.has(q)) bad.push(`重复 ${q}`); seen.add(q); }
      if (/[《》●◎○□]|审定|底本|规则集|docs\/|[\u4e00-\u9fa5] \d|\d [\u4e00-\u9fa5]/.test(a)) bad.push(a);
      const go = / >(\S+)/.exec(tail)?.[1]; if (go && !goOf(go).href) bad.push(go);
    }
    expect(bad).toEqual([]);
  });
  it('题面单子和总目录对得上（改了目录要重跑 scripts/build-mulu-titles.ts）', () => {
    const have = new Set(TITLES.trim().split('\n').flatMap((l) => l.split('|').slice(0, 2))), says = new Set(SAYS.trim().split('\n').map((l) => l.split('|')[0]));
    for (const l of readFileSync('tests/fixtures/dianji-mulu.tsv', 'utf8').trim().split(/\r?\n/).slice(1)) for (const q of l.split('\t')[2].split('｜').slice(0, 2)) expect(have.has(q), q).toBe(true);
    for (const { a } of rows) if (a[0] === '=') expect(says.has(a.slice(1)), a).toBe(true);
  });
});

describe('搜索页', () => {
  const open = async (q: string) => { const c = render(<SearchPage ctx={{ ent: 'member', index: { fields: [{ books: ALL }] } } as never} p={new URLSearchParams({ q })} />).container; await waitFor(() => expect(c.querySelector('.dj-ans, .dj-none, .crisis, a[href^="#/pick"]')).toBeTruthy(), { timeout: 8000 }); await act(async () => { await new Promise((r) => setTimeout(r, 80)); }); return c; };
  it('没把握：三条一行一个，「都不是」说清楚没有这一条，焦点跟过去', async () => {
    const c = await open('今年家里有人结婚能搬家吗'), box = () => [...c.querySelectorAll('.dj-none')].find((x) => /你想问的是不是|还没有这一条/.test(x.textContent!.replace(/[\u2060\u200b]/g, '')))!;
    expect(flat(box().querySelector('h2')!)).toBe('你想问的是不是');
    expect(box().querySelectorAll('.go-rows > *').length).toBe(3);
    const no = [...c.querySelectorAll('button')].find((b) => flat(b) === '都不是')!; fireEvent.click(no);
    await waitFor(() => expect(flat(box())).toContain('这里还没有这一条'));
    expect(document.activeElement?.id).toBe('dj-no');
    expect(flat(c)).not.toContain('你想问的是不是');
  });
  it('没把握的时候，不拿别的事叫人挑日子', async () => {
    for (const [q, no] of [['七月半晚上晾的衣服要不要收', '断奶'], ['小年到底是腊月二十三还是二十四', '挑日子']]) { const c = await open(q); expect(flat(c), q).not.toContain(no); cleanup(); }
  });
  it('问哪天好、有这件事可挑的：给挑日子那行，不问「你想问的是不是」', async () => {
    const c = await open('明天搬家选哪天好'); expect(flat(c)).not.toContain('你想问的是不是'); expect(c.querySelector('a[href^="#/pick?e=banjia"]')).toBeTruthy();
  });
});
