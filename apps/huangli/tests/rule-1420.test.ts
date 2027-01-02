/** 1.42.0（R-YXJ-2F0-001，D-0049）：安葬的时柱犯过世的人的真三杀，最多算凶。 */
import { describe, expect, it } from 'vitest';
import { shichenOf } from '../server/shichen';
import { eventMonth } from '../server/almanac';
import XM from '../server/data/B050-q89-xianming.json';
import { zhenSansha } from '../src/domain/benmingFei';

const hour = (event: 'anzang' | 'chubin', wang: string | undefined, z = '辰', date = '2027-01-11') => shichenOf(date, event, wang ? { wang } : undefined).hours.find((h) => h.zhi === z)!;

describe('安葬时辰查真三杀', () => {
  it('推法与书上六十命逐格相同', () => {
    for (const [gz, row] of Object.entries((XM as unknown as { xianming: Record<string, { 真三杀: string }> }).xianming)) expect(zhenSansha(gz), gz).toBe(row.真三杀);
  });
  it('乙酉命庚寅日庚辰时：凶，写明犯哪样；不填、换戊子命照旧', () => {
    const h = hour('anzang', '乙酉');
    expect(h.verdict).toBe('凶');
    expect(h.bad.join()).toContain('时柱犯真三杀');
    expect(hour('anzang', undefined).bad.join()).not.toContain('真三杀');
    expect(hour('anzang', undefined).verdict).not.toBe('凶');
    expect(hour('anzang', '戊子').verdict).not.toBe('凶');
  });
  it('出殡只提醒；天干不合的辰时不犯；日子等级不变', () => {
    expect(hour('chubin', '乙酉').verdict).not.toBe('凶');
    expect(hour('chubin', '乙酉').notes.join()).toContain('真三杀');
    expect(hour('anzang', '乙酉', '辰', '2027-01-12').bad.join()).not.toContain('真三杀');
    const day = eventMonth('2027-01', 'anzang', undefined, { wang: '乙酉' }).days.find((d) => d.date === '2027-01-11')!;
    expect(JSON.stringify(day.zonghe?.xz ?? {})).not.toContain('真三杀');
  });
});
