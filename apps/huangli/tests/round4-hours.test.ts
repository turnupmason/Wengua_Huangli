/**
 * 第四轮 C、O 区：推荐时辰全站一套挑法、时段口径、交节时刻四舍五入、四柱按时刻、写明是谁。
 */
import { describe, expect, it } from 'vitest';
import { bannedHours, bestHours, hourLabel, hourWhy, nightGood, orderHours } from '../src/domain/hourSay';
import { BANQUET_LINE, hoursLine, shareText } from '../src/domain/share';
import { jieClock } from '../src/domain/jiaojie';
import { plainXz } from '../src/domain/plain';
import { jieInHours } from '../server/yuxiaji';
import { shichenOf } from '../server/shichen';
import type { ZiliaoHour } from '../src/domain/almanacShared';

const h = (zhi: string, verdict: ZiliaoHour['verdict'], bad: string[] = []) => ({ zhi, verdict, range: `${zhi}点`, bad });

describe('推荐时辰：一套挑法（C-01、C-02、C-05）', () => {
  const hours = [h('丑', '大吉'), h('寅', '大吉'), h('巳', '吉'), h('未', '大吉'), h('酉', '吉', ['你家：酉时与新娘的生肖相害（属兔）']), h('戌', '吉'), h('亥', '大吉')];
  it('7–21 点的大吉在前，同级没降等的在前；夜里的不进推荐，另列', () => {
    expect(bestHours(hours).hours.map((x) => x.zhi)).toEqual(['未', '巳', '戌']);
    expect(nightGood(hours).map((x) => x.zhi)).toEqual(['丑', '寅', '亥']);
    // 分享文字与「最好的时辰」是同一组、同一顺序
    // 第五轮 E-35：分享文字按钟点先后写（同一组时辰）
    expect(hoursLine(hours)).toBe('好时辰：巳时（巳点，上午）、未时（未点，下午）、戌时（戌点，晚上）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
  });
  it('这天提醒「时辰勿取」的不推荐', () => {
    const ban = bannedHours(['年月日已有寅午，男方属狗：时辰勿取戌时（回头贡杀，《剋择讲义》）']);
    expect([...ban]).toEqual(['戌']);
    expect(bestHours(hours, ban).hours.map((x) => x.zhi)).toEqual(['未', '巳', '酉']);
  });
  it('分享文字也剔掉勿取的时辰', () => {
    const judged = { level: '吉', reasons: [], ji: [], cautions: ['时辰勿取戌时（回头贡杀）'], lunarLabel: '腊月初一', ganzhi: '甲子', zonghe: { tier: '次吉', yes: ['a'], no: [], why: [] } } as never;
    // 推荐时辰那一行不含戌时（「要留意」里照详情写「时辰不要选戌时」，第六轮根因④）
    expect(shareText({ date: '2027-01-23', eventLabel: '婚嫁', judged, hours: hours as never }).split('\n').find((l) => l.startsWith('好时辰'))).not.toMatch(/戌时/);
  });
  it('时段口径：卯清早、酉傍晚、戌晚上、亥子丑寅夜间', () => {
    expect(['卯', '辰', '酉', '戌', '亥', '子'].map((z) => hourLabel({ zhi: z, range: 'x' }))).toEqual(['卯时（x，清早）', '辰时（x，早上）', '酉时（x，傍晚）', '戌时（x，晚上）', '亥时（x，夜里）', '子时（前一天 23 点到 1 点，半夜）']); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    expect(orderHours([h('亥', '大吉'), h('卯', '大吉'), h('戌', '次吉')]).map((x) => x.zhi)).toEqual(['戌', '卯', '亥']);
  });
  it('7–21 点没有大吉、吉：给次吉，上午没有可用的再给上午不凶的「平」（C-07）', () => {
    expect(hoursLine([h('丑', '大吉'), h('辰', '平'), h('戌', '次吉')])).toBe('7–21 点里最好的是次吉：戌时（戌点，晚上）；上午不凶的有辰时（辰点，早上，平）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词 // 第八轮第二轮 z2：说法改成「…的时辰都一般，挑次吉的：」。原断言：'7–21 点没有大吉、吉的时辰；也可以：…'
  });
  it('开席不择时，只一行（D-0021 第 17 点，C-08）', () => {
    expect(BANQUET_LINE).toBe('开席不择时，按习惯的时间开席就行（介意的落在不凶的时辰）'); // 第六轮 F-82
  });
});

describe('一句理由（C-05、C-09、C-10、C-13）', () => {
  const base = { range: '', dao: '青龙黄道', huang: true, yiBy: [], jiBy: [], yi: '', notes: [], ref: [], other: [] };
  it('吉时有降等原因的要说出来', () => {
    const x = { ...base, zhi: '午', verdict: '吉', good: ['你家：午时与本命寅三合'], bad: ['你家：午时与新娘的生肖相害（属牛）'] } as unknown as ZiliaoHour;
    expect(hourWhy(x)).toMatch(/但和新娘（属牛）的生肖相害，所以差一点/);
    // 写明是谁
    expect(hourWhy(x, (w) => plainXz(w, false, false, { 寅: '丈夫' }))).toMatch(/和丈夫（属虎）的生肖相合/);
  });
  it('司命黄道入夜不算黄道：按黑道说（D-0021 第 18 点，C-10）', () => {
    const x = { ...base, zhi: '戌', verdict: '凶', dao: '司命黄道（入夜按黑道）', huang: false, good: [], bad: ['司命只管白天，酉时到丑时入夜不算黄道，按黑道定级（《臞仙》）'] } as unknown as ZiliaoHour;
    expect(hourWhy(x)).toBe('已入夜（这天的吉神「司命」只管白天，晚上按黑道算），几部古书都说不好。');
  });
  it('女命时辰：不叫「新娘」，有名字写名字，「反目」说成白话', () => {
    expect(plainXz('女命癸酉年生，丑时：六十女「反目」年月日已有寅，差丑字就凑全，时辰勿取丑时（《剋择讲义》）', false, false, { 酉: '妻子' })).toBe('丑时：古书按妻子（属鸡）的出生年说，这个时辰不宜（《剋择讲义》），避开即可');
    expect(plainXz('本命贵人到时（甲贵人在丑）', false, false, { 甲: '老伴' })).toBe('逢老伴出生年的「贵人」（主有人相助）');
  });
});

describe('交节时刻与注语（O-01、C-12、C-22、A-22）', () => {
  it('服务器与页面同一钟点：按秒四舍五入', () => {
    expect(jieInHours('2026-12-07')?.clock).toBe('北京时间 10:53'); // 10:52:32
    expect(jieInHours('2027-01-05')?.clock).toBe('北京时间 22:10'); // 22:09:58
    expect(jieClock({ getHour: () => 23, getMinute: () => 59, getSecond: () => 45 })).toBe('北京时间 23:59');
  });
  it('贵登天门的注语跟最后的等级走；冲月建不再说「一律算凶」', () => {
    for (const d of ['2027-01-05', '2026-12-07', '2027-03-06'])
      for (const ev of ['anzang', 'banjia', 'kaiye'] as const)
        for (const x of shichenOf(d, ev, { gz: '庚午', shan: '午', fen: '午' }).hours) {
          if (x.notes.some((n) => n.includes('所以仍定大吉'))) expect(x.verdict).toBe('大吉');
          expect(x.bad.join()).not.toMatch(/一律算凶/);
        }
  });
});
