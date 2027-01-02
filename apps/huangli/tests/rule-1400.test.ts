/**
 * 规则集 1.40.0（D-0035，R-YXJ-2D0-001～008）：第八轮裁决里改等级、改口径、改排序的几条，正反边界例。
 */
import { judge, coupleChecks, dayFacts } from '../server/yuxiaji';
import { judgeAs, zongOf, eventMonth, eventYear, hunNoteOf, leafOf, answerVerify, answerSign, donggongDays } from '../server/almanac';
import { donggongOf } from '../server/donggong';
import { shichenOf } from '../server/shichen';
import { canonical } from '../server/shareSign';
import { ruleChangeOf } from '../server/ruleChange';
import { TIP_STACK_DOWN } from '../server/zonghe';
import { RULESET, nearFirst, sujiDay, tipKind, type AlmanacJudgedData, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';
import { bestHours, dayOthers, hourLead, hourWhy, noRec } from '../src/domain/hourSay';
import { menMain, menshui } from '../src/domain/menshui';
import { partnerPrefer } from '../src/domain/rank';
import { snapChongLine } from '../src/domain/share';
import { tierOneLine } from '../src/domain/plain';
import { pregnantOn, taishenRank, youshenPreg } from '../src/domain/taishen';
import { readFileSync } from 'node:fs';

const z = (ev: EventId, d: string, c?: Couple, zhu?: Zhu) => { const j = judgeAs(ev, d, c); return zongOf(ev, j, j.facts, undefined, zhu, c); };
const C = (g: string, b: string): Couple => ({ groom: g[1], bride: b[1], groomGz: g, brideGz: b });

it('规则集版本 1.40.0 起', () => expect(RULESET.version >= '1.40.0').toBe(true));

describe('R-YXJ-2D0-001 婚嫁组合 A', () => {
  it('m5（己卯郎、庚辰娘）2027-05-22：归忌只提醒、旧讲究不叠加 → 次吉（1.39.0 凶）', () => {
    const c = C('己卯', '庚辰');
    expect(z('jiaqu', '2027-05-22', c).tier).toBe('次吉');
    const cs = judgeAs('jiaqu', '2027-05-22', c).cautions;
    expect(cs.some((x) => /^《剋择讲义》：归忌日：这部书列为嫁娶俗忌；官修《协纪辨方书》说归忌只忌搬家、远行回家，不忌嫁娶/.test(x))).toBe(true);
    expect(z('jiaqu', '2027-05-22', c).why.join('|')).not.toMatch(/归忌.*不宜/);
  });
  it('k11、x1（戊寅郎、庚辰娘）2027-06-16：婚凶年只提醒 → 上吉（1.39.0 凶）', () => {
    const c = C('戊寅', '庚辰');
    expect(z('jiaqu', '2027-06-16', c).tier).toBe('上吉');
    expect(judgeAs('jiaqu', '2027-06-16', c).cautions).toContain('今年（未年）是属虎的新郎不宜娶亲的年份（合婚说的婚凶年），只提醒（等级不变）');
  });
  it('婚凶年、太岁冲、六害进判语（说忌的旧讲究，同级排后），不再进降等项', () => {
    const c: Couple = { bride: '丑', groom: '亥' }; // 2027 丁未年太岁冲新娘（丑）
    const k = coupleChecks(dayFacts('2027-03-10'), c);
    expect(k.minor.some((x) => /太岁冲|婚凶年|相害/.test(x))).toBe(false);
    expect(k.tips.some((x) => /太岁冲新娘的生肖（属牛，《选择求真》也这么说），只提醒（等级不变）$/.test(x))).toBe(true);
    for (const t of k.tips) expect(tipKind(t)).toBe('J');
  });
  it('反例：冲、刑新人仍不选（封顶凶）；行嫁忌月仍降一等', () => {
    const c: Couple = { bride: '卯', groom: '午' };
    const k = coupleChecks(dayFacts('2027-03-19'), c); // 酉日冲新娘（卯）
    expect(dayFacts('2027-03-19').zhi).toBe('酉');
    expect(k.veto.some((x) => x.startsWith('这天冲新娘的生肖'))).toBe(true);
    const m = coupleChecks(dayFacts('2027-06-20'), { bride: '子', groom: '寅' }); // 属鼠新娘节气五月妨本身
    expect(m.minor).toEqual(['这个月（节气月五月）对新娘自己不利，降一等']);
  });
  it('旧书讲究对婚嫁只排序不降等', () => {
    expect(TIP_STACK_DOWN.has('jiaqu')).toBe(false);
    const c = C('己卯', '庚辰');
    // 2027-05-24：1.39.0 「另有 4 条旧书讲究……降一等」
    expect(z('jiaqu', '2027-05-24', c).why.some((w) => /^另有 \d+ 条旧书讲究/.test(w))).toBe(false);
  });
  // 1.43.0（D-0050，《臞仙》「宁」算一票、「和」不算）重数：原 [2, 5, 8, 5, 8, 4, 3, 6, 11, 7, 7, 5, 7, 2, 8]，均 5.9
  it('15 对新人 2027 全年次吉以上：每对 1–9 天，均 5.6，没有 0 天（D-0035 F01；创始人 2026-12-18 定刑破害新人的时辰不使日子降等，R-YXJ-2D0-009）', { timeout: 300_000 }, () => {
    const cs = [['癸酉', '乙亥'], ['己卯', '庚辰'], ['戊寅', '己卯'], ['庚午', '辛巳'], ['庚辰', '己卯'], ['戊寅', '庚辰'], ['庚午', '壬申'], ['丙子', '戊寅'], ['丁丑', '丁丑'], ['辛未', '癸酉'], ['甲戌', '丙子'], ['壬申', '甲戌'], ['乙亥', '丁丑'], ['丙子', '乙亥'], ['辛未', '己巳']].map(([g, b]) => C(g, b));
    const n = cs.map((c) => eventYear('2027-01', 'jiaqu', c).days.filter((d) => d.date < '2028' && ['上吉', '次吉'].includes(d.zonghe!.tier)).length);
    expect(n).toEqual([3, 5, 9, 4, 8, 4, 1, 5, 8, 8, 8, 6, 5, 3, 7]);
  });
  it('合婚提示：婚凶年、太岁冲只作提醒；对谁不利的月份降一等', () => {
    const s = hunNoteOf('2027-03', { bride: '辰', groom: '寅' });
    // 第八轮第二轮 share#6（T3.7）改说人话。原断言：「婚凶年、太岁冲只作提醒，同样等级的日子排在后面」「对谁不利的月份里的日子降一等」
    expect(s).toContain('碰上要缓一缓、太岁冲的年份照样能办；日子一样好的，先挑别的年份');
    expect(s).toContain('落在不利月份里的日子差一些');
  });
});

describe('R-YXJ-2D0-002 旧讲究只对动土的事降等；室内装修不借动土篇', () => {
  it('室内装修 2027-01-14：不再「另有 2 条……降一等」；《玉匣记》不记票', () => {
    const r = z('zhuangxiu', '2027-01-14');
    expect(r.why.some((w) => /^另有 \d+ 条旧书讲究/.test(w))).toBe(false);
    expect([...r.yes, ...r.no]).not.toContain('玉匣记');
  });
  it('反例：破土动工两条以上说忌照旧降一等', () => {
    expect(TIP_STACK_DOWN.has('dongtu')).toBe(true);
    expect(z('dongtu', '2027-01-14').why.some((w) => /^另有 \d+ 条旧书讲究.*降一等$/.test(w))).toBe(true);
  });
  it('2027 室内装修次吉以上 60、平以上 103（D-0035 F03 统计 61、108；1.43.0 重数）', { timeout: 300_000 }, () => {
    let a = 0, p = 0;
    for (let m = 1; m <= 12; m++) for (const d of eventMonth(`2027-${String(m).padStart(2, '0')}`, 'zhuangxiu').days) { const t = d.zonghe!.tier; if (t === '上吉' || t === '次吉') a++; if (t !== '凶' && t !== '大凶') p++; }
    expect([a, p]).toEqual([60, 103]);
  });
});

describe('R-YXJ-2D0-003 两种兀法合一条', () => {
  it('上任：两种起法同日都落兀日时只出一句、注「算一条」；入学不受影响', () => {
    let both = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
      const c = judge('shangren', d).cautions;
      const old = c.some((x) => /^这天是[上下]兀日：旧书说忌赴任/.test(x));
      const zong = c.find((x) => x.startsWith('按《造命宗镜集》的兀法'));
      expect(old && !!zong).toBe(false);
      if (zong?.includes('算一条')) both++;
    }
    expect(both).toBeGreaterThan(0);
  });
});

describe('R-YXJ-2D0-004 家有孕妇', () => {
  it('安床日游神那句服务器不再给，也不算叠加；勾了孕妇由页面补', () => {
    expect(dayFacts('2027-01-23').ganzhi).toBe('壬寅'); // z5-B3 原报的那天
    expect(judgeAs('anchuang', '2027-01-23').cautions.some((x) => x.includes('家有孕妇'))).toBe(false);
    expect(youshenPreg('壬寅', 'anchuang')).toMatch(/^家有孕妇的留意：这天日游神在屋里/);
    expect(youshenPreg('壬辰', 'anchuang')).toBe('');
    expect(youshenPreg('壬寅', 'anzao')).toBe('');
  });
  it('过了预产期不按孕妇', () => {
    expect(pregnantOn(true, '2027-10-18', '2027-05-20')).toBe(false);
    expect(pregnantOn(true, '2027-05-20', '2027-05-20')).toBe(true);
    expect(pregnantOn(true, '2027-10-18')).toBe(true);
    expect(pregnantOn(false, '2027-01-01', '2027-05-20')).toBe(false);
  });
  it('胎神在床的月份里，日胎神也在床的再排后（−1），都不当最吉', () => {
    // 农历腊月胎神在床（「房床」）
    const both = ['甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉', '甲戌', '乙亥', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未', '甲申', '乙酉', '丙戌', '丁亥', '戊子', '己丑', '庚寅', '辛卯', '壬辰', '癸巳', '甲午', '乙未', '丙申', '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯', '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑', '甲寅', '乙卯', '丙辰', '丁巳', '戊午', '己未', '庚申', '辛酉', '壬戌', '癸亥'];
    const ranks = new Set(both.map((g) => taishenRank('腊月初九', g, 'anchuang')));
    expect([...ranks].sort()).toEqual([-1, 0]);
    expect(Math.max(...both.map((g) => taishenRank('三月初九', g, 'anchuang')))).toBe(2);
  });
});

describe('R-YXJ-2D0-005 丙日修厨房', () => {
  it('2026-12-18 丙寅修厨房提醒「丙不修灶」（说忌，只排序）；丁日没有', () => {
    const c = judgeAs('xiuchu', '2026-12-18').cautions.find((x) => x.includes('丙不修灶'))!;
    expect(c).toBe('丙日：彭祖百忌说「丙不修灶」，修厨房要动到灶台的，介意的另挑一天，只提醒');
    expect(tipKind(c)).toBe('J');
    expect(judgeAs('xiuchu', '2026-12-19').cautions.some((x) => x.includes('丙不修灶'))).toBe(false);
  });
});

describe('R-YXJ-2D0-006 同级排后、最近的日子', () => {
  it('F06：除夕签约同级排后，等级不变；祭祀不排后', () => {
    const j = judgeAs('qiyue', '2027-02-05');
    expect(j.cautions).toContain('民间习俗：除夕多数人放假、在家团圆，能改期的另挑一天（只提醒，等级不变）');
    expect(sujiDay(j.cautions)).toBe(true);
    expect(tipKind('民间习俗：除夕多数人放假、在家团圆，能改期的另挑一天（只提醒，等级不变）')).toBe(null);
    expect(z('qiyue', '2027-02-05').key[0]).toBeLessThan(0);
    expect(judgeAs('jisi', '2027-02-05').cautions.some((x) => x.includes('多数人放假'))).toBe(false);
    expect(judgeAs('qiyue', '2027-02-06').cautions).toContain('民间习俗：正月初一（春节）多数人放假、忙着拜年，能改期的另挑一天（只提醒，等级不变）');
  });
  it('F30：开业逢鬼月再排后一位；冲主事人、本命日给 back', () => {
    expect(judgeAs('kaiye', '2027-08-20').cautions.some((x) => x.startsWith('民间习俗：农历七月'))).toBe(true);
    expect(z('kaiye', '2027-08-20').key[0]).toBeLessThanOrEqual(-2);
    // 本命日：入宅，事主丙寅命，丙寅日
    const d = '2027-02-16';
    expect(dayFacts(d).ganzhi).toBe('丙寅');
    expect(z('banjia', d, undefined, { gz: '丙寅' }).back).toContain('主事人的本命日');
  });
  it('F08：安床冲丈夫（不主事的那位）同级排后', () => {
    // 妻子主事（nv）乙亥，丈夫（gz）癸酉；卯日冲丈夫
    let hit = '';
    for (let i = 0; i < 30 && !hit; i++) { const d = new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10); if (dayFacts(d).zhi === '卯') hit = d; }
    const r = z('anchuang', hit, undefined, { gz: '癸酉', nv: '乙亥' });
    expect(r.back).toContain('冲夫妻里另一位的生肖');
    expect(z('banjia', hit, undefined, { gz: '乙亥', nv: '癸酉' }).back ?? []).not.toContain('冲夫妻里另一位的生肖');
  });
  it('F10：合伙人正冲同级排后', () => {
    const p = partnerPrefer('阿强', '壬申');
    expect(p.of({ ganzhi: '丙寅' } as AlmanacJudgedData)).toBe(0); // 丙寅日：壬克丙、寅申冲
    expect(p.of({ ganzhi: '丁卯' } as AlmanacJudgedData)).toBe(1);
  });
  it('F16：入殓、出殡三天以内的俗忌日不让', () => {
    const mk = (date: string, suji: boolean, soon?: number) => ({ date, cautions: suji ? ['寅日：彭祖百忌说「寅不祭祀」，留意（只提醒，等级不变）'] : [], zonghe: undefined, ...(soon ? { soon } : {}) });
    expect(nearFirst([mk('2026-12-18', true, 3), mk('2026-12-23', false, 3)], '2026-12-18')[0].date).toBe('2026-12-18');
    expect(nearFirst([mk('2026-12-21', true, 3), mk('2026-12-23', false, 3)], '2026-12-18')[0].date).toBe('2026-12-23');
    expect(nearFirst([mk('2026-12-18', true), mk('2026-12-23', false)], '2026-12-18')[0].date).toBe('2026-12-23');
    expect(eventMonth('2026-12', 'rulian').days[0].soon).toBe(3);
    expect(eventMonth('2026-12', 'anzang').days[0].soon).toBeUndefined();
  });
  it('F50：安葬「最近的好日子」不挑俗忌日、冲过世的人的日子（有别的日子时）', () => {
    for (const mo of ['2026-12', '2027-01', '2027-05']) {
      const a = eventMonth(mo, 'anzang');
      if (!a.nextGood) continue;
      const j = judgeAs('anzang', a.nextGood);
      expect(sujiDay(j.cautions)).toBe(false);
    }
  });
});

describe('R-YXJ-2D0-007 时辰', () => {
  it('F19：婚嫁时辰刑、破、害新人的不进推荐，等级不变', () => {
    const c: Couple = { bride: '寅', groom: '子' };
    const hs = shichenOf('2028-02-21', 'jiaqu', undefined, c).hours;
    const si = hs.find((h) => h.zhi === '巳')!; // 寅巳相害、相刑
    expect(noRec(si)).toBe(true);
    expect(bestHours(hs, new Set(), '卯辰巳午未申酉戌').hours.some((h) => h.zhi === '巳')).toBe(false);
    expect(dayOthers(hs, new Set(), '卯辰巳午未申酉戌').flawed.every((h) => noRec(h))).toBe(true);
    expect(hourWhy(si)).toContain('婚嫁不推荐');
  });
  it('F20：交节前的时辰照写按上个月的好坏，不推荐', () => {
    const hs = shichenOf('2027-01-05').hours;
    expect(hourLead(hs[3])).toMatch(/^交节前按上个月算/);
    expect(hourWhy(hs[3])).not.toBe('还算上个月。');
    expect(bestHours(hs).hours.every((h) => !h.notes.some((n) => n.startsWith('交节注意') && !n.includes('有一部分')))).toBe(true);
  });
});

describe('R-YXJ-2D0-008 推算', () => {
  it('F33：动工逐日看，有一天到「平」以上才算能动工，给最早那天', { timeout: 120_000 }, () => {
    // 推算组 C 同做了这一条（okDays 为日期列表，页面按它说「能动工」与最早那天），合并后用 C 的形状
    const a = donggongDays(donggongOf('子', '', undefined, 2027, 1), { shan: '子' });
    const ms = a.years[0].months;
    expect(ms.every((m) => Array.isArray(m.okDays))).toBe(true);
    for (const m of ms) for (const d of m.okDays!) expect(['上吉', '次吉', '平']).toContain(z('xiuzao', d, undefined, { shan: '子' }).tier);
  });
  it('P2-2：四维山没选兼向不当选了第一个兼向，整年不判兼向三煞', () => {
    const a = donggongOf('巽', '', undefined, 2029, 1);
    expect(a.years[0].bad.some((x) => x.includes('兼向三煞'))).toBe(false);
  });
  it('F35：黄泉按书计票，坐乾主说乙、丙（《罗经解定》《铅弹子》两票，《永吉》一票）', () => {
    expect(menMain(menshui('乾')).hq).toEqual(['乙', '丙']);
  });
});

describe('第八轮 F04：规则变化表、分享带版本', () => {
  it('变化表和各版基线一致，每条都有原因（D-0037 Q6：1.27.0 起各版，只收 2026-12 以后）', () => {
    const t = JSON.parse(readFileSync('server/data/rule-change.json', 'utf8'));
    expect(t.to).toBe(RULESET.version);
    const a = JSON.parse(readFileSync(`tests/fixtures/baseline-${RULESET.id}-${t.from}.json`, 'utf8'));
    const b = JSON.parse(readFileSync(`tests/fixtures/baseline-${RULESET.id}-${t.to}.json`, 'utf8'));
    let n = 0;
    for (const [ev, ms] of Object.entries(b.zonghe as Record<string, Record<string, string>>)) for (const [mo, s] of Object.entries(ms)) if (mo >= t.since) for (let i = 0; i < s.length; i++) if (a.zonghe[ev]?.[mo]?.[i] && a.zonghe[ev][mo][i] !== s[i]) { n++; expect(t.days[ev][`${mo}-${String(i + 1).padStart(2, '0')}`].slice(0, 2)).toBe(a.zonghe[ev][mo][i] + s[i]); }
    for (const v of Object.values(t.days as Record<string, Record<string, string>>)) for (const x of Object.values(v)) expect(x).toMatch(/^[ABPXZ]{2}([a-z][ABPXZ]\d*)+$/);
    expect(n).toBeGreaterThan(0);
  });
  it('详情给一句「这天在某月更新后从 X 改成 Y」，不出版本号', () => {
    const c = ruleChangeOf('zhuangxiu', '2027-01-14');
    expect(c?.say).toMatch(/^(2026年12月黄历更新后，这天(不按你家算时)?从「\S+」改成「\S+」：|这天(不按你家算时)?在 12 月 \d+ 日以前的版本是「\S+」，几次更新后[升降]成「\S+」，主要因为)/); // 第九轮 X2；D-0037 Q6 几次更新合成一句
    expect(c?.say).not.toMatch(/1\.\d+\.\d+|yuxiaji|规则集/);
    const g = ruleChangeOf('zhuangxiu', '2027-01-14', undefined, { gz: '甲子' });
    expect(g?.general).toBe(true);
    expect(eventMonth('2027-01', 'zhuangxiu').days[13].change?.say).toBe(c?.say);
  });
  it('分享签名带规则集版本 r（有才签，旧链接照样核对）；落地页拿到 ruleChanged', async () => {
    const q = new URLSearchParams('e=qiyue&d=2027-02-05&v=上吉&r=1.40.0');
    expect(canonical(q)).toMatch(/&r=1\.40\.0$/);
    expect(canonical(new URLSearchParams('e=qiyue&d=2027-02-05&v=上吉'))).not.toContain('r=');
    const t = z('qiyue', '2027-02-05').tier;
    const s = await answerSign({ link: `e=qiyue&d=2027-02-05&v=${t}&r=${RULESET.version}` }, 'k');
    expect(s.status).toBe(200);
    expect((await answerSign({ link: `e=qiyue&d=2027-02-05&v=${t}&r=1.39.0` }, 'k')).status).toBe(409);
    const sig = (s.body as { s: string }).s;
    const ok = await answerVerify({ q: `e=qiyue&d=2027-02-05&v=${t}&r=${RULESET.version}&s=${sig}` }, 'k');
    expect(ok.body).toMatchObject({ ok: true, ruleChanged: false });
    const old = await answerVerify({ q: `e=zhuangxiu&d=2027-01-14&v=凶&s=x` }, 'k');
    expect(old.body).toMatchObject({ ruleChanged: true });
  });
});

describe('第八轮 R12、R14 服务器部分', () => {
  it('R12：落地页正冲两个干支都列，不列九十岁以上', () => {
    const s = snapChongLine('qiyue', '猴', false, '庚申');
    expect(s).toContain('庚申年');
    expect(s).toContain('壬申年');
    expect(s).toMatch(/1992/);
    expect(s).not.toMatch(/19[0-2]\d/);
  });
  it('R14：「我家」另算的理由按事给；做寿材、修生基的理由不拿来说别的事', () => {
    const l = leafOf('2026-12-18', { gz: '庚午', nv: '庚午' });
    expect(l.xzWhyBy).toBeTruthy();
    for (const w of l.xzWhy ?? []) expect(w).not.toMatch(/寿命|寿木|生基/);
  });
});

describe('第八轮 T4.3：升降几步合成一句', () => {
  // 1.43.0 换例：3 月 11 日几部书合看已是凶，换 3 月 9 日（平，空亡日、年克、冲朝向三条不好的）
  it('竖造（我家庚午、坐巽）2027-03-09：好的、不好的各一句，结果只说一次，不出「降一等成」', () => {
    const d = eventMonth('2027-03', 'xiuzao', undefined, { gz: '庚午', shan: '巽' }).days.find((x) => x.date === '2027-03-09')!;
    const s = tierOneLine(d);
    expect(s).toMatch(/^几部书合着看本来是「平」；不好的：.+；最后是「凶」$/);
    expect(s).not.toMatch(/降一等成|升一等成|不再往下降/);
    expect(s.match(/最后是/g)).toHaveLength(1);
  });
});
