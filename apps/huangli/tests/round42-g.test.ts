/** 第 42 轮 g 组：搜索认不出就老实说、写过的归到一起、只要一通电话的提醒、约出去的那句。 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { askOut } from '../src/domain/duo';
import { searchEvents } from '../src/domain/eventSearch';
import { jiaoSay, relation } from '../src/domain/suyao';
import { sameNotes, type Shuns } from '../src/domain/shun';
import { nextCall } from '../src/domain/callHome';
import { moreNotices } from '../src/services/homePlan';
import { putTa, readTa } from '../src/services/ta';

const NOW = new Date('2026-12-28T02:00:00Z');
afterEach(() => { localStorage.clear(); vi.useRealTimers(); vi.unstubAllEnvs(); });

describe('搜一件事', () => {
  it('哪一类都不是的，不硬给出行、签约', () => {
    for (const q of ['放下屠刀'] /* 「天花板」现在有人搜：做天花板，进室内装修（盲审五） */) { const r = searchEvents(q, NOW); expect(r.hits, q).toEqual([]); expect(r.none, q).toMatch(/没认出「.+」是哪件事/ /* 第四轮盲审 v27m：认不出的老实说 */); expect(r.link?.href, q).toBe('#/today'); }
  });
  it('两个人的事、家里的摆法，各有各的话', () => {
    for (const q of ['删微信', '删他微信', '拉黑', '忘掉他', '放下']) { const r = searchEvents(q, NOW); expect(r.hits, q).toEqual([]); expect(r.none, q).toContain('找信得过的人说说话'); }
    expect(searchEvents('跟他说清楚', NOW).none).toMatch(/^两个人的事/);
    expect(searchEvents('老是梦见同一个人', NOW).none).toContain('想梦');
    for (const q of ['公寓', '单身公寓', '穿堂风', '厨房对门']) expect(searchEvents(q, NOW).hits.map((h) => h.id), q).toEqual(['anchuang']);
    expect(searchEvents('大扫除', NOW).none).toContain('是2027年1月30日（周六）或1月31日（周日）');
  });
});

it('写过的同一样东西归到一起：几回、哪几天、隔了几天；一回的不列', () => {
  const all: Shuns = { '2026-12-25': { v: 1, n: '梦见他在学校门口' }, '2026-12-27': { v: 1, n: '又梦见他了' }, '2027-01-01': { v: -1, n: '跟室友吵了一架' }, '2027-01-08': { v: 0, n: '又梦见他了，他没说话' } };
  expect(sameNotes(all)).toEqual([{ say: '又梦见他了，他没说话', days: '记过 3 回：12月25日、12月27日、1月8日。最近两回隔了 12 天。' }]);
});

it('只点了除夕那通电话的：只排这一条，过节的一条不排（r17i-4）', () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-25T18:00:00Z'));
  const call = nextCall([{ who: '家里', why: '除夕', date: '2027-02-05', eve: true, ask: '' }], '', 0, undefined, -1)!;
  const xs = moreNotices({ call: call.on }, '2026-12-25', []);
  expect(xs.map((x) => x.title)).toEqual(['给家里打电话，这会儿正好']);
  expect(moreNotices({ call: '2026-12-01' }, '2026-12-25', [])).toEqual([]);
});

it('不在饭点的写出门；同一宿直接说；去了几回存得住', () => {
  expect(askOut('2027-01-24', '周日', ['巳'], '老公', '', '周日和老公去吃顿好的，合适')).toBe('周日 9 点到 11 点出门，去吃顿好的？');
  expect(askOut('2027-01-24', '周日', ['酉'], '老公', '', '周日和老公去吃顿好的，合适')).toBe('周日 17 点到 19 点，出去吃顿好的？');
  expect(jiaoSay(relation('角', '角'))).toMatch(/^你们俩是同一宿：/);
  putTa({ name: '老公', birth: '1994-07-20', out: ['2027-01-24', 'x'] });
  expect(readTa()!.out).toEqual(['2027-01-24']);
});
