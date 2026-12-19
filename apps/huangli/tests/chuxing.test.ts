/**
 * 推算「出行看日子」：核《玉匣记》出行图、鹤神、《协纪》日游神、太白两说、《永宁通书》八门表（按《鳌头》三日一局）的书中例与不变式。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MEN_JI, bamen, bestFang, chuxing, dayVerdict, facing, fangTag, goodHours, hexian, kongming, riyou, shiFang, shiSay, taibai } from '../src/domain/chuxing';
import { JIAZI } from '../src/domain/ganzhi';

describe('出行看日子', () => {
  it('诸葛武侯出行图：孟月六日一轮、仲季月八日一轮；中元第五格作天侯', () => {
    expect(kongming(1, 1).name).toBe('堂房');
    expect(kongming(7, 11)).toMatchObject({ yuan: '上元', name: '贼盗', good: false });
    expect(kongming(10, 30).name).toBe('宝仓');
    expect(kongming(2, 5)).toMatchObject({ yuan: '中元', name: '天侯', good: false });
    expect(kongming(11, 29).name).toBe('天侯');
    expect(kongming(8, 24).name).toBe('天仓');
    expect(kongming(3, 1).name).toBe('朱雀');
    expect(kongming(12, 22)).toMatchObject({ yuan: '下元', name: '青龙头', good: true });
    expect(kongming(-4, 2).name).toBe('金库'); // 闰四月按四月
  });
  it('鹤神：甲子乙丑在东南，己酉下地东北，癸巳上天（天上北），戊申天上东，四十四日在地', () => {
    expect(hexian('甲子').fang).toBe('东南');
    expect(hexian('乙丑').fang).toBe('东南');
    expect(hexian('丙寅').fang).toBe('正南');
    expect(hexian('己酉').fang).toBe('东北');
    expect(hexian('壬辰').fang).toBe('正北');
    expect(hexian('癸巳')).toEqual({ fang: null, tian: '北' });
    expect(hexian('戊申')).toEqual({ fang: null, tian: '东' });
    expect(JIAZI.filter((g) => hexian(g).fang).length).toBe(44);
  });
  it('日游神：癸卯在房内西，戊申在中，己酉出游；十六日在房内', () => {
    expect(riyou('癸卯')).toBe('西');
    expect(riyou('戊申')).toBe('中');
    expect(riyou('己亥')).toBe('中');
    expect(riyou('丁未')).toBe('东');
    expect(riyou('己酉')).toBeNull();
    expect(JIAZI.filter((g) => riyou(g)).length).toBe(16);
  });
  it('太白：一日正东、八日东北；九日、十日两说', () => {
    expect(taibai(1).a).toBe('正东');
    expect(taibai(28)).toEqual({ a: '东北', b: '东北' });
    expect(taibai(19)).toEqual({ a: '中央', b: '在天' });
    expect(taibai(30)).toEqual({ a: '在天', b: '在地' });
  });
  it('日家八门与《永宁通书》表逐日相合（己丑、癸卯两处刻本归组不合三日一局，另说）', () => {
    const rows = readFileSync(path.resolve('../../docs/sources/data/B012-bamen.tsv'), 'utf8').trim().split('\n').slice(1);
    const FANG: Record<string, string> = { 坎: '正北', 艮: '东北', 震: '正东', 巽: '东南', 离: '正南', 坤: '西南', 兑: '正西', 乾: '西北' };
    const names = ['休', '生', '伤', '杜', '惊', '死', '景', '开'];
    for (const [i, row] of rows.entries()) {
      const [days, ...gua] = row.split('\t');
      for (const d of days.split('、').map((x) => x.replace('(重出)', ''))) { // 重出的乙未当是己未，本组一样
        if (d === '己丑' || d === '癸卯' || (d === '戊午' && i === 3)) continue;
        const b = bamen(d);
        names.forEach((men, k) => expect([d, b.find((x) => x.men === men)!.fang]).toEqual([d, FANG[gua[k]]]));
      }
    }
    expect(bamen('己丑').find((x) => x.men === '休')!.fang).toBe('正北'); // 戊子己丑庚寅同局
    expect(bamen('癸卯').find((x) => x.men === '休')!.fang).toBe('正西'); // 癸卯甲辰乙巳同局
  });
  it('十二时方向', () => {
    expect(shiFang('子', '东北')).toBe('凶');
    expect(shiFang('子', '正东')).toBeNull();
    expect(shiFang('卯', '正南')).toBe('吉');
    expect(shiFang('卯', '正北')).toBe('凶');
    expect(shiFang('申', '正东')).toBe('吉');
    expect(shiSay('寅')).toBe('四方都吉');
    expect(shiSay('申')).toBe('正北不宜，其余都吉');
  });
  it('一天的结果：2026-12-15 农历十一月初七癸亥，初七不往，天贼；2026-02-17 正月初一碧玉经忌西', () => {
    const r = chuxing('2026-12-15');
    expect(r).toMatchObject({ dayGz: '癸亥', lunarText: '十一月初七', jianchu: '闭', huanghei: '不当', ni: ['初七不往'] });
    expect(r.kongming.name).toBe('天贼');
    const z = chuxing('2026-02-17');
    expect(z.biyu).toBe('正西');
    expect(z.shun).toContain('成日宜离');
    expect(chuxing('2026-12-08').biyu).toBe('正北'); // 十月三十是月底
    // 黄沙：孟月午、仲月寅、季月子（节气月）
    expect(chuxing('2026-12-12').huangsha).toBe(chuxing('2026-12-12').dayGz[1] === '寅');
    const f = facing(chuxing('2026-12-09'), '正东');
    expect(f.join('|')).toMatch(/鹤神.*\|太白/); // 2026-12-18：八门在卡片上说，这里不再重复
    for (const d of ['2026-01-01', '2026-06-21', '2027-02-06']) for (const t of facing(chuxing(d), '西南')) expect(t).not.toMatch(/undefined|NaN|null|\{|\}/);
  });
});

describe('出行看日子：页面结论', () => {
  // 第八轮 D-0035 F32：黄沙日只算一条不好，不再一票否决（原断言「黄沙日一律不宜」按裁决改）
  it('黄沙日算一条不好；结论只取宜、平、不宜', () => {
    for (let k = 0; k < 400; k++) {
      const d = new Date(Date.UTC(2026, 0, 1 + k)).toISOString().slice(0, 10);
      const r = chuxing(d);
      const { v, good, bad } = dayVerdict(r);
      if (r.huangsha) expect(bad.join()).toContain('黄沙');
      expect(v).toBe(good.length - bad.length >= 2 ? '宜' : good.length - bad.length <= -2 ? '不宜' : '平');
      const b = bestFang(r);
      if (b) expect(fangTag(r, b).v).toBe('宜');
      // 凶门的方向一定不宜
      for (const x of r.bamen) if (!MEN_JI.has(x.men)) expect(fangTag(r, x.fang).v).toBe('不宜');
    }
  });
  it('填了时辰，那个时辰忌的方向不宜；子时往西南吉', () => {
    const r = chuxing('2026-05-01', '子');
    expect(fangTag(r, '东北').v).toBe('不宜');
    expect(goodHours('西南')).toContain('子');
    expect(goodHours('东北')).not.toContain('子');
  });
});
