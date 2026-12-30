/**
 * 第九轮 K1（v4、v5、v7 同根）：同一页两位只用一种叫法。只改说法，不改等级。
 * 婚嫁、订婚：「我家」那一对填了称呼的按名字（D-0024 第 23 条），没填或手选生肖替别人看的叫新郎、新娘；不再出现女方、男方。
 * 别的事（安床等）：按「我家」称呼，不叫新娘、新郎、事主、女主人。分享（婚嫁）照第六轮 E-10 叫新郎、新娘，不带名字。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { pickSource } from './pickSource';
import { COUPLE_WHO, say, sayLite, whoSay, type WhoWords } from '../src/domain/say';
import { guSuName } from '../src/domain/hourSay';

const src = (p: string) => readFileSync(resolve(__dirname, '../src', p), 'utf8');
const page = (t: string, w: WhoWords = COUPLE_WHO) => whoSay(say(t), w);
const TANG: WhoWords = { 男: '阿杰', 女: '小唐', named: true };

describe('婚嫁、订婚（B-15：「我家」阿杰、小唐）：一律名字', () => {
  it('时辰「看依据」六十女原注：不再「你家：女方（辛巳年生）」', () => {
    const t = page('你家：女命辛巳年生，辰时犯三杀（《剋择讲义》六十女：非真贵解亦罕用；只提醒，等级不变）', TANG);
    expect(t).toMatch(/^小唐（辛巳年生）辰时犯三杀，《剋择讲义》/);
    expect(t).not.toMatch(/女方|新娘|你家：/);
  });
  it('女方、新娘、新郎（含「新娘（小唐）」）都换成名字；女方父母、男方父母（说长辈）不换', () => {
    expect(whoSay('九月是属蛇的女方出嫁的「大利月」', TANG)).toBe('九月是属蛇的小唐出嫁的「大利月」');
    expect(whoSay('这天会让女方出生年的「驿马」落空', TANG)).toBe('这天会让小唐出生年的「驿马」落空');
    expect(whoSay('虽是黄道，但对女方不利、和这个月相冲', TANG)).toBe('虽是黄道，但对小唐不利、和这个月相冲');
    expect(whoSay('这天刑新娘的生肖（属蛇）；按女方生肖（属蛇），这天是「当梁日」', TANG)).toBe('这天刑小唐的生肖（属蛇）；按小唐生肖（属蛇），这天是「当梁日」');
    expect(whoSay('已按新郎出生年（庚午）、新娘（小唐）出生年（辛巳）', TANG)).toBe('已按阿杰出生年（庚午）、小唐出生年（辛巳）');
    expect(whoSay('「对女方父母不利」；男方父母（公婆）已不在；女方的父母', TANG)).toBe('「对女方父母不利」；男方父母（公婆）已不在；女方的父母');
    expect(page('男方庚午命偏冲天官（亥日，偏冲亦忌）', TANG)).toBe('按老书推，这天偏冲阿杰出生年的「天官」（不是生肖相冲），旧书说对他的事业、官运不太顺'); // 回归 rg2 N1：点明冲的是天官、夫星，不是生肖
  });
  it('没填称呼、替别人看：叫新郎、新娘，女方男方也换；回头贡杀「只差一字」说白话（v4 订婚页）', () => {
    expect(whoSay('九月是属蛇的女方出嫁的「大利月」', COUPLE_WHO)).toBe('九月是属蛇的新娘出嫁的「大利月」');
    expect(page('《剋择讲义》：年月日已有巳丑，属龙的女方回头贡杀只差一字：时辰勿取酉时')).toBe('《剋择讲义》：17–19 点（酉时）别选：按新娘的生肖（属龙），老书说这个时辰不合；别的时辰不受影响');
  });
  it('没给叫法的（日课单等）原样不动', () => {
    expect(whoSay('对女方不利', undefined)).toBe('对女方不利');
  });
});

describe('别的事（安床等）：按「我家」称呼，不叫新娘、新郎、事主、女主人（v5、v7）', () => {
  const ma: WhoWords = { 男: '爸爸', 女: '妈妈' };
  const lc: WhoWords = { 男: '小刘', 女: '晨晨' };
  it('已婚爸妈安床：不叫新娘', () => {
    // D-0037 Q5：天嗣改说「天干克」（妈妈过了 50 岁时服务器已不出这条；这里只看称呼）
    expect(page('女方乙巳命正冲天嗣（丙寅日）', ma)).toBe('这天冲到按妈妈出生年推的「子女星」（不是生肖相冲），老书说对求子不顺');
    expect(page('女方乙巳命偏冲天嗣（亥日，偏冲亦忌）', ma)).toBe('这天冲到按妈妈出生年推的「子女星」（不是生肖相冲），老书说对求子不太顺');
  });
  it('已婚丈夫安床：不叫新郎、事主；回头贡杀说白话、按女主人的称呼', () => {
    expect(page('男方乙亥命偏冲天官（戌日，偏冲亦忌）', lc)).toBe('按老书推，这天偏冲小刘出生年的「天官」（不是生肖相冲），旧书说对他的事业、官运不太顺');
    expect(whoSay(sayLite('老通书说这天逢「属猪的事主本命三杀」'), lc)).toBe('老通书说这天和小刘的生肖（猪）不太合') /* 第十轮 z7-N4 */;
    expect(page('年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时', lc)).toBe('3–5 点（寅时）别选：按晨晨的生肖（属牛），老书说这个时辰不合；别的时辰不受影响');
    expect(whoSay(`这天时辰不要选寅时（${guSuName('寅')}）`, lc)).toBe('这天时辰不要选寅时（晨晨本命的孤辰）');
  });
  it('不按名字的页面不把别处的「新娘」整个换掉（只换和新娘的出生年、新娘本命这两种句子）', () => {
    expect(whoSay('新娘的生日', lc)).toBe('新娘的生日');
  });
});

describe('接到页面和分享', () => {
  it('选日子页：tidy 的 pageWho 统一换；PickView 按事给叫法，女主人不再写死「新娘」', () => {
    const s = pickSource;
    expect(s).toContain('COUPLE_EVENTS.has(event) ? coupleWho');
    expect(s).toContain('女主人: coupleWho.女');
    expect(s).not.toContain("女主人: '新娘'");
    expect(src('ui/tidy.tsx')).toContain('whoSay(sayLite(line), pageWho)');
  });
  it('分享文字、分享图过同一道；婚嫁分享叫新郎、新娘（E-10 不带名字）', () => {
    expect(src('domain/calendarShare.ts')).toContain('whoSay(sayLite(l), opts.who)');
    expect(src('domain/shareImage.ts')).toContain('whoSay(sayLite(l), opts.who)');
    expect(pickSource).toContain('who: COUPLE_EVENTS.has(event) ? COUPLE_WHO');
  });
});
