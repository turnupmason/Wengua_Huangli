/** 30 天验收第四批（N32-3、N35-5/6、N36-5）：搜索答到点子上。 */
import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { jieHash } from '../src/domain/jieQuotes';

const ask = (q: string) => searchEvents(q, new Date('2026-12-23T04:00:00Z'));
describe('搜索', () => {
  it('发红包到过年安排、年后开工；结婚红包还是婚嫁', () => {
    expect(ask('发红包')).toMatchObject({ link: { href: '#/guonian' }, hits: [{ id: 'kaiye', said: '年后开工' }] });
    expect(ask('结婚红包').hits[0].id).toBe('jiaqu');
  });
  // 2026-12-25 第 12 组：在日本的人今日页有六曜了（N36），不再说没有收
  it('六曜说在哪看、给《中华择吉》那一段；别的日本历注直说没有收', () => {
    for (const q of ['六曜', '大安', '先胜', '先负', '友引', '佛灭', '仏滅']) {
      expect(ask(q)).toMatchObject({ hits: [], link: { href: expect.stringContaining(`b=B081&d=dianji%2FB081.md&s=${encodeURIComponent('五、六曜择吉术')}`) }, none: expect.stringContaining('手机时区设在日本的，「今日」里农历那行会写当天是六曜里的哪一个') });
      expect(ask(q).none).not.toContain('没有收');
    }
    for (const q of ['一粒万倍日', '不成就日']) expect(ask(q)).toMatchObject({ hits: [], none: expect.stringContaining('是日本历注，不是中国的老黄历') });
  });
  it('花朝、百花生日到古书里的花朝；大安区这类地名不拦', () => {
    for (const q of ['花朝', '花朝节', '百花生日']) expect(ask(q)).toMatchObject({ link: { href: jieHash('花朝') }, none: expect.stringContaining('下一次是2027年3月22日（周一）：给百花过生日、赏花照这天办') });
    expect(ask('大安区搬家').hits[0].id).toBe('banjia');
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
