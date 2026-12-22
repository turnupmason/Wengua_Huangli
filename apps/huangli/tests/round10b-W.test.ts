import { describe, expect, it } from 'vitest';
import { isQing, qingAlt, qingSay, workAlt, workSay } from '../src/domain/altDay';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { publishedHoliday } from '../src/domain/holidayTables';
import { eventMonth } from '../server/almanac';

const cn = (d: string) => publishedHoliday(d, 'cn');

describe('推荐哪天（altDay）', () => {
  const day = (date: string, tier: string, cautions: string[] = []) => ({ date, level: '可', cautions, zonghe: { tier } }) as unknown as AlmanacJudgedData;
  it('签约、装修开工推荐在元旦的：另给最近一个好的上班日；周末、平日子不给；别的事不说', () => {
    const l = [day('2027-01-01', '次吉'), day('2027-01-03', '上吉'), day('2027-01-05', '平'), day('2026-12-29', '次吉'), day('2027-01-14', '次吉')];
    expect(workSay(workAlt(l, l[0], 'qiyue', cn))).toBe('约不到人的看12月29日（次吉）');
    expect(workAlt(l, l[0], 'banjia', cn)).toBeUndefined();
    expect(workAlt(l, l[4], 'qiyue', cn)).toBeUndefined();
    expect(workSay(workAlt(l.slice(0, 3), l[0], 'qiyue', cn))).toBe('');
  });
  it('清明开业：给下一个不逢俗忌的好日子，和真的判语对得上', () => {
    const days = ['2027-04', '2027-05'].flatMap((m) => eventMonth(m, 'kaiye').days);
    const q = days.find((d) => d.date === '2027-04-05')!;
    expect(isQing(q)).toBe(true);
    expect(qingSay(q.date, qingAlt(days, q))).toBe('4月5日是清明，民间少办喜事，介意的用5月24日（周一）');
  });
});
