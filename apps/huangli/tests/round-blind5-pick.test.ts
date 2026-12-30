// @vitest-environment jsdom
/** 盲审第五轮：定日前后钟点一致（w30f-2）；定好的婚礼不拿后来替别人看的那一对重算（w28m-6）。 */
import { beforeEach, expect, it, vi } from 'vitest';
import { oftenOf } from '../server/almanac';

const calls: unknown[] = [];
vi.mock('../src/services/api', async (o) => ({ ...(await o<typeof import('../src/services/api')>()), fetchOften: async (date: string, _n: number, items: { couple?: unknown }[]) => { calls.push(items[0].couple); return { days: [{ date, tiers: [{ tier: '次吉' }] }] }; } }));
beforeEach(() => { localStorage.clear(); calls.length = 0; });

it('定好的婚礼按定的那两位对；后来替别人看婚期换了生肖，不冒出「从次吉变成平」', async () => {
  const { pickChanges } = await import('../src/services/pickedCheck');
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ jiaqu: '2030-05-21' }));
  localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'jiaqu|2030-05-21': { t: '次吉', s: JSON.stringify([{ groom: '子', bride: '辰' }, null, null, null, null, null]) } }));
  localStorage.setItem('huangli.couple', JSON.stringify({ groom: '未', bride: '辰' }));
  await pickChanges([{ event: 'jiaqu', date: '2030-05-21', name: '婚礼' }]);
  expect(calls[0]).toMatchObject({ groom: '子', bride: '辰' });
});
it('除夕祭祖：定好那张卡先说定之前说的那一段，别的写「也行」', () => {
  const say = JSON.stringify(oftenOf('2027-02-05', 1, [{ e: 'jisi' }] as never, undefined, true));
  expect(say).toMatch(/钟点挑未时（13–15 点[^）]*）；中午 11–13 点也行/);
});
