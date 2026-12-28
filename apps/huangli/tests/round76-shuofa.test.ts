import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { EVENT_LIST, HIDDEN_EVENTS } from '../src/domain/almanacShared';
import { askSpan } from '../src/domain/askSpan';
import { searchEvents } from '../src/domain/eventSearch';

/** 一件事平常人怎么说（117 件、每件 15 种以上）、两个日子两件事、前后左右是地方还是时间、反着的动作：全排。平时抽着跑，ALL=1 全跑。 */
const T = '2026-12-28', NOW = new Date(`${T}T12:00:00`), ALL = !!process.env.ALL;
beforeAll(() => { vi.useFakeTimers({ now: NOW, toFake: ['Date'] }); });
afterAll(() => { vi.useRealTimers(); });
const rows = readFileSync('tests/fixtures/entry-says.tsv', 'utf8').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t'));
const pick = <X,>(xs: X[], n: number) => (ALL ? xs : xs.filter((_, i) => i % n === 0));
const span = (q: string) => { const s = askSpan(q, T); return s ? `${s.from}~${s.to}` : ''; };
const top = (q: string) => searchEvents(q, NOW).hits[0]?.id ?? '';
/** 一条太久会等不到回话，拆成小段 */
const parts = <X,>(name: string, xs: X[], size: number, f: (x: X) => string | null) => {
  for (let i = 0; i < xs.length; i += size) it(`${name} ${i / size + 1}`, async () => { await new Promise((r) => { setTimeout(r, 20); }); expect(xs.slice(i, i + size).map(f).filter(Boolean)).toEqual([]); });
};

describe('每件事的说法目录', () => {
  it('看得见的事一件不缺，每件不少于 15 种，不重样', () => {
    const ids = EVENT_LIST.map((e) => e.id).filter((e) => !HIDDEN_EVENTS.includes(e));
    expect(rows.map((r) => r[0]).filter((x) => x !== 'none').sort()).toEqual([...ids].sort());
    expect(rows.filter((r) => new Set(r.slice(1)).size < 15 || new Set(r).size !== r.length).map((r) => r[0])).toEqual([]);
  });
  /** 「说法=另一件」：两件都说得通的 */
  const says = rows.filter((r) => r[0] !== 'none').flatMap(([id, ...w]) => w.map((x) => { const [q, alt = ''] = x.split('='); return { q: q!, ok: [id!, ...alt.split('|')].filter(Boolean) }; }));
  const FRAME = ['X', 'X哪天好', '三月X', 'X 三月哪天', '帮忙看下X挑个日子', '下个月初八X行不行'];
  parts('进对', pick(FRAME.flatMap((f, k) => says.filter((_, i) => ALL || k === 0 || i % 5 === k - 1).map((x) => ({ ...x, q: f.replace('X', x.q) }))), 1), 400, ({ q, ok }) => (ok.includes(top(q)) ? null : `${q} → ${top(q)}`));
  it('没有单独一条的、反着的（填井不是挖井）：直说没有', () => {
    const none = rows.find((r) => r[0] === 'none')!.slice(1);
    expect(none.filter((q) => { const r = searchEvents(q, NOW); return r.hits.length || !r.none; })).toEqual([]);
    for (const [q, id] of [['撤灵位', 'chuling'], ['拆灶台', 'chaiwu'], ['猪圈推倒', 'chaiwu'], ['门面不租了', 'qiyue'], ['送走神像', 'chuhuo'], ['婚礼改期', 'jiaqu'], ['旧床扔了换张新床', 'anchuang'], ['把井填了盖房子', 'xiuzao']]) expect(top(q!), q).toBe(id);
  });
});

describe('两个日子两件事：问哪件就用哪件的日子', () => {
  const DAY = [['3月5号', '3月8号', '8号'], ['2月', '4月', '4月'], ['下周三', '下周五', '周五'], ['正月初八', '正月十六', '十六'], ['五一', '国庆', '国庆']];
  const E = [['搬家', 'banjia'], ['请客', 'yanke'], ['提车', 'qiyue'], ['理发', 'titou'], ['结婚', 'jiaqu'], ['开业', 'kaiye'], ['安床', 'anchuang'], ['领养狗', 'naquan'], ['上坟', 'saomu']];
  const F: [f: (A: string, a: string, B: string, b: string) => string, later: boolean][] = ['，', ' ', '。', ''].flatMap((c) => [
    ...['行吗', '合适吗', '好不好', '怎么样'].flatMap((q): typeof F => [[(A, a, B, b) => `${A}${a}${c}${B}${b}${q}`, true], [(A, a, B, b) => `${A}${a}${q}${c || '，'}${B}${b}`, false]]),
    [(A, a, B, b) => `${A}${a}${c}${B}${b}，${b}行吗`, true], [(A, a, B, b) => `${b}行不行，${A}${a}${c}${B}${b}`, true], [(A, a, B, b) => `${A}${a}${c}${B}${b}，先看${a}`, false], [(A, a, B, b) => `${A}${a}${c}${B}${b}`, false],
  ]);
  const all = DAY.flatMap(([A, B, b2]) => E.flatMap(([a, ea], i) => E.flatMap(([b, eb], j) => (i === j ? [] : F.map(([f, later]) => ({ q: f(A!, a!, b2!, b!), w: span(`${later ? B : A}搬家`), e: later ? eb! : ea! }))))));
  parts('全排', pick(all, 23), 300, ({ q, w, e }) => (span(q) === w && top(q) === e ? null : `${q} → ${span(q)} ${top(q)}`));
  it('前头是已经定了的事，从那天往后看；只是说周几的、说一段的不算两件', () => {
    const from = (q: string) => span(q).slice(0, 10);
    expect(from('我妈一月九号住院 哪天能手术')).toBe('2027-01-09'); expect(span('我妈一月九号住院 哪天能手术') > '2027-01-09~2027-01-31').toBe(true);
    expect(from('3月2号交房，哪天装修好')).toBe('2027-03-02'); expect(from('女儿六月毕业，暑假去日本玩')).toBe('2027-07-01');
    expect(span('5月2号结婚，哪天染头发').slice(11)).toBe('2027-05-01');
    expect(span('二月份想开张 周六日最好')).toBe('2027-02-01~2027-02-28'); expect(span('腊月十五到腊月二十五哪天剪头')).toBe('2027-01-22~2027-02-01'); expect(span('年底回国探亲，几号启程比较吉利')).toBe('2026-12-28~2026-12-31');
  });
});

describe('「前」「后」是地方还是时间', () => {
  const P = '坟 墓 碑 门 店 屋 房 神 佛 灵 庙 院 楼 窗 床 灶 门口 牌位'.split(' '), V = '种树 摆花 烧纸 上香 磕头 装灯 修路 放炮'.split(' ');
  const all = P.flatMap((p) => ['前', '后'].flatMap((s) => V.flatMap((v) => [['三月', '2027-03-01~2027-03-31'], ['下周六', '2027-01-09~2027-01-09'], ['', '']].flatMap(([t, w]) => [`${t}在${p}${s}${v}`, `想去${p}${s}${v}${t ? ` ${t}` : ''}`].map((q) => ({ q, w: w! }))))));
  parts('全排', pick(all, 5), 600, ({ q, w }) => (span(q) === w ? null : `${q} → ${span(q)}`));
  it('真说时间的照旧', () => { expect(span('三月前搬')).toBe('2026-12-28~2027-02-28'); expect(span('过年前院子要弄好').slice(11)).toBe('2027-02-05'); });
});

describe('过寿、坟上的东西、过节、仲裁', () => {
  it('给谁过几十，是祝寿；碑、坟头、墓门坏了不是「坏了就修」', () => {
    for (const q of ['二月初五给奶奶过八十', '我爸过六十', '给外婆做七十', '爷爷过六十六请客', '妈妈满八十岁']) expect(top(q), q).toBe('yanke');
    for (const q of ['爷爷的墓碑裂了 哪天换一块', '石碑倒了重新立']) expect(top(q), q).toBe('libei');
    for (const q of ['坟头塌了修一修', '墓门坏了要换', '坟上的围栏坏了 哪天修', '祖坟裂了补一补']) expect(top(q), q).toBe('gaizang');
  });
  it('「中秋哪天好」怎么问都和单说「中秋」一样答', () => {
    for (const f of ['中秋', '端午', '重阳', '元宵', '腊八']) { const one = searchEvents(f, NOW).none; expect(one).toMatch(/不用另挑/); for (const q of [`${f}哪天好`, `想问一下${f}哪天好呀`, `${f}节哪天合适`, `今年${f}哪天好`]) expect(searchEvents(q, NOW).none, q).toBe(one); }
  });
  it('仲裁直接进打官司；羊圈头一件不是牛栏', () => {
    for (const q of ['被公司辞退 去仲裁', '公司拖欠工资，下周想去仲裁']) { const r = searchEvents(q, NOW); expect(r.hits[0]?.id, q).toBe('susong'); expect(r.maybe, q).toBeUndefined(); }
    expect(top('羊圈修补')).toBe('xiuzao');
  });
});
