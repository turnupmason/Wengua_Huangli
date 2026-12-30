// 第五轮盲审：给健在的人备的身后事（修生基、做寿材），报的人 w11m
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { hourWhy } from '../src/domain/hourSay';
import { livingSrc, livingYears } from '../src/domain/livingYears';
import { prepOf } from '../src/domain/nextThing';
import { noneWhy } from '../src/domain/noGood';
import { plainLead, plainXz, tierTrace } from '../src/domain/plain';
import { pickArgs } from '../src/services/pickArgs';
import { notThisYear } from '../src/ui/PickView';

const days = (m: string, e: 'shoumu' | 'shengji', gz: string) => eventMonth(m, e, undefined, { gz }).days as AlmanacJudgedData[];
const SCARY = /催尸|黄泉|遊魂|灭魂|上马杀|杀方|合寿木/;

describe('对健在的人先说人话', () => {
  // 属虎 1962 壬寅、属龙 1964 甲辰，两年都查；名目只留在「其他依据」，后面跟着只管什么
  const raw = [...days('2028-03', 'shoumu', '壬寅'), ...days('2027-05', 'shoumu', '壬寅'), ...days('2027-05', 'shengji', '甲辰')].flatMap((d) => [...d.zonghe!.xz!.veto, ...d.zonghe!.xz!.minor, ...d.zonghe!.xz!.notes]);
  it('依据的白话里没有吓人的名目，名目收在后面那句', () => {
    expect(raw.some((x) => x.includes('催尸')) && raw.some((x) => x.includes('黄泉')) && raw.some((x) => x.startsWith('上马杀年'))).toBe(true);
    for (const x of new Set(raw)) expect(plainXz(x, true, true, { 事主: '你' }), x).not.toMatch(SCARY);
    expect([...new Set(livingSrc(raw))]).toHaveLength(3);
    for (const x of livingSrc(raw)) expect(x).toMatch(/只管做寿材.*和身体好坏没关系$/);
  });
  it('整年不宜的只报年份', () => expect(livingYears('shoumu', '壬寅', [2026, 2027, 2028, 2029])).toEqual(['2027年', '2028年']));
  it('那天在明年的写 2027年，不写今年', () => expect(notThisYear(plainXz(raw.find((x) => x.includes('黄泉'))!, true, true, { 事主: '妻子' }), 2027)).toBe('2027年按妻子的生肖，老书说整年不宜做寿材、修生基'));
});
it('整年不宜的月份，「为什么」头一句说整年', () => {
  expect(noneWhy(days('2027-05', 'shengji', '甲辰'), '生日')).toBe('按填的出生年，老书说2027年整年不宜做这件事，所以每天都算不好');
  expect(noneWhy(days('2027-05', 'shengji', '壬寅').slice(0, 5), '生日')).not.toMatch(/整年/);
});
it('老两口各按各的出生年算，换一位看就换一份', () => {
  const jia = { birth: '1962-05-10', self: '男', nvBirth: '1964-08-20', lead: '丈夫' } as Parameters<typeof pickArgs>[0]['jia'];
  const of = (whoSel: number | null) => pickArgs({ event: 'shengji', jia, today: '2026-12-30', bride: '', groom: '', whoSel }).zhu?.gz;
  expect([of(-1), of(-2), of(null)]).toEqual(['壬寅', '甲辰', undefined]);
});
it('修生基的准备不说料子尺寸，也不叫他问长辈', () => {
  const all = JSON.stringify([prepOf('修生基', 'shengji'), prepOf('做寿材', 'shoumu')]);
  expect(JSON.stringify(prepOf('修生基', 'shengji'))).not.toMatch(/料子/);
  expect(all).not.toMatch(/长辈/);
});

describe('坟的坐山（w09m）', () => {
  it('坐午山安葬 2027-01-11 辰时：说纳音克坟的坐山，不说「几部古书说不好」', () => {
    const chen = shichenOf('2027-01-11', 'anzang', { fen: '午' }).hours.find((h) => h.zhi === '辰')!;
    expect(chen.verdict).toBe('凶');
    expect(hourWhy(chen)).toBe('虽是黄道，但时辰的纳音（五行）克坟的坐山，新安葬不用。');
    expect(hourWhy({ ...chen, bad: ['天兵时（五鼠遁见丙）：《剋择讲义》大忌竖柱上梁'] })).toBe('虽是黄道，但《剋择讲义》说这件事忌这个时辰。');
  });
  it('坐午山拾骨：相合说的是坟，不说房子、也不说「和主祭的人很合」', () => {
    const up = (eventMonth('2027-01', 'shigu', undefined, { fen: '午' }).days as AlmanacJudgedData[]).filter((d) => d.zonghe?.xz?.good.some((x) => /坐向/.test(x)));
    expect(up.length).toBeGreaterThan(0);
    const all = up.map((d) => tierTrace(d, { owners: {} }).text).join('\n');
    expect(all).not.toMatch(/房子|和主祭的人很合：这天和坟/);
    expect(plainLead({ yes: ['a', 'b'], no: ['c'], why: [] } as unknown as Parameters<typeof plainLead>[0], '次吉', { up: '和坟背靠的方向相合，所以更好' })).toMatch(/；不过和坟背靠的方向相合，更好$/);
  });
});
