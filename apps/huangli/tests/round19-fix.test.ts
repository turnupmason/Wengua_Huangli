/**
 * 第十二轮独立回归 j1、j2 与创始人追加裁决（2026-12-13，规则集仍是 1.29.0）：
 * A1 入宅周堂只提醒；A2 修坟天牛守冢不同说降一等；A3 入地空亡对其他丧事只提醒；A4 搬家四维山兼向三煞提醒；
 * 说法：成服月破同说书名、平收说明不是歌诀、免费丧事预告说清排后原因、祭祀天狗游祸写明同说、坐向专忌上家用版日课单、
 * 分享不重复不改冒号、当天回避不带校勘话且只给出日课、金山冬至切段、债木一句、八部古书、周堂理由句、三娘煞进分享。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { answerFree, answerMember, basisOf, eventMonth, teaserOf } from '../server/almanac';
import { b050Of, b050Why, huibiOf } from '../server/b050';
import { xiangzhuOf } from '../server/xiangzhu';
import { SHAN_24, shanAnswer, unmark } from '../server/shan';
import { dayFacts } from '../server/yuxiaji';
import { COUPLE_EVENTS, FOR_WHO, pickArgs } from '../src/services/pickArgs';
import { shareFam, type Jia } from '../src/services/jia';
import { YEAR_TAIL_RE, plainLine, plainXz, xzOwners } from '../src/domain/plain';
import { yearXzLine } from '../src/domain/pro';
import { RANK_RULE } from '../src/domain/rank';
import { heedItems, shareText, type DayShareOpts } from '../src/domain/share';
import type { AlmanacJudgedData, AlmanacLeafData, EventId } from '../src/domain/almanacShared';
import { directionYearPeriods, zangRunsSay, zangYearRuns } from '../src/ui/PickView';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const b5 = (ev: EventId, d: string) => b050Of(ev, dayFacts(d));
const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10));
/** 照 PickView 的拼法组一份分享选项（同 round14-pk5-k12k14k23 的 build）。 */
function build(ev: EventId, date: string, jia: Jia = {}, couple?: { bride: string; groom: string }): DayShareOpts & { judged: AlmanacJudgedData; eventLabel: string } {
  const a = pickArgs({ event: ev, jia, today: '2026-12-13', bride: couple?.bride ?? '', groom: couple?.groom ?? '', whoSel: null });
  const j = (eventMonth(date.slice(0, 7), ev, a.couple, a.zhu).days as AlmanacJudgedData[]).find((d) => d.date === date)!;
  return { date, eventLabel: ev, judged: j, hours: basisOf(date, ev, a.couple, a.zhu).hours, ev, shan: a.zhu?.shan, owners: xzOwners(a.zhu, !!jia.single || FOR_WHO.has(ev)), single: jia.single, grave: a.zang, couple: a.couple, jiaWord: COUPLE_EVENTS.has(ev) ? '新人' : jia.single ? '我' : shareFam(jia), fam: '家里人' };
}
const K13: Jia = { name: '张哥家', nanName: '张哥', nvName: '张嫂', birth: '1982-05-10', nvBirth: '1984-08-20', lead: '丈夫', shan: '子' } as Jia;

describe('A 规则（仍 1.29.0）', () => {
  it('A1 入宅周堂只提醒、不降等，留意里点名值哪一位（换资料：2027-01 每一天都不因周堂降等）', () => {
    const d = eventMonth('2026-12', 'banjia').days.find((x) => x.date === '2026-12-08')!;
    // 1.34.0（D-0031）时这天三条说忌的提醒叠在一起降一等（次吉→平）；1.40.0（D-0035 F03 B）搬家不动土，只排序不降等，回到次吉
    expect(d.zonghe!.tier).toBe('次吉');
    expect(d.zonghe!.why.filter((w) => /降一等/.test(w))).toEqual([]);
    expect(d.cautions).toContain('《剋择讲义》：这天入宅周堂值「离」（凶位，《永吉通书》也这样排）；周堂是轮值俗例，只提醒（等级不变）');
    for (const x of days('2027-01-01', 31)) expect(has([...b5('banjia', x).down, ...b5('banjia', x).veto], '周堂'), x).toBe(false);
    // 安香周堂（出火）仍降一等
    expect(has(b5('chuhuo', '2026-12-12').down, '安香周堂')).toBe(true);
  });
  it('A2 修坟天牛守冢按不同说降一等（换资料：正、三、五、六、七、九月各取一天）', () => {
    for (const x of ['2027-02-20', '2027-04-20', '2027-06-20', '2027-07-20', '2027-08-20', '2027-10-20']) {
      expect(has(b5('gaizang', x).veto, '天牛守冢'), x).toBe(false);
      expect(has(b5('gaizang', x).down, '天牛守冢（俗忌修坟添葬）'), x).toBe(true);
    }
    expect(has(b5('gaizang', '2027-05-20').down, '天牛守冢')).toBe(false); // 四月不犯
  });
  it('A3 入地空亡、真三杀、寸土无光对安葬以外的丧事只提醒（甲子命庚午入地空亡；换资料：乙丑命）', () => {
    const k = days('2027-01-01', 90).find((x) => dayFacts(x).ganzhi === '庚午')!;
    for (const ev of ['rulian', 'chubin', 'pochou', 'libei', 'gaizang', 'chuling'] as EventId[]) {
      const x = xiangzhuOf(k, ev, dayFacts(k), { wang: '甲子' });
      expect(has(x.notes, '入地空亡'), ev).toBe(true);
      expect(has([...x.veto, ...x.minor], '入地空亡'), ev).toBe(false);
    }
    expect(has(xiangzhuOf(k, 'anzang', dayFacts(k), { wang: '甲子' }).minor, '入地空亡')).toBe(true);
    // 分享也带（同寸土无光、真三杀）
    const o = build('chubin', '2026-12-22', { name: '某某家', birth: '1960-05-05' } as Jia);
    const z = eventMonth('2026-12', 'chubin', undefined, { wang: '甲子' }).days.find((x) => x.date === '2026-12-22')!;
    // D-0029：只提醒的收进折叠，分享末尾说还有几条（链接里照带）
    // 第八轮 S6：「和你家的配合」那几条只提醒的（入地空亡）在详情配合栏里说，不算进「另有 N 条旧俗讲究」（和详情折叠同一个数）；也不进「要留意」（D-0029 第 3 点）
    expect(shareText({ ...o, judged: z as AlmanacJudgedData, grave: true })).not.toContain('入地空亡'); // 原断言：末尾「另有 N 条旧俗讲究」
    expect(heedItems(z as AlmanacJudgedData, [], { ev: 'chubin', grave: true }).map((x) => x.text).join('；')).toContain('入地空亡');
    // 换资料：乙丑命，它的入地空亡那天出殡也只提醒
    const all = days('2027-01-01', 120);
    const hit = all.find((x) => has(xiangzhuOf(x, 'anzang', dayFacts(x), { wang: '乙丑' }).minor, '入地空亡'));
    expect(hit).toBeTruthy();
    expect(has(xiangzhuOf(hit!, 'chubin', dayFacts(hit!), { wang: '乙丑' }).notes, '入地空亡')).toBe(true);
  });
  it('A4 搬家坐四维山兼向落三煞，同正山逢三煞一样只提醒（艮、乾；兼另一侧不提醒）', () => {
    const f = dayFacts('2026-12-20');
    const n = (z: { shan: string; jian?: string }, ev: EventId = 'banjia') => xiangzhuOf('2026-12-20', ev, f, z).notes;
    expect(n({ shan: '艮' })).toContain('不动工只提醒：房子坐向（艮山）今年逢兼向三煞（坐艮山若兼丑，丑一侧落在今年三煞亥子丑，要动工的请师傅定兼向）');
    expect(n({ shan: '艮', jian: '兼丑未' })).toContain('不动工只提醒：房子坐向（艮山）今年逢兼向三煞（兼丑未：丑一侧落在今年三煞亥子丑）');
    expect(has(n({ shan: '艮', jian: '兼寅申' }), '兼向三煞')).toBe(false);
    expect(has(n({ shan: '乾' }), '若兼亥')).toBe(true);
    expect(has(n({ shan: '巽' }), '兼向三煞')).toBe(false);
    expect(xiangzhuOf('2026-12-20', 'banjia', f, { shan: '艮' }).veto).toEqual([]);
    // 页面白话：只搬进去、不动工就不受影响
    expect(plainXz(n({ shan: '艮' })[0])).toMatch(/^只搬进去、不动工就不受影响.*今年犯兼向三煞（坐艮山若兼丑/);
  });
});

describe('B 说法与显示（不改等级）', () => {
  it('5 成服月破同说写《鳌头》《协纪》《选择》，不写《玉匣记》', () => {
    const v = b5('chengfu', '2027-01-03').veto.find((x) => x.startsWith('月破'))!;
    expect(v).toBe('月破（俗忌勿用，《鳌头通书》《协纪辨方书》《选择》也这么说）'); // 第二十轮 M1：不说「本书」
  });
  it('6 入殓、出殡平收说明不说成「歌诀说」', () => {
    const r = eventMonth('2026-12', 'rulian').days.find((x) => x.date === '2026-12-19')!.cautions.find((c) => c.startsWith('平日：'))!;
    expect(plainLine(r)).toBe('这天是「平」日：入殓不忌平日、收日只是《永吉通书》一说（《剋择讲义》也不列）；几部书合看时《臞仙》说忌，所以等级未必比出殡好');
    const c = eventMonth('2026-12', 'chubin').days.find((x) => x.date === '2026-12-25')!.cautions.find((x) => x.startsWith('收日：'))!;
    expect(plainLine(c)).not.toContain('歌诀');
    expect(plainLine('平日：宜平治道涂')).toContain('歌诀说'); // 真歌诀照旧
  });
  it('7 免费丧事预告：最近能用前更早的日子说清为什么排后（换资料：出殡 2027-01）', () => {
    // 1.34.0（D-0031）：2026-12-18 叠了说忌的旧书讲究掉出可用，2026-12 没有排后的日子了；换 2027-01（1/11 寅日排在 1/17 后）
    // D-0037 Q4 C（x20-B2）：1/11 寅日是上吉，后面不逢俗忌的只有「平」（1/17）——俗忌只同级排后，1/11 照排第一
    const t = teaserOf('2027-01', 'anzang', undefined, '2026-12-13');
    expect(t.best!.date).toBe('2027-01-11');
    expect(t.best!.before).toBeUndefined();
    const c = teaserOf('2027-01', 'chubin');
    if (c.best?.before?.length) expect(c.best.before.every((b) => b.date < c.best!.date && b.why.length > 0)).toBe(true);
    expect(pickSource).toContain('teaserData.best.before?.length');
  });
  it('8 祭祀天狗、游祸写明《鳌头通书》同说', () => {
    expect(b5('jisi', '2027-01-05').veto).toEqual(['游祸（俗忌不用，《鳌头通书》也这么说）']);
    const tg = days('2027-01-01', 60).find((x) => has(b5('jisi', x).veto, '天狗'))!;
    expect(has(b5('jisi', tg).veto, '天狗（俗忌不用，《鳌头通书》也这么说）')).toBe(true);
  });
  it('9 坐向专忌印在家用版日课单（专业版客户单不印），候选卡、核对单照印', () => {
    const pv = src('src/ui/ProView.tsx');
    // 第八轮 F11（D-0035 A）：家用版照印，原词改一句白话、同一天几条合成一句（zxPlain）
    expect(pv).toContain("const lore = home ? zxPlain(loreOf(it), placeOf(it), true) : '';");
  });
  it('10 分享：安葬三丧不连出两行；「《剋择讲义》：」冒号不改逗号', () => {
    const t = shareText(build('anzang', '2026-12-17'));
    expect(t.split('三丧日').length - 1).toBe(1);
    const c = shareText(build('chuling', '2026-12-22'));
    // D-0029：天贼日可制、只提醒，不进分享文字；冒号规则见 round6-fx
    expect(c).not.toContain('天贼日');
    expect(c).not.toMatch(/另有 \d+ 条/); // 第九轮回归（x20-T1）：丧事分享不再接「另有 N 条旧俗讲究」（原断言要有）
    expect(c).not.toContain('《剋择讲义》，');
  });
  it('11 当天回避不带校勘话；全部丧葬 b050 输出没有圈点、校勘字眼', () => {
    for (const d of days('2026-12-01', 60)) for (const x of huibiOf('anzang', dayFacts(d))) expect(x).not.toMatch(/原书|印作|存疑|当作|校/);
    const BAD = /[●○◐]|存疑|印作|原书|读法|疑为|当作/;
    for (const ev of ['anzang', 'libei', 'pochou', 'gaizang', 'shoumu', 'shengji', 'chuling', 'xietu', 'chengfu', 'shigu', 'anling', 'rulian', 'chubin', 'jisi', 'banjia', 'chuhuo', 'anmen', 'kaiye', 'shangliang', 'dongtu', 'majiu', 'niulan'] as EventId[])
      for (const d of days('2026-01-01', 400)) {
        const b = b050Of(ev, dayFacts(d));
        for (const s of [...b050Why(b), ...b.notes, ...b.tips]) expect(s, `${ev} ${d}`).not.toMatch(BAD);
      }
    expect(src('src/ui/ProView.tsx')).toContain(".replace(/，原书后两数印作[^）]*/, '')");
  });
  it('12 家庭版接口不发当天回避（huibi），出日课（pro: true）才发', () => {
    type R = { body: { days: { huibi?: string[] }[] } };
    expect((answerMember({ kind: 'event', month: '2026-12', event: 'anzang' }) as R).body.days.some((x) => x.huibi)).toBe(false);
    expect((answerMember({ kind: 'event', month: '2026-12', event: 'anzang', pro: true }) as R).body.days.some((x) => x.huibi)).toBe(true);
    expect(JSON.stringify(answerMember({ kind: 'basis', date: '2026-12-17', event: 'anzang' }).body)).not.toContain('huibi');
    expect(JSON.stringify(answerMember({ kind: 'year', month: '2026-12', event: 'chubin' }).body)).not.toContain('huibi');
    const pv = src('src/ui/ProView.tsx');
    for (const x of ['fetchEvent(m, event!, couple ?? undefined, zhu, true)', 'zhuOfItem(it), true)', 'fetchBasis(date, event, couple ?? undefined, zhu, true)', 'fetchBasis(date, event, couple, zhu, true)']) expect(pv).toContain(x);
  });
  it('13 金山冬至后不算年克：坟坐酉 2026-12 分段写日期；日课卡不说「这一年」；我家坐乾提醒不说整年（换资料：坐丁、亥）', () => {
    for (const s of ['酉', '丁', '乾']) {
      const m = eventMonth('2026-12', 'anzang', undefined, { fen: s });
      expect(zangRunsSay(zangYearRuns(m.days)), s).toBe('（丙午年，12月1日到12月21日）犯年克山家（新安葬不选，最多只算凶）');
    }
    // 坐亥：三煞整年、年克到冬至前，两段分开写
    expect(zangRunsSay(zangYearRuns(eventMonth('2026-12', 'anzang', undefined, { fen: '亥' }).days))).toBe('（丙午年，12月1日到12月21日）犯三煞（不选，最多只算凶）、年克山家（新安葬不选，最多只算凶）；（丙午年，12月22日起）犯三煞（不选，最多只算凶）');
    // 坐子（岁破、三煞整年）照旧不分段
    expect(zangRunsSay(zangYearRuns(eventMonth('2026-12', 'anzang', undefined, { fen: '子' }).days))).toMatch(/^丙午年犯/);
    expect(yearXzLine(['房子坐向（乾山）今年逢年克山家（丙午年）'], '房子')).toBe('房子的朝向这一段逢年运克（坐乾山的年克按冬至前后分开算，不是整年），这段时间动工都受影响，不是这天本身不好');
    expect(yearXzLine(['房子坐向（子山）今年逢岁破（日支冲太岁）'], '房子')).toContain('这一年动工都受影响');
    const n = eventMonth('2026-12', 'xiuzao', undefined, { shan: '乾' }).days.find((x) => x.date === '2026-12-18')!.zonghe!.xz!.notes.find((x) => x.startsWith('年克山家'))!;
    expect(plainXz(n)).toContain('不是整年');
    expect(plainXz(n)).not.toContain('整年都在');
    const pv = pickSource;
    expect(pv).toContain("(month.endsWith('-02') || month.endsWith('-12'))");
    expect(pv).toContain('从${boundary}当天起，不再按这一条降等');
    expect(pv).toContain('从${boundary}当天起降等，此前的日子不受影响');
    expect(pv).not.toContain('冬至为止');
  });
  it('14 安门债木一句照实情', () => {
    expect(plainLine('安门周堂值「债木」：《剋择讲义》《永吉通书》（债不星日）均忌安门；专项按《玉匣记》门光星，只作提醒')).toBe('安门的「周堂」这天落在凶位「债木」：《剋择讲义》《永吉通书》（债不星日）忌安门；安门周堂里只有「争讼」降等，「债木」照旧只提醒，等级不变');
  });
  it('15 页脚、客户单依据、说明把《剋择讲义》算进去（八部）', () => {
    expect(pickSource).toContain(`《剋择讲义》</a>, '（查每件事的大忌、俗忌），共八部古书综合来看` /* 第十一轮：书名改成能点进典籍的链接，句子拆开写；八部与《剋择讲义》照查 */); // 第九轮 X11（v13-T5）
    expect(src('src/ui/ProView.tsx')).toContain('《历学会通》《剋择讲义》八部古书综合');
    expect(RANK_RULE[0]).toMatch(/^综合八部古书来看/);
    expect(src('src/domain/pro.ts')).not.toMatch(/七部古书合看；|七部古书合看（/);
  });
  it('16 周堂理由句：他书也说的不写「只这一部书说」，不露圈点', () => {
    const w = b050Why(b5('chuhuo', '2026-12-12'));
    expect(w).toEqual(['《剋择讲义》：这天逢安香周堂值凶（《永吉通书》《鳌头通书》也说，周堂是轮值俗例，最多降一等），降一等']);
    const k = days('2026-12-01', 40).find((x) => has(b5('kaiye', x).down, '开市周堂'))!;
    expect(b050Why(b5('kaiye', k)).join()).toContain('（只这一部书说）');
    expect(b050Why(b5('kaiye', k)).join()).not.toContain('（凶）');
  });
  it('17 三娘煞进分享文字（嫁娶、订婚；安床不带）', () => {
    expect(shareText(build('jiaqu', '2027-01-20', {}, { bride: '子', groom: '辰' }))).toContain('闽南、台湾一带婚嫁讲究避「三娘煞」');
    expect(shareText(build('dinghun', '2027-01-25', K13))).toContain('三娘煞');
    expect(shareText(build('anchuang', '2027-01-20'))).not.toContain('三娘煞');
    // 免费（没有这件事的结论，只带通用宜忌）也带
    const leaf = answerFree('/api/almanac/day', new URLSearchParams({ d: '2027-01-20' })).body as AlmanacLeafData;
    expect(shareText({ date: '2027-01-20', eventLabel: '婚嫁', leaf, ev: 'jiaqu' } as DayShareOpts)).toContain('三娘煞');
    expect(shareText({ date: '2027-01-20', eventLabel: '安床', leaf, ev: 'anchuang' } as DayShareOpts)).not.toContain('三娘煞');
  });
});

describe('第十三轮回归 k 与创始人 2026-12-13 裁决', () => {
  it('1 金山冬至前逐日说明不说「整年都在」（坐乾修造 12-14、坟坐酉安葬 12-21、坟坐乾安葬 12-18、坟坐酉修坟 12-16；换资料：己酉年冬至后）', () => {
    const xz = (d: string, ev: EventId, z: object) => { const x = xiangzhuOf(d, ev, dayFacts(d), z); return [...x.veto, ...x.minor].find((w) => /今年逢年克/.test(w))!; };
    const a = plainXz(xz('2026-12-14', 'xiuzao', { shan: '乾' }));
    expect(a).toContain('这一条到冬至前一天为止（坐乾、亥、酉、丁冬至起换用新的山运），这段时间在这处房子动土、修造、上梁这类动工的事都降一等');
    expect(a).not.toContain('整年');
    for (const [d, ev, s] of [['2026-12-21', 'anzang', '酉'], ['2026-12-18', 'anzang', '乾']] as const) {
      const t = plainXz(xz(d, ev, { fen: s }), false, true);
      expect(t, `${ev} ${d} ${s}`).toContain('这一条到冬至前一天为止（坐乾、亥、酉、丁冬至起换用新的山运），这段时间新安葬逢年克山家不选，在这处坟地安葬的日子最多只算凶');
      expect(t).not.toContain('整年');
    }
    const g = plainXz(xz('2026-12-16', 'gaizang', { fen: '酉' }), false, true);
    expect(g).toContain('这段时间在这处坟地安葬、修坟的事都降一等');
    expect(g).not.toContain('整年');
    expect(plainXz(xz('2029-12-25', 'xiuzao', { shan: '乾' }))).toContain('这一条从冬至起到立春前一天');
    // 整年都克的照旧（坐子丁未年）
    expect(plainXz('房子坐向（子山）今年逢年克山家（丁未年）')).toContain('这一条整年都在');
    // 横幅、日课单照截这半句
    expect(plainXz(xz('2026-12-14', 'xiuzao', { shan: '乾' })).replace(YEAR_TAIL_RE, '')).not.toContain('这一条');
    // 选日子卡首句（逐日）
    const d = eventMonth('2026-12', 'xiuzao', undefined, { shan: '乾' }).days.find((x) => x.date === '2026-12-14')!;
    expect(JSON.stringify(d.zonghe)).toContain('到冬至前一天');
  });
  it('2 坐亥横幅按冬至分两段（源码）；坟坐亥不再「不是整年都在；整年都在」', () => {
    const pv = pickSource;
    expect(pv).toContain('（冬至前一天）为止');
    expect(pv).toContain('只影响上面标出的日期。其余各条全年适用');
  });
  it('3 时辰「其他书的说法」没有《选择》校记（见 zhishi-note.test.ts 逐时辰扫）', () => {
    expect(src('server/shichen.ts')).not.toContain('《选择》校记');
  });
  it('5 坐山资料不露圈点、缺字记号与录文说明（24 山全扫）', () => {
    for (const s of SHAN_24) {
      const a = shanAnswer(s, '', ['2026-12', '2027-01']);
      expect(JSON.stringify({ ...a.yongji, pages: '' }) + JSON.stringify({ ...a.kezhe, pages: '' }), s).not.toMatch(/[●◎○□◐]|字小|难辨|存疑|原印|照录/);
    }
    expect(shanAnswer('子', '', ['2026-12']).kezhe.longyun[0]).toMatch(/^子午\S+龙（[吉凶]）$/);
    expect(unmark('丑未●祸龙')).toBe('丑未祸龙（凶）');
    expect(unmark('○○ 年月（年制权忌）')).toBe('按年月（年制权忌）');
  });
  it('全站：《玉匣记》原文引文只留校读后的结论（纳猫、纳犬、伐木、盖屋、下秧、买禽）', () => {
    for (const ev of ['namao', 'naquan', 'famu', 'gaiwu', 'xiayang', 'maiqin'] as EventId[])
      expect(JSON.stringify(basisOf('2026-12-08', ev)), ev).not.toMatch(/原文(作|如此|另有|重出)|不成立|认作/);
  });
});

it('修造坐乾跨立春：全年规则交替时分段，不把两条叠在同一天', () => {
  const month = (m: string) => eventMonth(m, 'xiuzao', undefined, { shan: '乾' }).days;
  expect(directionYearPeriods(month('2030-02'))).toEqual([
    '2月1日至2月3日：年克山家。',
    '2月4日至2月28日：阴府太岁。',
  ]);
  expect(directionYearPeriods(month('2026-12'))).toEqual([]);
});
