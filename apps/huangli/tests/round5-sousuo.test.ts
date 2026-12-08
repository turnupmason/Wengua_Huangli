import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { zuoqi } from '../src/domain/zuoqi';

const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);

describe('D-0021 第 29 条：搜索', () => {
  it('Q-04 表白、约会维持不硬对', () => {
    for (const q of ['表白', '约会']) {
      expect(ids(q)).toEqual([]);
      expect(searchEvents(q).none).toMatch(/不硬对/);
    }
  });
  it('Q-05 剖腹产、备孕不择日，听医生安排', () => {
    for (const q of ['剖腹产', '备孕', '剖宫产']) {
      expect(ids(q)).toEqual([]);
      expect(searchEvents(q).none).toMatch(/听医生安排/);
    }
  });
  it('Q-20 百日宴、抓周指到满月酒；Q-21 车子开光指到提车', () => {
    expect(ids('百日宴')).toEqual(['manyue']);
    expect(ids('抓周')).toEqual(['manyue']);
    expect(ids('车子开光')).toEqual(ids('提车'));
    expect(searchEvents('车子开光').hits[0].note).toMatch(/^古书里没有「车子开光」，和提车一起看/);
    expect(ids('开光')).toContain('kaiguang');
  });
  it('F-20 面试同时给应试赴考和上任入职', () => {
    expect(ids('面试')).toEqual(['kaoshi', 'shangren']);
  });
  it('F-36 做七指到推算 › 做七排期', () => {
    expect(searchEvents('头七').link?.href).toBe('#/tuisuan/zuoqi');
    expect(searchEvents('百日宴').link).toBeUndefined();
  });
});

describe('F-36 做七排期', () => {
  it('过世当天算第一天，每七天一七，百日是第 100 天', () => {
    const r = zuoqi('2026-12-08');
    expect(r.map((x) => x.label)).toEqual(['头七', '二七', '三七', '四七', '五七', '六七', '七七', '百日']);
    expect(r[0]).toEqual({ label: '头七', day: 7, date: '2026-12-14' });
    expect(r[6]).toEqual({ label: '七七', day: 49, date: '2027-01-25' });
    expect(r[7]).toEqual({ label: '百日', day: 100, date: '2027-03-17' });
  });
  it('跨闰年二月', () => {
    expect(zuoqi('2028-02-23')[0].date).toBe('2028-02-29');
  });
});
