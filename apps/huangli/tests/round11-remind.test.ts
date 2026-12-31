import { describe, expect, it } from 'vitest';
import { MAX_NOTICES, notices } from '../src/domain/remind';
import { SHEN, lunarBirthdays, moonDays, nextLunar, shenDays } from '../src/domain/lunarNext';
import { SHENDAN } from '../src/domain/shendanData';
import { digestOf } from '../server/digest';
import { leafAnswer } from '../server/almanac';
import type { AlmanacLeafData } from '../src/domain/almanacShared';
import { calendarOf, feedAnswer } from '../server/ical';

// 撕页一天算一次就够（线上用构建时算好的，worker/index.ts builtLeaves）
const memo = new Map<string, AlmanacLeafData>();
const leafFor = (d: string) => memo.get(d) ?? (memo.set(d, leafAnswer(d)), memo.get(d)!);
const days = digestOf('2026-12-22', 35, undefined, leafFor);
const src = { days, picked: [{ name: '搬家', hash: '#/pick?e=banjia&m=2027-01&d=2027-01-08', date: '2027-01-08' }] };
describe('提醒怎么排（D-0038 第四节）', () => {
  it('默认全关，一条都没有', () => expect(notices({}, '2026-12-22T09:00', src)).toEqual([]));
  it('每天一条，已过的时刻不排；定好的日子当天只有那一条', () => {
    const xs = notices({ daily: '08:00', picked: true }, '2026-12-22T09:00', src);
    expect(xs[0].at).toBe('2026-12-23T08:00');
    expect(xs[0].body).not.toContain('搬家还有'); // 还有 16 天：两周以外的一周说一次（N32-5）
    expect(xs.find((x) => x.at === '2026-12-25T08:00')!.body).toMatch(/搬家还有 14 天。$/);
    const morning = xs.filter((x) => x.at.endsWith('T08:00'));
    expect(new Set(morning.map((x) => x.at)).size).toBe(morning.length);
    expect(xs.find((x) => x.at === '2027-01-08T08:00')!.title).toBe('今天搬家');
    expect(xs.map((x) => x.title)).toEqual(expect.arrayContaining(['搬家还有 7 天', '明天搬家']));
  });
  it('冲主事的人那天照说，不再写宜什么', () => {
    const x = notices({ daily: '08:00' }, '2026-12-22T09:00', { ...src, clash: (d) => (d.d === '2026-12-24' ? '你' : '') }).find((v) => v.at.startsWith('2026-12-24'))!;
    expect(x.body).toMatch(/^今天冲你，大事另挑日子/);
    expect(x.body).not.toMatch(/吉利/);
  });
  it('初一十五前一晚；不超过苹果的上限', () => {
    const xs = notices({ daily: '07:30', moon: true, picked: true }, '2026-12-22T00:00', { ...src, moons: moonDays('2026-12-22') }); // D-0042 L04-6：初一十五自己排一年，不靠每天一句那三十天
    expect(xs.filter((x) => /明天是/.test(x.title + x.body) /* 1/7 前一晚搬家，并成一条 */).map((x) => x.at)).toEqual(expect.arrayContaining(['2026-12-22T20:00', '2027-01-07T20:00', '2027-01-21T20:00']));
    expect(notices({ daily: '07:30', moon: true, birth: true }, '2026-12-22T00:00', { ...src, home: Array.from({ length: 40 }, (_, i) => ({ title: `甲${i}的农历生日`, date: `2027-0${2 + Math.floor(i / 8)}-${10 + (i % 8)}`, tell: `2027-0${2 + Math.floor(i / 8)}-0${1 + (i % 8)}`, lunar: '正月廿四' })) }).length).toBe(MAX_NOTICES);
  });
});
describe('农历生日、神诞落在哪天', () => {
  it('过了的算到明年；没有三十的取月底；闰月按平月', () => {
    expect(nextLunar(11, 14, '2026-12-22').date).toBe('2026-12-22');
    expect(nextLunar(1, 1, '2026-12-22')).toEqual({ date: '2027-02-06', lunar: '正月初一' });
    expect(nextLunar(12, 30, '2026-12-22')).toEqual({ date: '2027-02-05', lunar: '腊月廿九' });
    expect(lunarBirthdays([['妈妈', '1966-05-01'], ['没填', '']], '2026-12-22')).toHaveLength(1);
  });
  it('神诞日子和《玉匣记》诸神诞辰表一致', () => {
    const key: Record<string, RegExp> = { 观音菩萨: /观音/, 关圣帝君: /关圣/, 财神: /财神|赵元帅/, '天妃娘娘（妈祖）': /天妃/, 土地公: /土地/, 玉皇上帝: /玉皇/, 文昌帝君: /文昌/, 灶君: /灶君/, 药王: /药王/, 释迦佛: /释迦/, 弥勒佛: /弥勒/, 阿弥陀佛: /阿弥陀/, 地藏王菩萨: /地藏/, 孔子: /孔子/ };
    for (const [n, ds] of SHEN) for (const [m, d] of ds) expect(SHENDAN.some(([sm, sd, , , t]) => sm === m && sd === d && key[n].test(t)), `${n} ${m}/${d}`).toBe(true);
    expect(shenDays(['观音菩萨'], '2026-12-22')).toHaveLength(2);
  });
});
describe('日历订阅', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  it('三样都能订，日子不重复，网址里不带个人资料；参数不对回 400', () => {
    const t = calendarOf(new URLSearchParams({ k: 'moon,jie,day' }), now, leafFor)!;
    expect(t).toMatch(/X-WR-CALNAME:问卦•黄历/);
    const uid = [...t.matchAll(/UID:(\S+)/g)].map((m) => m[1]);
    expect(new Set(uid).size).toBe(uid.length);
    expect(t).toMatch(/SUMMARY:冬至/); expect(t).toMatch(/SUMMARY:春节/); expect(t).toMatch(/SUMMARY:春节（正月初一）/) /* 第十一轮 r37-9：同一天并成一条 */;
    // 节气节日不响；初一十五前一晚、每天那条早上 8 点响
    for (const e of t.split('BEGIN:VEVENT').slice(1)) if (!e.includes('BEGIN:VALARM')) expect(e).toMatch(/UID:jie-/);
    expect(t.match(/BEGIN:VALARM/g)!.length).toBeLessThan(uid.length);
    expect(calendarOf(new URLSearchParams({ k: 'x' }), now)).toBeNull();
    expect(feedAnswer('/api/almanac/digest', new URLSearchParams({ d: '2027-06-01' }), now)!.status).toBe(400);
    expect(JSON.parse(feedAnswer('/api/almanac/digest', new URLSearchParams({ d: '2026-12-22' }), now, leafFor)!.body).days).toHaveLength(35);
    expect(feedAnswer('/api/almanac/day', new URLSearchParams(), now)).toBeNull();
  });
});
