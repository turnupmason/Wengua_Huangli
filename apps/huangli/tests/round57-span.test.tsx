import { describe, expect, it } from 'vitest';
import { answerTeaser } from '../server/almanac';
import { askHour, askMiss, askSpan, bits, inSpan, splitOff } from '../src/domain/askSpan';
import { cardBase, cardRows, nearBetter, type CardOpts } from '../src/domain/pickCard';
import type { Teaser } from '../src/services/api';

/** 说了时间的：服务器给的每一个日子、卡上每一行，都在他说的时间里；真没有的写明，另给的那天在外头 */
const EV = ['banjia', 'jiaqu', 'anzang', 'kaiye', 'chuxing', 'titou', 'qiyue', 'zhuangxiu', 'anchuang', 'dongtu', 'yanke', 'maifang', 'namao', 'zuoce'];
const SAY = ['春分以后', '避开春节', '初六或者十六', '年三十之前', '春节前', '月底前', '三月之前', '下周二和下周四', '9号或者19号', '尾数是8的日子', '双数日子 明年三四月', '单数日子 下个月', '周末', '工作日 下个月', '避开周末 年前', '农历二月', '正月初八或初十', '立夏以后', '国庆前后', '这周五或者下周五', '一月或者三月', '明年第二季度', '2月不要 3月也不要', '只有周二有空', '下下周', '五一', '避开初一十五', '过完元宵', '两个月之内', '清明节不去 别的日子'];
const isoIn = (x: unknown, path = ''): [string, string][] => typeof x === 'string' ? (/^\d{4}-\d\d-\d\d$/.test(x) ? [[path, x]] : []) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => isoIn(v, `${path}.${k}`)) : [];
const ask = (ev: string, q: string, today: string, scope: string) => {
  const span = askSpan(q, today), off = splitOff(q, today).off, hr = askHour(q), m = (span && span.from > today ? span.from : today).slice(0, 7);
  const p: Record<string, string> = { m, e: ev, from: today, scope, ...(ev === 'jiaqu' ? { b: '子', g: '丑' } : {}), ...(off ? { off: bits(m, 1096, off.ok) } : {}), ...(span ? { sp: bits(m, 400, (d) => inSpan(span, d)) } : {}), ...(hr ? { hr: `${hr.a}-${hr.b}` } : {}) };
  const r = answerTeaser((k) => p[k] ?? null, new Date(`${today}T02:00:00Z`));
  expect(r.status, `${q} ${ev}`).toBe(200);
  return { span, off, m, t: r.body as Teaser };
};
describe('推出来的日子守住他说的时间', () => {
  for (const today of ['2026-12-28', '2027-03-10', '2027-08-20']) it(`从 ${today} 看`, () => {
    const bad: string[] = [];
    let outs = 0, days = 0;
    SAY.forEach((q, i) => EV.forEach((ev, j) => {
      if ((i + j) % 3 || !(askSpan(q, today) || splitOff(q, today).off)) return; // 每样都搭到，不全乘开；已经过去的那段不算
      const now = ask(ev, q, today, 'now'), t = { ...now.t, year: ask(ev, q, today, 'year').t.year } as Teaser, { span, off, m } = now, none = t.out !== undefined;
      const ok = (d: string) => (!off || off.ok(d)) && (!span || none || inSpan(span, d));
      const { out, ...rest } = t, o: CardOpts = { ...cardBase(ev, m === today.slice(0, 7) ? today : `${m}-01`), month: m, today, weekend: (d) => new Date(d).getUTCDay() % 6 === 0 }, cards = [...cardRows(t, o).map((c) => c.day.date), nearBetter(t, o)?.d ?? []];
      for (const [p, d] of [...isoIn(rest), ...cards.map((d) => ['卡', d] as [string, string])]) { days++; if (!ok(d)) bad.push(`${q} ${ev} ${p} ${d}`); }
      if (none) { outs++; if (out && (span && inSpan(span, out.date) || (off && !off.ok(out.date)) || out.date < today)) bad.push(`${q} ${ev} 另给 ${out.date}`); }
    }));
    expect(bad).toEqual([]);
    expect(days).toBeGreaterThan(200);
    expect(outs).toBeGreaterThan(0);
  });
});

describe('几点以后能办的', () => {
  it('推的那天，那段时间真有能用的钟点；一天都没有的说没按上', () => {
    for (const [q, ev] of [['下个月 下午', 'banjia'], ['上午 二月份', 'kaiye'], ['三点以后', 'qiyue'], ['下班后 下个月', 'titou'], ['晚上 1月', 'banjia'], ['周末下午', 'banjia'], ['上午', 'jiaqu'], ['下午', 'anzang']]) {
      const { t } = ask(ev, q, '2026-12-28', 'full'), hr = askHour(q)!;
      if (t.hrOut) { expect(t.inHr, q).toBeUndefined(); continue; }
      for (const d of [t.best, t.lead, t.near, t.weekend, t.year?.near]) {
        if (!d) continue;
        const [a, b] = /(\d+)–(\d+) 点/.exec(d.hour ?? '')!.slice(1).map(Number);
        expect(a >= hr.a && b <= hr.b, `${q} ${ev} ${d.date} ${d.hour}`).toBe(true);
      }
      expect(Array.isArray(t.inHr), q).toBe(true);
    }
  });
  it('坏的时间参数不收', () => {
    const get = (o: Record<string, string>) => answerTeaser((k) => ({ m: '2027-01', e: 'banjia', ...o } as Record<string, string>)[k] ?? null, new Date('2026-12-28T02:00:00Z')).status;
    expect([get({ sp: 'xyz' }), get({ off: 'f'.repeat(301) }), get({ hr: '9' }), get({ hr: '9-11' })]).toEqual([400, 400, 400, 200]);
  });
});
describe('话里的时间怎么认', () => {
  const T = '2026-12-28', span = (q: string) => { const s = askSpan(q, T); return s && (s.days ? s.days.map((d) => d.slice(5)).join(' ') : `${s.from} ${s.to}`); };
  it('分开的几天不当成一段；某天以后、以前不漏', () => {
    expect(span('初六或者十六开店')).toBe('01-13 01-23 02-11 02-21');
    expect(span('下周二和下周四哪天面试好')).toBe('01-05 01-07');
    expect(span('9号或者19号开张')).toBe('01-09 01-19');
    expect(span('一月或者三月搬家')!.split(' ')).toHaveLength(62);
    expect(span('春分以后安葬')).toBe('2027-03-22 2027-04-20');
    expect(span('年三十之前安床')).toBe('2026-12-28 2027-02-04');
    expect(span('春节前剪头发')).toBe('2026-12-28 2027-02-05');
    expect(span('明年第二季度搬家')).toBe('2027-04-01 2027-06-30');
    expect(span('1.8号到1.12号装修')).toBe('2027-01-08 2027-01-12');
    expect(span('4月以后再开工装修')).toBe('2027-04-01 2027-06-30');
    expect(span('4个月以后搬家')!.slice(0, 7)).toBe('2027-04');
    expect(span('农历二月和三月哪天开业')).toBe('2027-03-08 2027-05-05');
    expect(span('下周四面试还是下周五面试')).toBe('01-07 01-08');
    expect(span('今年最后几天去提车')).toBe('2026-12-28 2026-12-31');
  });
  it('尾数、双数、避开春节连除夕', () => {
    const off = (q: string) => splitOff(q, T).off!;
    expect(['2027-01-08', '2027-01-18', '2027-01-10'].map(off('尾数是8的日子开业').ok)).toEqual([true, true, false]);
    expect(['2027-01-08', '2027-01-09'].map(off('双数日子搬家').ok)).toEqual([true, false]);
    expect(['2027-02-05', '2027-02-06', '2027-02-20'].map(off('避开春节去旅行').ok)).toEqual([false, false, true]);
    expect(['2027-02-10', '2027-03-10'].map(off('正月不能剃头 那哪天剃').ok)).toEqual([false, true]);
    expect(splitOff('红单日期', T).off).toBeNull();
    expect(['2027-01-07', '2027-01-08'].map(off('周一到周四安排搬家').ok)).toEqual([true, false]);
    expect(['2027-01-22', '2027-01-26'].map(off('1月20到25号出差不在 哪天搬家').ok)).toEqual([false, true]);
  });
  it('几点；按不上的条件说得出是哪一样', () => {
    expect(askHour('下午能搬家的日子')).toEqual({ a: 13, b: 19, say: '下午' });
    expect(askHour('三点以后提车')).toMatchObject({ a: 15, b: 23 });
    expect(askHour('明天搬家')).toBeNull();
    expect(['不下雨的日子搬家', '人少的时候领证', '不冲孩子的日子搬家', '过完生日再搬家'].map((q) => askMiss(q, T))).toEqual(['不下雨', '人少', '不冲孩子', '过完生日']);
    expect(['生日聚会', '避开周末搬家', '明天会下雨吗', '发工资'].map((q) => askMiss(q, T))).toEqual(['', '', '', '']);
  });
  it('一天一位的那份，两头对得上', () => { expect(bits('2027-01', 8, (d) => d === '2027-01-01' || d === '2027-01-08')).toBe('81'); });
});
