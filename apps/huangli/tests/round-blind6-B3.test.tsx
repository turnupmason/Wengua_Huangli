// @vitest-environment jsdom
/** 盲审第六轮，选日子剩下的（B3）。资料全是虚构的。 */
import { beforeEach, describe, expect, it } from 'vitest';
import { cutBefore, cardRows, cardBase } from '../src/domain/pickCard';
import { fewSay } from '../src/domain/rank';
import { eachWhy } from '../src/domain/fewDays';
import { smallSay } from '../src/domain/plain';
import { say } from '../src/domain/say';
import { leftSay } from '../src/domain/countdown';
import { twoNames } from '../src/services/homeLine';
import { behindSay, earlyNow, lateNow } from '../src/services/order';
import { wedOk } from '../src/ui/SpanSay';
import { amAvoid, amOff, hourPlan } from '../src/domain/decisive';
import { shichenOf } from '../server/shichen';

const put = (v: object) => localStorage.setItem('huangli.picked.v1', JSON.stringify(v));
const d = (date: string, tier = '次吉') => ({ date, tier });
beforeEach(() => localStorage.clear());

describe('盲审第六轮 B3', () => {
  it('x11m-1：按岁数不能做寿材的那天，上面的卡不推，几天的数也跟着减', () => {
    const t = { top: 1, flat: 1, best: { ...d('2027-02-20'), ties: 1 }, days: [d('2027-02-20'), d('2027-02-21', '平')], near: d('2027-02-20'), weekend: d('2027-02-20') };
    const got = cutBefore(t as never, (x) => x !== '2027-02-20');
    expect(got.best?.date).toBe('2027-02-21');
    expect(got.top).toBe(0);
    expect(got.days?.map((x) => x.date)).toEqual(['2027-02-21']);
    expect(cutBefore({ ...t, lead: d('2027-03-23') } as never, (x) => x !== '2027-02-20').top).toBe(0); // 下个月的好日子不算这个月的
  });
  it('x27m-6：问的是后面的月份，「最近的好日子」写明从几月起', () => {
    const rows = cardRows({ top: 0, flat: 1, out: d('2027-02-20', '平'), best: { ...d('2027-02-20', '平'), ties: 1 }, days: [d('2027-02-20', '平')], year: { near: d('2027-04-02', '上吉'), lead: d('2027-04-02', '上吉') } } as never, { ...cardBase('banjia', '2027-02-13'), month: '2027-02', today: '2026-12-30', weekend: () => false } as never);
    const all = rows.map((r) => r.tags.join('，')).join('｜');
    expect(all).toMatch(/离你说的最近/);
    expect(all).toMatch(/2月起最近的好日子/);
    expect(all).not.toMatch(/(^|｜|，)最近的好日子/);
  });
  it('x24m-14、x26m-12：列表写钟点和卡上一个写法', () => {
    expect(fewSay({ few: '午时（11–13 点，中午）' } as never, [], (x) => x, 'banjia')).toMatch(/^白天只有 ?11–13 点能用$/);
  });
  it('x33m-L11：几天比一比，每行都写有几部书', () => {
    const day = { ji: ['月破日'], zonghe: { yes: [], no: ['玉匣记', '鳌头'], why: [] } } as never;
    expect(eachWhy(day, '《玉匣记》《鳌头通书》也说不宜', '')).toBe('没有书说可以，2 部说不宜（《玉匣记》《鳌头通书》）');
  });
  it('x18m-15、x51m-13：先说白话，不甩名目', () => {
    const s = smallSay({ titou: '凶', qiuyi: '凶', kaoshi: '凶' } as never, { yueji: true, smallWhy: { titou: ['丁凶日'], qiuyi: ['灾煞'], kaoshi: ['灾煞'] } } as never);
    expect(s).toBe('理发这类小事，老书说也不宜；真有病照常看医生');
    expect(say('《永吉通书》行丧发引只列要避开的日子（破、平、收日，重丧，巳亥重复，入座日），这天都不犯')).toBe('《永吉通书》讲出殡，只列了要避开的日子，这天一样都不碰');
  });
  it('x13m-1：两位同一天生日，两个人都写', () => {
    const n = twoNames(['六妹的农历生日', '舅舅的农历生日']);
    expect(n).toBe('六妹和舅舅的农历生日');
    expect(leftSay(n, 0, true)).toBe('今天是六妹和舅舅的农历生日');
    expect(twoNames(['六妹的农历生日', '买菜'])).toBe('六妹的农历生日、买菜');
  });
  it('x05m-6：装修换到搬家后面，说一声搬家还在前头；顺着的不说', () => {
    put({ banjia: '2027-04-17', zhuangxiu: '2027-05-15' });
    const me = { name: '装修', event: 'zhuangxiu' as const, date: '2027-05-15' }, xs = earlyNow(me, '2026-12-30');
    expect(xs.map((x) => behindSay(me, x, '2026-12-30'))).toEqual(['搬家还定在2027年4月17日，排到装修前面了。']);
    put({ banjia: '2027-04-17', zhuangxiu: '2027-01-14' });
    expect(earlyNow({ ...me, date: '2027-01-14' }, '2026-12-30')).toEqual([]);
    expect(lateNow({ name: '搬家', event: 'banjia', date: '2027-04-17' }, '2026-12-30')).toEqual([]);
  });
  it('x34m-6：不分生肖先给的那天，黄历要说宜订婚、不忌嫁娶', () => {
    expect(wedOk({ yi: ['订婚定亲'], ji: [] })).toBe(true);
    expect(wedOk({ yi: ['订婚定亲'], ji: ['嫁娶'] })).toBe(false);
    expect(wedOk({ yi: [], ji: [] })).toBe(false);
  });
  it('x03m-12：接亲避开冲新人的钟点；不是准备结婚的不说', () => {
    const c = { groom: '申', bride: '戌', groomGz: '壬申', brideGz: '甲戌' }, hs = shichenOf('2027-05-15', 'jiaqu', undefined, c, 0, 'jiaqu').hours as never[];
    const off = amOff(hs, hourPlan('jiaqu', [], hs, c).ban);
    for (const h of hs as { zhi: string; verdict: string }[]) if ('辰巳午'.includes(h.zhi)) expect(h.zhi === '辰' /* 冲属狗的新娘 */ || /凶/.test(h.verdict)).toBe(true);
    expect(off === '全' || /7–13 点/.test(off), off).toBe(true); // 盲审七 y03m-8：不止冲新人的 7–9 点
    expect(amAvoid('上午接亲的，照当地习惯定时间', '7–13 点')).toBe('上午接亲的，照当地习惯定时间，避开 7–13 点');
    expect([amAvoid('', '7–9 点'), amAvoid('上午接亲的，照当地习惯定时间', '')]).toEqual(['', '上午接亲的，照当地习惯定时间']);
  });
});
