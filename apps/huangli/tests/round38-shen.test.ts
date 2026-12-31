/** 拜的神：书上不是「圣诞」的那天照书上的说法叫（观音六月十九成道、关帝五月十三降神、正月初五迎财神），提醒、首页、日历三处一个叫法。 */
import { describe, expect, it } from 'vitest';
import { SHEN, shenDays } from '../src/domain/lunarNext';
import { SHENDAN } from '../src/domain/shendanData';
import { calendarOf } from '../server/ical';

describe('拜的神哪天是什么日子', () => {
  it('书上那句不是「圣诞」的，都另有名字，名字里带书上的词', () => {
    const key: Record<string, RegExp> = { 观音菩萨: /观音/, 关圣帝君: /关圣/, 财神: /财神|赵元帅/, '天妃娘娘（妈祖）': /天妃/, 土地公: /土地/, 玉皇上帝: /玉皇/, 文昌帝君: /文昌/, 灶君: /灶君/, 药王: /药王/, 释迦佛: /释迦/, 弥勒佛: /弥勒/, 阿弥陀佛: /阿弥陀/, 地藏王菩萨: /地藏/, 孔子: /孔子/ };
    for (const [n, ds] of SHEN) for (const [m, d, what] of ds) {
      const say = SHENDAN.filter(([sm, sd]) => sm === m && sd === d).flatMap(([, , , , t]) => t.split('。')).find((s) => key[n].test(s))!;
      expect(say, `${n} ${m}/${d}`).toBeTruthy();
      if (/圣诞/.test(say)) expect(what ?? '圣诞' /* 书上叫赵元帅，不叫财神，写了全名 */, `${n} ${m}/${d}`).toContain('圣诞');
      else expect(what, `${n} ${m}/${d}：${say}`).toContain(say.slice(-2));
    }
  });
  it('观音两天、关帝两天，各叫各的', () => {
    expect(shenDays(['观音菩萨'], '2027-01-01').map((x) => `${x.lunar}${x.what ?? '神诞'}`)).toEqual(['二月十九神诞', '六月十九观音菩萨成道日']);
    expect(shenDays(['关圣帝君'], '2027-01-01').map((x) => `${x.lunar}${x.what ?? '神诞'}`)).toEqual(['五月十三关圣帝君降神日', '六月廿三神诞']);
  });
  it('订到日历的也是这个叫法', () => {
    const ics = calendarOf(new URLSearchParams('k=god&g=观音菩萨,财神'), new Date('2027-01-01T04:00:00Z'))!;
    const flat = ics.replace(/\r?\n /g, '');
    expect(flat).toContain('观音菩萨成道日');
    expect(flat).toContain('迎财神');
    expect(flat).not.toMatch(/SUMMARY:[^\r\n]*财神神诞[^\r\n]*正月初五/);
  });
});
