/**
 * 第九轮修3（今日页、我家与共用说法）：每条照报告者的复现写成断言。页面级（分享图片后换日、横向溢出、我家草稿）见 scratchpad round9/fix-g3 的脚本。
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { downWhy, leafSummary, leafTags, plainZonghe, smallSay } from '../src/domain/plain';
import { say } from '../src/domain/say';
import { chongSay, chongSayEv, hint, jieDayTail, jjShort, oneSay } from '../src/ui/common';
import { jiaNames, setWho, withAlias } from '../src/services/jia';
import type { AlmanacZonghe } from '../src/domain/almanacShared';

describe('D1 交节日总评：同一串事不说两遍；按谁的出生年点名', () => {
  // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说
  it('理发按出生年不宜的，不再进「白天没有能用的时辰」（x2-T2、ios17-18、y1-B1）', () => {
    const t = smallSay({ titou: '凶', muyu: '凶', qiuyi: '凶', kaoshi: '平' }, { night: ['titou', 'muyu', 'kaoshi'], own: { ids: ['titou', 'muyu'], who: '阿凯' } });
    expect(t).toContain('理发按阿凯的出生年不宜');
    expect(t).toContain('看病、考试照常去');
    expect(t).not.toMatch(/理发、考试白天|洗澡/);
  });
  it('交节落在白天那半句：一件事说「它」，几件说「这几件」', () => {
    const tail = jieDayTail('北京时间 9:10 交小寒', '2027-01-05');
    expect(tail).toBe('（9 点多交节，交节以后的时辰对这几件也不合适）');
    expect(smallSay({ titou: '平', muyu: '平', qiuyi: '平', kaoshi: '平' }, { night: ['titou'], jieTail: tail })).toContain('理发白天没有能用的时辰（9 点多交节，交节以后的时辰对它也不合适）');
  });
});

describe('D2 冲人一句', () => {
  it('一个人不说「小蔡主事的事」（z13-T2、z15-T3、v1-T3）', () => {
    const t = chongSay([{ name: '小蔡', zheng: false }], '鸡', '今天', [], true);
    expect(t).toBe('今天冲小蔡（属鸡）：小蔡主事的事这天不太合适');
    expect(oneSay(t, { single: true })).toBe('今天冲小蔡（属鸡）：大事这天不太合适');
    expect(oneSay(chongSay([{ name: '你', zheng: true, gz: '辛酉' }], '鸡', '今天', [], true), { single: true })).toBe('今天正冲你（辛酉年生，属鸡）：大事另挑日子');
    expect(oneSay(t, { single: false })).toBe(t); // 夫妻照旧说是谁主事
  });
  it('为孩子办的事，没起称呼的丈夫、妻子叫孩子爸爸、孩子妈妈（K1 余项，x13 满月酒）', () => {
    const t = chongSayEv([{ name: '妻子', zheng: true, gz: '甲戌' }], '狗', '这天', ['妻子'], 'manyue', ['丈夫', '妻子']);
    expect(t).toContain('孩子妈妈');
    expect(t).not.toContain('妻子');
    expect(chongSayEv([{ name: '阿芳', zheng: true, gz: '甲戌' }], '狗', '这天', ['阿芳'], 'manyue', ['老许', '阿芳'])).toContain('阿芳');
  });
});

describe('D3 小事原因、月忌、交节', () => {
  it('非月忌的日子小事全不宜，说出是哪条（k10-T1、x12-T4：12/19 月刑、天罡）', () => {
    expect(smallSay({ titou: '大凶', muyu: '凶', qiuyi: '大凶', kaoshi: '凶' }, { smallWhy: { titou: ['月刑', '天罡'], muyu: ['天罡'] } })).toBe('理发这类小事也不宜（逢「月刑」「天罡」凶日）；真有病照常看医生');
  });
  it('月忌：一句说完大事小事，原因放括号，不再「（…，不是月忌）」（x20-T2、z12-T4、ios17-3）', () => {
    const tiers = { titou: '凶', muyu: '大凶', qiuyi: '大凶', kaoshi: '大凶', banjia: '凶', kaiye: '凶', qiyue: '凶', chuxing: '凶' } as const;
    const s = leafSummary('黑道', [], ['月忌日', '诸事不宜'], '这天', tiers, [], { smallWhy: { qiuyi: ['月建', '往亡'] } }).text;
    expect(s).toBe('总的来说：这天上班、平常出门照常；大事小事都别专门挑（逢月忌；理发这类小事，老书说也不宜）；真有病照常看医生。');
    expect(s).not.toContain('不是月忌');
    expect(s).not.toContain('诸事不宜');
  });
  it('月忌日理发照常时不说「老说法诸事不宜」（ios17pm-2）', () => {
    const s = leafSummary('黄道', [], ['月忌日', '诸事不宜'], '这天', { titou: '平', muyu: '凶', qiuyi: '大凶', kaoshi: '凶', banjia: '凶' }).text;
    expect(s).toMatch(/^总的来说：这天上班、平常出门照常；大事别专门挑（逢月忌）；理发这类小事月忌不管，照常/);
  });
  it('交节句不写「十二月」（同屏农历写冬月），写节气和月建（k10-T2、x12-T2）', () => {
    expect(jjShort('北京时间 22:10 交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月')).toBe('22:10 交小寒：宜忌按小寒以后（丑月）看；22:10 以前的时辰仍按上个月（子月）算，不推荐');
  });
  it('建除平日不写「平平常常」（v3-B4、ios17p-5）', () => {
    expect(leafTags({ huangHei: '黑道', jianchu: '平' }).map((t) => t.text)).toEqual(['黑道日：不太吉利', '建除平日：平治道路'] /* 复审：标签不用「 · 」 */);
  });
});

describe('D5 共用说法', () => {
  it('套名不带引号进句子，自己那套叫「你家」（x13-R2、x19-T2、v4-T4、v5-T2、v14-T2）', () => {
    expect(setWho({ name: '我们家', birth: '1990-01-01' })).toBe('我家');
    expect(setWho({ name: '第2套', birth: '1990-01-01' })).toBe('我家');
    expect(setWho({ name: '爸妈家', birth: '1960-01-01' })).toBe('爸妈家');
    expect(setWho({ single: true, nanName: '小周', birth: '1990-01-01' })).toBe('小周');
  });
  it('婚凶年、太岁冲新人、相害不讲排序算法（k11-T1、x1-B3、z15-A3）', () => {
    const t = say('这天和新郎（属鼠）的生肖相害，留意即可');
    expect(t).not.toMatch(/只是提醒|排在后面/);
  });
  it('逢…逢、两说、已降一等、只有某书说到（z12-T2、v8-T2、u2-T4、z1-T1、k12-RT4）', () => {
    expect(say('有王姐出生年的「禄」日，但这天逢今年逢「年克山家」')).toBe('有王姐出生年的「禄」日，但今年逢「年克山家」');
    expect(say('提醒：两说：庚年生的人的贵人在丑、未')).toBe('提醒：庚年生的人的贵人在丑、未');
    expect(say('这天是归忌日（《协纪辨方书》忌远行回家），已降一等')).not.toContain('已算');
    expect(say('只有《玉匣记》说到，说不宜')).toBe('《玉匣记》说不宜');
    expect(say('丙子女逢巳日半吉——冲夫宫、犯破碎（闽台通书口径，只作提醒）')).not.toMatch(/口径|只作提醒/);
  });
  it('冲夫星「官修的书不忌，留意即可」不放进不利（u3-B3）', () => {
    const z = { tier: '次吉', yes: ['协纪'], no: [], why: ['', '《剋择讲义》：女方丙子命正冲夫星（庚午日）：只这部书说冲夫星，官修的书不忌，留意即可'] } as unknown as AlmanacZonghe;
    const r = plainZonghe(z);
    expect(r.bad).toEqual([]);
    expect(r.lines.length).toBe(1);
  });
  it('说不宜的书更多的大凶日，先说书，不拿「稍有不利」的小讲究打头（x14-B1）', () => {
    const z = { tier: '大凶', yes: [], no: ['玉匣记', '协纪', '董公'], why: ['', '《剋择讲义》：逢六不成、开市周堂值凶，降一等'] } as unknown as AlmanacZonghe;
    const t = downWhy(z);
    expect(t.startsWith('说到的古书都说不宜')).toBe(true);
    expect(t).not.toContain('稍有不利');
  });
});

describe('D7 我家', () => {
  it('替客户开的已婚一套只填妻子、没起称呼，叫「这位客户」（k11-R1）', () => {
    const j = withAlias({ cur: 1, sets: [{ name: '我们家', birth: '1990-01-01' }, { name: '客户', nvBirth: '1985-05-05' }] }, 1)!;
    expect(jiaNames(j)[1]).toBe('这位客户');
  });
  it('「妻子（妈妈）的出生地」不拆成两截（v5-T3）；「（选填）」照样拆成提示', () => {
    expect(hint('妻子（妈妈）的出生地')).toBe('妻子（妈妈）的出生地');
    expect(renderToStaticMarkup(<>{hint('妻子（妈妈）的出生时刻（选填）')}</>)).toBe('妻子（妈妈）的出生时刻（选填）'); // 2026-12-26：选填全站一种写法，不拆成小字
  });
});
