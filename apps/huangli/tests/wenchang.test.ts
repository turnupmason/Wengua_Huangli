/**
 * 推算「文昌位与考试」：核《永宁通书》文昌、土曲、官国的书中例，及各书文昌表异文。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { allZhis, guanguo, tuqu, wenchang, wenchangOf, WENCHANG } from '../src/domain/wenchang';

describe('文昌位与考试', () => {
  it('《永宁通书》例：甲乙生人用巳午方向或巳午日时', () => {
    expect(wenchangOf('甲')[0]).toEqual({ zhis: '巳午', books: ['《永宁通书》'] });
    expect(wenchangOf('甲')[1]).toEqual({ zhis: '巳', books: ['《协纪辨方书》', '《鳌头通书》', '《永吉通书》', '《选择求真》'] });
  });
  it('异文：丙年协纪作巳（食神之禄）、他书作申；辛年鳌头、永吉作戌，他书作子', () => {
    expect(wenchangOf('丙').map((x) => x.zhis)).toEqual(['申', '巳']);
    expect(wenchangOf('辛')).toEqual([{ zhis: '子', books: ['《永宁通书》', '《协纪辨方书》', '《选择求真》'] }, { zhis: '戌', books: ['《鳌头通书》', '《永吉通书》'] }]);
    expect(wenchangOf('癸')).toHaveLength(1);
  });
  it('与机读表相合：《协纪》卷三十五、《鳌头》文昌贵人', () => {
    const j35 = JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B007-j35.json'), 'utf8'));
    const find = (o: unknown): string[] | undefined => {
      if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === '文昌星' && Array.isArray(v)) return v as string[]; const r = find(v); if (r) return r; }
      return undefined;
    };
    expect(find(j35)).toEqual(WENCHANG[1][1]);
    const ao = JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B013-v6a-shanxiang.json'), 'utf8'));
    const f2 = (o: unknown): Record<string, string> | undefined => {
      if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === '文昌貴人') return v as Record<string, string>; const r = f2(v); if (r) return r; }
      return undefined;
    };
    expect(Object.values(f2(ao)!)).toEqual(WENCHANG[2][1]);
  });
  it('土曲星平位、官国星开位：子年平在卯、开在戌；正月平在巳；二月平在午', () => {
    expect(tuqu('子')).toBe('卯');
    expect(guanguo('子')).toBe('戌');
    expect(tuqu('寅')).toBe('巳');
    expect(tuqu('卯')).toBe('午');
  });
  it('考试日：2027-06-10 是不是文昌日', () => {
    const w = wenchang('甲申', '2026-12-15', '2027-06-10');
    expect(w.keming).toBe('木');
    expect(w.yearZhi).toBe('未');
    expect(w.tuqu.year).toBe('戌');
    const isWc = allZhis(w).includes(w.exam!.dayGz[1]);
    expect(w.exam!.books.length > 0).toBe(isWc);
    expect(wenchang('甲申', '2026-12-15').exam).toBeUndefined();
    expect(wenchang('甲申', '2026-12-15').yearZhi).toBe('午');
  });
});
