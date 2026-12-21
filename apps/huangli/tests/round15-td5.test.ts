/**
 * fix15 td5（第七轮试用：今日、选日子、分享、付费入口）。每条照报告者的复现写成断言；同一结论在两处的写成对比。
 * 页面级（开通卡画没画出来、断网、慢网、从今日点进来滚到那一天）见 e2e/round15-td5.cjs。
 */
import { describe, expect, it } from 'vitest';
import { answerMember } from '../server/almanac';
import { tierTrace } from '../src/domain/plain';
import { chongLine, farPickSay, heedFromCodes, hourHeed, shareReasons, shareText, shortHeed, tierLine, todayHoursLine, todayHoursShort } from '../src/domain/share';
import { wgSay } from '../src/domain/rank';
import { bestHours } from '../src/domain/hourSay';
import { searchEvents } from '../src/domain/eventSearch';
import { toJian } from '../src/domain/fanti';
import { chongSay, jjShort } from '../src/ui/common';
import type { AlmanacJudgedData, ZiliaoHour } from '../src/domain/almanacShared';

const basis = (date: string, event: string, extra: object = {}) => {
  const a = answerMember({ kind: 'basis', date, event, ...extra });
  expect(a.status).toBe(200);
  return a.body as { judged: AlmanacJudgedData; hours: ZiliaoHour[] };
};
// u3「我们俩」：新郎 1998 戊寅（虎）、新娘 1999 己卯（兔），以新郎为主
const U3 = { couple: { bride: '卯', groom: '寅', groomGz: '戊寅', brideGz: '己卯' }, zhu: { gz: '戊寅', nv: '己卯' } };

describe('T2 婚嫁冲新娘：同一冲只算一次，已是大凶不说「降一等」', () => {
  const j = basis('2027-03-19', 'jiaqu', U3).judged;
  it('等级怎么来的：冲新娘一条，「和新人的配合：相冲」不再算第二次', () => {
    const t = tierTrace(j, { owners: { 卯: '新娘', 寅: '新郎' }, jiaWord: '新人' });
    expect(t.steps.filter((s) => /冲新娘|配合：.*相冲/.test(s))).toHaveLength(1);
    expect(t.steps.find((s) => s.includes('冲新娘'))).toMatch(/不再往下降/);
  });
  it('分享升降一句：没有「降一等」（这天本来就是大凶），理由里不再另列一行「冲新娘，不宜」', () => {
    const line = tierLine(j, { owners: { 卯: '新人', 寅: '新人' }, jiaWord: '新人' });
    expect(line).not.toMatch(/降一等/);
    expect(line).not.toMatch(/和新人的配合：相冲/);
    const why = shareReasons(j, { 卯: '新人', 寅: '新人' }, false, '新人');
    expect(why.filter((w) => w.includes('冲新娘'))).toHaveLength(1);
  });
  it('冲煞一句不把新娘当「只作提醒」的家里人、不带名字（页面把新人从名单里去掉后）', () => {
    expect(chongLine(j.ganzhi, { names: [], known: true })).toBe('这天冲属兔、煞东');
  });
});

describe('T3 时辰盘标吉、文字说「十二个时辰都不合适」', () => {
  // 1.34.0（D-0031）：婚嫁 8/16 另有说忌的旧书讲究，平降成凶，凶日不再列这一句；换同一家人、同样盘上标吉而这件事另有忌的出行 2027-09-16（巳、亥时）
  it('出行 9/16 留意一句点名盘上标吉、这件事另有忌的巳时', () => {
    const { judged, hours } = basis('2027-09-16', 'chuxing', U3);
    const c = judged.cautions.find((x) => x.startsWith('这天没有能用的时辰'))!;
    expect(c).not.toMatch(/十二个时辰都不合适/);
    expect(c).toMatch(/巳时（标「吉」）/);
    expect(hours.find((h) => h.zhi === '巳')!.verdict).toBe('吉');
  });
  it('分享「要留意」不再说两遍没有能用的时辰', () => {
    const { judged, hours } = basis('2027-09-16', 'chuxing', U3);
    const t = shareText({ date: '2027-09-16', eventLabel: '出行远行', judged, hours, ev: 'chuxing' });
    expect(t).not.toMatch(/没有能用的时辰，这天没有能用的时辰/);
  });
});

describe('T5 往亡、气往亡已是凶：详情、分享、落地页同一句', () => {
  it('结论第一句不再写死「合起来只降一等」', () => {
    const s = wgSay(['往亡日：《协纪辨方书》《永吉通书》忌远行，合看降一等', '气往亡日：《协纪辨方书》《剋择讲义》均忌，合看降一等'])[0];
    expect(s).not.toMatch(/合起来只降一等/);
    // 第八轮第二轮 share#6（T3.5）：不再说「同一天两样只算一次」。原断言：toMatch(/同一天两样只算一次）?，已降一等$/)
    expect(s).toMatch(/这天又是气往亡日，降一等$/);
  });
  it('落地页和分享一样不说「不再往下降」（2026-12-17 创始人「去掉」）', () => {
    expect(heedFromCodes('wg.qw0', {}, '凶').join('；')).not.toMatch(/不再往下降/);
    expect(heedFromCodes('wg.qw0').join('；')).toMatch(/这天本来就不宜/);
  });
});

describe('T7 交节当天：先说宜忌按新月（和抬头月柱一致），再说白天的时辰按上月', () => {
  it('首屏短句', () => {
    const t = jjShort('北京时间 22:10 交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月');
    expect(t).toMatch(/^22:10 交小寒：宜忌按小寒以后（丑月）看/); // 第九轮 D3：节气月写月建
    expect(t).not.toMatch(/白天仍按十一月，/);
  });
});

describe('T8（D-0023 补记 C-15）推荐的好时辰不再叫人避开', () => {
  const hour = (zhi: string, far = false): ZiliaoHour => ({ zhi, range: '09–11点', verdict: '大吉', huang: true, dao: '金匮', ref: [], other: [], notes: far ? ['出门注意：截路空亡（协纪、臞仙），忌走陆路、行军；坐船、修造、安葬不忌'] : [] }) as unknown as ZiliaoHour;
  it('分享、首屏、时辰卡都说出远门挑哪个', () => {
    const hs = [hour('巳', true), hour('申')];
    expect(todayHoursLine(hs)).toMatch(/出远门的挑申时/);
    expect(todayHoursShort(hs)).toMatch(/出远门挑申时$/);
    for (const t of [todayHoursLine(hs)!, todayHoursShort(hs)!, farPickSay([{ zhi: '巳' }, { zhi: '申' }], ['巳'])]) expect(t).not.toMatch(/避开/);
  });
  it('推荐的都犯截路时说另挑（不点名避开推荐的）', () => {
    expect(farPickSay([{ zhi: '巳' }], ['巳'], true)).toBe('，出远门的时辰见下'); // 第八轮 D2（w10）
    expect(farPickSay([{ zhi: '巳' }], ['巳'], false, true)).not.toMatch(/避开巳/);
  });
});

describe('T11 搜索', () => {
  it('「搬几件东西」不当成搬家（说一般不用挑）', () => {
    const r = searchEvents('搬几件东西');
    expect(r.none).toBeUndefined();
    expect(r.hits[0].note).toMatch(/一般不用挑日子/);
  });
  for (const q of ['周岁', '週歲', '收涎', '点光明灯', '點光明燈', '补财库', '補財庫', '求签', '求籤'])
    it(`「${q}」有出口`, () => {
      const r = searchEvents(q);
      expect(r.hits.length).toBeGreaterThan(0);
      expect(r.hits[0].note).toBeTruthy();
    });
  it('週 → 周（只给搜索用）', () => expect(toJian('週歲')).toBe('周岁'));
  it('「卖房」到签约交易、「种牙」到求医就诊（w8）', () => { expect(searchEvents('卖房').hits[0].id).toBe('qiyue'); expect(searchEvents('种牙').hits[0].id).toBe('qiuyi'); });
  for (const q of ['二七', '三七', '五七']) it(`「${q}」到做七排期（w6）`, () => expect(searchEvents(q).link?.href).toBe('#/tuisuan/zuoqi'));
});

describe('T13 婚嫁分享', () => {
  it('「要留意」只留三条最要紧的，其余说打开链接看', () => {
    const xs = ['时辰不要选酉时', '周堂', '闽台', '这天是忌远行回家的日子（归忌）', '破碎', '孤辰寡宿（古书说主孤独）', '反目（古书说夫妻失和）'];
    const s = shortHeed(xs);
    expect(s.split('；')).toHaveLength(4);
    expect(s).toMatch(/时辰不要选酉时；周堂；这天是忌远行回家的日子（归忌）；另有 4 条小提醒/);
    expect(s).not.toMatch(/夫妻失和|主孤独/);
    expect(shortHeed(['a', 'b'])).toBe('a；b');
  });
  it('没选新人生肖时复制文字不只有日期', () => {
    const t = shareText({ date: '2027-05-01', needCouple: true, leaf: { yi: ['祭祀拜神', '嫁娶', '出行远行'], ji: ['安葬'] } });
    expect(t).toMatch(/选好双方的生肖/);
    expect(t).toMatch(/这天通用的宜忌：宜/);
    expect(shareText({ date: '2027-05-01', leaf: { yi: [], ji: ['诸事不宜', '嫁娶'] } })).toMatch(/诸事不宜/);
  });
});

describe('T20 冲到不主事的家人：今日、选日子、分享同一句', () => {
  const nai = [{ name: '奶奶', zheng: true, gz: '戊寅' }];
  it('今日与选日子同一个函数、同一句', () => {
    const today = chongSay(nai, '虎', '这天', ['奶奶']);
    // fix16 A01a：不主事的正冲只说一种轻重，不再「最要避开」又「只作提醒」
    expect(today).toBe('这天正冲奶奶（戊寅年生，属虎）：当天留意即可'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
  });
  it('主事的人照旧（不加「不主事」）', () => {
    expect(chongSay([{ name: '你', zheng: true, gz: '戊寅' }], '虎', '这天')).toBe('这天正冲你（戊寅年生，属虎）：古书说最要避开');
    expect(chongSay([{ name: '丈夫', zheng: false }], '兔', '今天')).toBe('今天冲丈夫（属兔）：丈夫主事的事这天不太合适'); // 第八轮 F21（创始人选 A）
  });
  it('分享：正冲照写、不带出生年，同一句「不主事，留意即可」；给了正冲名单、只是属相相冲的「不是正冲，当天留意即可」（fix16 A01a）', () => {
    expect(chongLine('甲申', { names: ['奶奶'], zheng: ['奶奶'] })).toBe('这天冲属虎、煞南；正冲奶奶（属虎）：当天留意即可'); /* 第九轮 S3（x1-T4）：分享不写「天克地冲」； 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
    expect(chongLine('甲子', { names: ['婆婆'] })).toBe('这天冲属马、煞南；冲到婆婆（属马）：当天留意即可');
    expect(chongLine('甲子', { names: ['婆婆'], zheng: [] })).toBe('这天冲属马、煞南；冲到婆婆（属马）：不是正冲，当天留意即可');
  });
});

describe('T8 补（w7）：推荐的都犯截路时，首屏给出远门能用的另一个时辰', () => {
  it('farPickSay 用 alt', () => expect(farPickSay([{ zhi: '未' }], ['未'], true, false, ['戌'])).toBe('，出远门挑戌时'));
});

describe('T23（w7）：推荐时辰大吉排在吉前面', () => {
  const H = (zhi: string, verdict: string, notes: string[] = []) => ({ zhi, verdict, range: '', notes, bad: [] as string[] }) as unknown as ZiliaoHour;
  it('带「只作提醒」的大吉也排在吉前面', () => {
    const hs = [H('卯', '吉'), H('午', '大吉', ['刑破害注意：午时与属兔的家人相破（只提醒，不改等级）']), H('未', '吉')];
    expect(bestHours(hs, new Set(), '卯辰巳午未申酉戌').hours[0].zhi).toBe('午');
  });
});

describe('T25（w8）：分享里时辰的相刑相害点名是谁，不两层括号', () => {
  const H = (zhi: string, notes: string[]) => ({ zhi, verdict: '大吉', range: '05–07点', notes }) as unknown as ZiliaoHour;
  it('服务器写「属龙的家人」，按我家认出是妈妈', () => {
    expect(hourHeed([H('卯', ['刑破害注意：卯时与属龙的家人相害（只提醒，不改等级）'])], undefined, '卯', { fam: '家里人', owners: { 辰: '妈妈' } })).toBe('卯时和妈妈（属龙）相害');
  });
});
