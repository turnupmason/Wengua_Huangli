// @vitest-environment jsdom
/** 盲审第六轮 x22m：两台来回放，孩子、长辈不能不声不响没了。 */
import { beforeEach, expect, it } from 'vitest';
import { clashKept, clashSay, exportAll, markSaved, readKeepFile, sinceSaved, takeBack } from '../src/services/keep';

const JIA = 'huangli.jia.v2', FAM = 'huangli.family.v1';
const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v)), sets = () => JSON.parse(localStorage.getItem(JIA)!).sets as { name: string; kids?: { name: string }[] }[];
const file = (a: () => void) => { localStorage.clear(); a(); const t = exportAll(); localStorage.clear(); return readKeepFile(t)!; };
const jia = (kid: string, birth: string, n = 1) => ({ cur: 0, sets: Array.from({ length: n }, (_, i) => ({ name: i ? `别家${i}` : '我家', birth: '1990-03-03', kids: [{ name: kid, birth }] })) });
beforeEach(() => localStorage.clear());

it('用文件里的：这台那套有文件里没有的孩子，另外留着，点之前先说', () => {
  const f = file(() => set(JIA, jia('小满', '2020-05-05')));
  set(JIA, jia('团团', '2024-06-06'));
  expect(clashKept(f)).toEqual(['我家·2']);
  const r = takeBack(f, 'file');
  expect(r.ok).toBe(true); expect(r.notes.join()).toContain('这台原来那套还在，叫「我家·2」');
  expect(sets().map((x) => [x.name, x.kids![0].name])).toEqual([['我家', '小满'], ['我家·2', '团团']]);
  takeBack(f, 'file'); expect(sets()).toHaveLength(2);
});
it('只改了孩子的生日：照换，不多留一套', () => {
  const f = file(() => set(JIA, jia('小满', '2020-05-06')));
  set(JIA, jia('小满', '2020-05-05'));
  expect(clashKept(f)).toEqual([]); takeBack(f, 'file'); expect(sets()).toHaveLength(1);
});
it('五套都满了：不换，说放不下，原来的一套不少', () => {
  const f = file(() => set(JIA, jia('小满', '2020-05-05')));
  set(JIA, jia('团团', '2024-06-06', 5));
  expect(clashKept(f)).toEqual([]);
  expect(takeBack(f, 'file').notes.join()).toContain('最多 5 套'); expect(sets()[0].kids![0].name).toBe('团团'); expect(sets()).toHaveLength(5);
});
it('自己存过的那份里没有刚放进来的，要说再存一份', () => {
  const f = file(() => set(JIA, jia('小满', '2020-05-05')));
  set('huangli.picked.v1', { banjia: '2030-01-15' }); markSaved('2026-12-30');
  expect(sinceSaved()!.n).toBe(0); takeBack(f); expect(sinceSaved()!.n).toBe(1);
});
it('家里的日子差在哪一年，写出年份', () => {
  const v = (from: string) => [{ id: 'a1', kind: 'birth', name: '奶奶', m: 1, d: 6, from }];
  const f = file(() => set(FAM, v('1950')));
  set(FAM, v('1952')); expect(clashSay(f)).toEqual(['奶奶：这台是 1952 年，文件里是 1950 年']);
});
