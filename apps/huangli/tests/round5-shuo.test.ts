/**
 * 第五轮 A 区（说法自相矛盾）、C 区（推荐时辰）：只改说法与推荐的挑法，不改等级。
 */
import { describe, expect, it } from 'vitest';
import { ALL_SEVEN, leafSummary, leafTags, plainBooks, plainCaution, plainLead, plainZonghe, tierTrace } from '../src/domain/plain';
import { bestWhy } from '../src/domain/rank';
import { bestHours, dayOthers, evFlawed, hourLabel, hourWhy, jieSay } from '../src/domain/hourSay';
import { banquetLine, todayHoursLine, BANQUET_LINE } from '../src/domain/share';
import { defaultPlace, type Jia } from '../src/services/jia';
import { jiaSummary } from '../src/ui/JiaCard';
import type { AlmanacJudgedData, AlmanacZonghe, ZiliaoHour } from '../src/domain/almanacShared';

const z = (o: Partial<AlmanacZonghe>) => ({ tier: '上吉', key: [], yes: [], no: [], dengdi: null, why: [''], ...o }) as AlmanacZonghe;
const hour = (o: Partial<ZiliaoHour>) => ({ zhi: '巳', range: '09–11点', verdict: '大吉', huang: true, dao: '明堂黄道', yi: '', yiBy: [], jiBy: [], good: [], bad: [], notes: [], ref: [], other: [], ...o }) as ZiliaoHour;

describe('A 区：说法不打架', () => {
  it('A-01：六部都赞成写明合算一部，和「说可以 6 部」对得上', () => {
    const six = z({ yes: ['玉匣记', '协纪辨方书', '鳌头通书', '臞仙（天和）', '董公', '历学会通'] });
    expect(plainBooks(six, '上吉')).toBe(ALL_SEVEN);
    expect(ALL_SEVEN).toContain('说到的 6 部'); // 第六轮 E-15：和分享同一句
    expect(plainLead(six, '上吉', { bad: 1 })).toBe('很好，可以办，说到的 6 部古书都说可以；只是有几条小讲究不太好'); // 第六轮 A-15
  });
  it('A-04、A-07：黑道日不接两个括号；月忌先说逢月忌，诸事不宜先说结论', () => {
    expect(leafTags({ huangHei: '黑道', jianchu: '定', yi: ['祭祀拜神'], ji: [] })[0].text).toBe('黑道日、定日：宜的几件照办'); // 第八轮 D9
    expect(leafTags({ huangHei: '黄道', jianchu: '收', yi: [], ji: ['月忌日', '诸事不宜'] })[0].text).toBe('逢月忌' /* 第十一轮 r04-8、r36-8 */);
    expect(leafTags({ huangHei: '黄道', jianchu: '定', yi: [], ji: ['诸事不宜'] })[0].text).toBe('诸事不宜');
  });
  it('A-09：忌出行远行的黑道日不说「出门照常」；A-34：黄道逢破日不说「吉利的一天」', () => {
    expect(leafSummary('黑道', [], ['出行远行']).text).toContain('出远门最好改天');
    expect(leafSummary('黑道', [], ['出行远行']).text).not.toContain('出门、买卖照常');
    const po = leafSummary('黄道', ['祈福还愿'], ['月破（破日）', '婚嫁']);
    expect(po.text).toMatch(/逢破日，大事不宜；只宜祈福还愿/);
    expect(po.good).toBe(false);
  });
  it('A-06：《协纪》凶神轻重不再写「不算说不宜」', () => {
    const p = plainZonghe(z({ yes: ['鳌头通书'], no: ['协纪辨方书'], why: ['', '协纪宜忌等第：中次（月煞）'] }));
    expect(p.bad[0]).not.toContain('不算说不宜');
  });
  it('A-13：升了又降，最吉卡两边都说', () => {
    const d = { date: '2026-12-08', level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '定', zonghe: z({ tier: '平', yes: ['协纪辨方书', '鳌头通书', '董公'], no: ['玉匣记'], xz: { cls: '命重', veto: [], minor: ['本命旬空日（甲子旬空戌亥）'], good: ['日支子与本命申三合'], notes: [] } }) } as AlmanacJudgedData;
    const w = bestWhy(d);
    // 第十轮 z7-N1：两边合成一句「好在……，抵得过……」，不列升降几步
    expect(w).toMatch(/好在.*三合.*抵得过/);
    expect(w).not.toMatch(/[升降]一等：/);
  });
  it('A-14：各书有名目的事，两部赞成只算次吉，上吉是靠「我家」升的', () => {
    const t = tierTrace({ level: '上吉', zonghe: z({ tier: '上吉', yes: ['协纪辨方书', '鳌头通书'], xz: { cls: '命重', veto: [], minor: [], good: ['本命丙天乙贵人在亥日'], notes: [] } }) });
    expect(t.exact).toBe(true);
    expect(t.base).toBe('次吉');
    expect(t.text).toMatch(/升一等成「上吉」/);
    // 只有《玉匣记》《臞仙》说到（这件事各书没有名目）：两部、《玉匣记》上吉仍算上吉
    expect(tierTrace({ level: '上吉', zonghe: z({ tier: '上吉', yes: ['玉匣记', '臞仙（天和）'] }) }).base).toBe('上吉');
  });
  it('A-25：出行归忌说清出门可以、回程另挑；A-45：犯了几条之后也不说「只到」', () => {
    // 1.26.0（D-0022 第 3 点）：出行逢归忌降一等，说清回家的另挑
    expect(plainCaution('归忌日：《协纪辨方书》忌远回、归家；《玉匣记》不忌，合看降一等')).toMatch(/已降一等；回老家、回程的另挑日子/); // 第六轮 F-01：一句说完
    const j = plainCaution('22:10 交小寒：交节以前（时辰在这之前）办的仍属上个月，按上个月算这天犯月破（破日）；重丧日（正月甲日），只到「大凶」；交节以后的时辰按这个月算');
    expect(j).toContain('会落到「大凶」');
    expect(j).not.toContain('只到「');
  });
  it('A-39：不宜的日子下面还列着有利的，先说一声', () => {
    expect(plainLead(z({ no: ['玉匣记', '鳌头通书'] }), '大凶', { pros: 2 })).toBe('很不宜办，说到的古书都说不宜');
  });
});

describe('C 区：推荐时辰', () => {
  it('C-05：犯这件事专门忌的（孤辰寡宿、截路、旬空）不进推荐，另列', () => {
    const hs = [hour({ zhi: '巳' }), hour({ zhi: '申', range: '15–17点', verdict: '次吉', bad: ['孤辰：婚嫁忌（《臞仙》；《选择》择时断例）'] }), hour({ zhi: '未', range: '13–15点', verdict: '吉', bad: ['截路空亡（本事所忌，《选择》择时断例）'] })];
    expect(evFlawed(hs[1])).toBe(true);
    expect(bestHours(hs).hours.map((h) => h.zhi)).toEqual(['巳']);
    expect(dayOthers(hs).flawed.map((h) => h.zhi)).toEqual(['未', '申']);
    expect(hourWhy(hs[2])).toContain('坐车、开车出远门犯忌');
    expect(hourWhy(hs[1])).toContain('孤辰寡宿');
  });
  it('C-06：时段里没轮上的次吉另列', () => {
    const hs = [hour({ zhi: '巳' }), hour({ zhi: '辰', range: '07–09点', verdict: '次吉' })];
    expect(dayOthers(hs).second.map((h) => h.zhi)).toEqual(['辰']);
  });
  it('A-20、C-08、C-31：交节前的时辰说清不作数；子时写前一天', () => {
    const note = '交节注意：巳时在 22:10 交小寒之前，仍属上个月（十一月）';
    const hs = [hour({ zhi: '巳', notes: [note] }), hour({ zhi: '子', range: '23–01点', verdict: '凶', notes: [note.replace('巳', '子')] })];
    expect(jieSay(hs)).toMatch(/^这天 22:10 交小寒，交节以前的巳、子时仍属上个月，按上个月算的好坏见时辰盘，不推荐/); // 第六轮回归 C-20；第八轮 F20
    expect(hourLabel(hs[1])).toBe('子时（前一天 23 点到 1 点，半夜，交节前，按上月）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词 // 2026-12-19 钟点统一：原断言「前一天23点到1点」
    expect(jieSay([hour({})])).toBe('');
  });
  it('A-48：午宴、晚宴时辰全凶时不只说「落在不凶的时辰」', () => {
    const bad = ['午', '未', '酉', '戌'].map((zhi) => hour({ zhi, verdict: '凶' }));
    expect(banquetLine(bad)).toMatch(/午宴（11–15 点）、晚宴（17–21 点）的时辰都标凶.*按习惯的时间开席就行；介意的另挑一天/); // 第九轮 S3（v7-T3）：不说「请师傅再看」
    expect(banquetLine([hour({ zhi: '午', verdict: '吉' })])).toBe(BANQUET_LINE);
  });
  // fix15 T8（D-0023 补记 C-15：推荐了又叫人避开属错误）：改说出远门挑哪个
  it('C-02：今日好时辰里出远门要避开的紧跟着说（说挑哪个，不说避开推荐的）', () => {
    const hs = [hour({ zhi: '巳', notes: ['出门注意：截路空亡（协纪、臞仙），忌走陆路、行军；坐船、修造、安葬不忌'] }), hour({ zhi: '申', range: '15–17点' })];
    expect(todayHoursLine(hs)).toMatch(/（坐车、开车出远门的挑申时）$/);
    expect(todayHoursLine(hs)).not.toMatch(/避开/);
  });
  it('C-33：签约默认不按店门，开业默认第一家店铺', () => {
    const shop: Jia = { birth: '1990-06-15', single: true, shan: '子', places: [{ name: '二店', shan: '酉', shop: true }] };
    expect(defaultPlace(shop, 'kaiye')).toBe('二店');
    expect(defaultPlace(shop, 'qiyue')).toBe('');
  });
  it('C-26、C-34：摘要不把店门说成家门', () => {
    expect(jiaSummary({ birth: '1990-06-15', single: true, places: [{ name: '奶茶店', shan: '巽', shop: true }] }, '奶茶店')).toBe('你属马；奶茶店（店铺）大门朝西北');
    expect(jiaSummary({ birth: '1990-06-15', single: true, shan: '子', places: [{ name: '奶茶店', shan: '巽', shop: true }] }, '奶茶店')).toContain('另有住家大门朝南');
  });
});
