// 第九轮回归后修复 RF3（今日、分享、推算、解梦、界面）：rg3 里「没好」「部分」「新问题」各条锁住
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { basisOf, eventMonth, smallWhyOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { dayFacts } from '../server/yuxiaji';
import { leafOf } from '../server/almanac';
import { type AlmanacJudgedData, type Couple, type EventId, type ZiliaoHour, type Zhu } from '../src/domain/almanacShared';
import { heedFromCodes, shareText, todayHoursLine, todayShareText, type DayShareOpts } from '../src/domain/share';
import { leafSummary, smallSay } from '../src/domain/plain';
import { matchMenglin, mlClean, mlOrder, mlPlain, type MenglinData } from '../src/domain/menglin';
import { dreamText } from '../src/domain/dream';
import { noBabyYet, type Jia } from '../src/services/jia';
import { typedBirth, zxZhu } from '../src/ui/dianji/Tools';
import { coupleWay, spouseChong } from '../src/ui/common';
import { clockSay } from '../src/ui/TodayView';

const h = (zhi: string, verdict: ZiliaoHour['verdict'], notes: string[] = [], range = '') => ({ zhi, verdict, notes, range, dao: '', huang: true, yiBy: [], jiBy: [], yi: '', good: [], bad: [], ref: [], other: [] }) as ZiliaoHour;
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => (eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]).find((x) => x.date === d)!;
const opts = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu, x: Partial<DayShareOpts> = {}) =>
  ({ date: d, eventLabel: ev, judged: day(ev, d, couple, zhu), hours: basisOf(d, ev, couple, zhu).hours, ev, shan: zhu?.shan, couple, ...x }) as DayShareOpts & { judged: AlmanacJudgedData };

describe('分享的好时辰和今日页首屏同一句（x17-B1、x6-R1）', () => {
  it('x17-B1：海外交节在白天、只有跨交节那个时辰后段能用——分享写「巳时（9:10–11 点，交节以后）」，不写「白天没有合适的」', () => {
    const hs = [h('巳', '大吉', ['交节注意：这个时辰有一部分在当地 9:10 交小寒之前'], '9–11 点'), h('亥', '大吉', [], '21–23 点'), h('午', '凶', [], '11–13 点')];
    const t = todayHoursLine(hs);
    expect(t).toBe('好时辰：巳时（9:10–11 点，上午，交节以后）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
  });
  it('x6-R1：12/19 冲本人的未时去掉后，分享不写未时', () => {
    const hs = todayZiliao('2026-12-19').hours.filter((x) => x.zhi !== '未'); // hoursFor 去掉冲「我家」本人的（属牛冲未）
    const leaf = { date: '2026-12-19', lunarLabel: '冬月十一', ganzhi: '丁卯', huangHei: '黄道', yi: [], ji: [] } as Parameters<typeof todayShareText>[0];
    const t = todayShareText(leaf, hs);
    expect(todayHoursLine(hs)).toBeUndefined(); // D-0042（L02-9）：剩下好的都标「长途避」，不推荐
    expect(t).not.toMatch(/好时辰|未时|还能用|已过/);
  });
});

describe('推算 · 房子朝向配日子：手填别人的生日不套这一套的称呼（v14-B2）', () => {
  const partner: Jia = { name: '合伙人', single: true, sex: '男', nanName: '合伙人老李', birth: '1985-02-03', noHouse: true } as Jia;
  it('手填 1989-08-16 按「你」一个人算，不叫合伙人老李', () => {
    expect(typedBirth(partner, '1989-08-16')).toBe(true);
    expect(typedBirth(partner, '1985-02-03')).toBe(false);
    const z = zxZhu(partner, '子', '1989-08-16', 'kaiye');
    expect(z.gz).toBe('己巳');
    expect(z.who).toEqual(['你', '你']);
    expect(zxZhu(partner, '子', '1985-02-03', 'kaiye').who?.[0]).toBe('合伙人老李');
  });
});

describe('解梦（v13-B1、T1 七句、N2）', () => {
  const d = JSON.parse(readFileSync('../../docs/sources/data/B102-menglin-jiemeng.json', 'utf8')) as MenglinData;
  const head = (q: string) => mlOrder(matchMenglin(d.entries, dreamText(q), 30), dreamText(q)).head?.t;
  it('v13-B1：流了血的掉牙不拿「牙落无血」当头条；白蛇缠腿用蛇缠身那条', () => {
    expect(matchMenglin(d.entries, dreamText('掉牙还流了好多血'), 30).map((e) => e.t)).not.toContain('牙落无血');
    expect(head('掉牙还流了好多血')).toBe('击落齿牙血出');
    expect(head('白蛇缠着腿')).toBe('蛇绕于身');
    expect(head('梦见掉牙')).toBe('牙落无血'); // 没说流不流血，照列
  });
  it('T1：只沾到一个字的条目不上大字（对不上就说对不上）', () => {
    for (const q of ['工地塌方', '在健身房被杠铃砸到脚', '梦见在海边捡到一只猫', '梦见老婆生了个儿子', '房子漏水', '天花板漏水', '梦见下雨']) expect(head(q), q).toBeUndefined();
    expect(head('跌咗牙，仲流血')).not.toBe('杀殴');
    expect(head('客户送我一支笔，还请我喝茶')).toBe('饮茶');
    expect(head('梦见考试迟到，找不到考场，急得满头大汗')).toBe('考试');
    expect(head('梦见蛇')).toBe('虺蛇');
  });
  it('N2：白话里的校勘语（存疑、缺字、意思不明、□）不给用户看', () => {
    expect(mlPlain('天花板上挂满花。原文作「主□□得任」，有存疑字，意思不明。')).toBe('天花板上挂满花。');
    expect(mlPlain('平常人梦到，家业丰厚（「郡」字存疑）。')).toBe('平常人梦到，家业丰厚。');
    const c = mlClean(d);
    const all = [...c.entries.map((e) => e.bh), ...c.entries.flatMap((e) => e.li.map((l) => l.bh)), ...c.zheng.map((z) => z.bh), ...c.rang.map((r) => r.bh), ...c.zhun.map((r) => r.bh)];
    expect(all.filter((b) => /存疑|缺字|缺一字|拿不准|意思不明|[字句]不明|所指不明|名字缺|□|读不通/.test(b ?? ''))).toEqual([]);
  });
});

describe('宜栏不列宝宝的事：家里还没有孩子（k21-B1、z10-B2）', () => {
  it('没孩子、孩子还没出生的不列；孩子已出生的照列；没填我家的照通用', () => {
    expect(noBabyYet({ name: '我', single: true, sex: '女', birth: '1995-01-01' } as Jia, '2026-12-19')).toBe(true);
    expect(noBabyYet({ name: '我们家', birth: '1990-01-01', nvBirth: '1992-01-01', kids: [{ name: '宝宝', birth: '2027-05-01' }] } as Jia, '2027-01-01')).toBe(true);
    expect(noBabyYet({ name: '我们家', birth: '1990-01-01', nvBirth: '1992-01-01', kids: [{ name: '宝宝', birth: '2027-05-01' }] } as Jia, '2027-06-01')).toBe(false);
    expect(noBabyYet({} as Jia, '2026-12-19')).toBe(false);
  });
});

describe('分享的升降一句按最终结论说（k11-B3、k14-B1、k1-B2）', () => {
  it('k11-B3：婚嫁 2/26 不看家里是平、结论次吉——说相合的原因、「总的还是好一些」，不说「所以差一些」，天嗣仍不进分享', () => {
    const t = shareText(opts('jiaqu', '2027-02-26', { bride: '辰', groom: '寅', brideGz: '庚辰', groomGz: '戊寅' }, undefined, { jiaWord: '新人' }));
    expect(t).toContain('和新人的生肖三合，但这个月不是新娘的大利月，总的还是好一些；不看家里的情况时是「平」'); // r14h-1（9ca441b2）：外面不写对谁不利，是哪一方在「每部书怎么说」里
    expect(t).not.toMatch(/所以差一些|天嗣|求子|生孩子/);
  });
  // 1.43.0 换例：3 月 1 日成了平→次吉（天嗣不进分享仍看这天），次吉→上吉换 4 月 17 日
  it('k14-B1：订婚 4/17 次吉→上吉、3/1 平→次吉，照实说升了', () => {
    const say = (d: string) => shareText(opts('dinghun', d, { bride: '丑', groom: '亥', brideGz: '丁丑', groomGz: '乙亥' }, { gz: '乙亥', nv: '丁丑' }, { jiaWord: '新人' }));
    const t = say('2027-04-17'), u = say('2027-03-01');
    expect(t).toContain('上吉');
    expect(t).toContain('总的还是好一些；不看家里的情况时是「次吉」');
    expect(u).toContain('次吉');
    expect(u).toContain('总的还是好一些；不看家里的情况时是「平」');
    for (const x of [t, u]) expect(x).not.toMatch(/天嗣|求子/);
  });
  it('k1-B2：落地页总的升了，「要留意」不说「所以差一些」', () => {
    expect(heedFromCodes('f1', {}, '上吉', true)).toEqual(['这个月不是新娘的大利月']); // r14h-1：同上
    expect(heedFromCodes('f1', {}, '次吉')[0]).toMatch(/已降一等$/);
  });
});

describe('今日页称呼与说法', () => {
  const couple: Jia = { name: '我们家', nanName: '老公', nvName: '阿芳', lead: '妻子', birth: '1994-03-01', nvBirth: '1996-05-01' } as Jia;
  it('N3：分享里正冲另一位和页面同一轻重', () => {
    expect(coupleWay('这天正冲老公（甲戌年生，属狗）：当天留意即可', couple, '我')).toBe('这天正冲老公（甲戌年生，属狗）：老公自己去办的大事另挑，家里以阿芳为主的事照常');
  });
  it('N4：勾了「拿手机的是我」，冲到本人说「你去办的」，不说「她」', () => {
    const me: Jia = { name: '我们家', nanName: '老公', lead: '丈夫', self: '女', birth: '1991-02-20', nvBirth: '1993-06-01' } as Jia;
    expect(spouseChong(me, { chong: '鸡', chongGanzhi: '辛酉', ganzhi: '丁卯' }, '2026-12-19')).toBe('冲你（属鸡）；你去办的');
  });
  it('y4-T2：避开一行清早以前和白天分开写，不出 12 小时一段', () => {
    expect(clockSay(['丑', '寅', '卯', '辰', '巳', '午'])).toEqual(['丑时、寅时、卯时（1–7 点，凌晨到清早）', '辰时、巳时、午时（7–13 点，早上到中午）']); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词、时辰在前
  });
  it('k22-R5：海外交节当天照常的小事说为什么', () => {
    expect(smallSay({ titou: '平', muyu: '平', qiuyi: '凶', kaoshi: '平' } as never, { okTail: '（按当地钟点，交节以后的时辰能用）' })).toBe('小事、日常出门照常（按当地钟点，交节以后的时辰能用）；看病照常去'); // 第十一轮 D-0039：看病、考试日子改不了，不说「不宜」，写照常去
    expect(smallSay({ titou: '平', muyu: '平', qiuyi: '平', kaoshi: '平' } as never, { okTail: '（按当地钟点，交节以后的时辰能用）' })).toContain('照常（按当地钟点，交节以后的时辰能用）');
  });
  // 合进 r9-fix 时以 RF2 的做法为准（理发点名「天瘟」，看病「灾煞」，分开说）；原断言「《剋择讲义》说这天不宜理发」
  it('z8-B2：1/12 理发的主因和选日子同一个（《剋择讲义》俗忌天瘟日），看病照「灾煞」', () => {
    const l = leafOf('2027-01-12');
    const w = smallWhyOf('2027-01-12', l.tiers ?? {}, dayFacts('2027-01-12'));
    expect(w.titou).toEqual(['天瘟']);
    expect(w.qiuyi).toContain('灾煞');
    const s = leafSummary(l.huangHei, l.yi, l.ji, '这天', l.tiers, [], { smallWhy: w }).text;
    expect(s).toContain('小事因为天瘟、灾煞也不宜；真有病照常看医生'); // 1.43.0：有的大事到了「平」，大事小事分开说（原来「另逢天瘟、灾煞」）；D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说：小事全不宜，一句说完
    expect(s).not.toMatch(/理发、看病逢「灾煞」/);
  });
  it('名字以「日」结尾的不接「凶日」', () => {
    const t = { titou: '凶', muyu: '凶', qiuyi: '平', kaoshi: '平' } as never; // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说，只剩理发一件会说不宜
    expect(smallSay(t, { yang: true, smallWhy: { titou: ['天瘟'], muyu: ['平日'] } })).toContain('理发逢「天瘟」凶日，老书说不宜');
    expect(smallSay(t, { yang: true, smallWhy: { titou: ['收日'], muyu: ['平日'] } })).toContain('理发逢「收日」，老书说不宜');
  });
});
