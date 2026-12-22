import { afterEach, describe, expect, it } from 'vitest';
import { isQing, offSay, qingAlt, qingSay, workPick } from '../src/domain/altDay';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { publishedHoliday } from '../src/domain/holidayTables';
import { dingDays, dingSay } from '../src/services/ding';
import { eventMonth } from '../server/almanac';

const cn = (d: string) => publishedHoliday(d, 'cn');

describe('推荐哪天（altDay）', () => {
  const day = (date: string, tier: string, cautions: string[] = []) => ({ date, level: '可', cautions, zonghe: { tier } }) as unknown as AlmanacJudgedData;
  it('签约、装修开工：排第一的是元旦就推下一个上班日，元旦照说；别的事不让', () => {
    const l = [day('2027-01-01', '次吉'), day('2027-01-02', '次吉'), day('2027-01-14', '次吉')];
    const r = workPick(l, 'qiyue', cn);
    expect(r.pick!.date).toBe('2027-01-14');
    expect(offSay(r)).toBe('1月1日（元旦）也是「次吉」，约得到人也能用');
    expect(workPick(l, 'banjia', cn).pick!.date).toBe('2027-01-01');
    expect(workPick(l.slice(0, 1), 'qiyue', cn)).toEqual({ pick: l[0] });
  });
  it('清明开业：给下一个不逢俗忌的好日子，和真的判语对得上', () => {
    const days = ['2027-04', '2027-05'].flatMap((m) => eventMonth(m, 'kaiye').days);
    const q = days.find((d) => d.date === '2027-04-05')!;
    expect(isQing(q)).toBe(true);
    expect(qingSay(q.date, qingAlt(days, q))).toBe('4月5日是清明，民间少办喜事，介意的用5月24日（周一）');
  });
});

describe('定好的日子合成一份（ding）', () => {
  afterEach(() => localStorage.clear());
  it('日课单定稿、做七、就定这天一起列，同一天同一件只列一次；专业版的不算', () => {
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: '2027-01-22' }));
    const f = (items: object[], more = {}) => [{ items, ...more }];
    localStorage.setItem('huangli.pro.v1', JSON.stringify([
      { id: 'A', type: 'ruzhai', home: true, finals: f([{ itemId: 'banjia', label: '入宅（搬家入宅）', date: '2027-01-22' }, { itemId: 'anchuang', label: '安床', date: '2027-01-23' }]) },
      { id: 'B', type: 'sangshi', home: true, finals: f([{ itemId: 'anzang', label: '安葬（下葬）', date: '2027-01-11' }], { zuoqi: [{ label: '头七', date: '2026-12-22' }] }) },
      { id: 'C', type: 'ruzhai', finals: f([{ itemId: 'anchuang', label: '安床', date: '2027-01-05' }]) },
    ]));
    localStorage.setItem('huangli.zuoqi', JSON.stringify('2026-12-16'));
    const xs = dingDays('2026-12-22');
    expect(xs.slice(0, 2).map((x) => dingSay(x, '2026-12-22'))).toEqual(['今天是头七', '二七：12月29日']);
    expect(xs.filter((x) => x.name === '头七')).toHaveLength(1);
    expect(xs.filter((x) => !x.id.startsWith('zuoqi')).map((x) => `${x.name} ${x.date}`)).toEqual(['安葬 2027-01-11', '搬家入宅 2027-01-22', '安床 2027-01-23']);
    expect(dingSay(xs.find((x) => x.name === '安床')!, '2026-12-22')).toBe('离安床还有 32 天');
    expect(dingSay(xs.find((x) => x.name === '安葬')!, '2026-12-22')).toBe('安葬：1月11日');
  });
});
