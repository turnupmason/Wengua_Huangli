// 1.43.0 换了等级以后露出来的几处旧毛病（2027-01-02）：话和日子对不上的，一处一条。
process.env.TZ = 'Asia/Shanghai';
import { expect, it } from 'vitest';
import { cardRows, lateWay, nearBetter, type CardOpts } from '../src/domain/pickCard';
import { rankMonth } from '../src/domain/rank';

const wk = (d: string) => [0, 6].includes(new Date(d).getUTCDay());
const o = (x: object) => ({ weekend: wk, office: (d: string) => !wk(d), ...x }) as unknown as CardOpts;

it('签约：「1月就要办」不给周日，给这个月能办的上班日', () => {
  const t = { top: 0, flat: 3, best: { date: '2027-01-24', tier: '平' }, days: ['2027-01-11', '2027-01-12', '2027-01-24'].map((date) => ({ date, tier: '平' })), year: { top: 1, flat: 3, near: { date: '2027-03-29', tier: '上吉' }, lead: { date: '2027-03-29', tier: '上吉' } } } as never;
  const rows = cardRows(t, o({ month: '2027-01', today: '2026-12-29' }));
  expect(rows.map((r) => r.day.date)).not.toContain('2027-01-24');
  expect(rows.find((r) => r.pre?.includes('就要'))?.day.date).toBe('2027-01-11');
});
it('签约：月底只剩周六是「平」，几天后的上班日更好：直接说那天', () => {
  const t = { top: 0, flat: 1, best: { date: '2027-02-27', tier: '平' }, days: [{ date: '2027-02-27', tier: '平' }], year: { top: 1, flat: 1, near: { date: '2027-03-04', tier: '次吉' } } } as never;
  expect(nearBetter(t, o({ month: '2027-02', today: '2027-02-24', soon: '2027-02-24' }))).toMatchObject({ d: '2027-03-04', t: '次吉' });
});
it('出行天黑以后才有钟点的：照常走；别的事直说几点能用', () => {
  expect(lateWay('chuxing', '只有北京时间 22:10 以后能用')).toBe('照常走；想挑钟点的，要到北京时间 22:10 以后');
  expect(lateWay('qiyue', '只有北京时间 22:10 以后能用')).toBe('但只有北京时间 22:10 以后能用');
});
it('安床、家有孕妇：几天都碰上胎神，只说一遍', () => {
  const d = (date: string, tier: string, month = false) => ({ date, level: '吉', cautions: [], zonghe: { tier, yes: [], no: [], veto: [], downs: [], why: [] }, m: month }) as never;
  const first = { of: (x: { date: string }) => (x.date === '2027-01-20' ? 2 : 0), jump: (x: { date: string }) => (x.date === '2027-01-20' ? 0 : 2), loss: (x: { m: boolean }) => (x.m ? '这个月胎神在床（家有孕妇）' : '这天胎神正在床（家有孕妇）'), notTop: true } as never;
  const s = rankMonth([d('2027-01-05', '上吉', true), d('2027-01-08', '上吉'), d('2027-01-20', '次吉')], true, first).skipped!;
  expect(s).toBe('另有几天虽是「上吉」，但都碰上胎神在床（家有孕妇），所以不排第一');
});
