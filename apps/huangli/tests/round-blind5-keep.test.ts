// @vitest-environment jsdom
/** 盲审第五轮 w22m：两台设备来回放，改过的要带得过来，不说「都有了」。 */
import { beforeEach, expect, it } from 'vitest';
import { idOf, okItem } from '../src/domain/keepList';
import { clashSay, exportAll, markSaved, readKeepFile, sinceSaved, takeBack } from '../src/services/keep';

const GIFT = 'huangli.gifts.v1', JIA = 'huangli.jia.v2', PICK = 'huangli.picked.v1';
const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v)), get = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
const gift = (n: number) => ({ g1: { who: '二姨', in: true, n, what: '结婚', date: '2026-10-02' } });
/** 旧的那台改成 a 存一份，这台是 b。 */
const file = (a: () => void) => { localStorage.clear(); a(); const t = exportAll(); localStorage.clear(); return readKeepFile(t)!; };
beforeEach(() => localStorage.clear());

it('人情账改过：先列出来，选文件里的就换，选这台的不动', () => {
  const f = file(() => set(GIFT, gift(650)));
  set(GIFT, gift(600));
  expect(clashSay(f)).toEqual(['人情账「二姨」：这台是 600，文件里是 650']);
  expect(takeBack(f, 'mine').notes.join()).not.toContain('都有了'); expect(get(GIFT).g1.n).toBe(600);
  expect(takeBack(f, 'file')).toEqual({ ok: true, notes: ['1 样换成了文件里的'] }); expect(get(GIFT).g1.n).toBe(650);
  expect(clashSay(f)).toEqual([]); expect(takeBack(f).notes).toEqual(['这些这台设备上都有了，没有重复加']);
});
it('搬家换了一天：不变成搬两次家', () => {
  const f = file(() => set(PICK, { banjia: '2030-03-04' }));
  set(PICK, { banjia: '2030-01-15' });
  expect(clashSay(f)[0]).toContain('这台是1月15日，文件里是3月4日');
  takeBack(f, 'mine'); expect(get(PICK)).toEqual({ banjia: '2030-01-15' });
  takeBack(f, 'file'); expect(get(PICK)).toEqual({ banjia: '2030-03-04' });
});
it('「我家」改过一个生日：选文件里的就换那一套，不多出「我家·2」；一样的不管叫「我家·2」都不再添', () => {
  const j = (b: string, name = '我家') => ({ cur: 0, sets: [{ name, birth: '1991-03-03', nvBirth: b }] });
  const f = file(() => set(JIA, j('1993-05-06')));
  set(JIA, j('1993-05-05'));
  expect(clashSay(f)).toEqual(['「我家」里妻子的生日：这台是1993年5月5日，文件里是1993年5月6日']);
  takeBack(f, 'file'); expect(get(JIA).sets.map((x: { nvBirth: string }) => x.nvBirth)).toEqual(['1993-05-06']);
  const g = file(() => set(JIA, j('1993-05-06', '我家·2')));
  set(JIA, j('1993-05-06'));
  expect(clashSay(g)).toEqual([]); takeBack(g); expect(get(JIA).sets).toHaveLength(1);
});
it('放进来的不算「在这台上添改」，日期写最后放的那份', () => {
  const f = file(() => { set(GIFT, gift(600)); set(PICK, { banjia: '2030-03-04' }); });
  takeBack(f); markSaved('2026-12-30', true);
  const g = { ...file(() => set(PICK, { kaiye: '2030-04-04' })), at: '2026-12-31' };
  localStorage.clear(); takeBack(f); markSaved('2026-12-30', true); takeBack(g);
  expect(sinceSaved()).toMatchObject({ at: '2026-12-31', n: 0, got: true });
});
it('填了农历生日、闰月生的长辈存得进账号', () => {
  const id = idOf('jia', '我家', 'elders', 'a1');
  expect(okItem(id, { name: '爸爸', year: 1960, lunar: '6-15', run: true }, 'home')).toBe(true);
  expect(okItem(id, { name: '爸爸', year: 1960, more: 'x' }, 'home')).toBe(false);
});
