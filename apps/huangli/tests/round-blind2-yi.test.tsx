/** 盲审第二轮「出日课」改过的几处（s05m–s30m）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { toFan } from '../src/domain/fanti';
import { orderWarnings } from '../src/domain/pro';
import { nightGood } from '../src/domain/hourSay';
import { sheetWords } from '../src/domain/sheetWords';
import { say } from '../src/domain/say';

const by = (o: Record<string, string>) => (id: string) => o[id];
it('s10m：出殡和安葬隔了一天以上，定稿前提醒；同一天、第二天不说', () => {
  const t = (d: string) => orderWarnings('sangshi', by({ chubin: '2027-01-11', anzang: d })).map((x) => x.text).join();
  expect(t('2027-01-23')).toMatch(/12 天/);
  expect(t('2027-01-11')).toBe('');
  expect(t('2027-01-12')).toBe('');
});
it('s30m-1：清早夜里的「次吉」也数进去', () => {
  const h = (zhi: string, verdict: string) => ({ zhi, verdict, notes: [] }) as never;
  expect((nightGood([h('丑', '次吉'), h('子', '平')]) as { zhi: string }[]).map((x) => x.zhi)).toEqual(['丑']);
});
it('s09m：发给客人的话说出最要紧那件；还有时辰没定的不说「日子和时辰」', () => {
  const i = (itemId: string, label: string, date: string, hour = '') => ({ itemId, label, date, hour }) as never;
  const s = sheetWords('ruzhai', { client: '', items: [i('banjia', '入宅', '2027-02-20', '巳时（9–11 点，上午）'), i('anchuang', '安床', '2027-02-14')] }, '2026-12-30');
  expect(s).toMatch(/2月20日.*上午 9–11 点入宅，日子都在单子上/);
});
it('s12m-20：屏上不出现「破家」', () => {
  for (const x of ['这天逢「会客主破家」日（请客有的书说忌）', '这天是「会客主破家」日：请客有的书说忌，只提醒']) expect(say(x)).toBe('有的书说这天不宜请客');
});
it('s16m-9：竖排红单先整句转繁体再拆字，月名和横排一样写「十二月」', () => {
  expect(toFan('农历腊月初七')).toBe('農曆十二月初七');
  expect(readFileSync(resolve(__dirname, '../src/ui/ProView.tsx'), 'utf8')).toContain('follow(`农历${it.judged.lunarLabel}`)');
});
