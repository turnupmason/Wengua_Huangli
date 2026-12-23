/** 第二十二批：第三次重走以前收的小条。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { see, setup } from './one-voice/kit';
import { todayImageContent } from '../src/domain/shareImage';

beforeAll(setup);
const leaf = (festival: string) => ({ date: '2027-02-06', lunarLabel: '正月初一', ganzhi: '丙辰', huangHei: '黄道', yi: ['祭祀拜神'], ji: [], festival }) as never;

describe('第二十二批', () => {
  it('过节那天分享图换红顶，清明、平常日子不换', () => {
    expect(todayImageContent(leaf('春节')).fest).toBe(true);
    expect(todayImageContent(leaf('')).fest).toBe(false);
    expect(todayImageContent(leaf('清明节')).fest).toBe(false);
  });
  it('过年安排能存成图片', async () => {
    vi.setSystemTime(new Date('2026-12-28T12:15:00+08:00'));
    expect((await see('#/guonian', {})).face.join('\n')).toContain('存成图片');
  }, 60_000);
  it('首页往后看的几行：明天和往后在前，过年和别人在后', async () => {
    vi.setSystemTime(new Date('2027-01-10T12:15:00+08:00'));
    const t = (await see('#/today', {})).face.join('\n');
    expect(t.indexOf('下周怎么安排')).toBeGreaterThan(-1);
    expect(t.indexOf('过年安排')).toBeGreaterThan(t.indexOf('下周怎么安排'));
  }, 60_000);
});
