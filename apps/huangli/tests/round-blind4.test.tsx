// @vitest-environment jsdom
/** 盲审第四轮改过的几处。资料虚构。 */
import { expect, it } from 'vitest';
import { teaserOf } from '../server/almanac';
import { chainOf, sameErrand } from '../src/domain/after';
import { goSay } from '../src/domain/drive';
import { prepOf } from '../src/domain/nextThing';

it('填的出门钟点正是盘上的凶时，不说「照常走就行」（v02m-1）', () => {
  const s = goSay('18:00', '9–11 点', '钟点挑午时（11–13 点，中午）', false, '7–9、17–19 点');
  expect(s).not.toContain('照常走就行');
  expect(s).toContain('没定的改到 11–13 点');
  expect(goSay('13:30', '9–11 点', '', false, '7–9 点')).toContain('照常走就行');
});

it('二月只有「平」、头一个是大年初一：荐后面那天，天数加得拢（v01f-1、3）', () => {
  const t = teaserOf('2027-02', 'banjia', undefined, '2026-12-30', undefined, undefined, false, '2026-12-30', undefined, 'now', undefined, undefined, new Set(['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08'])) as { best?: { date: string }; none?: string; days?: { date: string }[] };
  expect(t.best?.date).toBe('2027-02-20');
  expect(t.none).toMatch(/^除去不便办的 4 天，其余 23 天/);
});

it('搬宿舍不叫人过户、约搬家公司（v01f-2）', () => {
  expect(JSON.stringify(prepOf('搬宿舍', 'banjia'))).not.toMatch(/过户|搬家公司|柜子/);
  expect(chainOf('搬宿舍', 'banjia')).toBeUndefined();
  expect(chainOf('搬家', 'banjia')).toBeTruthy();
});

it('退租、提车、签租约各记各的，定一件不冲掉另一件（v06f-1）', () => {
  for (const [a, b] of [['退租', '签租约'], ['签租约', '退租'], ['提新车', '签租约'], ['退租', '签约'], ['签约', '退租'], ['过户', '提车']]) expect(sameErrand(a, b), `${a}/${b}`).toBe(false);
  for (const [a, b] of [['', '退租'], ['签租约', '签约'], ['租房', '签租约'], ['提新车', '买车'], ['理发', '染发']]) expect(sameErrand(a, b), `${a}/${b}`).toBe(true);
  expect(JSON.stringify(prepOf('退租', 'qiyue'))).toMatch(/押金/);
  expect(JSON.stringify(prepOf('退租', 'qiyue'))).not.toMatch(/户口本/);
});

it('单子上不叫过世的人「当天也留意」（v09m-3）；竖造按起造吉日看，不写「上梁」（v05m-3）', async () => {
  const p = await import('../src/domain/pro');
  const c = { ...p.newCommission('sangshi', '2027-01'), home: true, wangRole: '亡者' as const, wangBirth: '1944-06-10', items: ['anzang'], choices: { anzang: { date: '2027-01-23' } } };
  const say = p.chongNamedLine(c, 'anzang', '2027-01-23', '壬寅', true);
  expect(say).toContain('和亡者（属猴）相冲');
  expect(say).not.toMatch(/亡者[^；]*留意/);
  expect(p.KE_TYPES.zaozang.items.find((x) => x.id === 'shuzao')!.label).not.toContain('上梁');
});

it('婚礼提前以后，安床、过大礼落到后面的要说出来；先婚礼后领证的不说（v03m-1）', async () => {
  const { fixDay } = await import('../src/services/homeLine'), { lateNow } = await import('../src/services/order');
  localStorage.clear();
  fixDay('anchuang', '2027-01-14'); fixDay('dinghun', '2027-01-15', '过大礼'); fixDay('jiaqu', '2027-02-20', '领证');
  const late = (date: string) => lateNow({ event: 'jiaqu', name: '婚礼', date }, '2026-12-30').map((x) => x.date);
  expect(late('2027-01-11')).toEqual(['2027-01-14', '2027-01-15']);
  expect(late('2027-01-23')).toEqual([]);
  localStorage.clear();
});

it('见网友、避孕、逃学不给日子（v14f）；按国内日期定的，「我的」照国内的今天数（v19m-2）', async () => {
  const { searchEvents } = await import('../src/domain/eventSearch');
  for (const [q, w] of [['见网友', '叫大人陪着'], ['奔现', '人多的地方'], ['避孕', '问医生'], ['約炮', '都成年'], ['逃课', '信得过的大人']]) { const r = searchEvents(q); expect([r.hits.length, r.meet, r.extra], q).toEqual([0, undefined, undefined]); expect(r.none, q).toContain(w); }
  expect(searchEvents('手游').none).toContain('日常小事');
  expect(searchEvents('约会').meet).toBe(true);
});
