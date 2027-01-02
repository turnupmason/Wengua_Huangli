// @vitest-environment jsdom
/** 日课单候选卡收短（2026-12-27）：棕色提醒只露两句，不宜的一律露着；几张卡都一样的、管一整年的只说一次。资料均为虚构。 */
import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { headNotes, type HeadNote } from '../src/domain/pro';
import { see, setup, tap } from './one-voice/kit';

const C = (createRequire(import.meta.url)('../e2e/results/pro.cjs') as { seeds: Record<string, { id: string }> }).seeds;
beforeAll(async () => { await setup(); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
const flat = (el: Element | null) => (el?.textContent ?? '').replace(/[\u200b\u2060]/g, '').replace(/\u00a0/g, ' ');
const NO = /不宜|不办|忌嫁娶|凶|没有能用/;
const AGAIN = tap(/^换一天$/);

describe('露哪两句（headNotes）', () => {
  const N: HeadNote[] = [[4, '民间讲究避「三娘煞」'], [3, '先后：这天晚于嫁娶'], [2, '这天和宅主（属龙）相害，不碍大事'], [1, '这天只有 9–11 点能用']];
  it('按要紧排：钟点、冲当事人、和已定的打架、其余；多的收起，一句不少', () => {
    const [out, tucked] = headNotes(N, true);
    expect(out.map((x) => x[0])).toEqual([1, 2]);
    expect([...out, ...tucked].map((x) => x[1]).sort()).toEqual(N.map((x) => x[1]).sort());
    expect(headNotes(N, false)).toEqual([[N[3], N[2], N[1], N[0]], []]);
  });
  it('不宜、凶、不办喜事、没有能用的时辰、红字的，再多也不收', () => {
    const must: HeadNote[] = [[4, '这天是寅日（老口诀说这天不宜祭拜）'], [4, '民间习俗：除夕在家团圆守岁，一般不办喜事'], [4, '安床周堂值「凶」，不太好'], [2, '这天冲宅主（属马），留意即可', true], [1, '这天没有能用的时辰'], [4, '周堂值夫，忌嫁娶'], [3, '还没满月：1月8日满月'], [4, '民间习俗：正月初一（春节）多数人放假、走亲访友，能改期的另挑一天']];
    const [out, tucked] = headNotes([...N, ...must], true);
    expect(tucked).toHaveLength(N.length); // 不宜的占满了两句，平常的都收
    for (const m of must) expect(out).toContain(m);
  });
});

describe('真单子', () => {
  const openOn = (k: string, choices: boolean, over: object, ...acts: ((el: HTMLElement) => Promise<void>)[]) => { const c = { ...C[k], ...(choices ? {} : { choices: {} }), ...over }; return see(`#/pro?c=${c.id}`, { member: true, ls: { 'huangli.pro.v1': [c] }, tag: `${k}${choices}${acts.length}`, act: async (el) => { for (const a of acts) await a(el); } }); };
  const open = (k: string, choices: boolean, ...acts: ((el: HTMLElement) => Promise<void>)[]) => openOn(k, choices, {}, ...acts);
  it.each([['入宅', false], ['婚嫁', false], ['丧事', false], ['建房安葬', false], ['装修入伙', false], ['开店', false], ['入宅', true], ['婚嫁', true]] as const)('%s（已定 %s）：收起的没有「不宜」；哪部书说不宜，不点开也看得到', async (k, set) => {
    const p = await open(k, set);
    let n = 0;
    for (const li of p.el.querySelectorAll('.pro-cands > li')) {
      const fold = li.querySelector('.pro-why-fold'); if (!fold) continue;
      n++;
      const tucked = Number(/另 (\d+) 条/.exec(flat(fold.querySelector('summary')))?.[1] ?? 0);
      const kids = [...fold.children].slice(1), shown = [...li.querySelectorAll('.pro-d > small')].map(flat);
      const day = flat(li.querySelector('b'));
      for (const x of kids.slice(0, tucked)) expect(flat(x), day).not.toMatch(NO);
      for (const x of kids) expect(flat(x), day).not.toMatch(/^不宜：/);
      const brown = [...li.querySelectorAll('.pro-d > small.c')].filter((x) => !/》说不宜$|说有忌$/.test(flat(x)));
      if (tucked) expect(brown.length, day).toBeGreaterThanOrEqual(2);
      if (brown.length > 2) for (const x of brown) expect(flat(x) + (x.className.includes('is-ygj') ? '不宜' : ''), day).toMatch(NO);
      const all = shown.join() + (li.classList.contains('is-top') ? flat(li.closest('.alm-rank')!.querySelector('.is-best')) : '');
      for (const m of flat(kids[tucked]).matchAll(/((?:《[^》]+》)+)说(?:不宜|有忌)/g)) expect(all, day).toContain(m[1]);
    }
    expect(n).toBeGreaterThan(0);
  });
  it('入宅每个候选都不宜安床：这一项顶上说一次，卡上不再说', async () => {
    // 1.43.0 换例：十二月、一月的候选里有宜安床的了，换三月起两个月
    const it0 = (await openOn('入宅', false, { from: '2027-03' })).el.querySelector('#pro-item-banjia')!;
    expect(it0.querySelectorAll('.pro-cands > li').length).toBeGreaterThan(1);
    expect(flat(it0).match(/不宜安床/g)).toHaveLength(1);
    expect([...it0.querySelectorAll(':scope > .pro-why')].map(flat)).toContain('这几天都不宜安床，安床另挑一天。');
  });
  it('阴府太岁管一整年：候选前头说一次，推荐卡、已定那张都不再摆出来；点开依据还在', async () => {
    const go = async (el: HTMLElement) => { [...el.querySelectorAll<HTMLElement>('nav[aria-label="装修工序"] button')].find((b) => /安门/.test(b.textContent!))!.click(); };
    const am = (await open('装修入伙', true, go, AGAIN)).el.querySelector('#pro-item-anmen')!;
    const folds = [...am.querySelectorAll('.pro-why-fold')].map(flat).join('\n'), copy = am.cloneNode(true) as Element;
    copy.querySelectorAll('details').forEach((d) => d.remove());
    expect(flat(copy).match(/阴府太岁/g)).toHaveLength(1);
    expect(folds).toContain('这一年能挑的好日子会少很多');
    expect(flat(copy.querySelector('.alm-rank-heed'))).not.toMatch(/整年都在|管一整年|：。/);
  });
  it('「还没有定日」那几行：整行能点、右头有「›」', async () => {
    const b = [...(await open('入宅', false)).el.querySelectorAll('.pro-problems button')];
    expect(b.map(flat)).toEqual(['入宅（搬家入宅）还没有定日', '安床还没有定日']);
    const css = (await import('node:fs')).readFileSync('src/ui/pro.css', 'utf8');
    expect(css).toMatch(/\.pro-problems button \{[^}]*width: 100%/); expect(css).toMatch(/\.pro-problems button::after \{ content: '›'/);
  });
});
