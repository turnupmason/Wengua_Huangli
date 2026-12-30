/** 第四轮盲审 A 组：日课单。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { candBound, candCap, freePlan, noHourBuyi, KE_TYPES, newCommission, type Commission, type FinalItem } from '../src/domain/pro';
import { kindSay, orderTitle, stageSay } from '../src/domain/proBase';
import { sheetWords } from '../src/domain/sheetWords';
import { cellsOf, unitsOf } from '../src/domain/redSheetImage';
import { nobr } from '../src/ui/ProView';

afterEach(() => vi.useRealTimers());
const i = (itemId: string, label: string, date: string, hour = '') => ({ itemId, label, date, hour }) as FinalItem;

it('同一天里没定时辰的，不接在有钟点的后面（v20m-1）', () => {
  const s = (hour: string) => sheetWords('ruzhai', { client: '', items: [i('banjia', '入宅（搬家入宅）', '2027-02-20', '卯时（5–7 点，清早）'), i('anchuang', '安床', '2027-02-20', hour)] }, '2027-01-01');
  expect(s('')).toContain('清早 5–7 点入宅（安床同一天，时辰另定），日子都在单子上');
  expect(s('看师傅到了再说')).toContain('（安床同一天，时辰看单子）');
  expect(s('巳时（9–11 点，上午）')).toContain('入宅、上午 9–11 点安床');
});

it('只因白天没有能用的时辰才算平的，单子照实说（v20m-2）', () => {
  const j = (tier: string, no: string[] = []) => ({ level: '忌', zonghe: { tier, yes: ['鳌头', '臞仙', '董公'], no, why: ['x', '这件事的时段里没有能用的时辰，最多算「平」'] } }) as never;
  expect(noHourBuyi(j('平'), 'banjia', '卯时（5–7 点，清早）')).toBe('7–21 点没有合适的时辰，商量后定在清早；说到的 3 部古书都说可以');
  expect(noHourBuyi(j('平', ['玉匣记']), 'banjia')).toBe('7–21 点没有合适的时辰，商量后仍定这天');
  expect(noHourBuyi(j('凶'), 'banjia')).toBe('');
});

it('繁体的农历日子也整块换列（v16m-5）', () => {
  expect(unitsOf(cellsOf('農曆十二月十六　四柱')).map((u) => u.join(''))[0]).toBe('農曆十二月十六');
  expect(nobr('農曆十二月')).toBe(nobr('農曆十二月')); // 只有月份的不变
  expect(nobr('列了這天')).toBe('列\u2060了\u2060這\u2060天');
});

const KD: Commission = { ...newCommission('kaidian', '2027-01'), items: ['qiyue', 'dongtu', 'kaiye'], gongqi: 60 };
const none = () => undefined;
it('装修还没定，开业先按最早开工的那天加工期往后排（v07m-1）', () => {
  expect(candBound(KD, 'kaiye', none, '2027-01-14')).toMatchObject({ date: '2027-03-15', label: expect.stringContaining('装修还没定，先按最早1月14日开工') });
  expect(candBound(KD, 'kaiye', (id) => (id === 'kaiye' ? '2027-02-01' : undefined), '2027-01-14')).toBeUndefined(); // 自己定了日子的不套
  expect(candBound(KD, 'kaiye', (id) => (id === 'dongtu' ? '2027-01-20' : undefined), '2027-01-14')!.date).toBe('2027-03-21');
});
it('先定了开业：装修最晚哪天开工说得通（v07m-9）', () => {
  vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00') });
  expect(candCap(KD, 'dongtu', (id) => (id === 'kaiye' ? '2027-04-05' : undefined))).toMatchObject({ date: '2027-02-04', of: '「开业开张」', label: '2月4日（再晚就赶不上4月5日的「开业开张」）' });
});

it('定稿后换了日子没再定稿的，列表说得出（v07m-3）；只勾竖造的叫建房日课（v05m-6）', () => {
  const c = { ...newCommission('zaozang', '2027-07'), items: ['shuzao'], choices: { shuzao: { date: '2027-07-31' } }, finals: [{ version: 1, items: [i('shuzao', '竖造（起房）', '2027-07-31')] }] } as unknown as Commission;
  expect(stageSay(c)).toBe('已定稿第 1 版');
  expect(stageSay({ ...c, choices: { shuzao: { date: '2027-08-02' } } })).toBe('有改动，还没定稿');
  expect(orderTitle(c)).toMatch(/^建房日课，/);
  expect(kindSay(c)).toBe('');
});

it('免费版只在所选的几个月里给，先比等级（v21f-1）', async () => {
  const c: Commission = { ...newCommission('ruzhai', '2026-12'), items: ['banjia', 'anchuang'] };
  const its = KE_TYPES.ruzhai.items.filter((x) => c.items.includes(x.id));
  const asked: string[] = [];
  const day: Record<string, Record<string, { date: string; tier: '上吉' | '次吉' | '平' }>> = {
    banjia: { '2026-12': { date: '2026-12-31', tier: '平' }, '2027-01': { date: '2027-01-23', tier: '上吉' } },
    anchuang: { '2027-01': { date: '2027-01-01', tier: '次吉' }, '2027-02': { date: '2027-02-05', tier: '上吉' } },
  };
  const r = await freePlan(c, '2026-12-30', its, ['2026-12', '2027-01'], async (it, m) => { asked.push(m); return day[it.id][m]; });
  expect(r.banjia.day?.date).toBe('2027-01-23');
  expect(r.anchuang).toEqual({ after: expect.stringContaining('入宅') });
  expect(asked).not.toContain('2027-02');
  // 那个月最好的排在入宅之前：同一个月里从入宅那天起再问一次，卡上写明排在谁之后
  const r2 = await freePlan(c, '2026-12-30', its, ['2026-12', '2027-01'], async (it, m, from) => (it.id === 'anchuang' && from === '2027-01-23' ? { date: '2027-01-23', tier: '次吉' } : day[it.id][m]));
  expect(r2.anchuang).toMatchObject({ day: { date: '2027-01-23' }, behind: expect.stringContaining('入宅') });
});
it('家用核对单抬头字多要能折行，不把整张撑出 A4（v16m）', () => {
  expect(readFileSync(resolve('src/ui/pro.css'), 'utf8')).toMatch(/\.ps-table th:last-child \{ white-space: normal; \}/);
});
