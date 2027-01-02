import { describe, expect, it } from 'vitest';
import { workAlt, workSay } from '../src/domain/altDay';
import { zeriPage } from '../server/zeri';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { publishedHoliday } from '../src/domain/holidayTables';
import { eventMonth, tzFnOf } from '../server/almanac';
import { isLore, plainTip, zxPlain } from '../src/ui/ProView';
import { nearOrder, lateDay } from '../src/domain/pro';
import { SHAN_24 } from '../server/shan';
import { TIERS, noHourDay, tierOf } from '../src/domain/almanacShared';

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
  it('清明开业：按事页、按月页提到 4月5日 的地方都接同一句，介意的用 6月10日（p34-N1、p34-5）', () => {
    const say = '这天是清明，民间少办喜事，介意的用6月10日（周四，上吉）'; // 1.43.0：5月24日从次吉降成平，往后头一个好日子是 6月10日
    for (const [url, now] of [['/zeri/kaiye', '2026-12-22'], ['/zeri/kaiye', '2027-02-10'], ['/zeri/kaiye/2027-04', '2026-12-22'], ['/zeri/kaiye/2027-03', '2026-12-22'], ['/zeri/kaigong', '2026-12-22']]) {
      const r = zeriPage(url, false, new Date(`${now}T04:00:00Z`));
      expect(r.status, url).toBe(200);
      const h = r.html.replace(/<\/?span[^>]*>/g, '').replace(/这天是清明，大陆(、港澳台都)?放假；/g, '这天是清明，'); // 大日期那张卡把放假并进同一句（第三十三批）
      // 大日期、开工页「出了正月」那行都接；全年一览、按月列表一行一天，只在小字里写「清明」（第三十三批 7.05 改版）
      const n = h.match(/(class="d">(<small>2027年<\/small>)?|出了正月<\/b>)4月5日/g)?.length ?? 0;
      expect(h.split(say).length - 1, url + now).toBe(n);
      expect(n, url + now).toBeGreaterThan(0);
    }
  }, 60000);
});

describe('日课单', () => {
  it('朝向老讲究：说得出是哪一条，程序没算的不说「这天逢」（二十四山 × 安葬、起房 × 半年）', () => {
    let n = 0;
    for (const shan of SHAN_24.filter((_, i) => i % 3 === 0)) for (const ev of ['anzang', 'xiuzao', 'banjia'] as const) for (const m of ['2027-01', '2027-04', '2027-08'])
      for (const d of eventMonth(m, ev, undefined, { gz: '甲子', shan, fen: shan, jian: '' } as never).days) {
        const notes = [...(d.zonghe?.xz?.notes ?? []), ...d.cautions];
        for (const done of [true, false]) {
          const t = zxPlain(notes, '房子', done);
          expect(t).not.toMatch(/另有一条讲究|一条老讲究（|勾绞、土禁、八座冰消/);
          if (t) n++;
        }
      }
    expect(n).toBeGreaterThan(50);
    expect(isLore('另有几种讲究（勾绞、土禁、八座冰消）这里没有算')).toBe(true);
    for (const x of ['另有几种讲究（勾绞、土禁、八座冰消）这里没有算，讲究的人家可以再请师傅看', '另有勾绞、土禁、八座冰消等讲究，在意的可以再请懂行的人看', '勾绞、土禁、八座冰消这几样讲究这里没算，在意的可以再请懂行的人看']) expect(zxPlain([x], '房子')).toBe('');
  }, 120000);
  it('开业接在签约后面：次吉、只有早上能用的，不排到平后面（p18-2、v12-N1）', () => {
    const days = eventMonth('2027-01', 'kaiye', undefined, undefined, tzFnOf('America/Los_Angeles')!).days.filter((d) => ['上吉', '次吉', '平'].includes(tierOf(d)));
    const o = nearOrder(days).filter((d) => !noHourDay(d));
    const firstPing = o.findIndex((d) => tierOf(d) === '平');
    expect(o.slice(firstPing).every((d) => tierOf(d) === '平')).toBe(true);
    expect(o.some((d) => lateDay(d) && ['上吉', '次吉'].includes(tierOf(d)))).toBe(true); // 真有只剩一两个时辰的好日子
    expect(TIERS.indexOf(tierOf(o[0]))).toBeLessThan(2);
  });
  it('光说「别动工、要回避」的两句改成白话', () => {
    for (const m of ['2027-01', '2027-02', '2027-03']) for (const ev of ['banjia', 'zhuangxiu', 'xiuzao', 'anzang', 'chubin'] as const) for (const d of eventMonth(m, ev).days) for (const c of d.cautions) {
      if (c.startsWith('这天日游神')) expect(plainTip(c)).toContain('怕惊动');
      if (c.startsWith('老规矩：当天有几种生年')) expect(plainTip(c)).toContain('核对单');
    }
  });
});
