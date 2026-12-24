/** 第三轮裁决（D-0020）选日子一侧：D-03、A-12、C-05、F-01、F-05、F-30、F-32、F-33、H-04②、D-05。都不改等级。 */
import { eventMonth, teaserOf } from '../server/almanac';
import { tierOf, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { rankMonth, bestCaution } from '../src/domain/rank';
import { hunPlain, isDaliyue, minnanJi, plainLine, plainZonghe } from '../src/domain/plain';
import { shareReasons } from '../src/domain/share';
import { clientReasons } from '../src/domain/pro';
import { searchEvents } from '../src/domain/eventSearch';
import { easter, holidayOf, isGuessYear } from '../src/domain/holidays';
import { approxLocal, fxRegion } from '../src/domain/products';
import { mineDiff } from '../src/ui/common';

describe('D-03 免费预告给最好那一天', () => {
  it('日期、等级与会员「最吉」同一天', () => {
    for (const ev of ['banjia', 'kaiye', 'dongtu'] as const) {
      const t = teaserOf('2027-03', ev, undefined, null, { gz: '甲午', shan: '子' });
      const rank = rankMonth(eventMonth('2027-03', ev, undefined, { gz: '甲午', shan: '子' }).days);
      if (!t.best) continue;
      expect(rank.best.map((d) => d.date)).toContain(t.best.date);
      expect(t.best.tier).toBe(tierOf(rank.best[0]));
      expect(t.best.ties).toBe(rank.best.length);
    }
  });
});

describe('F-30、F-32、F-33 用词', () => {
  it('婚凶年说「降一等」（1.25.0 D-0021 第 1 点：降到凶不再说仍可办），不说不宜', () => {
    const w = '今年（未年）是属虎的新郎不宜娶亲的年份（合婚说的婚凶年），降一等';
    expect(hunPlain(w, new Date(2027, 2, 1))).toBe('今年（羊年）是属虎新郎的婚凶年（合婚的说法）：降一等');
    expect(hunPlain('今年（酉年）是属虎的新郎不宜娶亲的年份（合婚说的婚凶年，《剋择讲义》）', new Date(2029, 5, 1))).toBe('今年（鸡年）是属虎新郎的婚凶年（《剋择讲义》的说法）');
    // 第四轮 F-52：现在是午年（2026），说的是明年的未年，不写「今年」
    expect(hunPlain(w, new Date(2026, 11, 8))).toBe('2027 年（羊年）是属虎新郎的婚凶年（合婚的说法）：降一等');
    expect(hunPlain(w, new Date(2027, 0, 20))).toBe('2027 年（羊年）是属虎新郎的婚凶年（合婚的说法）：降一等'); // 立春前还是午年
    expect(plainZonghe({ tier: '次吉', key: [], yes: ['玉匣记'], no: [], dengdi: null, why: ['x', w] }).bad[0]).not.toMatch(/不宜/);
  });
  it('大利月不说「最好」，也不当分享、客户单的理由', () => {
    expect(plainLine('正月为属兔女命行嫁大利月')).not.toMatch(/最好/);
    expect(isDaliyue('正月为属兔女命行嫁大利月')).toBe(true);
    const j = { level: '上吉', reasons: ['正月为属兔女命行嫁大利月', '收日：收嫁娶'], cautions: [], ji: [], jianchu: '收', zonghe: undefined } as unknown as AlmanacJudgedData;
    expect(clientReasons(j).join('')).not.toMatch(/大利月/);
    expect(shareReasons(j).join('')).not.toMatch(/大利月/);
  });
  it('闽台通书的大忌写明是哪一派、本 App 不降级', () => {
    const c = '未日为男方本命（属龙）三杀：《剋择讲义》列为大忌；专项按《玉匣记》，只作提醒';
    expect(plainLine(c)).toMatch(/《剋择讲义》（闽台通书）列为大忌；官修《协纪辨方书》不忌，只有闽南、台湾一带讲究避开，别处照用$/); // D-0047 第 65 条：三处同一句
    expect(plainLine('披麻日：《剋择讲义》列为嫁娶忌（官修不忌）')).toMatch(/闽台通书.*别处照用/);
    expect(minnanJi([c])).toBe(true);
    expect(minnanJi(['黑道日'])).toBe(false);
  });
});

describe('A-12 最吉卡「要留意」', () => {
  it('只有一部书说不宜时写出是哪部、为什么', () => {
    const d = { date: '2026-12-26', level: '忌', reasons: [], cautions: [], ji: ['九星值禾刀：凶'], zonghe: { tier: '平', key: [], yes: ['协纪辨方书', '鳌头通书', '董公'], no: ['玉匣记'], dengdi: null, why: ['平'] } } as unknown as AlmanacJudgedData;
    expect(bestCaution(d)).toBe('只有《玉匣记》说不宜：这天有凶星「禾刀」；另 3 部说可以，合起来可以考虑'); // 第十一轮 r01-7：好日子也说合起来怎么看
  });
  it('都说可以、也没降等时不写', () => {
    const d = { date: '2026-12-26', level: '上吉', reasons: [], cautions: [], ji: [], zonghe: { tier: '上吉', key: [], yes: ['玉匣记', '协纪辨方书', '鳌头通书'], no: [], dengdi: null, why: ['上吉', '黄道'] } } as unknown as AlmanacJudgedData;
    expect(bestCaution(d)).toBe('');
  });
  it('真实月份里每个最吉日的留意都是一句白话', () => {
    for (const d of rankMonth(eventMonth('2027-03', 'jiaqu', { bride: '卯', groom: '寅' }).days).best) expect(bestCaution(d)).not.toMatch(/^协纪|，降一等$/);
  });
});

describe('F-01 搜索与别名', () => {
  it('现代说法对到古书里的事，不新增', () => {
    // 第四轮 Q-15：面试同时给考试面试与上任入职
    expect(searchEvents('面试').hits.map((h) => h.id)).toEqual(['kaoshi', 'shangren']);
    expect(searchEvents('装修').hits.map((h) => h.id)).toEqual(['zhuangxiu']);
    expect(searchEvents('领证').hits[0].id).toBe('jiaqu');
    expect(searchEvents('提车').hits.map((h) => h.id)).toEqual(['qiyue', 'chuxing']);
    expect(searchEvents('搬家').hits[0]).toEqual({ id: 'banjia', label: '搬家入宅' });
    expect(searchEvents('剃头').hits.map((h) => h.id)).toContain('titou');
  });
  // D-0023 第 23 点取代：表白、约会仍不硬对古书条目，改给「今天宜不宜出门见人」与「出行」两个出口
  it('表白、约会不硬对古书条目，给今日与出行两个出口', () => {
    const r = searchEvents('表白');
    // 第十一轮 r04-10：出行这个出口改成底下一条链接，不占按钮
    expect(r.hits).toEqual([]);
    expect(r.more?.some((l) => l.href === '#/pick?e=chuxing')).toBe(true);
    expect(r.link?.href).toBe('#/today');
    expect(searchEvents('').hits).toEqual([]);
  });
});

describe('F-05 节假日', () => {
  it('大陆 2026、2027 照国办通知（含调休上班）', () => {
    expect(holidayOf('2026-02-15', 'cn')?.name).toBe('春节假期'); // 初一当天才叫春节（10-N、N07-5）
    expect(holidayOf('2026-02-17', 'cn')?.name).toBe('春节');
    expect(holidayOf('2026-02-23', 'cn')?.name).toBe('春节假期');
    expect(holidayOf('2026-02-14', 'cn')).toEqual({ name: '调休上班', work: true });
    expect(holidayOf('2026-02-24', 'cn')).toBeNull();
    expect(holidayOf('2027-01-31', 'cn')?.work).toBe(true);
    expect(holidayOf('2027-06-09', 'cn')?.name).toBe('端午节');
    expect(isGuessYear(2027, 'cn')).toBe(false);
  });
  it('香港 2026、2027 照政府公布（含补假），17 天', () => {
    const n = (y: number) => Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10)).filter((d) => d.startsWith(String(y)) && holidayOf(d, 'hk')).length;
    expect(n(2026)).toBe(17);
    expect(n(2027)).toBe(17);
    expect(holidayOf('2026-10-19', 'hk')?.name).toBe('重阳节翌日');
    expect(holidayOf('2027-02-07', 'hk')).toBeNull(); // 年初二逢星期日，补在年初四
  });
  it('未公布的年份只按法定规则推，不编调休', () => {
    expect(isGuessYear(2028, 'cn')).toBe(true);
    expect(holidayOf('2028-01-25', 'cn')).toEqual({ name: '春节假期', guess: true }); // 除夕
    expect(holidayOf('2028-01-28', 'cn')?.name).toBe('春节假期'); // 初三
    expect(holidayOf('2028-04-04', 'cn')?.name).toBe('清明节');
    expect([...Array(400)].some((_, i) => holidayOf(new Date(Date.UTC(2028, 0, 1 + i)).toISOString().slice(0, 10), 'cn')?.work)).toBe(false);
    expect(holidayOf('2025-01-01', 'cn')).toBeNull();
    expect([easter(2024), easter(2025), easter(2027)]).toEqual(['2024-03-31', '2025-04-20', '2027-03-28']);
    // 规则推的香港 2027 年（去掉补假）与公布的一致：抽两个农历节
    expect(holidayOf('2028-05-02', 'hk')?.name).toBe('佛诞');
  });
});

describe('D-05 约合本地货币', () => {
  it('按浏览器地区换算，取整；不认得的地区不显示', () => {
    expect(fxRegion(['zh-CN'])).toBe('CN');
    expect(fxRegion(['zh-Hant-HK'])).toBe('HK');
    expect(fxRegion(['en-US', 'zh-hans-sg'])).toBe('SG');
    expect(fxRegion(['zh-TW'], 'America/Toronto')).toBe('CA');
    expect(fxRegion(['zh-Hant-TW-u-nu-hanidec'])).toBe('TW');
    expect(fxRegion(['zh-HK', 'en'])).toBe('HK');
    expect(fxRegion(['zh-Hant'])).toBe('TW');
    expect(fxRegion(['en-US'])).toBeNull();
    expect(approxLocal('29.99 美元 / 年', 'HK')).toBe('约合港币 235 / 年');
    expect(approxLocal('5.99 美元 / 月', 'CN')).toBe('约合人民币 ¥40 / 月');
    expect(approxLocal('HK$38 / 月', 'HK')).toBeNull();
    expect(approxLocal('5.99 美元 / 月', null)).toBeNull();
  });
});

describe('H-04② 今日宜忌保持通用，按你家另起一行', () => {
  it('列出另外适合、不太适合的', () => {
    expect(mineDiff({ yi: ['搬家入宅', '出行远行'], ji: ['安葬'] }, { yi: ['出行远行', '动土装修'], ji: ['安葬', '开业开张'] })).toEqual({ more: ['动土装修'], less: ['搬家入宅', '开业开张'] });
  });
});
