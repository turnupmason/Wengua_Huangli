/**
 * 第九轮 DA 组：落实 D-0037（创始人 2026-12-19 选定）Q1–Q6、Q11 的排序与规则。
 * Q1 B 喜事俗忌跨档排后；Q2 B 日胎神跨档排后；Q3 B 宴客赤口、破家、书点名的伏断同级排后；Q4 C 丧事俗忌只同级排后；
 * Q5 B＋A 女方 50 岁以上不看天嗣、说法改「天干克」、不进分享（1.41.0，R-YXJ-2E0-001）；Q6 B 规则变化说明覆盖 1.27.0 以来各版；Q11 A＋C 婚期太近。
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pickSource } from './pickSource';
import { answerTeaser, eventMonth, judgeAs, zongOf } from '../server/almanac';
import { b050Ming, tianSiOld } from '../server/b050';
import { dayFacts } from '../server/yuxiaji';
import { ruleChangeOf } from '../server/ruleChange';
import { RULESET, compareZonghe, isGood, jumpBand, nearFirst, noHourDay, sujiAltOf, tierOf, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { compareWith, kidOrder, rankMonth } from '../src/domain/rank';
import { taishenDayHit, taishenPrefer } from '../src/domain/taishen';
import { say } from '../src/domain/say';
import { noTianSi, shareText } from '../src/domain/share';
import { nearOrder, newCommission } from '../src/domain/pro';

const good = (ds: AlmanacJudgedData[]) => ds.filter((d) => isGood(d) && !noHourDay(d));

describe('Q1 B：婚嫁、订婚、入宅、开业、宴客逢初一、赤狗、元宵、除夕——跨档排后（等级不变）', () => {
  const feb = eventMonth('2027-02', 'dinghun').days;
  const d8 = feb.find((d) => d.date === '2027-02-08')!;
  it('2/8 正月初三赤狗日：等级照旧上吉，服务器标 jump', () => {
    expect(tierOf(d8)).toBe('上吉');
    expect(d8.zonghe?.jump).toEqual(['正月初三（赤狗日）']);
  });
  it('w7-B1、w1-B1：订婚 2 月「本月最好」不再是 2/8，排到次吉那一档后面、平的前面', () => {
    const r = rankMonth(feb, true);
    expect(r.best[0].date).toBe('2027-02-17');
    expect(tierOf(r.best[0])).toBe('次吉');
    expect(r.skipped).toMatch(/2月8日虽是「上吉」，但正逢正月初三赤狗日（民间一般不办喜事），所以不排第一/);
    expect(r.behind[0]).toMatchObject({ date: '2027-02-08' });
    expect(r.behind[0].why).toMatch(/正逢正月初三赤狗日，民间一般不办喜事，有别的日子就先选别的/);
    const list = good(feb).sort(compareWith()).map((d) => d.date);
    expect(list.indexOf('2027-02-08')).toBe(1);
    expect(list.indexOf('2027-02-05')).toBeGreaterThan(list.indexOf('2027-02-26')); // 除夕次吉排到不逢俗忌的「平」后面
  });
  it('没有低一档、不逢俗忌的日子时照当第一张（开业 2 月只有元宵一天能用）', () => {
    const r = rankMonth(eventMonth('2027-02', 'kaiye').days, true);
    expect(r.best[0].date).toBe('2027-02-20');
    expect(r.best[0].zonghe?.jump).toEqual(['元宵']);
  });
  it('别的事不跨档（理发、签约逢初一只同级排后）', () => {
    for (const ev of ['titou', 'qiyue'] as const) expect(eventMonth('2027-02', ev).days.some((d) => d.zonghe?.jump)).toBe(false);
  });
  it('免费预告「最好的一天」同一排法', () => {
    const a = answerTeaser((k) => ({ m: '2027-02', e: 'dinghun' } as Record<string, string>)[k] ?? null, new Date('2027-01-20T10:00:00+08:00'));
    expect((a.body as { best?: { date: string } }).best?.date).toBe('2027-02-17');
  });
  it('按日子挑的日课单（nearOrder、jumpBand）：上吉、次吉那一档里只有它的，排到「平」后面', () => {
    const mk = (date: string, tier: string, jump?: string[]) => ({ date, level: '吉', cautions: [], zonghe: { tier, key: [0], yes: [], no: [], dengdi: null, why: [], ...(jump ? { jump } : {}) } }) as unknown as AlmanacJudgedData;
    const xs = [mk('2027-02-06', '次吉', ['正月初一（春节）']), mk('2027-02-20', '平'), mk('2027-03-09', '平')];
    expect(nearOrder(xs, false, true, '2027-01-01', (d) => (d.zonghe?.jump ? 2 : 0)).map((d) => d.date)).toEqual(['2027-02-20', '2027-03-09', '2027-02-06']);
    expect(jumpBand([1, 2, 3], () => 0, (x) => (x === 1 ? 2 : 0))).toEqual([2, 3, 1]); // 同一档有不跨档的，排到它们后面
    expect(jumpBand([1], () => 0, () => 2)).toEqual([1]); // 只有它一天，照当第一张
    expect(jumpBand([1, 2], (x) => (x === 1 ? 0 : 1), (x) => (x === 1 ? 1 : 0))).toEqual([1, 2]); // 胎神月（1）不拿「平」顶
  });
});

describe('Q2 B：家有孕妇，当天胎神正在床、灶的跨档排后', () => {
  it('安灶：日胎神正在灶也算（第九轮 y3-B1），jump＝2；只是胎神月的 jump＝1（不拿「平」顶）', () => {
    const p = taishenPrefer('anzao');
    const days = eventMonth('2027-02', 'anzao').days;
    const hit = days.find((d) => taishenDayHit(d.ganzhi, 'anzao'))!;
    expect(p.jump(hit)).toBe(2);
    const plain = days.find((d) => !taishenDayHit(d.ganzhi, 'anzao'))!;
    expect(p.jump(plain)).toBeLessThanOrEqual(1);
  });
  it('有别的好日子时，日胎神正在灶的不当「最好」，卡上说为什么', () => {
    for (const m of ['2027-01', '2027-02', '2027-03', '2027-04']) {
      const days = eventMonth(m, 'anzao').days;
      const p = taishenPrefer('anzao');
      const r = rankMonth(days, true, p);
      const g = good(days);
      if (g.some((d) => !taishenDayHit(d.ganzhi, 'anzao')) && r.best[0]) expect(taishenDayHit(r.best[0].ganzhi, 'anzao')).toBe(false);
    }
  });
  it('过了预产期的日子不按孕妇排', () => {
    const d = eventMonth('2027-02', 'anchuang').days.find((x) => taishenDayHit(x.ganzhi, 'anchuang'))!;
    expect(taishenPrefer('anchuang', '2027-01-01').jump(d)).toBe(0);
  });
});

describe('Q3 B：宴客赤口、破家日、书点名的伏断同级排后', () => {
  const mar = eventMonth('2027-03', 'bairi').days;
  it('百日 3/4、3/21 赤口：zonghe.back 记一条，同为次吉排在 3/6 后面', () => {
    const d4 = mar.find((d) => d.date === '2027-03-04')!;
    expect(d4.zonghe?.back).toContain('赤口日（请客摆酒古书说忌）');
    const list = good(mar).sort(compareWith()).map((d) => d.date);
    expect(list.indexOf('2027-03-04')).toBeGreaterThan(list.indexOf('2027-03-06'));
  });
  it('满月、百日按远近排（kidOrder）也让开', () => {
    const k = kidOrder(mar, '2027-03-02').map((d) => d.date);
    expect(k.indexOf('2027-03-04')).toBeGreaterThan(k.indexOf('2027-03-06'));
  });
  it('横天伏断（《禽星易见》点名这件事忌）：开业、嫁娶也进 back', () => {
    const hits = [...eventMonth('2027-01', 'kaiye').days, ...eventMonth('2027-05', 'jiaqu', { bride: '丑', groom: '戌' }).days].filter((d) => d.cautions.some((c) => c.startsWith('这天逢横天伏断')));
    expect(hits.length).toBeGreaterThan(0);
    for (const d of hits) expect(d.zonghe?.back).toContain('横天伏断（书点名这件事忌）');
  });
  it('等级不变：back 只动排序键第一项', () => {
    const d = mar.find((x) => x.date === '2027-03-04')!;
    const j = judgeAs('bairi', '2027-03-04');
    expect(zongOf('bairi', j, j.facts).tier).toBe(tierOf(d));
  });
});

describe('Q4 C：丧事俗忌只同级排后，次吉一定在平前', () => {
  const mk = (date: string, tier: string, cautions: string[] = []) => ({ date, level: '吉', cautions, zonghe: { tier, key: [0], yes: [], no: [], dengdi: null, why: [] } }) as unknown as AlmanacJudgedData;
  const YIN = '寅日：彭祖百忌说「寅不祭祀」，下葬、除灵当天一般都要祭拜，留意（只提醒，等级不变）';
  it('v15-B2：1/23 次吉寅日、2/23 平——1/23 照排第一，卡上说介意的用哪天', () => {
    const xs = [mk('2027-01-23', '次吉', [YIN]), mk('2027-02-23', '平')];
    expect(nearFirst(xs, '2027-01-01').map((d) => d.date)).toEqual(['2027-01-23', '2027-02-23']);
    expect(sujiAltOf(nearFirst(xs, '2027-01-01'))?.date).toBe('2027-02-23');
    const r = rankMonth(xs, false, undefined, { byDate: true, today: '2027-01-01' });
    expect(r.lead).toBe('这天是寅日，老口诀说寅日不祭，介意的用 2月23日（平）');
  });
  it('x20-B2：上吉寅日在前、后面有平有次吉——上吉照排第一', () => {
    const xs = [mk('2027-01-11', '上吉', [YIN]), mk('2027-01-17', '平'), mk('2027-01-23', '次吉')];
    expect(nearFirst(xs, '2027-01-01')[0].date).toBe('2027-01-11');
    expect(sujiAltOf(nearFirst(xs, '2027-01-01'))?.date).toBe('2027-01-23');
  });
  it('后面有一样好、不逢俗忌的，俗忌日照旧让开（同级排后）', () => {
    const xs = [mk('2027-01-23', '次吉', [YIN]), mk('2027-02-01', '次吉')];
    expect(nearFirst(xs, '2027-01-01')[0].date).toBe('2027-02-01');
  });
  it('入殓、出殡三天内的俗忌日照 F16 不让', () => {
    const xs = [{ ...mk('2027-01-02', '平', [YIN]), soon: 3 }, mk('2027-01-04', '次吉')];
    expect(nearFirst(xs, '2027-01-01')[0].date).toBe('2027-01-02');
  });
});

describe('Q5 B＋A：偏冲天嗣（1.41.0，R-YXJ-2E0-001）', () => {
  it('规则集 1.41.0 起', () => expect(RULESET.version >= '1.41.0').toBe(true));
  it('女方办事那年满 50 周岁（立春起算）以上不看；不到 18 的按再大一个甲子算', () => {
    const f = dayFacts('2027-03-01'); // 丁未年
    expect(tianSiOld('丁巳', f)).toBe(true); // 1977 年生，50
    expect(tianSiOld('戊午', f)).toBe(false); // 1978 年生，49
    expect(tianSiOld('乙巳', f)).toBe(true); // 1965 年生，62（差 2 年，按 62）
    expect(tianSiOld('乙亥', f)).toBe(false); // 1995 年生，32
  });
  it('v5-B1：1965 年生的妈妈安床不再因天嗣降等、不说；1995 年生的照降', () => {
    const lines = (nv: string) => ['2027-01', '2027-03'].flatMap((m) => eventMonth(m, 'anchuang', undefined, { gz: '甲戌', nv }).days).flatMap((d) => d.zonghe?.why ?? []).filter((w) => /天嗣/.test(w));
    expect(lines('乙巳')).toEqual([]);
    expect(lines('乙亥').length).toBeGreaterThan(0);
    // 婚嫁同（新娘过了生育年龄的少见，口径一样）
    const f = dayFacts('2027-01-02');
    expect(b050Ming('anchuang', f, { gz: '甲戌', nv: '乙巳' }).down.filter((x) => /天嗣/.test(x))).toEqual([]);
    expect(b050Ming('anchuang', f, { gz: '甲戌', nv: '乙亥' }).down.some((x) => /天嗣/.test(x))).toBe(true);
  });
  it('x1-B4、w10-T3、v4-B2：说法改「这天的天干克新娘出生年的天干，老书说对求子不太顺」，不说「相冲」', () => {
    expect(say('女方乙亥命偏冲天嗣（巳日，偏冲亦忌）')).toBe('这天的天干克新娘出生年的天干，老书说对求子不太顺');
    expect(say('《剋择讲义》：女方乙亥命偏冲天嗣（寅日，天嗣落寅申巳亥，书说偏冲权用）')).toMatch(/^这天的天干克新娘出生年的天干，老书说对求子稍有不顺，不得已时可以用/);
    expect(say('女方乙亥命正冲天嗣（己巳日）')).toBe('这天的天干克新娘出生年的天干，老书说对求子不顺');
  });
  it('z4-T5、z5-T2：天嗣不进分享', () => {
    const d = eventMonth('2027-01', 'anchuang', undefined, { gz: '甲戌', nv: '乙亥' }).days.find((x) => x.date === '2027-01-02')!;
    expect(d.zonghe?.why.some((w) => /天嗣/.test(w))).toBe(true);
    expect(JSON.stringify(noTianSi(d))).not.toMatch(/天嗣/);
    expect(shareText({ date: d.date, eventLabel: '安床', judged: d, url: 'https://x' } as Parameters<typeof shareText>[0])).not.toMatch(/天嗣|求子|生孩子/);
  });
});

describe('Q6 B：规则变化说明覆盖 1.27.0 以来各版', () => {
  const T = JSON.parse(readFileSync('server/data/rule-change.json', 'utf8'));
  it('表从 1.27.0 起、到现行版本，只收 2026-12 以后', () => {
    expect([T.from, T.to, T.since]).toEqual(['1.27.0', RULESET.version, '2026-12']);
    expect(Object.keys(T.days).every((k) => Object.keys(T.days[k]).every((d) => d >= '2026-12-01'))).toBe(true);
  });
  it('k6、k7、k18：搬家 1/14 更早一版是次吉、现在是凶，有说明', () => {
    expect(ruleChangeOf('banjia', '2027-01-14')?.say).toMatch(/^2026 年 12 月黄历更新后，这天从「次吉」改成「凶」：/);
  });
  it('几次更新的合成一句：「这天在 12 月 X 日以前的版本是 A，几次更新后是 B：主因是……」', () => {
    const c = ruleChangeOf('zhuangxiu', '2027-01-14');
    expect(c?.say).toMatch(/^这天在 12 月 \d+ 日以前的版本是「\S+」，几次更新后(升|降)成「\S+」：主因是/);
    expect(c?.say).not.toMatch(/1\.\d+\.\d+|yuxiaji|规则集/);
  });
  it('详情收在「这天和以前不一样？」折叠里', () => {
    expect(pickSource).toMatch(/<Shut t="这天和以前不一样？" \/>/);
  });
});

describe('Q11 A＋C：婚期太近', () => {
  it('新建婚嫁默认从下个月起看 6 个月，「从哪个月起」改问「婚期大概几月」', () => {
    const c = newCommission('marriage', '2026-12', new Date('2026-12-19T12:00:00'));
    expect([c.from, c.months]).toEqual(['2027-01', 6]);
    const r = newCommission('ruzhai', '2026-12', new Date('2026-12-19T12:00:00'));
    expect([r.from, r.months]).toEqual(['2026-12', 2]);
    expect(readFileSync('src/ui/ProView.tsx', 'utf8')).toContain("'婚期大概几月起'"); // 第三十三批：一行两格放不下括号那截，折成两行；意思没变
  });
  it('嫁娶第一张离今天不到 14 天、前面排不下纳采安床的，卡上直说来不及（不改顺序）', () => {
    const s = readFileSync('src/ui/ProView.tsx', 'utf8');
    expect(s).toMatch(/定这天来不及排\$\{soonLack\.join\('、'\)\}/);
    expect(s).toContain('const SOON_WED = 14;');
  });
});

describe('排序工具', () => {
  it('compareZonghe 认 zonghe.jump', () => {
    const feb = eventMonth('2027-02', 'dinghun').days;
    const [a, b] = [feb.find((d) => d.date === '2027-02-08')!, feb.find((d) => d.date === '2027-02-17')!];
    expect(compareZonghe(a, b)).toBeGreaterThan(0);
  });
});
