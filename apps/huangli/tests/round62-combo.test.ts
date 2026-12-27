import { describe, expect, it } from 'vitest';
import { answerTeaser } from '../server/almanac';
import { askSpan, bits, inSpan, splitOff } from '../src/domain/askSpan';
import { hears, searchEvents } from '../src/domain/eventSearch';
import { isUnsure } from '../src/domain/qiuzhu';
import { cardBase, cardRows, type CardOpts } from '../src/domain/pickCard';
import type { Teaser } from '../src/services/api';

/** 月份 × 星期 × 起止 × 避开 × 事 × 口气，随机搭（第十轮盲测）：每样自己先写死是哪些天，搭起来只能是交集。 */
const T = '2026-12-28', DAY = 864e5, add = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
type Rule = (d: string) => boolean;
const between = (a: string, b: string): Rule => (d) => d >= a && d <= b, wk = (...n: number[]): Rule => (d) => n.includes(new Date(d).getUTCDay());
const MON: [string, Rule][] = [
  ['1月', between('2027-01-01', '2027-01-31')], ['下个月', between('2027-01-01', '2027-01-31')], ['二月份', between('2027-02-01', '2027-02-28')], ['2027年3月', between('2027-03-01', '2027-03-31')], ['明年四月', between('2027-04-01', '2027-04-30')], ['五月里', between('2027-05-01', '2027-05-31')],
  ['农历二月', between('2027-03-08', '2027-04-06')], ['腊月里头', between('2027-01-08', '2027-02-05')], ['正月', between('2027-02-06', '2027-03-07')], ['一月下旬', between('2027-01-21', '2027-01-31')], ['二月上半月', between('2027-02-01', '2027-02-15')], ['3月的下半月', between('2027-03-16', '2027-03-31')], ['3月上旬', between('2027-03-01', '2027-03-10')], ['明年上半年', between('2027-01-01', '2027-06-30')],
  ['1月10号到2月20号', between('2027-01-10', '2027-02-20')], ['从立春到清明', between('2027-02-04', '2027-04-05')], ['元旦到除夕之间', between('2027-01-01', '2027-02-05')], ['正月初五到二月初二', between('2027-02-10', '2027-03-09')], ['雨水到谷雨', between('2027-02-19', '2027-04-20')], ['4月1号之前', between(T, '2027-03-31')], ['春节前', between(T, '2027-02-05')], ['2月20号以后3月10号以前', between('2027-02-21', '2027-03-09')], ['过完元宵之后', between('2027-02-21', '2027-03-22')], ['下下个月', between('2027-02-01', '2027-02-28')], ['1月20号到月底', between('2027-01-20', '2027-01-31')], ['今年年底到明年二月底', between(T, '2027-02-28')], ['三月以内', between(T, '2027-03-31')], ['', () => true],
];
const WK: [string, Rule][] = [['周六', wk(6)], ['每个礼拜天', wk(0)], ['周末', wk(0, 6)], ['工作日', wk(1, 2, 3, 4, 5)], ['每周二周四', wk(2, 4)], ['只有星期三有空', wk(3)], ['避开周末', wk(1, 2, 3, 4, 5)], ['除了周一都行', wk(0, 2, 3, 4, 5, 6)], ['不要星期五', wk(0, 1, 2, 3, 4, 6)], ['', () => true], ['', () => true]];
const TAIL: [string, Rule][] = [['奇数日', (d) => +d.slice(8) % 2 === 1], ['双号', (d) => +d.slice(8) % 2 === 0], ['尾数是8的日子', (d) => d.endsWith('8')], ['避开13号', (d) => !d.endsWith('-13')], ['不要4号14号24号', (d) => !d.endsWith('4')], ['不要十三号', (d) => !d.endsWith('-13')], ['不要带4的日子', (d) => !d.slice(8).includes('4')], ['逢十的日子', (d) => d.endsWith('0')], ['3号到7号不行', (d) => +d.slice(8) < 3 || +d.slice(8) > 7], ['', () => true], ['', () => true], ['', () => true]];
const EV: [string, string][] = [['搬家', 'banjia'], ['开业', 'kaiye'], ['剪头发', 'titou'], ['给孩子办满月酒', 'manyue'], ['签合同', 'qiyue'], ['装修', 'zhuangxiu'], ['出远门', 'chuxing'], ['领养一只猫', 'namao'], ['把祖坟迁了', 'gaizang'], ['把猪圈盖好', 'zhujuan'], ['带孩子去拔牙', 'qiuyi'], ['请同事吃火锅', 'yanke'], ['给鱼塘清淤', 'kaitang'], ['学开挖掘机', 'xueyi'], ['考科二', 'kaoshi'], ['给我爸办寿宴', 'yanke']];
const MOOD = ['', '想', '哪天好', '行不行', '合适不', '帮我看看'];
let seed = 20261228;
const pick = <X,>(xs: X[]): X => xs[(seed = (seed * 1103515245 + 12345) % 2147483648) % 7919 % xs.length];
const made = Array.from({ length: 1500 }, () => {
  const m = pick(MON), w = pick(m[0] ? WK : WK.slice(3) /* 光说「周六」是往后头一个，不是每个周六 */), t = pick(TAIL), e = pick(EV), mood = pick(MOOD), parts = [m[0], w[0], t[0]].filter(Boolean), last = `${mood.length < 2 ? mood : ''}${e[0]}`;
  const q = [...(pick([0, 1]) ? [parts.join(' '), last] : [last, parts.join('，')]), mood.length < 2 ? '' : mood].filter(Boolean).join(' ');
  return { q, e: e[1], ok: (d: string) => m[1](d) && w[1](d) && t[1](d), timed: parts.length > 0 };
});
describe('时间是几样条件的交集', () => {
  it('一千五百句：认出来的日子和写死的一天不差，事也进得对', () => {
    const bad: string[] = [];
    for (const x of made) {
      const span = askSpan(x.q, T), off = splitOff(x.q, T).off, r = searchEvents(x.q, new Date(`${T}T12:00:00`));
      const got = Array.from({ length: 180 }, (_, i) => add(T, i)).filter((d) => ((!span || inSpan(span, d)) && (!off || off.ok(d))) !== x.ok(d));
      if (got.length) bad.push(`${x.q}：${got.slice(0, 3).join(' ')} … ${got.length}`);
      if (r.none || r.hits[0]?.id !== x.e) bad.push(`${x.q} → ${r.none ?? r.hits[0]?.id}`);
      if (!hears(x.q) && x.timed && !isUnsure(x.q) /* 求助认词那头要先问的 */) bad.push(`${x.q} 还要问`);
    }
    expect(bad).toEqual([]);
  });
  it('卡上每一行、默认那天都在他说的时间里；没有的写明', () => {
    const bad: string[] = [];
    for (const x of made.filter((x, i) => x.timed && i % 9 === 0)) {
      const span = askSpan(x.q, T), off = splitOff(x.q, T).off, m = (span && span.from > T ? span.from : T).slice(0, 7);
      const p: Record<string, string> = { m, e: x.e, from: T, scope: 'full', ...(off ? { off: bits(m, 1096, off.ok) } : {}), ...(span ? { sp: bits(m, 400, (d) => inSpan(span, d)) } : {}) };
      const t = answerTeaser((k) => p[k] ?? null, new Date(`${T}T02:00:00Z`)).body as Teaser, o: CardOpts = { ...cardBase(x.e, m === T.slice(0, 7) ? T : `${m}-01`), month: m, today: T, weekend: (d) => new Date(d).getUTCDay() % 6 === 0 };
      if (t.out !== undefined) { if (t.out && cardRows(t, o)[0].day.date !== t.out.date) bad.push(`${x.q} 上面说 ${t.out.date}，卡上头一行 ${cardRows(t, o)[0].day.date}`); if (t.out && x.ok(t.out.date)) bad.push(`${x.q} 说没有，${t.out.date} 却在里头`); continue; }
      for (const d of [t.best, t.lead, t.near, t.weekend, t.year?.near, ...(t.days ?? []), ...cardRows(t, o).map((c) => c.day)]) if (d && !x.ok(d.date)) bad.push(`${x.q} 荐 ${d.date}`);
    }
    expect(bad).toEqual([]);
  });
});
