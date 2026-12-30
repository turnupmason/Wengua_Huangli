import { expect, it } from 'vitest';
import { answerTeaser } from '../server/almanac';

const ask = (over: Record<string, string>) => {
  const q: Record<string, string> = { m: '2027-08', e: 'jiaqu', from: '2026-12-30', g: '辰', b: '巳', sp: '03800000' /* 8月7–9日 */, ...over };
  return answerTeaser((k) => q[k] ?? null, new Date('2026-12-30T02:05:00Z')).body as { out?: { date: string; sj?: string; late?: string; hour?: string } };
};
it('七夕领证：离得最近那天是中元节就说出来，不说接亲的钟点（盲审五 w52f-4、5）', () => {
  const { out } = ask({ wd: 'cn' });
  expect(out).toMatchObject({ date: '2027-08-16', sj: '中元节' });
  expect(out!.late ?? out!.hour).toBeUndefined();
});
it('办婚礼的照旧说几点能用', () => {
  expect(ask({}).out).toMatchObject({ late: expect.stringContaining('点能用') });
});
