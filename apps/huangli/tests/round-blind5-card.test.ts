/** 盲审第五轮：出行翻到后面月份，头一个好日子只有早上两小时能用、最好那天不缩的，大字先给最好那天（w25f-1）；平日子的天数不读成「只剩几天」（w24m-11）。 */
import { expect, it } from 'vitest';
import { cardRows, type CardOpts } from '../src/domain/pickCard';
import type { Teaser, TeaserDay } from '../src/services/api';

const day = (date: string, tier = '上吉', more: Partial<TeaserDay> = {}) => ({ date, tier, ...more }) as TeaserDay;
const wk = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0;
const o = { month: '2027-02', today: '2026-12-30', weekend: wk } as CardOpts;
const t = (late?: string) => ({ top: 2, flat: 0, days: [], best: day('2027-02-20'), lead: day('2027-02-14', '上吉', late ? { late } : {}) }) as unknown as Teaser;

it('头一个好日子只有两小时能用：先说最好那天，那天跟在后面', () => {
  expect(cardRows(t('只有辰时（7–9 点）能用'), o).map((r) => r.day.date)).toEqual(['2027-02-20', '2027-02-14']);
  expect(cardRows(t(), o)[0].day.date).toBe('2027-02-14');
});
