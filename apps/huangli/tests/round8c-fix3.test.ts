/**
 * 第八轮第三轮修复组 fix3：最后回归 finB（reg/finB.md）要修的七条——today#6、G1、H1–H5。
 * 等级、规则集不变（yuxiaji-compat@1.40.0）；只改说法与免费版取用的资料。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eventMonth, leafAnswer as leafOf } from '../server/almanac';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { aotouTitou, leafSummary, plainXz, plainYxj, smallSay } from '../src/domain/plain';
import { livingYears } from '../src/domain/shangma';
import { detailCautions, todayShare } from '../src/domain/share';
import { hehunWhen } from '../src/ui/dianji/tools/HehunTool';
import { hoursFor } from '../src/ui/TodayView';
import type { ZiliaoHour } from '../src/domain/almanacShared';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const json = (f: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));

describe('today#6：通用月忌日理发、洗澡、看病不宜的，说出逢哪个凶日（不再「别的古书另说不宜」）', () => {
  const sumOf = (d: string) => { const l = leafOf(d); return leafSummary(l.huangHei, l.yi, l.ji, '这天', l.tiers, [], { smallWhy: l.smallWhy }).text; };
  it('2027-01-21：看病逢《协纪》卷十忌求医的「天吏」', () => {
    expect(leafOf('2027-01-21').smallWhy).toEqual({ qiuyi: ['天吏'], kaoshi: ['《玉匣记》'] }); // D-0036 第 11 条：点不出凶日名的带上说忌的书（考试另算）
    expect(sumOf('2027-01-21')).toContain('这天适合理发；上班、平常出门照常；大事最好另挑日子（逢月忌）；看病、考试照常去' /* 第十一轮 D-0039：看病改不了日子，不说不宜；逢什么在「求医」那页写 */ /* 第十轮复测 p28-1：先说适合什么 */);
  });
  // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说，小事只剩理发、看病、考试：全不宜的那天一句说完，原因在括号里
  it('2027-01-12：理发、看病逢「灾煞」（《协纪》灾煞同劫煞，忌剃头、求医）', () => {
    // 1.43.0：1 月 12 日「人宁」算一票宜，有的大事到了「平」，改说「最好另挑」，小事分开说；大事小事都不宜、合成一句的换 7 月 17 日
    expect(leafOf('2027-01-12').smallWhy).toEqual({ titou: ['天瘟'], qiuyi: ['灾煞'], kaoshi: ['《玉匣记》'] });
    expect(sumOf('2027-01-12')).toContain('大事最好另挑日子（逢月忌）；小事因为天瘟、灾煞也不宜；真有病照常看医生');
    expect(sumOf('2027-07-17')).toContain('大事小事都别专门挑（逢月忌；另逢丁凶、灾煞）；真有病照常看医生'); // 回归 rg3 z8-B2：各件逢的凶日不同时分开说，不把别件的凶日安到这件头上；理发是《剋择讲义》天瘟日压到凶的，和选日子结论同一主因
  });
  it('2026-12-13：看病逢「大时」「河魁」，照常去；洗澡不说', () => {
    expect(leafOf('2026-12-13').smallWhy).toEqual({ muyu: ['河魁'], qiuyi: ['大时', '河魁'], kaoshi: ['河魁'] }); // D-0036 第 11 条：考试也算
    expect(sumOf('2026-12-13')).toContain('理发这类小事月忌不管，照常；看病、考试照常去');
    expect(sumOf('2026-12-13')).not.toContain('洗澡'); // 回归 rg3 z8-B2：各件逢的凶日不同时分开说，不把别件的凶日安到这件头上
  });
  it('2026-12-22 逢月破照旧点名月破（不改）', () => {
    expect(sumOf('2026-12-22')).toContain('上班、平常出门照常；大事小事都别专门挑（逢月忌、破日）'); // 第十轮 p25-10：月破统一叫破日； 第九轮 D3（z12-T4）：不再「（逢月破，不是月忌）」
  });
  it('几天的总评、分享都不再有「别的古书另说」', () => {
    for (const d of ['2027-01-21', '2027-01-12', '2027-07-17', '2026-12-13', '2026-12-22']) {
      expect(sumOf(d)).not.toMatch(/别的古书另说/);
      expect(todayShare(leafOf(d)).summary).not.toMatch(/别的古书另说/);
    }
    expect(todayShare(leafOf('2027-01-21')).summary).toContain('看病、考试照常去');
  });
  it('书上没点名的退一步说「另有老书说这天不宜」，不说「别的古书另说」', () => {
    expect(smallSay({ titou: '凶', muyu: '次吉', qiuyi: '次吉', kaoshi: '凶' }, { yueji: true })).toBe('看病照常；理发另有老书说这天不宜（不是月忌），不急的改天；考试照常去');
  });
  it('等级不变：只加说明（smallWhy 只在凶的几件上）', () => {
    const l = leafOf('2027-01-21');
    expect(l.tiers).toMatchObject({ titou: '次吉', muyu: '平', qiuyi: '大凶', kaoshi: '凶' }); // 1.43.0：「地和」不再算一票
  });
});

describe('G1：做寿材的「寿命建破魁罡年」说白话', () => {
  it('今日页「我家」原因', () => {
    const t = plainXz('寿命建破魁罡年（今年午年逢本命起「黄泉」，《剋择讲义》大忌开生坟、合寿木）', true, false, { 事主: '你' });
    expect(t).toBe('今年对你来说是老书说的凶年（叫「黄泉」），大忌做寿材、修生基');
    expect(t).not.toMatch(/魁罡|建破|《/);
  });
  it('选日子「按生年整年不宜」那句', () => {
    expect(livingYears('shoumu', '辛未', [2027])).toEqual(['2027年（丁未年）逢老书说的凶年「遊魂」']);
  });
});

describe('H1：免费八字合婚先列最近能办的月份（k11：男 1998 属虎、女 2000 属龙）', () => {
  const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
  const r = hehun({ y: 1998, m: 5, d: 20 }, { y: 2000, m: 8, d: 16 }, tables, 2026, '2026-12-18');
  // 第九轮 T5（k11-B2）：婚凶年只提醒后，书上大利月不再跳到 2032，2027 年就有（注明这年新人宜缓）
  it('书上大利月不跳过婚凶年：2027 年就有', () => {
    expect(r.plan.bestAt[0].startsWith('2027')).toBe(true);
    expect(r.plan.best[0]).toContain('有老讲究说这年别急着结婚');
  });
  it('分享（还没一天天核对时）先说大利月（2027 年起）', () => {
    const w = hehunWhen(r.plan);
    expect(w[0]).toMatch(/^按女方生肖的大利月：2027年/);
  });
  it('页面免费那张表也先列最近能办的（D-0036 第 15 条：核对过的月份；取不到时 p.soon）', () => {
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).toMatch(/const bookRows = \[\.\.\.\(near !== undefined \? nearRow : p\.soon\.map/);
  });
});

describe('H2：剃头丁日两句合一，不写卷数', () => {
  const day = eventMonth('2026-12', 'titou').days.find((d) => d.date === '2026-12-19')!;
  it('丁日：《鳌头》那句不再单列，并进「忌丁火日」', () => {
    expect(aotouTitou('《鳌头通书》卷三剃头篇忌丙丁、建破、十五', day)).toBe('');
    const cs = detailCautions(day, 'titou').map((c) => c.text);
    expect(cs.join('|')).not.toMatch(/卷三|剃头篇说不宜/);
    expect(day.ji.map((x) => plainYxj(x))).toContain('这天是丁日，彭祖百忌说不宜剃头，怕头上生疮；《鳌头通书》也说不宜');
  });
  it('丙日、建破、十五照说，不带卷数', () => {
    expect(aotouTitou('《鳌头通书》卷三剃头篇忌丙丁、建破、十五', { ganzhi: '丙寅', jianchu: '满', lunarLabel: '冬月初十' })).toBe('这天是丙日，《鳌头通书》剃头篇说不宜剃头');
    expect(aotouTitou('《鳌头通书》卷三剃头篇忌丙丁、建破、十五', { ganzhi: '丁卯', jianchu: '破', lunarLabel: '冬月十一', ji: ['忌丁火日（彭祖百忌：丁不剃头，头主生疮）'] })).toBe('这天是「破」日，《鳌头通书》剃头篇说不宜剃头');
  });
});

describe('H3：海外选的不是今天时，标题不挂「北京已是」', () => {
  it('只在选的是当地今天时说', () => {
    expect(pickSource).toMatch(/here !== bj && date === here \? `（北京/);
  });
});

describe('H4：免费出行推算去掉冲本人的时辰（和今日页 hoursFor 同一做法）', () => {
  it('属兔（1999）去掉酉时', () => {
    const hours = ['卯', '午', '酉'].map((zhi) => ({ zhi, verdict: '吉', range: '' })) as unknown as ZiliaoHour[];
    const jia = { name: '我', single: true, sex: '男', birth: '1999-09-21', noHouse: true } as never;
    expect(hoursFor(hours, jia).hours.map((h) => h.zhi)).toEqual(['卯', '午']);
  });
  it('ChuxingTool 免费分支用 hoursFor', () => {
    expect(src('src/ui/dianji/tools/ChuxingTool.tsx')).toMatch(/hoursFor\(z\.hours, jia\)\.off/); // 十七轮 r07-N1：避开几点和今日页同一份（goodHours）；原推算 A3：免费分支照旧先 hoursFor 去掉冲本人的时辰，再交给 two（按方向去掉忌的时辰后 hoursLine）
  });
});

describe('H5：婚嫁、订婚免费预告说「和新人很合」', () => {
  it('预告理由句用 teaserWho（婚嫁、订婚＝新人）', () => {
    const s = pickSource;
    expect(s).toMatch(/const teaserWho = coupleEv \? '新人' : jiaWord;/);
    expect(s).toMatch(/`这天和\$\{teaserWho\}很合，所以更好`/); // 第十一轮：几样一起说的用「；」连，句子里不再自带
    expect(s).not.toMatch(/`；?这天和\$\{jiaWord\}很合，所以更好`/);
  });
});

// ---- finA 补的七条（A1–A7）----
import { say } from '../src/domain/say';
import { heedFromCodes } from '../src/domain/share';
import { chongSay } from '../src/ui/common';
import { htDup, nv60Notes } from '../src/ui/ProView';

describe('A1（finA pro#5）：回头贡杀「只差一字」带书名前缀的原话不再另列，也不叫新娘「女主人」', () => {
  const d = { zonghe: { xz: { notes: ['年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时'] } } } as never;
  it('xz.notes 已合进一句的，why、cautions 里带前缀的那条算重复', () => {
    expect(htDup('《剋择讲义》：年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时（只提醒）', d)).toBe(true);
    expect(htDup('《剋择讲义》：年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时', d)).toBe(true);
    expect(htDup('《剋择讲义》：年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取申时', d)).toBe(false);
    // finA 原例（安床 6/12 壬戌）：同一个时辰由六十女那条（cautions）说过
    const d2 = { zonghe: { xz: { notes: [] } }, cautions: ['《剋择讲义》六十女：年月日已有午戌，丁丑女回头贡杀——时辰勿取寅时（只提醒）', '《剋择讲义》：年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时（只提醒）'] } as never;
    expect(htDup('《剋择讲义》：年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时（只提醒）', d2)).toBe(true);
    expect(htDup('《剋择讲义》六十女：年月日已有午戌，丁丑女回头贡杀——时辰勿取寅时（只提醒）', d2)).toBe(false);
  });
  it('nv60Notes 认带前缀的，合成「时辰不要选…」，不出「女主人」', () => {
    const t = nv60Notes(['《剋择讲义》：年月日已有午戌，属牛的女主人回头贡杀只差一字：时辰勿取寅时'], '新娘').join('；');
    expect(t).toMatch(/时辰不要选寅时/);
    expect(t).not.toMatch(/女主人|回头贡杀只差一字/);
  });
});

describe('A2（finA pro#10）：婚期没定时，纳采候选不含暂按的婚期当天和以后', () => {
  it('ProView 候选界限按 toWed.guess 截（前面有候选时）', () => {
    const s = src('src/ui/ProView.tsx');
    expect(s).toMatch(/const guessCut = !!toWed\?\.guess && pool\.some/);
    expect(s).toMatch(/inRange\(d\) && \(!guessCut \|\| beforeCap\(d\.date, toWed\)\)/);
  });
});

describe('A3（finA pick#6）：今日页正冲主事人不说「古书说最要避开」', () => {
  it('和属相相冲（F21）同一种说法', () => {
    expect(chongSay([{ name: '晓晴', zheng: true, gz: '壬申' }], '猴', '今天', [], true)).toBe('今天正冲晓晴（壬申年生，属猴）：晓晴主事的大事另挑日子');
    expect(chongSay([{ name: '你', zheng: true, gz: '壬申' }], '猴', '今天', [], true)).toBe('今天正冲你（壬申年生，属猴）：你办的大事另挑日子');
    // 选日子（选了事）照旧
    expect(chongSay([{ name: '晓晴', zheng: true, gz: '壬申' }], '猴', '这天', [])).toBe('这天正冲晓晴（壬申年生，属猴）：古书说最要避开');
  });
});

describe('A4（finA pick#7）：「按我家」那一行的正冲写明是列出的那些事', () => {
  it('MineLine 原因改「这些事古书说最要避开」', () => {
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/w\.replace\(\/，古书说最要避开\$\/, '，这些事古书说最要避开'\)/);
  });
});

describe('A5（finA share#6）：婚嫁逢归忌不说「婚嫁不降级」', () => {
  it('落地页、复制文字同一句', () => {
    expect(heedFromCodes('gm')).toEqual(['这天是忌远行回家的日子（归忌），婚嫁照常']);
  });
});

describe('A6（finA N1）：「贵人」补的白话幂等', () => {
  it('say(say(x)) === say(x)', () => {
    const x = '和店主很合：这天和店主（属牛）的生肖六合；这天有店主出生年的「贵人」，所以更好';
    expect(say(x)).toBe('和店主很合：这天和店主（属牛）的生肖六合；这天有店主出生年的「贵人」，主有人相助，所以更好');
    expect(say(say(x))).toBe(say(x));
  });
});

describe('A7（finA N2）：退一步可用的时辰，时辰盘下不再写「婚嫁不用」', () => {
  it('不推荐一行按 xphFallback 说「实在要用这天可退一步用」', () => {
    const s = pickSource;
    expect(s).not.toMatch(/婚嫁不用/);
    expect(s).toMatch(/这天好时辰都和新人\$\{xf\.all \|\| xf\.kinds \|\| '不合'\}，实在要用这天，可退一步用\$\{xf\.h\.zhi\}时/); // 第九轮 X5
  });
});
