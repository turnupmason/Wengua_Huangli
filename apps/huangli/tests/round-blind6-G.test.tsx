/** 盲审第六轮 G：庙里管事（x54m）、考编跳槽（x55f）。 */
import { describe, expect, it } from 'vitest';
import { eventMonth, folkNotes, judgeAs, leafOf } from '../server/almanac';
import { appPage } from '../server/sharePage';
import { dayFacts } from '../server/yuxiaji';
import type { EventId } from '../src/domain/almanacShared';
import { fixedDay, folkGo } from '../src/domain/calendarShare';
import { dayTip } from '../src/domain/dayTip';
import { folkAsk } from '../src/domain/folkAsk';
import { folkLead, jiGoSay } from '../src/domain/plain';
import { findShen, shenHas } from '../src/domain/shendan';
import { SHEN, godDay, isYa, lunarMD } from '../src/domain/ya';
import { cardBase, cardRows, rowSay, warnSay, type CardOpts } from '../src/domain/pickCard';
import { fixedSay } from '../src/domain/share';
import { canBad } from '../src/services/picked';
import { PublicBasis } from '../src/ui/CalendarBasis';
import { goodSay, jielingOf, verdictOf } from '../src/ui/common';
import { renderToStaticMarkup } from 'react-dom/server';

const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

describe('神诞、送灶那天拜神照习俗办（x54m-1）', () => {
  it.each([['jisi', '2027-05-13', '佛诞（释迦牟尼佛圣诞）', '大凶'], ['jisi', '2027-03-26', '观音菩萨圣诞', '凶'], ['jisi', '2027-04-09', '玄天上帝圣诞', '凶'], ['jisi', '2028-01-20', '南方小年', '大凶'], ['qifu', '2027-05-13', '佛诞（释迦牟尼佛圣诞）', ''], ['jisi', '2027-11-12', '下元节', ''], ['jisi', '2027-02-09', '接神的日子', ''], ['jisi', '2027-02-10', '迎财神的日子', '']] as const)('%s %s：%s，等级不变', (ev, d, name, tier) => {
    const j = judgeAs(ev, d);
    expect(fixedDay(j.cautions)).toBe(`这天是${name}`);
    if (tier) expect(eventMonth(d.slice(0, 7), ev as EventId).days.find((x) => x.date === d)!.zonghe!.tier).toBe(tier); // 和 1.41.1 基线同一等
    expect(folkGo(ev, name)).toMatch(/^照习俗/);
    expect(appPage(new URL(`https://a.b/s/${ev}/${d}`))!.html.match(/<title>(.*?)<\/title>/)![1]).not.toMatch(/凶|不宜/);
  });
  it('会员（逐日提醒）和免费（撕页农历）认的是同一天、同一个名字，一整年逐天对；神诞不会天天都是', () => {
    let n = 0;
    for (let i = 0; i < 400; i++) {
      const d = plus('2027-01-01', i), f = dayFacts(d), leaf = leafOf(d);
      for (const ev of ['jisi', 'qifu', 'shezhai', 'saomu'] as EventId[]) expect(jielingOf(ev, null, leaf), `${ev} ${d} ${f.lunarLabel}`).toBe(jielingOf(ev, { cautions: folkNotes(ev, f) }, leaf));
      if (i < 365 && godDay(f.lunarMonth, f.lunarDay) && !isYa(f.lunarMonth, f.lunarDay) && f.lunarDay !== 1 && f.lunarDay !== 15) n++;
    }
    expect(n).toBeLessThan(20);
  });
  it('今日页忌里有祭祀的，神诞那天也写「拜神照常拜」', () => {
    for (const [, ds] of SHEN) for (const [m, d] of ds) expect(jiGoSay({ ji: ['祭祀拜神'], lunarLabel: `${'正二三四五六七八九十冬腊'[m - 1]}月${d <= 10 ? `初${'一二三四五六七八九十'[d - 1]}` : d < 20 ? `十${'一二三四五六七八九'[d - 11]}` : d === 30 ? '三十' : `廿${'一二三四五六七八九'[d - 21]}`}` } as never), `${m}/${d}`).toContain('拜神照常拜');
    expect(lunarMD('闰六月十九')).toBeNull();
  });
  it('寒衣、下元当天今日页头一句说是什么日子，寒衣节不叫人穿新衣（x54m-9、10）', () => {
    const f = leafOf('2027-10-29');
    expect(f.lunarLabel).toBe('十月初一');
    expect(folkLead(f.lunarLabel)).toContain('寒衣节');
    expect(dayTip(f).t).not.toMatch(/新衣/);
    expect(folkLead('十月十五')).toContain('下元节');
  });
});

describe('找神佛', () => {
  it('财神有赵公明，三官就是天官地官水官，真武和玄天上帝查出来一样（x54m-4、6、7）', () => {
    const at = (q: string) => findShen(q, 2027).map((h) => `${h.m}/${h.d}`);
    expect(at('财神')).toEqual(['3/15', '7/22']);
    expect(at('三官大帝')).toEqual(['1/15', '7/15', '10/15']);
    expect(at('真武大帝')).toEqual(at('玄天上帝'));
    expect(shenHas('玄天圣父明真帝圣诞', '真武')).toBe(false);
  });
  it('「诸神圣诞」「三官圣诞」不当成西方圣诞节，圣诞节照旧（x54m-8）', () => {
    const now = new Date('2027-02-22T08:00:00+08:00');
    expect(folkAsk('诸神圣诞', now)!.say).toContain('神佛的生日');
    expect(folkAsk('三官圣诞', now)!.say).toContain('十月十五');
    expect(folkAsk('圣诞节是什么', now)!.say).toContain('老黄历里没有这一天');
  });
});

describe('考试、入职的日子和钟点都是别人定的（x55f）', () => {
  const flat = { level: '忌', zonghe: { tier: '凶', yes: [], no: ['x'], why: [] } } as never;
  it('考试不叫人挑时辰，也不拿时辰引人开通（Z1）', () => {
    expect(verdictOf(flat, 'kaoshi')).toBe('不宜；日子、钟点都定好的，照常去');
    expect(verdictOf(flat, 'qiyue')).toContain('挑个好时辰'); // 签约约得动钟点，照旧
    expect(goodSay('次吉', '只有 9–11 点能用', 'kaoshi')).not.toMatch(/9–11 点/);
    expect(goodSay('次吉', '只有 9–11 点能用', 'qiyue')).toMatch(/9–11 点/);
    for (const t of ['平', '凶', '大凶']) expect(fixedSay('kaoshi', t)).toMatch(/照常去$/);
    const say = (fixed: boolean) => renderToStaticMarkup(<PublicBasis checking={false} what="考试面试" fixed={fixed}>{null}</PublicBasis>).replace(/<[^>]+>|\u2060/g, '');
    expect(say(true)).not.toContain('时辰'); expect(say(true)).toContain('每一条出自哪部书'); expect(say(false)).toContain('时辰');
  });
  it('入职那天算凶，「我的」不写红字叫人换（Z4）；签约照说', () => {
    expect(['shangren', 'kaoshi', 'qiyue'].map((e) => canBad({ event: e as EventId, name: '', date: '2027-04-05' }))).toEqual([false, false, true]);
  });
  const o = (e: string): CardOpts => ({ month: '2027-01', today: '2026-12-30', weekend: () => false, ...cardBase(e, '2026-12-30') } as CardOpts);
  it('入职的卡不推钟点，签约照推（D1）', () => {
    const t = { top: 0, flat: 1, best: { date: '2027-01-06', tier: '平', hour: '15–17 点', ties: 1 }, days: [{ date: '2027-01-06', tier: '平', hour: '15–17 点' }] } as never;
    expect(rowSay(cardRows(t, o('shangren'))[0], o('shangren'))).not.toMatch(/点/);
    expect(rowSay(cardRows(t, o('qiyue'))[0], o('qiyue'))).toMatch(/挑 15–17 点/);
  });
  it('放假的好日子先说放假，断成两句（D4）', () => {
    const d = { date: '2027-02-05', tier: '上吉', late: '只有 11–15 点能用', hour: '13–15 点' } as never;
    const s = rowSay({ day: d, tags: ['2月最好的一天'] }, { ...o('qiyue'), month: '2027-02' }, warnSay(d, { ev: 'qiyue', off: '春节假期', sj: '除夕' }));
    expect(s).toMatch(/天。春节假期放假，又是除夕，先问好人家上不上班。白天只有 ?11–15 点能用/); expect(s).not.toMatch(/，，|。。|，。|。，|但/);
    expect(rowSay({ day: d, tags: ['2月最好的一天'] }, o('qiyue'), warnSay(d, { ev: 'qiyue' }))).toMatch(/，但白天只有/); // 不放假的照旧
  });
});
