/**
 * 规则集 1.31.0（D-0027，R-YXJ-1U0-001～008）：《剋择讲义》上册复核后的裁决。
 * 逐条正例、反例、边界例；最后与 1.30.0 基线比，每个综合等级的变化都由某一类解释（计数）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import base from './fixtures/baseline-yuxiaji-compat-1.31.0.json';
import v1300 from './fixtures/baseline-yuxiaji-compat-1.30.0.json';
import { anchuangZt, b050Ming, b050Of, binlangDay, nacaiZt, naxuZt } from '../server/b050';
import { eventMonth } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { xiangzhuOf } from '../server/xiangzhu';
import { dayFacts, hunFolk, judgeMarriage, type DayFacts } from '../server/yuxiaji';
import { EVENT_GROUPS, EVENT_LIST, PICK_COUNT, RULESET, SAME_RULE, type EventId } from '../src/domain/almanacShared';
import { EVENT_PLAIN } from '../src/domain/eventPlain';
import { searchEvents } from '../src/domain/eventSearch';
import { siZhuClash } from '../src/domain/pro';
import { taishenMonthWarn } from '../src/domain/taishen';

const b5 = (ev: EventId, d: string) => b050Of(ev, dayFacts(d));
/** 杨公忌（正月十三……十二月十九），按月序取；1.31.0 忌例表按节令月取，1.32.0 起按农历月（D-0028 Q87）。 */
const YG_SOLAR = [[13], [11], [9], [7], [5], [3], [1, 29], [27], [25], [23], [21], [19]];
const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
const all = (b: ReturnType<typeof b050Of>) => [...b.veto, ...b.down, ...b.notes, ...b.tips];
/** 2025–2028 里第一个满足条件的日子。 */
const DAYS: DayFacts[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) DAYS.push(dayFacts(new Date(t).toISOString().slice(0, 10)));
const find = (p: (f: DayFacts) => boolean) => DAYS.find(p)!;

it('规则集版本 1.31.0 起（1.32.0 见 rule-1320.test.ts）', () => expect(RULESET.version >= '1.31.0').toBe(true));
it('上册忌例表三份是 docs/sources/data 的逐字节副本', () => {
  for (const f of ['B050-s1-jili.json', 'B050-s1-hunyin.json', 'B050-s2-jiaqu.json'])
    expect(readFileSync(resolve(__dirname, '../server/data', f), 'utf8')).toBe(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));
});

describe('第 1 条：上册各事忌例表照三级', () => {
  it('裁衣：受死（他书同说）不能用；火星只本书说降一等；开星只忌合帐，只提醒', () => {
    const shousi = find((f) => '戌辰亥巳子午丑未寅申卯酉'[f.monthNo - 1] === f.zhi);
    expect(has(b5('caiyi', shousi.date).veto, '受死日')).toBe(true);
    const hx = find((f) => has(b050Of('caiyi', f).down, '火星日'));
    expect(has(b050Of('caiyi', hx).veto, '火星日')).toBe(false);
    const kx = find((f) => has(b050Of('caiyi', f).tips, '开星日'));
    expect(has([...b050Of('caiyi', kx).veto, ...b050Of('caiyi', kx).down], '开星')).toBe(false);
  });
  it('理发、剃胎头同一判定：丁日（丁凶日）不能用；天瘟、受死《鳌头》卷三剃头篇同说不能用；正四废与《协纪》相反只提醒', () => {
    const ding = find((f) => f.gan === '丁');
    expect(has(b5('titou', ding.date).veto, '丁凶日')).toBe(true);
    const notDing = find((f) => f.gan === '丙');
    expect(has(all(b5('titou', notDing.date)), '丁凶日')).toBe(false);
    const ts = find((f) => '戌辰亥巳子午丑未寅申卯酉'[f.monthNo - 1] === f.zhi);
    expect(has(b5('titou', ts.date).veto, '受死日')).toBe(true);
    expect(has(b5('titai', ts.date).veto, '受死日')).toBe(true);
    const sf = find((f) => has(b050Of('titou', f).notes, '正四废'));
    expect(has([...b050Of('titou', sf).veto, ...b050Of('titou', sf).down], '正四废')).toBe(false);
  });
  it('冠笄：表注里的真灭没（俗忌勿用，《鳌头》《象吉》同说）不能用', () => {
    const m = find((f) => has(b050Of('guanji', f).veto, '真灭没'));
    expect(m).toBeTruthy();
  });
  it('安床、造床：木马杀、斧头杀、鲁班刀砧只算造床；卧尸、离巢只提醒；阳差阴错不能用', () => {
    const mm = find((f) => has(b050Of('zaochuang', f).veto, '木马杀'));
    expect(has(all(b050Of('anchuang', mm)), '木马杀')).toBe(false);
    const ws = find((f) => has(b050Of('anchuang', f).tips, '卧尸日'));
    expect(has([...b050Of('anchuang', ws).veto, ...b050Of('anchuang', ws).down], '卧尸')).toBe(false);
    expect(DAYS.some((f) => has(b050Of('anchuang', f).veto, '阴错日'))).toBe(true);
  });
  it('嫁娶：归忌、人民离不能用；红纱只季月丑日降一等；往亡（D-0023）、月厌等旧提醒与「吉多可用」类不重复', () => {
    const gj = find((f) => '丑寅子'[(f.monthNo - 1) % 3] === f.zhi);
    // 1.40.0（D-0035 F01 ①、F02 B）：嫁娶归忌回到 D-0023 第 3 点只提醒（1.31.0–1.39.0 不能用）
    expect(has(b5('jiaqu', gj.date).veto, '归忌日')).toBe(false);
    expect(b5('jiaqu', gj.date).tips.some((t) => t.startsWith('归忌日：这部书列为嫁娶俗忌'))).toBe(true);
    const hs = find((f) => f.monthNo % 3 === 0 && f.zhi === '丑');
    expect(has(b5('jiaqu', hs.date).down, '红纱')).toBe(true);
    const chou = find((f) => f.monthNo % 3 === 1 && f.zhi === '丑');
    expect(has(all(b5('jiaqu', chou.date)), '红纱')).toBe(false);
    for (const f of DAYS.slice(0, 400)) {
      const xs = all(b050Of('jiaqu', f));
      for (const n of ['往亡', '月厌', '厌对', '披麻', '咸池', '杨公忌', '月忌', '八专', '五墓', '阳差', '阴错', '周堂杀']) expect(has(xs, n), `${f.date} ${n}`).toBe(false);
    }
  });
  it('嫁娶日食月食「凡事均不取」按大忌：北京能看见的 2026-03-03 月全食不能用；裁衣「从俗大忌」只本书说降一等', () => {
    expect(has(b5('jiaqu', '2026-03-03').veto, '月全食')).toBe(true);
    expect(has(b5('caiyi', '2026-03-03').down, '月全食')).toBe(true);
  });
  it('婚嫁专项不再重复列已照三级的归忌、受死、红纱、正四废、人民离、真灭没、日月食；阴阳错改叫阴阳差错', () => {
    const c = (d: string) => judgeMarriage(dayFacts(d), { bride: '子', groom: '寅' }).cautions;
    for (const d of ['2026-02-03', '2026-03-03', '2026-05-10']) expect(c(d).some((x) => /人民离|真灭没|日月食|：《剋择讲义》列为嫁娶忌（官修不忌）$/.test(x) && /归忌|受死|红纱|正四废/.test(x)), d).toBe(false);
    const yc = DAYS.find((f) => judgeMarriage(f, { bride: '子', groom: '寅' }).cautions.some((x) => x.startsWith('阴阳差错')));
    expect(yc).toBeTruthy();
  });
  it('综合评级：不能用的封顶凶，并写明《剋择讲义》', () => {
    const ding = find((f) => f.gan === '丁' && f.date >= '2026-12-01');
    const z = eventMonth(ding.date.slice(0, 7), 'titou').days.find((x) => x.date === ding.date)!.zonghe!;
    expect(['凶', '大凶']).toContain(z.tier);
    expect(z.why.some((w) => w.includes('丁凶日') && w.endsWith('不宜'))).toBe(true);
  });
});

describe('第 2 条：周堂', () => {
  it('纳采周堂 8 日一轮：大月初四、初八值杀，小月初三、初七值杀；值杀最多降一等', () => {
    const big = find((f) => f.lunarMonthDays === 30 && f.lunarDay === 4);
    const small = find((f) => f.lunarMonthDays === 29 && f.lunarDay === 3);
    expect(nacaiZt(big)).toBe('杀');
    expect(nacaiZt(small)).toBe('杀');
    expect(has(b050Of('dinghun', big).down, '纳采周堂值杀')).toBe(true);
    const ok = find((f) => f.lunarMonthDays === 30 && f.lunarDay === 1);
    expect(nacaiZt(ok)).toBe('贵');
    expect(has(all(b050Of('dinghun', ok)), '纳采周堂')).toBe(false);
  });
  // 1.32.0（D-0028 Q105 选 B）：值夫也改只提醒（原断言「值夫降一等」改为「值夫进提醒、不降」）
  it('纳婿周堂（收养入赘）大月初一值夫，初二按姑；1.32.0 起都只提醒', () => {
    const f1 = find((f) => f.lunarMonthDays === 30 && f.lunarDay === 1);
    expect(naxuZt(f1).zhi).toBe('夫');
    expect(has(b050Of('yangzi', f1).down, '纳婿周堂值夫')).toBe(false);
    expect(has(all(b050Of('yangzi', f1)), '纳婿周堂')).toBe(true);
    const f2 = find((f) => f.lunarMonthDays === 30 && f.lunarDay === 2);
    expect(naxuZt(f2).zhi).toBe('姑');
    expect(has(b050Of('yangzi', f2).down, '纳婿周堂')).toBe(false);
  });
  it('安床周堂只提醒（疾、凶、倒、病），不改等级', () => {
    const f = find((x) => '疾凶倒病'.includes(anchuangZt(x)));
    const b = b050Of('anchuang', f);
    expect(has(b.tips, '安床周堂')).toBe(true);
    expect(has([...b.veto, ...b.down], '周堂')).toBe(false);
  });
});

describe('第 3 条：本命三杀、回头贡杀（要生肖）', () => {
  const wei = find((f) => f.zhi === '未');
  it('属鼠的：未日订婚、裁衣、理发不能用；冠笄、安床、嫁娶降一等；不填不算', () => {
    expect(has(b050Ming('dinghun', wei, undefined, { bride: '子', groom: '寅' }).veto, '本命三杀')).toBe(true);
    expect(has(b050Ming('jiaqu', wei, undefined, { bride: '子', groom: '寅' }).down, '本命三杀')).toBe(true);
    expect(has(b050Ming('caiyi', wei, { gz: '甲子' }).veto, '本命三杀')).toBe(true);
    expect(has(b050Ming('guanji', wei, { gz: '甲子' }).down, '本命三杀')).toBe(true);
    expect(b050Ming('caiyi', wei)).toEqual({ veto: [], down: [], notes: [] });
    expect(b050Ming('banjia', wei, { gz: '甲子' })).toEqual({ veto: [], down: [], notes: [] });
  });
  it('边界：申日不是属鼠的三杀（正三杀只取未）', () => {
    const shen = find((f) => f.zhi === '申');
    expect(b050Ming('caiyi', shen, { gz: '甲子' }).veto).toEqual([]);
  });
  it('回头贡杀：年月日三字全不能用；只差一字提醒时辰勿取（嫁娶专项已说，不重复）', () => {
    const three = DAYS.find((f) => ['申', '子', '辰'].every((x) => [f.yearZhi, f.monthZhi, f.zhi].includes(x)));
    if (three) expect(has(b050Ming('caiyi', three, { gz: '乙未' }).veto, '回头贡杀')).toBe(true);
    const two = find((f) => [f.yearZhi, f.monthZhi, f.zhi].filter((x) => '申子辰'.includes(x)).length === 2 && new Set([f.yearZhi, f.monthZhi, f.zhi]).size === 3);
    expect(has(b050Ming('caiyi', two, { gz: '乙未' }).notes, '回头贡杀只差一字')).toBe(true);
    expect(has(b050Ming('jiaqu', two, undefined, { bride: '未' }).notes, '回头贡杀')).toBe(false);
  });
  it('刑日又逢三杀（要生年干支）：属羊的戌日安床不能用（本是降一等）', () => {
    const xu = find((f) => f.zhi === '戌');
    expect(has(b050Ming('anchuang', xu, { gz: '乙未' }).veto, '相刑')).toBe(true);
  });
});

describe('第 4 条：箭刃两说', () => {
  it('本命羊刃日照旧降一等，另说《剋择讲义》两字全见才犯', () => {
    const f = find((x) => x.zhi === '卯');
    const r = xiangzhuOf(f.date, 'banjia', f, { gz: '甲子' });
    expect(has(r.minor, '本命羊刃日')).toBe(true);
    expect(has(r.notes, '两字全见才犯')).toBe(true);
  });
});

describe('第 5 条：要生年干支的几条', () => {
  it('男辛未命壬寅日正冲天官：嫁娶不能用，安床（乾造、坤造都填）降一等；只填生肖不算', () => {
    const f = dayFacts('2027-01-23');
    expect(f.ganzhi).toBe('壬寅');
    expect(has(b050Ming('jiaqu', f, undefined, { bride: '戌', groom: '未', brideGz: '甲戌', groomGz: '辛未' }).veto, '正冲天官')).toBe(true);
    expect(b050Ming('jiaqu', f, undefined, { bride: '戌', groom: '未' }).veto).toEqual([]);
    expect(has(b050Ming('anchuang', f, { gz: '辛未', nv: '甲戌' }).down, '正冲天官')).toBe(true);
    expect(b050Ming('anchuang', f, { gz: '辛未' }).down).toEqual([]);
  });
  it('安床填了女主人生年：接六十女逐日判语（只提醒）', () => {
    const f = dayFacts('2027-01-23');
    const r = xiangzhuOf(f.date, 'anchuang', f, { gz: '辛未', nv: '甲戌' });
    expect(has(r.notes, '六十女')).toBe(true);
  });
  it('日课四柱互冲互刑：定了时辰才说', () => {
    const zi = find((f) => f.zhi === '子');
    expect(siZhuClash(zi.date, '卯时')).toMatch(/日子时卯相刑/);
    expect(siZhuClash(zi.date, '午时')).toMatch(/日子时午相冲/);
    expect(siZhuClash(zi.date)).toBe('');
    expect(siZhuClash(zi.date, '辰时')).not.toMatch(/日子时辰/);
  });
});

describe('第 6 条：婚嫁只提醒的旧俗讲究', () => {
  const c = { bride: '子', groom: '寅' };
  it('杀翁丑日、杀姑未日；勾了「没有公婆在」不提；填了新娘生年交给六十女判语', () => {
    const chou = find((f) => f.zhi === '丑');
    expect(has(hunFolk(chou, c), '杀翁日')).toBe(true);
    expect(has(hunFolk(chou, { ...c, noWengGu: true }), '杀翁')).toBe(false);
    expect(has(hunFolk(chou, { ...c, brideGz: '甲子' }), '杀翁')).toBe(false);
  });
  it('孤辰寡宿（属鼠：寅、戌）两字全提醒大凶，缺一字提醒时辰勿取', () => {
    const two = find((f) => [f.yearZhi, f.monthZhi, f.zhi].includes('寅') && [f.yearZhi, f.monthZhi, f.zhi].includes('戌'));
    expect(has(hunFolk(two, c), '孤辰寡宿：书上说大凶')).toBe(true);
  });
  it('吞胎：属鸡的胎在卯，未年太岁起第九位白虎落卯；属鼠的胎在午，申年第十一位天狗落午；巳年属鼠的不犯', () => {
    const wei = find((f) => f.yearZhi === '未');
    expect(has(hunFolk(wei, { bride: '酉' }), '白虎吞胎')).toBe(true);
    const shen = find((f) => f.yearZhi === '申');
    expect(has(hunFolk(shen, c), '天狗吞胎')).toBe(true);
    const si = find((f) => f.yearZhi === '巳');
    expect(has(hunFolk(si, c), '吞胎')).toBe(false);
  });
  it('绝房杀月：寅申巳亥女申月提醒；子午卯酉女不提（丑月是利月）', () => {
    const shen = find((f) => f.monthZhi === '申');
    expect(has(hunFolk(shen, { bride: '寅' }), '绝房杀月')).toBe(true);
    const chouM = find((f) => f.monthZhi === '丑');
    expect(has(hunFolk(chouM, { bride: '子' }), '绝房杀')).toBe(false);
  });
  it('破碎杀配：甲子女配午男才说', () => {
    const f = DAYS[0];
    expect(has(hunFolk(f, { bride: '子', brideGz: '甲子', groom: '午' }), '破碎杀')).toBe(true);
    expect(has(hunFolk(f, { bride: '子', brideGz: '甲子', groom: '寅' }), '破碎杀')).toBe(false);
  });
  it('槟榔杀日（订婚）：按女方生肖查书页 86–89 表；嫁娶不提', () => {
    const z = '子丑寅卯辰巳午未申酉戌亥'.split('').find((x) => binlangDay('子', x));
    expect(z).toBeTruthy();
    const f = find((x) => x.zhi === z);
    const j = eventMonth(f.date.slice(0, 7), 'dinghun', { bride: '子', groom: '寅' }).days.find((x) => x.date === f.date)!;
    expect(has(j.cautions, '槟榔')).toBe(true);
  });
  it('时辰：六十女三杀时、红艳时只提醒（甲子女：未时三杀、午时红艳又冲不在此列）', () => {
    const f = find((x) => x.date >= '2026-12-01');
    const h = shichenOf(f.date, 'jiaqu', undefined, { bride: '子', groom: '寅', brideGz: '甲子' });
    const wei = h.hours.find((x) => x.zhi === '未')!;
    expect(wei.notes.some((n) => n.includes('犯三杀'))).toBe(true);
  });
});

describe('第 7 条：其余候选', () => {
  it('裁寿衣入口：选单、分组、白话、搜索；忌例同裁衣，另提三合入墓、娄宿', () => {
    expect(EVENT_LIST.some((e) => e.id === 'caishouyi')).toBe(true);
    expect(EVENT_GROUPS.some((g) => g.ids.includes('caishouyi'))).toBe(true);
    expect(EVENT_PLAIN.caishouyi).toBeTruthy();
    expect(SAME_RULE.caishouyi).toBe('caiyi');
    expect(searchEvents('寿衣').hits[0]?.id).toBe('caishouyi');
    expect(PICK_COUNT).toBe(117);
    const f = find((x) => x.zhi === '辰');
    expect(b050Of('caishouyi', f)).toEqual(b050Of('caiyi', f));
    expect(has(b050Ming('caishouyi', f, { gz: '甲子' }).notes, '三合入墓')).toBe(true);
    expect(has(b050Ming('caishouyi', f, { gz: '乙丑' }).notes, '三合入墓')).toBe(false);
  });
  it('男厄、女产年逢天德、月德说可化（等级不变）', () => {
    const c = { bride: '子', groom: '寅' };
    const f = DAYS.find((x) => judgeMarriage(x, c).cautions.some((s) => s.includes('男厄、女产年')));
    expect(f).toBeTruthy();
  });
  it('安床胎神一句加「有身孕的先不移旧床」', () => {
    const w = taishenMonthWarn('正月初一', 'anchuang');
    if (w) expect(w).toContain('先不移旧床');
  });
  it('天贼日写制法（丙日、娄宿值日这个忌轻一些，别的日子要请人挑时辰）', () => {
    const f = find((x) => has(b050Of('caiyi', x).tips, '天贼日'));
    expect(has(b050Of('caiyi', f).tips, f.gan === '丙' ? '正好是丙日，这个忌轻一些' : f.xiu === '娄' ? '正好是娄宿值日，这个忌轻一些' : '要请懂行的人挑时辰化解')).toBe(true);
    // 书上说丙日、娄宿值日本身就可制，不再叫人另挑时辰
    const bing = find((x) => x.gan === '丙' && has(b050Of('caiyi', x).tips, '天贼日'));
    expect(has(b050Of('caiyi', bing).tips, '挑时辰')).toBe(false);
  });
});

/**
 * 相对 1.30.0 基线：《玉匣记》专项（旧入口）、婚嫁专项、月历、「今日」时辰不变；综合等级每个变化都是变差，由下面某一类解释：
 *   剋择三级（上册各事忌例表）、周堂（纳采周堂值杀、纳婿周堂值夫）、本命三杀与回头贡杀（带生肖婚嫁）。
 */
const WHY_1310: Record<string, number> = { 剋择三级: 357, 周堂: 150, 本命三杀回头贡杀: 15 };
const BY_EV: Record<string, number> = { anchuang: 34, caiyi: 60, dinghun: 103, titou: 91, guanji: 40, yangzi: 65, zaochuang: 9, titai: 87, jiaqu: 33 };
describe('1.31.0 相对 1.30.0：每个变化都由某一类解释（计数）', () => {
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  it('《玉匣记》专项（旧入口）、婚嫁专项、月历、「今日」十二时辰与 1.30.0 相同；新增裁寿衣', () => {
    expect(Object.fromEntries(Object.entries(base.events).filter(([k]) => k !== 'caishouyi'))).toEqual(v1300.events);
    expect(base.jiaqu).toEqual(v1300.jiaqu);
    expect(base.cells).toEqual(v1300.cells);
    expect(base.hours2026_12).toEqual(v1300.hours2026_12);
    expect((base.zonghe as Record<string, unknown>).caishouyi).toEqual((base.zonghe as Record<string, unknown>).caiyi);
  });
  it('综合等级：每个变化都变差，并由某一类解释', () => {
    const R = 'ABPXZ';
    const why: Record<string, number> = {};
    const byEv: Record<string, number> = {};
    const one = (id: string, d: string, was: string, now: string, couple?: { bride: string; groom: string }) => {
      expect(R.indexOf(now), `${id} ${d} ${was}→${now}`).toBeGreaterThan(R.indexOf(was));
      const f = dayFacts(d);
      const b = b050Of(id as EventId, f);
      const m = b050Ming(id as EventId, f, undefined, couple);
      const zt = !b.veto.length && b.down.length === 1 && /周堂/.test(b.down[0]);
      // 1.32.0（D-0028）改了两处口径，现行代码不再这样判，按 1.31.0 当时的口径认：Q105 纳婿周堂值夫改只提醒；Q87 忌例表杨公忌改按农历月（旧按节令月）
      // 1.40.0（D-0035 F01 ①）嫁娶归忌改只提醒，1.31.0 时是《剋择讲义》三级「不能用」，这里照当时认
      const was131 = id === 'yangzi' && naxuZt(f).zhi === '夫' ? '周堂' : (YG_SOLAR[f.monthNo - 1].includes(f.lunarDay) && !YG_SOLAR[Math.abs(f.lunarMonth) - 1].includes(f.lunarDay)) || (id === 'jiaqu' && b.tips.some((t) => t.startsWith('归忌日：'))) ? '剋择三级' : '';
      const r = b.veto.length || b.down.length ? (zt ? '周堂' : '剋择三级') : m.veto.length || m.down.length ? '本命三杀回头贡杀' : was131;
      expect(r, `${id} ${d} ${was}→${now}`).not.toBe('');
      why[r] = (why[r] ?? 0) + 1;
      byEv[id] = (byEv[id] ?? 0) + 1;
    };
    for (const [id, bym] of Object.entries(v1300.zonghe as Record<string, Record<string, string>>))
      for (const [mo, was] of Object.entries(bym)) {
        const now = (base.zonghe as Record<string, Record<string, string>>)[id][mo];
        if (was !== now) dates(mo, now.length).forEach((d, i) => was[i] !== now[i] && one(id, d, was[i], now[i]));
      }
    for (const [cp, bym] of Object.entries(v1300.zongheJiaqu as Record<string, Record<string, string>>))
      for (const [mo, was] of Object.entries(bym)) {
        const now = (base.zongheJiaqu as Record<string, Record<string, string>>)[cp][mo];
        if (was !== now) dates(mo, now.length).forEach((d, i) => was[i] !== now[i] && one('jiaqu', d, was[i], now[i], { bride: cp[0], groom: cp[1] }));
      }
    expect(why).toEqual(WHY_1310);
    expect(byEv).toEqual(BY_EV);
  });
});
