import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { TOOLS } from '../src/ui/dianji/DianjiView';

/** 第三十批：选日子的搜索里，每样推算搜它的名字都到得了（原来论日、论年、出行、迎亲、安灶、修房、动工、大门水路搜名字到不了）。 */
const now = new Date('2026-12-24T10:00:00+08:00');
const goes = (q: string) => { const r = searchEvents(q, now, []); return [r.link?.href, ...(r.more ?? []).map((x) => x.href)]; };

describe('搜推算的名字', () => {
  it.each(TOOLS.map((t) => [t.label, t.id] as const))('「%s」给得出去这一样推算的路', (label, id) => {
    expect(goes(label).map((h) => h?.split('?')[0])).toContain(`#/tuisuan/${id}`); // 宿曜带着 ?week=1：打开就看这一周
  });
  it.each([['迎亲', 'yingqin'], ['接亲方向', 'yingqin'], ['灶口', 'anzao'], ['水路', 'menshui'], ['大门', 'menshui'], ['论年', 'nianjing'], ['论日', 'riqi'], ['动土方位', 'xiufang'], ['哪年动工', 'donggong'], ['犯关', 'guansha'], ['出远门', 'chuxing'], ['修房子', 'xiufang']] as const)('常说的「%s」也到得了', (q, id) => {
    expect(goes(q)).toContain(`#/tuisuan/${id}`);
  });
  it('对上了要办的事的，事还在，推算是另给的一条；没对上的直接指过去', () => {
    const a = searchEvents('出远门', now, []);
    expect(a.hits[0]?.id).toBe('chuxing');
    expect(a.more?.[0]?.href).toBe('#/tuisuan/chuxing');
    expect(a.tail).toBe(true); // 画在找到的事后面
    const b = searchEvents('灶口', now, []);
    expect(b.hits).toEqual([]);
    expect(b.link?.href).toBe('#/tuisuan/anzao');
    expect(b.none).toBe('灶口朝哪、灶放哪边，在推算里查。');
  });
  it('搜名字的，这一样排在头一条', () => {
    expect(searchEvents('神诞与斋日', now, []).link?.href).toBe('#/tuisuan/shendan');
    expect(searchEvents('房子朝向配日子', now, []).link?.href).toBe('#/tuisuan/zuoxiang');
  });
  it('上架首版不放的几样照旧不指过去', () => {
    const r = searchEvents('小六壬', now, ['xiaoliuren', 'zhanyan', 'jiemeng']);
    expect([r.link?.href, ...(r.more ?? []).map((x) => x.href)].some((h) => /xiaoliuren|zhanyan|jiemeng/.test(h ?? ''))).toBe(false);
  });
});
