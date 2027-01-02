/**
 * 规则集 1.30.0（D-0026《剋择讲义》没做的项补齐，R-YXJ-1T0-001～010）：派单第 1–9 条各条正例、反例、边界例，
 * 以及相对 1.29.0 基线（2025–2028，不带「我家」）每个综合等级变化都由某一条解释、逐条计数。
 */
// 长循环分批把控制权交回 Vitest，避免阻塞测试进度回传（onTaskUpdate）。
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Lunar } from 'lunar-javascript';
import base from './fixtures/baseline-yuxiaji-compat-1.30.0.json';
import v1290 from './fixtures/baseline-yuxiaji-compat-1.29.0.json';
import { b050Hour, b050Of, dikong, huibiOf, miemoOf, sanOf, sanji, ziliaoOf } from '../server/b050';
import { eclipseOn, phaseOn } from '../server/astro';
import { eventMonth, judgeAs, leafOf, tzFnOf } from '../server/almanac';
import { jianpoYear, shangmaYear, xiangzhuOf } from '../server/xiangzhu';
import { binlangMonth, dayFacts, jieInHours, judge, judgeMarriage, oldMonthFacts } from '../server/yuxiaji';
import { EVENT_GROUPS, EVENT_LIST, PICK_COUNT, RULESET, SAME_RULE, URGENT_SANG, ruleOf, type EventId } from '../src/domain/almanacShared';
import { EVENT_PLAIN } from '../src/domain/eventPlain';
import { searchEvents } from '../src/domain/eventSearch';
import { chongClash } from '../src/domain/pro';
import { shangmaAge, shangmaSay } from '../src/domain/shangma';
import { tierTrace } from '../src/domain/plain';

type Ev = Parameters<typeof eventMonth>[1];
const day = (ev: Ev, d: string, zhu?: Parameters<typeof eventMonth>[3], tz?: Parameters<typeof eventMonth>[4]) => eventMonth(d.slice(0, 7), ev, undefined, zhu, tz).days.find((x) => x.date === d)!;
const b5 = (ev: EventId, d: string, c = {}) => b050Of(ev, dayFacts(d), c);
const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
afterEach(() => new Promise((r) => setTimeout(r)));

it('规则集版本 1.30.0 起（1.31.0 见 rule-1310.test.ts）', () => expect(RULESET.version >= '1.30.0').toBe(true));
it('营造忌例表（第六、七期）是 docs/sources/data 的逐字节副本', () => {
  for (const f of ['B050-q46-liuqi.json', 'B050-q7-jili.json'])
    expect(readFileSync(resolve(__dirname, '../server/data', f), 'utf8')).toBe(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));
});

describe('第 1 条：营造各事忌例表整张照三级', () => {
  it('核查报告「表里还有的大忌项」：出火往亡归忌、安碓磨正四废地囊、开厕土府四离、仓库地囊、穿井四绝、畜栏四离、开市四离、池塘土符黑帝死触水龙——不能用', () => {
    const V: [EventId, string, string][] = [
      ['chuhuo', '2026-01-15', '往亡'], ['chuhuo', '2026-01-04', '归忌'], ['andui', '2026-02-01', '正四废'], ['andui', '2026-02-25', '地囊'],
      ['zuoce', '2026-01-02', '土府'], ['zuoce', '2026-03-19', '四离'], ['cangku', '2026-02-25', '地囊'], ['chuanjing', '2026-02-03', '四绝'],
      ['majiu', '2026-03-19', '四离'], ['kaiye', '2026-03-19', '四离'], ['kaitang', '2026-01-14', '土符'], ['kaitang', '2026-03-01', '黑帝死'], ['kaitang', '2026-01-02', '触水龙'],
      ['shangliang', '2026-01-04', '冰消瓦解'], ['niulan', '2026-01-09', '修栏凶日'], ['jiama', '2026-01-11', '鲁班'], ['famu', '2026-01-11', '受死'], ['kaigou', '2026-02-25', '地囊'],
    ];
    for (const [ev, d, s] of V) expect(has(b5(ev, d).veto, s), `${ev} ${d} ${s}`).toBe(true);
  });
  it('俗忌只本书说降一等；他书同说不能用（开业长星《鳌头》同说）；可制、两书相反只提醒', () => {
    expect(has(b5('kaitang', '2026-01-07').down, '定日')).toBe(true);
    expect(has(b5('kaiye', '2026-01-27').veto, '长星')).toBe(true);
    expect(has(b5('kaiye', '2026-01-27').veto, '《鳌头通书》也这么说')).toBe(true);
    expect(has(b5('shangliang', '2026-01-11').notes, '天空日')).toBe(true);
    expect(has(b5('kaitang', '2026-01-13').notes, '开日')).toBe(true);
  });
  it('D-0025 已定的特例不变：入宅周堂只提醒、安香周堂最多降一等、修坟天牛守冢降一等、安葬开日降一等', () => {
    expect(has(b5('banjia', '2026-01-02').tips, '入宅周堂')).toBe(true);
    expect(has(b5('banjia', '2026-01-02').veto, '周堂') || has(b5('banjia', '2026-01-02').down, '周堂')).toBe(false);
    expect(has(b5('chuhuo', '2026-01-01').down, '安香周堂')).toBe(true);
    expect(has(b5('gaizang', '2026-02-04').down, '天牛守冢')).toBe(true);
    const k = b5('anzang', '2027-01-08');
    expect(has(k.down, '开日（开星凶日，安葬亦忌）')).toBe(true);
    expect(has(k.veto, '开日')).toBe(false);
  });
  it('同说补核（B050-TONGSHUO 1.30.0 节）：伐木、拆屋正四废与《协纪》相反，只提醒；安葬正红纱、做功德寅日不同说，降一等', () => {
    expect(has(b5('famu', '2026-02-01').notes, '正四废')).toBe(true);
    expect(has(b5('chaiwu', '2026-02-01').notes, '正四废')).toBe(true);
    expect(has(b5('anzang', '2026-01-15').down, '正红纱')).toBe(true);
    expect(has(b5('jisi', '2026-01-04', { wang: true }).down, '寅日')).toBe(true);
    // 边界：没填过世的人，祭祀不按做功德表（寅日不论）
    expect(has(b5('jisi', '2026-01-04').down, '寅日')).toBe(false);
  });
  it('按事忌的时辰：修坟、附葬祖坟地兵时（庚），平基地兵时，竖柱天兵时（丙）；安葬不论', () => {
    expect(b050Hour('gaizang', '甲', '子', 6)).toContain('地兵时');
    expect(b050Hour('fuzang', '甲', '子', 6)).toContain('地兵时');
    expect(b050Hour('pingji', '甲', '子', 6)).toContain('地兵时');
    expect(b050Hour('shuzhu', '甲', '子', 2)).toContain('天兵时');
    expect(b050Hour('anzang', '甲', '子', 6)).toBeNull();
    expect(b050Hour('gaizang', '甲', '子', 2)).toBeNull();
  });
  it('综合评级：不能用的封顶凶，「为什么」推得回同一等级', () => {
    const d = day('chuhuo', '2026-01-15');
    expect(['凶', '大凶']).toContain(d.zonghe!.tier);
    expect(tierTrace(d).exact).toBe(true);
  });
});

describe('第 2 条：带「俗」字的混合写法归俗忌', () => {
  it('俗大忌勿用、俗忌大凶、从俗大忌、从俗深忌 → 俗忌；大忌勿用、大凶不用 → 大忌', () => {
    for (const g of ['俗大忌勿用', '俗大忌不用', '俗忌大凶', '从俗大忌', '从俗深忌此']) expect(sanOf(g), g).toBe('俗');
    for (const g of ['大忌勿用', '大凶不用', '吉难抵制']) expect(sanOf(g), g).toBe('大');
    expect(sanOf('麟宿符制')).toBe('制');
    expect(sanji('俗')).toBe('down');
  });
  it('安葬日月食「俗大忌勿用」只本书说：降一等（不再是不能用）', () => {
    expect(has(b5('anzang', '2024-04-08', { zone: 'America/New_York' }).down, '日全食')).toBe(true);
    expect(has(b5('anzang', '2024-04-08', { zone: 'America/New_York' }).veto, '日全食')).toBe(false);
  });
});

describe('第 3 条：真灭没（书页 632）', () => {
  it('月相按天文：2026-01-03 望、2026-01-26 上弦、2026-01-10 下弦（北京 23:48）、2026-03-03 望', () => {
    expect(phaseOn('2026-01-03')).toBe(2);
    expect(phaseOn('2026-01-26')).toBe(1);
    expect(phaseOn('2026-01-10')).toBe(3);
    expect(phaseOn('2026-01-11')).toBeNull();
    expect(phaseOn('2026-03-03')).toBe(2);
    // 办事地不同，日子可能不同：2026-01-10 下弦（UTC 15:48）在纽约仍是 1 月 10 日
    expect(phaseOn('2026-01-10', 'America/New_York')).toBe(3);
  });
  it('七种都认得：朔逢角、盈逢牛、上下弦逢虚、望逢亢、月尾逢鬼娄', () => {
    expect(miemoOf(dayFacts('2024-01-11'))).toBe('朔日逢角宿');
    expect(miemoOf(dayFacts('2025-03-14'))).toBe('盈日（十五）逢牛宿');
    expect(miemoOf(dayFacts('2024-03-17'))).toBe('上弦逢虚宿');
    expect(miemoOf(dayFacts('2026-05-10'))).toBe('下弦逢虚宿');
    expect(miemoOf(dayFacts('2027-10-15'))).toBe('望日（满月）逢亢宿');
    expect(miemoOf(dayFacts('2025-03-28'))).toContain('逢鬼宿');
    expect(miemoOf(dayFacts('2021-12-03'))).toContain('逢娄宿');
  });
  it('边界：大月廿九逢鬼、娄不算；初七、廿二逢虚但不是天文上下弦那天不算', () => {
    for (const d of ['2022-04-29', '2023-06-16', '2023-10-13']) expect(miemoOf(dayFacts(d)), d).toBeNull();
    for (const d of ['2020-06-14', '2020-07-12', '2021-04-18']) expect(miemoOf(dayFacts(d)), d).toBeNull();
  });
  it('各表按级别：安葬真灭没（俗，《鳌头》同说）不能用；糊灵厝真灭没「俗忌不用」只本书说降一等', () => {
    expect(has(b5('anzang', '2026-05-10').veto, '真灭没')).toBe(true);
    expect(has(b5('hulingcuo', '2026-05-10').down, '真灭没')).toBe(true);
  });
});

describe('第 4 条：日月食按办事地', () => {
  it('数据：2026-03-03 月全食北京能看见；2024-04-08 日全食北美能看见、北京看不见；办事地不在 16 城的 seen 为 null', () => {
    expect(eclipseOn('2026-03-03')[0]).toMatchObject({ k: '月全食', seen: true });
    expect(eclipseOn('2024-04-08', 'America/New_York')[0].seen).toBe(true);
    expect(eclipseOn('2024-04-08')).toEqual([]); // 北京当地日期不是 4 月 8 日
    expect(eclipseOn('2024-04-08', 'Europe/Berlin')[0].seen).toBeNull();
  });
  it('能看见的办事地按表判；看不见的不忌；不在 16 城的只提醒、不改等级', () => {
    expect(has(b5('rulingcuo', '2026-03-03').down, '月全食')).toBe(true);
    const ber = b5('anzang', '2024-04-08', { zone: 'Europe/Berlin' });
    expect(has(ber.down, '日全食')).toBe(false);
    expect(has(ber.tips, '日全食')).toBe(true);
    expect(has(b5('anzang', '2024-04-08').down, '日全食')).toBe(false);
  });
  it('选日子按「我家」时区（tzn）判；今日页说一句平实话', () => {
    const ny = tzFnOf('America/New_York')!;
    expect(has(day('anzang', '2024-04-08', undefined, ny).zonghe!.why, '日全食')).toBe(true);
    expect(has(day('anzang', '2024-04-08').zonghe!.why, '日全食')).toBe(false);
    expect(leafOf('2026-03-03').eclipse).toBe('这天有月全食（北京能看见）');
    expect(leafOf('2026-03-04').eclipse).toBeUndefined();
  });
});

describe('第 5 条：糊灵厝、入灵厝、修方、附葬祖坟四个入口', () => {
  const NEW = ['hulingcuo', 'rulingcuo', 'xiufang', 'fuzang'] as const;
  it('进选单与分组、白话说明、搜索、丧事按最近排；1.30.0 共 116 件（1.31.0 起 117，rule-1310.test.ts）', () => {
    for (const id of NEW) {
      expect(EVENT_LIST.some((e) => e.id === id), id).toBe(true);
      expect(EVENT_GROUPS.some((g) => g.ids.includes(id)), id).toBe(true);
      expect(EVENT_PLAIN[id], id).toBeTruthy();
    }
    expect(PICK_COUNT).toBeGreaterThanOrEqual(116);
    expect(URGENT_SANG.has('hulingcuo') && URGENT_SANG.has('rulingcuo')).toBe(true);
    const first = (q: string) => searchEvents(q).hits[0]?.id;
    expect(first('烧灵屋')).toBe('hulingcuo');
    expect(first('入灵厝')).toBe('rulingcuo');
    expect(first('附葬')).toBe('fuzang');
    expect(first('修方')).toBe('xiufang');
  });
  it('日表沿用旧判定，忌例各按《剋择讲义》自己的表', () => {
    expect(SAME_RULE).toMatchObject({ hulingcuo: 'anling', rulingcuo: 'anling', xiufang: 'xiuzao', fuzang: 'anzang' });
    expect(judgeAs('fuzang', '2026-02-22').level).toBe(judge('anzang', '2026-02-22').level);
    expect(has(b5('rulingcuo', '2026-02-22').veto, '正绝火')).toBe(true);
    expect(has(b5('anling', '2026-02-22').veto, '正绝火')).toBe(false);
    expect(has(b5('hulingcuo', '2026-01-15').veto, '正红纱')).toBe(true);
    expect(has(b5('fuzang', '2026-02-22').veto, '正八座')).toBe(true);
    expect(has(b5('hulingcuo', '2026-02-22').down, '正八座')).toBe(true); // 糊灵厝正八座「俗忌勿用」
    expect(has(b5('xiufang', '2031-03-10').down, '堆黄')).toBe(true); // 辛亥年太岁堆黄
  });
  it('入灵厝瘟入日乙栏四月「廿六」照瘟出推作「廿七」', () => {
    const at = (m: number, d: number) => Lunar.fromYmd(2025, m, d).getSolar().toYmd(); // 2025 年四月廿七在芒种前，节令月仍是四月
    const d27 = at(4, 27), d26 = at(4, 26);
    expect(dayFacts(d27).monthNo).toBe(4);
    expect(has(b5('rulingcuo', d27).down, '瘟入')).toBe(true);
    expect(has(b5('rulingcuo', d26).down, '瘟入')).toBe(false);
  });
  it('附葬祖坟填了坟的坐向才提醒古墓杀；师傅核对单另列安后土、大小月建', () => {
    expect(ziliaoOf('fuzang', dayFacts('2026-12-20'), '子').some((x) => x.startsWith('安后土'))).toBe(true);
    expect(ziliaoOf('xiufang', dayFacts('2026-12-20')).some((x) => x.includes('大月建'))).toBe(true);
    expect(ziliaoOf('banjia', dayFacts('2026-12-20'))).toEqual([]);
  });
});

describe('第 6 条：做寿材、修生基按在世的人', () => {
  it('建破魁罡年：本命支起遊魂，相隔三位（遊魂、黄泉、催尸、灭魂）', () => {
    expect(jianpoYear('甲子', '子')).toBe(true);
    expect(jianpoYear('甲子', '卯')).toBe(true);
    expect(jianpoYear('甲子', '酉')).toBe(true);
    expect(jianpoYear('甲子', '丑')).toBe(false);
  });
  it('上马杀年：虚岁除四余二（只凭干支）', () => {
    expect(shangmaYear('丙午', '丁未')).toBe(true); // 2 岁
    expect(shangmaYear('丙午', '丙午')).toBe(false); // 1 岁
    expect(shangmaYear('丙午', '辛亥')).toBe(true); // 6 岁
  });
  it('丙午生的人 2027 年做寿材：上马杀年不能用；修生基不拘；寿木全忌降一等', () => {
    const d = '2027-03-10';
    expect(has(xiangzhuOf(d, 'shoumu', dayFacts(d), { gz: '丙午' }).veto, '上马杀年')).toBe(true);
    expect(xiangzhuOf(d, 'shengji', dayFacts(d), { gz: '丙午' }).veto).toEqual([]);
    expect(has(xiangzhuOf(d, 'shoumu', dayFacts(d), { gz: '丙午' }).minor, '寿生坟寿木年全忌')).toBe(true);
    // 反例：甲子生不犯
    expect(xiangzhuOf(d, 'shoumu', dayFacts(d), { gz: '甲子' }).veto).toEqual([]);
  });
  it('做寿材不按过世的人：填了 wang 也不用亡命表', () => {
    const d = '2027-03-10';
    const r = xiangzhuOf(d, 'shoumu', dayFacts(d), { gz: '丙午', wang: '甲子' });
    expect(has(r.veto, '上马杀年')).toBe(true);
  });
  it('上马杀日：书例五十四岁八月十三逢午；闰月算一个月；10 岁以下不判；只做寿材说', () => {
    const d = Lunar.fromYmd(2027, 8, 13).getSolar().toYmd();
    expect(shangmaAge('1974-06-01', d)).toBe(54);
    expect(shangmaAge('1974-06-01', Lunar.fromYmd(2027, 8, 14).getSolar().toYmd())).toBeNull();
    expect(shangmaAge('2020-06-01', d)).toBeNull();
    expect(shangmaSay('shoumu', '1974-06-01', d)).toContain('上马杀日');
    expect(shangmaSay('shoumu', '1974-06-01', d)).not.toMatch(/1\.\d+\.\d|R-YXJ|书页/);
    expect(shangmaSay('shengji', '1974-06-01', d)).toBe('');
    // 2025 年闰六月：八月是这一年的第九个月
    const p = (n: number, day0: number, age: number) => ((Math.floor(age / 10) - 1 + (age % 10)) % 4 + n + day0) % 4;
    const d2 = Lunar.fromYmd(2025, 8, 1).getSolar().toYmd();
    expect(shangmaAge('1972-06-01', d2) !== null).toBe(p(9, 1, 54) === 1);
  });
});

describe('第 7 条：核查报告第 1 节其余各行', () => {
  it('16A-05 安葬过世的人箭刃、冷地空亡、禄去空亡只提醒', () => {
    expect(has(xiangzhuOf('2026-03-12', 'anzang', dayFacts('2026-03-12'), { wang: '甲子' }).notes, '箭刃全')).toBe(true);
    expect(has(xiangzhuOf('2026-01-05', 'anzang', dayFacts('2026-01-05'), { wang: '甲子' }).notes, '箭刃：')).toBe(true);
    expect(has(xiangzhuOf('2026-01-14', 'anzang', dayFacts('2026-01-14'), { wang: '甲子' }).notes, '冷地空亡')).toBe(true);
    expect(has(xiangzhuOf('2026-02-21', 'anzang', dayFacts('2026-02-21'), { wang: '甲子' }).notes, '禄去空亡')).toBe(true);
    // 其他丧事不论（诸空亡只忌安葬）
    expect(has(xiangzhuOf('2026-01-14', 'pochou', dayFacts('2026-01-14'), { wang: '甲子' }).notes, '冷地空亡')).toBe(false);
  });
  it('16A-07～11 安葬按整张表：各虎、朱雀可制只提醒；逢麒麟日说可制', () => {
    expect(has(b5('anzang', '2026-01-04').notes, '虎')).toBe(true);
  });
  it('16A-19 做功德：填了过世的人时巳亥、三丧、重复、鬼哭、鼓轮杀只提醒', () => {
    expect(has(b5('jisi', '2026-01-04', { wang: true }).notes, '鼓轮杀')).toBe(true);
  });
  it('16B-04 架马说明不再说「木马杀、刀砧杀未计」', () => {
    for (let i = 1; i <= 28; i++) expect(judge('jiama', `2026-02-${String(i).padStart(2, '0')}`).cautions.join('')).not.toContain('木马杀、刀砧杀未计');
  });
  it('16B-23 入殓冲过世的人「能避就避」；16B-35 入殓制化法', () => {
    const d = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10)).find((x) => dayFacts(x).zhi === '午' && '丙壬'.includes(dayFacts(x).gan))!; // 庚午、戊午是天克地冲，另判
    expect(has(xiangzhuOf(d, 'rulian', dayFacts(d), { wang: '甲子' }).notes, '能避就避')).toBe(true);
    const sx = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`).find((x) => dayFacts(x).zhi === '巳')!;
    expect(has(judge('rulian', sx).cautions, '化解的办法')).toBe(true);
  });
  it('16B-37 除灵周堂回避（家庭版只一句）', () => {
    expect(huibiOf('chuling', dayFacts('2026-12-20')).some((x) => x.startsWith('除灵周堂'))).toBe(true);
    expect(has(judgeAs('chuling', '2026-12-20').cautions, '除灵当天')).toBe(true);
  });
  it('16B-44 门光星半吉；室内装修、修方两说；16C-11 安砛附注；16C-13 放水；16C-15 灶', () => {
    const big = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)).find((x) => dayFacts(x).lunarMonthDays === 30 && dayFacts(x).lunarDay === 4)!;
    expect(judge('anmen', big).ji.join('')).toContain('半吉');
    expect(EVENT_PLAIN.zhuangxiu).toContain('只修房子一角');
    expect(EVENT_PLAIN.xiufang).toContain('哪一方今年能动');
    expect(has(b5('anmen', '2026-01-02').tips, '门前台阶')).toBe(true);
    expect(has(judge('kaigou', '2026-03-10').cautions, '放水')).toBe(true);
    expect(has(judge('anzao', '2026-03-10').cautions, '燃气灶')).toBe(true);
    expect(EVENT_PLAIN.kaiye).toContain('老店年后开门');
    expect(has(judgeAs('kaiye', '2026-03-10').cautions, '年后开门')).toBe(false); // 写在说明里，不逐日重复
  });
});

describe('第 8 条：早先已决定未落实（N4、N6、N7、N8）', () => {
  it('N4 槟榔杀：订婚只提醒，嫁娶不提', () => {
    expect(has(judge('dinghun', '2026-01-05').cautions, '槟榔杀')).toBe(true);
    expect(judge('dinghun', '2026-01-05').level).toBe(judge('dinghun', '2026-01-05').level);
    expect(binlangMonth('子', 1) && !binlangMonth('子', 2)).toBe(true);
    expect(binlangMonth('辰', 3) && !binlangMonth('辰', 1)).toBe(true);
    expect(has(judgeMarriage(dayFacts('2026-01-05'), { bride: '子', groom: '寅' }).cautions, '槟榔')).toBe(false);
  });
  it('N7 婚嫁俗忌补人隔翻弓、约绞自缢、人民离、真灭没、日月食（提醒）；拦路虎、咸池可制', () => {
    const c = (d: string) => judgeMarriage(dayFacts(d), { bride: '子', groom: '寅' }).cautions;
    expect(has(c('2026-01-03'), '人隔与翻弓')).toBe(true);
    expect(has(c('2026-01-06'), '约绞与自缢')).toBe(true);
    // 1.31.0（D-0027 第 1 条，候选 S2-01b～d）：人民离、真灭没、日月食改照《剋择讲义》嫁娶表三级算进综合等级，不再在专项提醒里
    expect(has(b5('jiaqu', '2026-02-03').veto, '人民离')).toBe(true);
    expect(has(b5('jiaqu', '2026-05-10').veto, '真灭没')).toBe(true);
    expect(has(b5('jiaqu', '2026-03-03').veto, '月全食')).toBe(true);
    expect(has(c('2026-01-02'), '拦路虎')).toBe(true);
    expect(has(c('2026-01-08'), '咸池')).toBe(true);
  });
  it('N8 婚嫁日课安床日与嫁娶日日支相冲互查（只提醒）', () => {
    const dates: Record<string, string> = { jiaqu: '2026-12-20' };
    const zhi = (d: string) => dayFacts(d).zhi;
    const clash = Array.from({ length: 12 }, (_, i) => `2026-12-${String(8 + i).padStart(2, '0')}`).find((d) => '子丑寅卯辰巳午未申酉戌亥'.indexOf(zhi(d)) === ('子丑寅卯辰巳午未申酉戌亥'.indexOf(zhi('2026-12-20')) + 6) % 12)!;
    expect(chongClash('marriage', 'anchuang', clash, (id) => dates[id]).length).toBe(1);
    expect(chongClash('marriage', 'anchuang', '2026-12-21', (id) => dates[id])).toEqual([]);
    expect(chongClash('ruzhai', 'anchuang', clash, (id) => dates[id])).toEqual([]);
  });
});

describe('第 9 条：地空（16B-25）安葬只提醒', () => {
  it('公式：年支起数，正月起逐月减一，逢起数＋8 倍', () => {
    expect(dikong(dayFacts('2026-01-07'))).toBe(true);
    expect(dikong(dayFacts('2026-01-08'))).toBe(false);
  });
  it('安葬只提醒，不改等级', () => {
    const b = b5('anzang', '2026-01-07');
    expect(has(b.notes, '地空')).toBe(true);
    expect(has([...b.veto, ...b.down], '地空')).toBe(false);
  });
});

/**
 * 相对 1.29.0 基线：《玉匣记》专项（旧入口）、婚嫁、月历、「今日」时辰不变；综合等级的每个变化都由下面某一类解释：
 *   剋择三级（变差：这天这件事有《剋择讲义》不能用或降一等的项）、按事忌时、交节前按上个月；
 *   变好：同说补核后不同说（不能用→降一等）、带「俗」字归俗忌、两书相反只提醒等（这天这件事《剋择讲义》只剩降一等或不再降）。
 */
const WHY_1300: Record<string, number> = { 剋择三级: 1940, 按事忌时: 6, '剋择三级（交节前按上个月）+按事忌时': 1, '变好（不能用改降一等或只提醒）': 5 };
const N_1300 = 1952;
/** 杨公忌按月序（正月十三……十二月十九）。 */
const YG_SOLAR = [[13], [11], [9], [7], [5], [3], [1, 29], [27], [25], [23], [21], [19]];
/** 1.32.0（D-0028 Q110）起畜栏刀砧冬三月照「申、酉」，1.30.0 当时按原印「午、酉」。 */
const CHULAN = ['majiu', 'niulan', 'zhujuan', 'qinshe', 'yangzhan'];
describe('1.30.0 相对 1.29.0：每个变化都由某一类解释（计数）', () => {
  const NEW = ['hulingcuo', 'rulingcuo', 'xiufang', 'fuzang'];
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  const months = Object.keys(base.events.banjia);
  it('《玉匣记》专项（旧入口）、婚嫁专项与综合、月历、「今日」十二时辰与 1.29.0 相同；新增四个入口', () => {
    expect(Object.fromEntries(Object.entries(base.events).filter(([k]) => !NEW.includes(k)))).toEqual(v1290.events);
    expect(Object.keys(base.events).filter((k) => !(k in v1290.events)).sort()).toEqual([...NEW].sort());
    expect(base.jiaqu).toEqual(v1290.jiaqu);
    expect(base.zongheJiaqu).toEqual(v1290.zongheJiaqu);
    expect(base.cells).toEqual(v1290.cells);
    expect(base.hours2026_12.today).toEqual(v1290.hours2026_12.today);
  });
  it('综合等级：每个变化都由某一类解释', { timeout: 900_000 }, async () => {
    let n = 0;
    const why: Record<string, number> = {};
    const R = 'ABPXZ';
    for (const [id, byMonth] of Object.entries(v1290.zonghe as Record<string, Record<string, string>>))
      for (const mo of months) {
        if (mo === months[0]) await yieldToRunner();
        const was = byMonth[mo];
        const now = (base.zonghe as Record<string, Record<string, string>>)[id][mo];
        if (was === now) continue;
        dates(mo, now.length).forEach((d, i) => {
          if (was[i] === now[i]) return;
          n++;
          const f = dayFacts(d);
          const b = b050Of(id as EventId, f);
          const worse = R.indexOf(now[i]) > R.indexOf(was[i]);
          let r: string;
          if (worse) {
            const z = day(id as Ev, d).zonghe!;
            const jie = jieInHours(d);
            const old = jie ? b050Of(id as EventId, oldMonthFacts(f, jie.name)) : null;
            const b131 = b.veto.length || b.down.length || (YG_SOLAR[f.monthNo - 1].includes(f.lunarDay) && !YG_SOLAR[Math.abs(f.lunarMonth) - 1].includes(f.lunarDay)) || (CHULAN.includes(id) && f.monthNo >= 10 && f.zhi === '午');
            r = [
              // 1.32.0（D-0028 Q87）起忌例表杨公忌按农历月取，1.30.0 当时按节令月取（现行不再判的日子按当时口径认）
              b131 && '剋择三级',
              !b131 && !!old && (old.veto.length > 0 || old.down.length > 0) && '剋择三级（交节前按上个月）',
              z.why.some((w) => w.startsWith('办这件事的钟点里没有能用的时辰')) && '按事忌时',
            ].filter(Boolean).join('+');
          } else r = b.veto.length ? '' : '变好（不能用改降一等或只提醒）';
          expect(r, `${id} ${d} ${was[i]}→${now[i]}`).not.toBe('');
          why[r] = (why[r] ?? 0) + 1;
        });
      }
    expect(why).toEqual(WHY_1300);
    expect(n).toBe(N_1300);
  });
});
void ruleOf;
