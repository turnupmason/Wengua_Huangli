/**
 * 规则集 1.32.0（D-0028，R-YXJ-1V0-001～014）：各书规则候选汇总去重后的裁决。
 * 每条裁决至少一个正例、一个反例（日子在 2025–2028 里按条件找，不手抄日期）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { b050Hour, b050Of } from '../server/b050';
import { aoTitou, duizhaoOf } from '../server/duizhao';
import { phaseOn } from '../server/astro';
import { d28Down } from '../server/zonghe';
import { xiangzhuOf, zaoZangHour } from '../server/xiangzhu';
import { d28Hun, d28Notes, d28Say, d28Tips, dayFacts, hongsha, inSanfu, isAnjinFuduan, judge, sheRi, wangXiang, xiangjiNote, type DayFacts } from '../server/yuxiaji';
import { EVENT_LIST, RULESET, type EventId } from '../src/domain/almanacShared';
import { plainXz } from '../src/domain/plain';

const DAYS: DayFacts[] = [];
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) DAYS.push(dayFacts(new Date(t).toISOString().slice(0, 10)));
const find = (p: (f: DayFacts) => boolean) => DAYS.find(p)!;
const book = (f: DayFacts, ev: EventId, id: string) => duizhaoOf(f.date, ev, f).books.find((b) => b.id === id)!;
const jiOf = (ev: EventId, f: DayFacts) => judge(ev, f.date, undefined, f).ji.join('；');
const D720 = JSON.parse(readFileSync(resolve(__dirname, '../server/data/duizhao-720.json'), 'utf8')).months;

it('规则集版本 1.32.0 起（1.33.0 见 rule-1330.test.ts）', () => expect(RULESET.version >= '1.32.0').toBe(true));
it('对照数据与 docs/sources/data 逐字节相同', () => {
  expect(readFileSync(resolve(__dirname, '../server/data/duizhao-720.json'), 'utf8')).toBe(readFileSync(resolve(__dirname, '../../../docs/sources/data/duizhao-720.json'), 'utf8'));
});

describe('R-YXJ-1V0-001 对照数据（Q01、Q30、Q31、Q32、Q58 第 1、2 条）', () => {
  it('Q01 董公日下「百事」不再折成诸事忌（正月亥日），点名之事照记', () => {
    expect(D720['1']['乙亥'].dong.buyi).toBe(false);
    expect(D720['1']['乙亥'].dong.ji.some((t: string) => t.startsWith('百事'))).toBe(false);
    expect(D720['5']['丙午'].dong.ji).toContain('埋葬'); // 反例：点名的照记
  });
  it('Q32 K1 正月巳日无「百事」；K2 四月未日「不载」不作忌', () => {
    expect(D720['1']['乙巳'].dong.ji).not.toContain('百事');
    expect(D720['4']['乙未'].dong.ji).not.toContain('婚姻');
  });
  it('Q30 鳌头衍字删去（二月己丑忌栏没有祭祀），别的格不动', () => {
    expect(D720['2']['己丑'].aotou.ji).not.toContain('祭祀');
    expect(D720['2']['己丑'].aotou.ji).toContain('冠笄');
  });
  it('Q31 诹吉宜事校正（正月辛未纳畜、四月丁亥祭祀）', () => {
    expect(D720['1']['辛未'].zhuji.yi).toContain('纳畜');
    expect(D720['1']['辛未'].zhuji.yi).not.toContain('纳财');
    expect(D720['4']['丁亥'].zhuji.yi).toEqual(['祭祀', '破屋坏垣']);
  });
  it('Q58 臞仙六月壬子四废；历学会通出行宜忌并列的格记未提', () => {
    expect(D720['6']['壬子'].quxian).toBe('四废');
    expect(D720['1']['甲午'].lixue.yi).not.toContain('出行');
    expect(D720['1']['甲午'].lixue.ji).not.toContain('出行');
    expect(D720['3']['甲午'].lixue.yi.concat(D720['3']['甲午'].lixue.ji).length).toBeGreaterThan(0); // 反例：别的格照旧
  });
});

describe('R-YXJ-1V0-002 协纪一票（Q02、Q29）', () => {
  it('Q02 卷三十五表列之日《协纪》一票说宜；不列的照月表', () => {
    const f = find((x) => D720[x.monthNo][x.ganzhi].xieji.j35?.includes('逐月造门吉日') && !D720[x.monthNo][x.ganzhi].xieji.ji.some((t: string) => t.includes('门')) && !D720[x.monthNo][x.ganzhi].xieji.buyi);
    expect(book(f, 'anmen', 'xieji').verdict).toBe('宜');
    const g = find((x) => !D720[x.monthNo][x.ganzhi].xieji.j35 && !D720[x.monthNo][x.ganzhi].xieji.yi.some((t: string) => t.includes('门')));
    expect(book(g, 'anmen', 'xieji').verdict).not.toBe('宜');
  });
  it('Q02 斩草排除月破日', () => {
    for (const m of Object.keys(D720)) for (const gz of Object.keys(D720[m])) if (D720[m][gz].xieji.j35?.includes('斩草吉日')) expect('子丑寅卯辰巳午未申酉戌亥'[(+m + 1 + 6) % 12]).not.toBe(gz[1]);
  });
  it('Q29 《协纪》造修仓库不认「开仓库」，钓鱼不认「畋猎」', () => {
    const f = find((x) => { const c = D720[x.monthNo][x.ganzhi].xieji; return c.yi.includes('开仓库') && !c.yi.some((t: string) => /修仓|作仓|造仓/.test(t)) && !c.ji.some((t: string) => /仓/.test(t)) && !c.buyi; });
    expect(book(f, 'cangku', 'xieji').verdict).toBe('未提');
    const g = find((x) => { const c = D720[x.monthNo][x.ganzhi].xieji; return c.yi.includes('修仓库') && !c.ji.some((t: string) => /仓/.test(t)) && !c.buyi; });
    expect(book(g, 'cangku', 'xieji').verdict).toBe('宜');
  });
});

describe('R-YXJ-1V0-003 综合评级另降一等（Q14、Q22、Q39、Q40、Q43）', () => {
  const has = (ev: EventId, f: DayFacts, s: string) => d28Down(ev, f).some((w) => w.includes(s) && w.endsWith('，降一等'));
  it('Q14 冲岁日：九件大事降一等，别的事不降', () => {
    const f = find((x) => '子丑寅卯辰巳午未申酉戌亥'[('子丑寅卯辰巳午未申酉戌亥'.indexOf(x.yearZhi) + 6) % 12] === x.zhi);
    expect(has('banjia', f, '冲岁日')).toBe(true);
    expect(has('titou', f, '冲岁日')).toBe(false);
    expect(has('banjia', find((x) => x.zhi === x.yearZhi), '冲岁日')).toBe(false);
  });
  it('Q22 赤口：宴客降一等，签约只提醒', () => {
    const f = find((x) => Math.abs(x.lunarMonth) === 1 && x.lunarDay === 3);
    expect(has('yanke', f, '赤口')).toBe(true);
    expect(d28Notes('qiyue', f).some((w) => w.includes('赤口'))).toBe(true);
    expect(has('qiyue', f, '赤口')).toBe(false);
    expect(has('yanke', find((x) => Math.abs(x.lunarMonth) === 1 && x.lunarDay === 4), '赤口')).toBe(false);
  });
  it('Q39 出行逢天贼降一等，搬家不在这一层', () => {
    const f = find((x) => x.monthZhi === '寅' && x.zhi === '辰');
    expect(has('chuxing', f, '天贼')).toBe(true);
    expect(has('banjia', f, '天贼')).toBe(false);
  });
  it('Q40 安葬逢房虚昴星降一等', () => {
    expect(has('anzang', find((x) => x.xiu === '虚'), '虚宿')).toBe(true);
    expect(d28Down('anzang', find((x) => x.xiu === '心')).length === 0 || !has('anzang', find((x) => x.xiu === '心'), '宿值日')).toBe(true);
  });
  it('Q43 结拜咸池降一等', () => {
    expect(has('jiebai', find((x) => x.monthNo === 1 && x.zhi === '卯'), '咸池')).toBe(true);
    expect(has('jiebai', find((x) => x.monthNo === 1 && x.zhi === '子'), '咸池')).toBe(false);
  });
});

describe('R-YXJ-1V0-004 《玉匣记》专项改表与补判（Q21、Q27、Q28、Q33、Q35、Q36、Q42、Q52、Q56、Q58 第 5 条、Q67）', () => {
  it('Q21 杨公忌六月只留初三', () => {
    expect(jiOf('banjia', find((x) => Math.abs(x.lunarMonth) === 6 && x.lunarDay === 2))).not.toContain('杨公忌');
    expect(jiOf('banjia', find((x) => Math.abs(x.lunarMonth) === 6 && x.lunarDay === 3))).toContain('杨公忌');
  });
  it('Q27 除白蚁：满日、暗金伏断日算所用', () => {
    const f = find((x) => x.jianchu === '满');
    expect(judge('chuchong', f.date, undefined, f).reasons.join('')).toContain('天狗日');
    const a = find((x) => isAnjinFuduan(x));
    expect(judge('chuchong', a.date, undefined, a).reasons.join('')).toContain('暗金伏断');
    expect(isAnjinFuduan(find((x) => !'虚斗室女箕房角张鬼觜胃壁'.includes(x.xiu)))).toBe(false);
  });
  it('Q28 祈福、求子补甲子', () => {
    const f = find((x) => x.ganzhi === '甲子');
    expect(judge('qiusi', f.date, undefined, f).ji.some((w) => w.includes('不在'))).toBe(false);
    const g = find((x) => x.ganzhi === '丙寅');
    expect(judge('qiusi', g.date, undefined, g).ji.some((w) => w.includes('不在'))).toBe(true);
  });
  it('Q33 三伏日造曲所宜', () => {
    expect(inSanfu('2026-07-25')).toBe(true);
    expect(inSanfu('2026-06-01')).toBe(false);
    const f = find((x) => inSanfu(x.date));
    expect(judge('zaojiu', f.date, undefined, f).reasons.join('')).toContain('三伏');
  });
  it('Q35 吉日表照刻本（盖屋加乙未、去乙亥；造船小月初十水痕）', () => {
    const a = find((x) => x.ganzhi === '乙亥');
    expect(jiOf('gaiwu', a)).toContain('不在《');
    const b = find((x) => x.ganzhi === '乙未');
    expect(jiOf('gaiwu', b)).not.toContain('不在《');
    expect(jiOf('zaochuan', find((x) => x.lunarMonthDays === 29 && x.lunarDay === 10))).toContain('水痕');
    expect(jiOf('zaochuan', find((x) => x.lunarMonthDays === 30 && x.lunarDay === 10))).not.toContain('水痕');
  });
  it('Q36 天聋日丙子算、甲子不算', () => {
    expect(jiOf('zuoce', find((x) => x.ganzhi === '丙子'))).not.toContain('不在《');
    expect(jiOf('zuoce', find((x) => x.ganzhi === '甲子'))).toContain('不在《');
  });
  it('Q42 宴客上朔日忌（乙年己巳）', () => {
    expect(jiOf('yanke', find((x) => x.yearGan === '乙' && x.ganzhi === '己巳'))).toContain('上朔');
    expect(jiOf('yanke', find((x) => x.yearGan === '丙' && x.ganzhi === '己巳'))).not.toContain('上朔');
  });
  it('Q52 修造补火星天贼地贼四离四绝；竖柱补天贼地贼', () => {
    const f = find((x) => x.monthNo === 1 && x.zhi === '子'); // 正月地贼子
    expect(jiOf('xiuzao', f)).toContain('地贼');
    expect(jiOf('shuzhu', f)).toContain('地贼');
    expect(jiOf('xiuzao', find((x) => x.monthNo === 1 && x.zhi === '丑'))).not.toContain('贼');
  });
  it('Q56 收养逢益后续世天喜所宜', () => {
    const f = find((x) => x.monthNo === 1 && x.zhi === '子');
    expect(judge('yangzi', f.date, undefined, f).reasons.join('')).toContain('益后');
  });
  it('Q58 第 5 条 荒芜日：架马等忌，别的事不加', () => {
    const f = find((x) => x.monthNo === 1 && x.zhi === '巳');
    expect(jiOf('jiama', f)).toContain('荒芜');
    expect(jiOf('jiama', find((x) => x.monthNo === 1 && x.zhi === '午'))).not.toContain('荒芜');
  });
  it('Q67 求医原文引语不再有「宜天医」', () => expect(JSON.stringify(judge('qiuyi', '2026-12-01'))).not.toContain('宜天医'));
});

describe('R-YXJ-1V0-005 造葬坐山（Q05–Q08、Q34；Q09、Q11、Q12、Q19、Q70 只提醒）', () => {
  const xz = (ev: EventId, f: DayFacts, shan: string, ui?: EventId) => xiangzhuOf(f.date, ev, f, ev === 'anzang' ? { fen: shan } : { shan }, undefined, ui);
  it('Q05 月克山家降一等；修方不论', () => {
    let hit: [DayFacts, string] | undefined;
    for (const f of DAYS.slice(0, 400)) for (const s of '壬子癸丑艮寅甲卯') if (!hit && xz('xiuzao', f, s).minor.some((w) => w.startsWith('月克山家'))) hit = [f, s];
    expect(hit).toBeTruthy();
    expect(xz('xiuzao', hit![0], hit![1], 'xiufang').minor.some((w) => w.startsWith('月克山家'))).toBe(false);
    expect(plainXz('月克山家（甲子月纳音克子山）')).not.toMatch(/纳音|山家（/);
  });
  it('Q07 竖造五黄到坐山降一等，安葬只提醒', () => {
    let hit: [DayFacts, string] | undefined;
    for (const s of '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥') if (!hit && xz('xiuzao', DAYS[100], s).minor.some((w) => w.includes('五黄'))) hit = [DAYS[100], s];
    expect(hit).toBeTruthy();
    const a = xz('anzang', hit![0], hit![1]);
    expect(a.minor.some((w) => w.includes('五黄'))).toBe(false);
    expect(a.notes.some((w) => w.includes('五黄'))).toBe(true);
  });
  it('Q08 日家三煞到坐山降一等（申子辰日三煞巳午未）', () => {
    const f = find((x) => x.zhi === '子');
    expect(xz('xiuzao', f, '午').minor.some((w) => w.startsWith('日家三煞'))).toBe(true);
    expect(xz('xiuzao', f, '子').minor.some((w) => w.startsWith('日家三煞'))).toBe(false);
  });
  it('Q34 坐山八煞日柱降一等（离宫己亥）', () => {
    const f = find((x) => x.ganzhi === '己亥');
    expect(xz('xiuzao', f, '午').minor.some((w) => w.startsWith('坐山忌日'))).toBe(true);
    expect(xz('xiuzao', find((x) => x.ganzhi === '庚子' && x.lunarDay > 7 && x.lunarDay < 28), '午').minor.some((w) => w.startsWith('坐山忌日'))).toBe(false);
  });
  it('Q06、Q34 时辰：新安葬时克、坐山八煞时判凶，附葬不论', () => {
    const f = find((x) => [...Array(12).keys()].some((i) => zaoZangHour('anzang', { fen: '午' }, x, i)));
    const hits = [...Array(12).keys()].filter((i) => zaoZangHour('anzang', { fen: '午' }, f, i));
    expect(hits.length).toBeGreaterThan(0);
    expect([...Array(12).keys()].filter((i) => zaoZangHour('anzang', { fen: '午' }, f, i, 'fuzang')).length).toBe(0);
    expect(zaoZangHour('banjia', { shan: '午' }, f, hits[0])).toBeNull();
  });
  it('Q09 等只提醒，不进降等', () => {
    const f = find((x) => x.yearGan === '甲' && true);
    const r = xz('xiuzao', f, '辰'); // 甲年戊己杀在辰巳
    expect(r.notes.some((w) => w.includes('戊己杀'))).toBe(true);
    expect(r.minor.some((w) => w.includes('戊己杀'))).toBe(false);
  });
});

describe('R-YXJ-1V0-006 《剋择讲义》几处（Q87、Q92、Q105、Q110）', () => {
  it('Q92 造船戊时（雷兵）判凶，别的事不判', () => {
    const f = find((x) => x.gan === '甲'); // 甲日戊辰时
    expect(b050Hour('zaochuan', f.gan, f.zhi, 4)).toContain('雷兵');
    expect(b050Hour('zaochuan', f.gan, f.zhi, 3)).toBeNull();
    expect(b050Hour('xiuzao', f.gan, f.zhi, 4)).toBeNull();
  });
  it('Q87 忌例表里的杨公忌按农历月取（立春后的腊月十九仍算，腊月二十不算）', () => {
    const txt = (ev: EventId, f: DayFacts) => { const r = b050Of(ev, f); return [...r.veto, ...r.down, ...r.notes].join(''); };
    const f = find((x) => x.lunarMonth === 12 && x.lunarDay === 19 && x.monthNo === 1);
    const ev = EVENT_LIST.map((e) => e.id).find((id) => txt(id, f).includes('杨公忌'));
    expect(ev).toBeTruthy();
    const g = find((x) => x.lunarMonth === 12 && x.lunarDay === 20 && x.monthNo === 1);
    expect(txt(ev!, g)).not.toContain('杨公忌');
  });
  it('Q105 纳婿周堂值夫只提醒', () => {
    for (const f of DAYS.slice(0, 120)) {
      const r = b050Of('yangzi', f);
      expect([...r.veto, ...r.down].some((w) => w.includes('纳婿周堂'))).toBe(false);
    }
  });
  it('Q110 畜栏刀砧冬三月照「申、酉」', () => {
    const f = find((x) => x.monthNo === 10 && x.zhi === '申');
    const g = find((x) => x.monthNo === 10 && x.zhi === '午');
    const s = (d: DayFacts) => { const r = b050Of('majiu', d); return [...r.veto, ...r.down, ...r.notes].join(''); };
    expect(s(f)).toContain('刀砧');
    expect(s(g)).not.toContain('刀砧');
  });
});

describe('R-YXJ-1V0-007 鳌头剃头望日（Q49）', () => {
  it('天文望日那天忌；农历十五照旧忌', () => {
    const f = find((x) => phaseOn(x.date) === 2 && x.lunarDay !== 15);
    expect(aoTitou(f, []).ji.join('')).toContain('望日');
    const g = find((x) => phaseOn(x.date) !== 2 && x.lunarDay === 15);
    expect(aoTitou(g, []).ji).toContain('十五');
    const h = find((x) => phaseOn(x.date) !== 2 && x.lunarDay === 14);
    expect(aoTitou(h, []).ji.join('')).not.toContain('望');
  });
});

describe('R-YXJ-1V0-008 只提醒（Q22、Q44–Q47）', () => {
  it('提醒不改专项等级、白话不带内部字眼', () => {
    const f = find((x) => x.jianchu === '成');
    expect(d28Notes('chaiwu', f).join('')).toContain('成日');
    expect(d28Notes('chaiwu', find((x) => x.jianchu === '开'))).not.toContain('成日');
    for (const f2 of DAYS.slice(0, 200)) for (const id of ['yanke', 'susong', 'namao', 'chaiwu', 'jiebai'] as EventId[]) for (const w of d28Notes(id, f2)) expect(w).not.toMatch(/Q\d|AI|推定|校|1\.32|D-00/);
  });
});

// ---------------------------------------------------------------- 1.32.0 补落（D-0028「未做」各题，R-YXJ-1V0-009～014）：只提醒、只说明，等级不变
describe('R-YXJ-1V0-009、010 只提醒（d28Tips、xiangjiNote、d28Hun）', () => {
  const tips = (ev: EventId, f: DayFacts) => d28Tips(ev, f).join('；');
  it('Q03《象吉通书》篇注：开业建日提醒，专项已判同一忌的不重复', () => {
    const f = find((x) => x.jianchu === '建');
    expect(xiangjiNote('kaiye', f, []).join('')).toContain('这天是建日：《象吉通书》');
    expect(xiangjiNote('kaiye', f, ['建日：开市所忌'])).toEqual([]);
    expect(xiangjiNote('kaiye', find((x) => x.jianchu === '成'), [])).toEqual([]);
  });
  it('Q04 日干休囚只对造葬事提醒', () => {
    const f = find((x) => /日囚于/.test(wangXiang(x)));
    expect(tips('xiuzao', f)).toContain('日干休囚');
    expect(tips('chuxing', f)).not.toContain('日干休囚');
    expect(tips('xiuzao', find((x) => /日旺于/.test(wangXiang(x))))).not.toContain('日干休囚');
  });
  it('Q14 傍四废（不含正四废）、致死', () => {
    const f = find((x) => x.monthNo <= 3 && x.gan === '庚' && x.ganzhi !== '庚申');
    expect(tips('anzang', f)).toContain('傍四废');
    expect(tips('anzang', find((x) => x.monthNo <= 3 && x.ganzhi === '庚申'))).not.toContain('傍四废');
    expect(tips('kaiye', find((x) => x.monthZhi === '寅' && x.zhi === '酉'))).toContain('致死日');
    expect(tips('kaiye', find((x) => x.monthZhi === '寅' && x.zhi === '午'))).not.toContain('致死日');
  });
  it('Q15 暗金伏断、Q51 狐狸煞、Q53 食后七日', () => {
    expect(tips('shangliang', find(isAnjinFuduan))).toContain('暗金伏断');
    expect(tips('shangliang', find((x) => !isAnjinFuduan(x)))).not.toContain('暗金伏断');
    expect(tips('qinshe', find((x) => x.lunarMonthDays === 30 && x.jianchu === '定'))).toContain('狐狸煞');
    expect(tips('qinshe', find((x) => x.lunarMonthDays === 30 && x.jianchu === '危'))).not.toContain('狐狸煞');
    expect(DAYS.filter((x) => tips('anzang', x).includes('食后七天') || tips('anzang', x).includes('月食后七天')).length).toBeGreaterThan(0);
  });
  it('Q25 建醮不宜日、Q37 长短星忌开店、Q60 三九月己日、Q62 复日两干、Q63 日游神', () => {
    expect(tips('shezhai', find((x) => x.ganzhi === '丙子'))).toContain('不宜建醮');
    expect(tips('shezhai', find((x) => x.ganzhi === '甲子'))).not.toContain('不宜建醮');
    expect(tips('anzang', find((x) => x.monthNo === 3 && x.gan === '己'))).toContain('把三月、九月的己日算作重丧日，忌办丧事；《永吉通书》算的是戊日');
    expect(tips('anzang', find((x) => x.monthNo === 1 && x.gan === '庚'))).toContain('复日');
    expect(tips('anzang', find((x) => x.monthNo === 1 && x.gan === '甲'))).not.toContain('复日');
    expect(tips('banjia', find((x) => x.ganzhi === '癸巳'))).toContain('日游神');
    expect(tips('banjia', find((x) => x.ganzhi === '壬辰'))).not.toContain('日游神');
  });
  it('Q68 求医、Q69 俗忌、Q71 土痕：等级不变，只多一句', () => {
    const f = find((x) => x.ganzhi === '甲午');
    expect(tips('qiuyi', f)).toContain('《千金要方》');
    expect(tips('jiechu', find((x) => x.lunarMonthDays === 30 && x.lunarDay === 3))).toContain('债不');
    expect(tips('jiechu', find((x) => x.lunarMonthDays === 30 && x.lunarDay === 4))).not.toContain('债不');
    expect(tips('dongtu', find((x) => x.lunarMonthDays === 29 && x.lunarDay === 22))).toContain('土痕');
    expect(tips('dongtu', find((x) => x.lunarMonthDays === 29 && x.lunarDay === 23))).not.toContain('土痕');
  });
  it('Q74 社日、红沙、天空亡；Q76 八天、猖鬼；Q78 天狗', () => {
    expect(sheRi(2025)).toEqual(['2025-03-20', '2025-09-26']);
    expect(dayFacts(sheRi(2026)[0]).gan).toBe('戊');
    expect(dayFacts(sheRi(2026)[1]).gan).toBe('戊');
    expect(hongsha('chuxing', find((x) => x.monthNo === 1 && x.zhi === '酉'))).toBeTruthy();
    expect(hongsha('chuxing', find((x) => x.monthNo === 1 && x.zhi === '巳'))).toBeFalsy();
    expect(tips('banjia', find((x) => x.ganzhi === '丁未'))).toContain('猖鬼日');
    expect(tips('qifu', find((x) => x.monthNo === 1 && x.zhi === '辰'))).toContain('天狗日');
    expect(tips('qifu', find((x) => x.monthNo === 1 && x.zhi === '巳'))).not.toContain('天狗日');
  });
  it('Q59 不将日、Q24 月厌妨翁、自刑只提醒（婚嫁）', () => {
    const f = find((x) => x.monthNo === 1 && x.ganzhi === '丙寅');
    expect(d28Hun(f, { bride: '午' }).join('')).toContain('不将日');
    expect(d28Hun(find((x) => x.monthNo === 1 && x.ganzhi === '甲子'), { bride: '午' }).join('')).not.toContain('不将日');
    expect(d28Hun(find((x) => x.zhi === '午'), { bride: '午' }).join('')).toContain('自刑');
    const g = find((x) => '戌酉申未午巳辰卯寅丑子亥'[x.monthNo - 1] === x.zhi);
    const j = judge('jiaqu', g.date, { bride: '子' }, g);
    expect([...j.cautions, ...j.ji].join('')).toContain('妨翁');
  });
  it('提醒文字不出现内部用语', () => {
    for (const f of DAYS.filter((_, i) => i % 7 === 0)) for (const ev of EVENT_LIST.map((e) => e.id as EventId)) for (const w of [...d28Tips(ev, f), ...d28Say(ev, f), ...xiangjiNote(ev, f, [])]) expect(w).not.toMatch(/Q\d|B\d{3}|AI|推定|校记|底本|1\.32|D-00|yuxiaji/);
  });
});

describe('R-YXJ-1V0-011 坐山只提醒（xiangzhu）、R-YXJ-1V0-012 说明', () => {
  it('Q74 炙退：午年酉山', () => {
    const f = find((x) => x.yearZhi === '午');
    const r = xiangzhuOf(f.date, 'xiuzao', f, { shan: '酉' });
    expect(r.notes.join('')).toContain('炙退');
    expect(xiangzhuOf(f.date, 'xiuzao', f, { shan: '卯' }).notes.join('')).not.toContain('炙退');
  });
  it('Q65 庚年生人寅午日两说；Q81 月三煞反方', () => {
    const f = find((x) => x.zhi === '寅' && x.monthZhi !== '申');
    expect(xiangzhuOf(f.date, 'chuxing', f, { gz: '庚午' }).notes.join('')).toContain('两说：庚年生的人的贵人');
    expect(xiangzhuOf(f.date, 'chuxing', f, { gz: '甲午' }).notes.join('')).not.toContain('庚年生的人的贵人');
  });
  it('Q72 大殓吉时三书并列；Q79 安床建平收', () => {
    const f = find((x) => x.ganzhi === '乙丑');
    expect(d28Say('rulian', f).join('')).toContain('《中华择吉》卯、辰时；官修《协纪辨方书》日出');
    expect(d28Say('rulian', find((x) => x.ganzhi === '丙寅')).join('')).toContain('《中华择吉》《协纪辨方书》都说子、亥时'); // 先后写法不同不算两说
    expect(d28Say('anchuang', find((x) => x.jianchu === '平')).join('')).toContain('只忌破日');
    expect(d28Say('anchuang', find((x) => x.jianchu === '成')).join('')).not.toContain('只忌破日');
  });
});

describe('R-YXJ-1V0-013 数据更正（Q57、Q58 第 3 条）', () => {
  it('Q57 协纪月表 26 格推算校正名：八月乙未月德→月德合；印本名照存', () => {
    expect(D720['8']['乙未'].xieji.jishen).toContain('月德');
    expect(D720['8']['乙未'].xieji.jiao.jishen).toContain('月德合');
    expect(Object.values(D720).flatMap((r: any) => Object.values(r).filter((c: any) => c.xieji.jiao)).length).toBe(26);
    const f = find((x) => x.monthNo === 8 && x.ganzhi === '乙未');
    expect(book(f, 'banjia', 'xieji').jishen).toContain('月德合');
  });
  it('C-21 十二月乙巳破土、安葬、启攒不算宜', () => {
    expect(D720['12']['乙巳'].xieji.yi).not.toContain('安葬');
    expect(D720['12']['乙巳'].xieji.yi).toContain('嫁娶');
  });
  it('Q58 第 3 条：鳌头正月癸丑「嫁取」归一为嫁娶', () => {
    expect(D720['1']['癸丑'].aotou.ji).toContain('嫁娶');
  });
});
