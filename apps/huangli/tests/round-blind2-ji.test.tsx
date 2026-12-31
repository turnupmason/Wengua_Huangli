// @vitest-environment jsdom
/** 盲审第二轮「推算、付款」改过的几处（s21f、s22m、s23m、s24m、s28m、s19m）。资料虚构。 */
import { beforeAll, describe, expect, it } from 'vitest';
import { benming } from '../src/domain/benming';
import { carefulDays } from '../src/ui/dianji/tools/BenmingTool';
import { hunDay, hunSwap, type HunNear } from '../src/ui/dianji/tools/HehunTool';
import { laterOf } from '../src/ui/dianji/tools/XiufangTool';
import { mingOf } from '../src/domain/wojia';
import { inOnly } from '../src/domain/drive';
import { hourRow, tripWay } from '../src/domain/tripWay';
import { folkAsk } from '../src/domain/folkAsk';
import { trialSteps } from '../src/ui/AccountSheet';
import { trialNote } from '../src/domain/products';
import { readyLate } from '../src/ui/dianji/toolBase';
import type { ZiliaoHour } from '../src/domain/almanacShared';

beforeAll(async () => { await readyLate(); }, 60_000);

it('本命与流年：最近的冲日和最重的冲日分开列，过了的不列（s22m-4、s24m-10、s28m-6）', () => {
  const a = carefulDays('丙子', benming('丙子', 2026, 1996), '2026-12-30');
  expect(a).toEqual({ near: ['2027-01-03', '2027-01-15', '2027-01-27'], heavy: ['2027-01-03'], both: ['2027-01-03'], n: benming('丙子', 2026, 1996).jiri.filter((j) => j.kind.startsWith('天克')).flatMap((j) => j.dates).length, left: a.left });
  const b = carefulDays('丙子', benming('丙子', 2027, 1996), '2026-12-30');
  expect([b.near[0], b.heavy[0]]).toEqual(['2027-01-03', '2027-02-20']); // 最近的不在最重的里头，两样都给
  expect(carefulDays('丙子', benming('丙子', 2025, 1996), '2026-12-30')).toEqual({ near: [], heavy: [], both: [], n: 0, left: 0 });
});

describe('合婚：介意时辰的换哪天（s23m-M1）', () => {
  const d = (date: string, x: Partial<HunNear> = {}): HunNear => ({ date, tier: '次吉', ...x });
  it('只剩晚上能接亲的不荐，荐离得最近、什么讲究都没有的', () => {
    expect([hunDay({ only: '接亲只有 19–21 点能用' }), hunDay({ only: '接亲只有 7–9 点、19–21 点能用' }), hunDay({ only: '' })]).toEqual([false, true, true]);
    const bad = d('2027-02-26', { hour: '相刑' }), night = d('2027-03-08', { only: '接亲只有 19–21 点能用' }), far = d('2028-05-09'), near = d('2027-04-10');
    expect(hunSwap(bad, [bad, night, far, near])).toBe(near);
    expect(hunSwap(bad, [bad, night])).toBeUndefined();
  });
});

it('修房动土：几边能动的日子不一样，分开说；一年里落在出生年上的跳过（s28m-2、5）', () => {
  const f = { shan: '子', where: '' as const };
  const s = laterOf(2026, 11, ['未', '坤', '申'], f, '2026-12-30');
  expect(s).toMatch(/最早.*能动/);
  expect(laterOf(2026, 11, ['坤'], f, '2026-12-30', () => true)).not.toMatch(/最早/);
  const who = [{ name: '你', gz: '癸亥' }, { name: '小满', gz: '癸亥', kid: true }] as never;
  const hit = ['正北', '西南', '正东', '东南', '西北', '正西', '东北', '正南', '中', '坎', '坤', '震', '巽', '乾', '兑', '艮', '离'].flatMap((g) => mingOf(who, 2026, g));
  expect(hit).toContain('你'); expect(hit).not.toContain('小满'); // 小孩不算
});

describe('出行：白天只有一两段能用的（s19m-4、s28m-18）', () => {
  it('填的钟点在不在那一段里', () => {
    expect([inOnly('07:30', '只有 7–9 点能用'), inOnly('09:30', '只有 7–9 点能用'), inOnly('22:20', '只有 22:10–23 点能用')]).toEqual([true, false, true]);
  });
  it('表里写明这个时辰冲谁，不说「这天冲家里人」', () => {
    const hours = [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi) => ({ zhi, verdict: '平', notes: [] })) as unknown as ZiliaoHour[];
    const w = tripWay('', hours, new Set(['巳']), '', undefined, { 巳: '你' });
    expect(hourRow('巳', w).say).toContain('（这个时辰冲你）');
    expect(hourRow('巳', tripWay('', hours, new Set(['巳']), '')).say).toContain('（这个时辰冲家里人）');
  });
});

it('付款页：App 里几处说的取消期限是同一个；写明最晚哪天、每个账户一次（s21f-1、8）', () => {
  const app = trialSteps(7, true, '2027-01-06').join('');
  expect(app).toContain('至少提前 24 小时'); expect(app).toContain('最晚1月4日'); expect(app).toContain('只能试一次');
  expect(trialNote(true)).not.toContain('在那之前取消不收钱');
  expect(trialSteps(7, false, '2027-01-06').join('')).not.toContain('最晚');
});

it('搜「抽签」答的是庙里抽签，不当没找到（s14f-6）', () => {
  for (const q of ['抽签', '庙里抽签', '抽签灵吗']) expect(folkAsk(q, new Date(2026, 11, 30))?.say, q).toMatch(/^求签/);
  expect(folkAsk('抽签分房', new Date(2026, 11, 30))?.say ?? '').not.toMatch(/^求签/);
});
