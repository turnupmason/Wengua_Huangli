/** 30 天验收第四批（N32-3、N35-5/6、N36-5）：搜索答到点子上。 */
import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';

const ask = (q: string) => searchEvents(q, new Date('2026-12-23T04:00:00Z'));
describe('搜索', () => {
  it('发红包到过年安排、年后开工；结婚红包还是婚嫁', () => {
    expect(ask('发红包')).toMatchObject({ link: { href: '#/guonian' }, hits: [{ id: 'kaiye', said: '年后开工' }] });
    expect(ask('结婚红包').hits[0].id).toBe('jiaqu');
  });
  it('日本历注直说没有收，不给不相干的事', () => {
    for (const q of ['大安', '六曜', '友引', '一粒万倍日']) expect(ask(q)).toMatchObject({ hits: [], none: expect.stringContaining('是日本历注，这里没有收') });
  });
  it('排班：看这一周，会员才有的先说是会员', () => {
    expect(ask('员工排班')).toMatchObject({ link: { href: '#/zhou' }, none: expect.stringContaining('会员能') });
  });
  it('该不该：说清只管哪天办，再给那件事；看病的照旧先叫去医院', () => {
    expect(ask('该不该借')).toMatchObject({ hits: [{ id: 'jiechu' }], none: expect.stringMatching(/^黄历只管哪天办，不管该不该。.*借条/) });
    expect(ask('值不值得').hits).toEqual([]);
    expect(ask('孩子发烧要不要去医院').none).toMatch(/先去医院/);
  });
});
