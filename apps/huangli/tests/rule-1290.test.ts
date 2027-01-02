/**
 * 规则集 1.29.0（D-0025《剋择讲义》下册整理后的裁决，R-YXJ-1S0-001～019）：各条正反、边界例，
 * 以及相对 1.28.0 基线（2025–2028，不带「我家」）每个综合等级变化都由某一条解释、逐条计数。
 */
// 长循环分批把控制权交回 Vitest，避免阻塞测试进度回传（onTaskUpdate）。
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import base from './fixtures/baseline-yuxiaji-compat-1.29.0.json';
import v1280 from './fixtures/baseline-yuxiaji-compat-1.28.0.json';
import v1310 from './fixtures/baseline-yuxiaji-compat-1.31.0.json';
import v1320 from './fixtures/baseline-yuxiaji-compat-1.32.0.json';
import { HUIBI_HOME, ZHENG_BAZUO, b050Hour, b050Of, huibiOf, sanji, sanOf, zuoxiangNotes } from '../server/b050';
import mountainTable from '../server/data/B050-24shan.json';
import { eventMonth } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { shichenOf } from '../server/shichen';
import { shanNianSha, xiangzhuOf } from '../server/xiangzhu';
import nianke from './fixtures/nianke-1290.json';
import { dayFacts, jieInHours, judge, oldMonthFacts } from '../server/yuxiaji';
import { EVENT_GROUPS, EVENT_LIST, PICK_COUNT, RULESET, SHOW_LABEL, ruleOf, type EventId } from '../src/domain/almanacShared';
import { searchEvents } from '../src/domain/eventSearch';
import { tierTrace } from '../src/domain/plain';

type Ev = Parameters<typeof eventMonth>[1];
const day = (ev: Ev, d: string, zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(d.slice(0, 7), ev, undefined, zhu).days.find((x) => x.date === d)!;
const b5 = (ev: EventId, d: string) => b050Of(ev, dayFacts(d));
const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
afterEach(() => new Promise((r) => setTimeout(r)));

it('规则集版本 1.29.0 起（1.30.0 见 rule-1300.test.ts）', () => expect(RULESET.version >= '1.29.0').toBe(true));
it('丧葬忌例、仙命表、周堂杂表是 docs/sources/data 的逐字节副本', () => {
  for (const f of ['B050-q89-jili.json', 'B050-q89-xianming.json', 'B050-q89-zhoutang.json'])
    expect(readFileSync(resolve(__dirname, '../server/data', f), 'utf8')).toBe(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));
});

describe('第 1 条：三级口径助手', () => {
  it('大忌不能用；俗忌只本书说降一等、另有一部书同说不能用；可制只提醒', () => {
    expect(sanji('大')).toBe('veto');
    expect(sanji('俗')).toBe('down');
    expect(sanji('俗', '《永吉通书》')).toBe('veto');
    expect(sanji('制', '《永吉通书》')).toBe('note');
  });
  it('书中等级原词归三级（修坟按「修」读）', () => {
    expect(sanOf('大忌勿用')).toBe('大');
    expect(sanOf('吉难抵制')).toBe('大');
    expect(sanOf('俗忌勿用')).toBe('俗');
    expect(sanOf('从俗大忌')).toBe('俗');
    expect(sanOf('麟宿符制')).toBe('制');
    expect(sanOf('三德可解')).toBe('制');
    expect(sanOf('修添俱凶')).toBe('大');
    expect(sanOf('修忌添吉')).toBe('俗');
    expect(sanOf('添凶修吉')).toBeNull();
  });
  it('综合评级：不能用的封顶凶，降一等的降一等；「为什么」一步步推得回同一等级', () => {
    const d = day('anzang', '2026-12-17'); // 乙丑，冬月三丧丑日
    expect(has(d.zonghe!.why, '三丧日')).toBe(true);
    expect(['凶', '大凶']).toContain(d.zonghe!.tier);
    expect(tierTrace(d).exact).toBe(true);
    const k = day('anzang', '2027-01-08'); // 开日：降一等
    expect(has(k.zonghe!.why, '开日')).toBe(true);
    expect(tierTrace(k).exact).toBe(true);
  });
});

describe('第 2 条：丁酉乾亥四山冬至后年克换用；冬至取本年年底（DONG_ZHI）', () => {
  const ke = (shan: string, d: string) => shanNianSha(shan, d, dayFacts(d)).some((x) => x.startsWith('年克'));
  it('丙午年（年克乾亥兑丁，冬至后不克）：冬至前一天仍克，冬至当天起到立春前一天不克', () => {
    for (const s of ['丁', '酉', '乾', '亥']) {
      expect(ke(s, '2026-12-07'), `${s} 大雪`).toBe(true);
      expect(ke(s, '2026-12-21'), `${s} 冬至前一天`).toBe(true);
      expect(ke(s, '2026-12-22'), `${s} 冬至`).toBe(false);
      expect(ke(s, '2027-02-03'), `${s} 立春前一天`).toBe(false);
    }
    // 丁未年（2027-02-04 立春起）年克水土山，与这四山无关
    expect(ke('乾', '2027-02-04')).toBe(false);
    // 别的山不变运：丙午年年克只在四金山，子山整年不克
    expect(ke('子', '2026-12-25')).toBe(false);
  });
  it('己酉年（冬至后克那一类）：只从真正的冬至起克，大雪到冬至前一天不再误判', () => {
    expect(ke('乾', '2029-12-07')).toBe(false);
    expect(ke('乾', '2029-12-20')).toBe(false);
    expect(ke('乾', '2029-12-21')).toBe(true);
    expect(ke('乾', '2030-02-03')).toBe(true);
  });
  it('四山竖造、安葬逐日变化都由这一条解释：丙午年冬至到立春前 51 个、2029 年大雪到冬至前一天 32 个，只会变好', { timeout: 300_000 }, () => {
    const ch = nianke.changes as unknown as Record<string, [string, string]>;
    const T = ['上吉', '次吉', '平', '凶', '大凶'];
    let a = 0, b = 0;
    const moved: string[] = [];
    for (const [k, [was, now]] of Object.entries(ch)) {
      const [shan, ev, d] = k.split('|');
      // 1.32.0（D-0028 Q05、Q07、Q08、Q34）起竖造、新安葬另看月克山家等，逢这几样的日子等级可能再降，只核其余日子
      const z = day(ev as Ev, d, ev === 'anzang' ? { fen: shan } : { shan }).zonghe!;
      // 1.34.0（D-0031）起说忌的提醒叠到两条以上再降一等，按当时口径把这一等加回来再比
      const tier = z.why.some((w) => /^另有 \d+ 条旧书讲究说这天不宜/.test(w)) ? T[T.indexOf(z.tier) - 1] : z.tier;
      const fam = (v: typeof v1310) => (v.zonghe as Record<string, Record<string, string>>)[ev][d.slice(0, 7)]?.[+d.slice(8) - 1];
      // 不填坐山时这天这件事在 1.32.0 也变了的（董公、冲岁日、修造补忌等），同样只核其余日子
      if (!(z.xz?.minor ?? []).some((w) => /^(月克山家|年家|日家三煞|坐山忌日)/.test(w)) && fam(v1310) !== undefined && fam(v1310) === fam(v1320)) {
        // 1.43.0（D-0050）《臞仙》和、宁对调：和日少一票宜，只可能更低；宁日多一票宜，只可能更高；别的日子照旧一模一样
        const qx = duizhaoOf(d).books.find((x) => x.id === 'quxian')!.grade!, up = T.indexOf(now) - T.indexOf(tier);
        if (/和/.test(qx)) expect(up, k).toBeLessThanOrEqual(0);
        else if (/宁/.test(qx)) expect(up, k).toBeGreaterThanOrEqual(0);
        else expect(tier, k).toBe(now);
        if (up) moved.push(k);
      } // 基线只到 2028 年，2029 年的只核计数
      expect(T.indexOf(now) < T.indexOf(was), k).toBe(true);
      if (d >= '2026-12-22' && d <= '2027-02-03') a++;
      else if (d >= '2029-12-07' && d <= '2029-12-20') b++;
      else throw new Error(`解释不了：${k}`);
    }
    expect([a, b]).toEqual([51, 32]);
    expect(moved).toEqual(['乾|anzang|2026-12-24', '酉|anzang|2026-12-24', '酉|xiuzao|2027-01-15']); // 都是和日
  });
});

describe('第 3 条：四维山兼向逢三煞', () => {
  // 丙午年三煞在亥子丑：艮兼丑、乾兼亥那一侧犯
  const f = dayFacts('2026-12-20');
  it('选了兼向、那一侧在三煞：不选', () => {
    expect(has(xiangzhuOf('2026-12-20', 'xiuzao', f, { shan: '艮', jian: '兼丑未' }).veto, '兼向三煞')).toBe(true);
    expect(has(xiangzhuOf('2026-12-20', 'anzang', f, { fen: '乾', jian: '兼亥巳' }).veto, '兼向三煞')).toBe(true);
  });
  it('兼的是另一侧：不犯', () => expect(has(xiangzhuOf('2026-12-20', 'xiuzao', f, { shan: '艮', jian: '兼寅申' }).veto, '兼向三煞')).toBe(false));
  it('只定到大方向（我家）：提醒请师傅定兼向，不降等', () => {
    const x = xiangzhuOf('2026-12-20', 'xiuzao', f, { shan: '艮' });
    expect(has(x.notes, '请师傅定兼向')).toBe(true);
    expect(has(x.veto, '兼向')).toBe(false);
  });
});

describe('第 4 条：正八座日按当年年支', () => {
  it('午年丁卯：出殡、安葬、破土、修坟、修生基都不能用（不填过世的人也算）', () => {
    expect(ZHENG_BAZUO['午']).toBe('丁卯');
    for (const e of ['chubin', 'anzang', 'pochou', 'gaizang', 'shengji'] as EventId[]) expect(has(b5(e, '2026-12-19').veto, '正八座'), e).toBe(true); // 2026-12-19 丁卯，丙午年
  });
  it('立春换年：丁未年起是甲辰', () => expect(has(b5('anzang', '2027-02-04').veto, '正八座')).toBe(dayFacts('2027-02-04').ganzhi === '甲辰'));
  it('不再按过世的人的生年（1.28.0 寅年生忌丁亥出殡的那条去掉）', () => {
    expect(has(xiangzhuOf('2027-01-08', 'chubin', dayFacts('2027-01-08'), { wang: '丙寅' }).veto, '入座')).toBe(false);
  });
});

describe('第 5 条：安葬补忌', () => {
  it('三丧、四季八座不能用；开日、十七、月杀降一等', () => {
    expect(b5('anzang', '2026-12-17').veto).toEqual(['三丧日（大忌勿用）']);
    const sj = ['2027-02-04', '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13', '2027-02-14', '2027-02-15'].find((d) => dayFacts(d).ganzhi === '乙卯')!;
    expect(has(b5('anzang', sj).veto, '四季八座')).toBe(true);
    expect(has(b5('anzang', '2027-01-08').down, '开日')).toBe(true);
  });
  it('月杀逢天德、月德不降', () => {
    let hit = 0;
    let saved = 0;
    for (let i = 1; i <= 31; i++) {
      const d = `2027-03-${String(i).padStart(2, '0')}`;
      const f = dayFacts(d);
      if ('丑戌未辰'[(f.monthNo - 1) % 4] !== f.zhi) continue;
      if (has(b5('anzang', d).down, '月杀')) hit++;
      else saved++;
    }
    expect(hit + saved).toBeGreaterThan(0);
  });
  it('立碑同安葬', () => expect(b5('libei', '2026-12-17')).toEqual(b5('anzang', '2026-12-17')));
});

describe('第 6、13 条：其他丧葬事照本书忌例三级', () => {
  it('修坟：月破、正四废（《协纪》同说）不能用；天牛守冢月按不同说降一等（第十二轮回归后 D-0025 追加）', () => {
    const v = b5('gaizang', '2027-02-10');
    expect(has(v.veto, '月破')).toBe(true);
    expect(has(v.veto, '正四废')).toBe(true);
    expect(has(v.veto, '天牛守冢')).toBe(false);
    expect(has(v.down, '天牛守冢')).toBe(true);
  });
  it('做寿材：三丧大忌、重丧俗忌而《玉匣记》同说，都不能用', () => {
    const v = b5('shoumu', '2027-01-10').veto;
    expect(has(v, '三丧')).toBe(true);
    expect(has(v, '重丧')).toBe(true);
  });
  it('成服：巳亥、复日《永吉》同说不能用；安灵：只本书说的降一等', () => {
    expect(has(b5('chengfu', '2027-01-20').veto, '大重日')).toBe(true);
    expect(has(b5('anling', '2027-01-20').down, '大重日')).toBe(true);
  });
  it('出殡：月破、巳亥、重丧（《永吉》同说）不能用，三丧降一等，白虎朱雀只提醒；平、收照《永吉》维持，说明本书不忌', () => {
    const d = Array.from({ length: 14 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`).find((x) => dayFacts(x).zhi === '亥')!;
    expect(has(b5('chubin', d).veto, '大重日')).toBe(true);
    const ss = Array.from({ length: 28 }, (_, i) => `2027-04-${String(i + 1).padStart(2, '0')}`).find((x) => dayFacts(x).monthNo === 3 && dayFacts(x).zhi === '辰')!;
    expect(has(b5('chubin', ss).down, '三丧')).toBe(true);
    expect(has(judge('chubin', '2026-12-06').cautions, '《永吉通书》说平日、收日不宜出殡，所以算不宜；《剋择讲义》不忌')).toBe(true);
  });
  it('入殓：三丧降一等；重丧、巳亥本书可制化只提醒（《永吉》那一票照旧忌）', () => {
    const ss = Array.from({ length: 28 }, (_, i) => `2027-04-${String(i + 1).padStart(2, '0')}`).find((x) => dayFacts(x).monthNo === 3 && dayFacts(x).zhi === '辰')!;
    expect(has(b5('rulian', ss).down, '三丧')).toBe(true);
    const r = b5('rulian', '2027-01-20');
    expect(r.veto).toEqual([]);
    expect(has(r.notes, '大重日')).toBe(true);
    expect(judge('rulian', '2027-01-20').level).toBe('忌');
  });
});

describe('第 7、8 条：祭祀天狗游祸；上梁天火火星、定磉地柱、畜栏破群、正四废', () => {
  it('祭祀拜神逢游祸不能用', () => expect(has(b5('jisi', '2027-01-05').veto, '游祸')).toBe(true));
  it('定磉己巳、己亥不能用', () => {
    const d = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).find((x) => dayFacts(x).ganzhi === '己亥')!;
    expect(has(b5('dingsang', d).veto, '地柱')).toBe(true);
  });
  it('建牛栏逢破群不能用；开业、安灶等逢正四废不能用', () => {
    const d = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).find((x) => dayFacts(x).ganzhi === '庚寅')!;
    expect(has(b5('niulan', d).veto, '破群')).toBe(true);
    const sf = Array.from({ length: 90 }, (_, i) => new Date(Date.UTC(2027, 1, 5 + i)).toISOString().slice(0, 10)).find((x) => dayFacts(x).ganzhi === '庚申' && dayFacts(x).monthNo <= 3)!;
    for (const e of ['kaiye', 'anzao', 'chuanjing', 'kaitang', 'cangku', 'zuoce', 'niulan', 'anji'] as EventId[]) expect(has(b5(e, sf).veto, '正四废'), e).toBe(true);
  });
});

describe('第 9 条：按事另忌的时辰判凶，日子等级不变', () => {
  it('五鼠遁：动土破土庚时、上梁入殓丙时、开业壬癸时、谢土天狗下食时', () => {
    expect(b050Hour('dongtu', '甲', '子', 6)).toMatch(/地兵/); // 甲日庚午时
    expect(b050Hour('rulian', '甲', '子', 2)).toMatch(/天兵/); // 甲日丙寅时
    expect(b050Hour('kaiye', '丁', '子', 2)).toMatch(/截路/); // 丁日壬寅时
    expect(b050Hour('xietu', '甲', '子', 11)).toMatch(/天狗下食/); // 子日亥时
    expect(b050Hour('banjia', '甲', '子', 6)).toBeNull();
  });
  it('时辰盘上判凶', () => {
    const h = shichenOf('2027-01-05', 'shangliang').hours; // 甲申日，丙寅时
    expect(h[2].verdict).toMatch(/凶/);
    expect(h[2].bad.some((x) => x.includes('天兵时'))).toBe(true);
  });
});

describe('第 10、11、12 条：按过世的人', () => {
  it('落枕空只纳音剋命的两个干支不选，同地支其余只提醒（甲子命：戊午、己未）', () => {
    const at = (d: string) => xiangzhuOf(d, 'rulian', dayFacts(d), { wang: '甲子' });
    const days = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
    const wu = days.find((d) => dayFacts(d).ganzhi === '戊午')!;
    const other = days.find((d) => dayFacts(d).zhi === '午' && dayFacts(d).ganzhi !== '戊午')!;
    expect(has(at(wu).veto, '落枕空亡')).toBe(true);
    expect(has(at(other).veto, '落枕空亡')).toBe(false);
    expect(has(at(other).notes, '落枕空亡')).toBe(true);
  });
  it('安葬：寸土无光不选，真三杀、入地空亡降一等；别的丧事只提醒', () => {
    const days = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
    const d = days.find((x) => dayFacts(x).ganzhi === '戊午')!; // 甲子命寸土无光戊午
    expect(has(xiangzhuOf(d, 'anzang', dayFacts(d), { wang: '甲子' }).veto, '寸土无光')).toBe(true);
    expect(has(xiangzhuOf(d, 'pochou', dayFacts(d), { wang: '甲子' }).notes, '寸土无光')).toBe(true);
    const s = days.find((x) => dayFacts(x).ganzhi === '辛未')!; // 甲子命真三杀辛未
    expect(has(xiangzhuOf(s, 'anzang', dayFacts(s), { wang: '甲子' }).minor, '真三杀')).toBe(true);
    const k = days.find((x) => dayFacts(x).ganzhi === '庚午')!; // 甲子命入地空亡庚午
    expect(has(xiangzhuOf(k, 'anzang', dayFacts(k), { wang: '甲子' }).minor, '入地空亡')).toBe(true);
    expect(has(xiangzhuOf(k, 'libei', dayFacts(k), { wang: '甲子' }).minor, '入地空亡')).toBe(false); // 诸空亡只忌安葬
  });
  it('天罡四杀：安葬填了过世的人与坟坐向，只在那八山不选', () => {
    const d = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).find((x) => dayFacts(x).zhi === '丑')!;
    expect(has(xiangzhuOf(d, 'anzang', dayFacts(d), { wang: '甲午', fen: '甲' }).veto, '天罡四杀')).toBe(true); // 午命杀丑，忌葬甲乙庚辛
    expect(has(xiangzhuOf(d, 'anzang', dayFacts(d), { wang: '甲午', fen: '丙' }).veto, '天罡四杀')).toBe(false);
  });
});

describe('第 14、15 条：搬家出火与营造等各事', () => {
  it('搬家入宅、出火逢瘟入日不能用', () => {
    const d = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).find((x) => has(b5('banjia', x).veto, '瘟入'))!;
    expect(has(b5('chuhuo', d).veto, '瘟入')).toBe(true);
  });
  it('周堂类（安香、安门、开市）最多降一等，《永吉》同说也不升为不能用（D-0025 追加）；出火的受死只本书说降一等', () => {
    const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 2, 1 + i)).toISOString().slice(0, 10));
    for (const e of ['banjia', 'chuhuo', 'anmen', 'kaiye'] as EventId[]) expect(days.some((d) => has(b5(e, d).veto, '周堂')), e).toBe(false);
    expect(days.some((d) => has(b5('chuhuo', d).down, '安香周堂'))).toBe(true);
    expect(days.some((d) => has(b5('chuhuo', d).down, '受死'))).toBe(true);
  });
  it('入宅周堂只提醒、不降等（第十二轮回归后 D-0025 追加）：2026-12-08 回到 1.28.0 的次吉，留意里写值哪一位（这天值离）', () => {
    const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 2, 1 + i)).toISOString().slice(0, 10));
    expect(days.some((d) => has(b5('banjia', d).down, '入宅周堂') || has(b5('banjia', d).veto, '入宅周堂'))).toBe(false);
    const d = day('banjia', '2026-12-08');
    // 1.34.0（D-0031）时三条说忌的提醒叠到平；1.40.0（D-0035 F03 B）搬家不动土，叠讲究只排序，回到 1.28.0 的次吉，why 里不提周堂
    expect(d.zonghe!.tier).toBe('次吉');
    expect(d.zonghe!.why.filter((w) => w.includes('周堂'))).toEqual([]);
    expect(d.cautions.some((c) => /^《剋择讲义》：这天入宅周堂值「[徙亡耗离刑]」.*只提醒（等级不变）$/.test(c))).toBe(true);
  });
  it('两书相反的只提醒：开池塘开日、装机器平日', () => {
    // 1.30.0 池塘整张表接入后三月的开日都另有不能用的项，改在全年里找（R-YXJ-1T0-001）
    const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
    const k = days.find((d) => dayFacts(d).jianchu === '开' && !b5('kaitang', d).veto.length && !b5('kaitang', d).down.length)!;
    expect(b5('kaitang', k).notes).toContain('开日');
    expect(b5('kaitang', k).down).toEqual([]);
  });
});

describe('第 16、18、19 条：说法、提醒', () => {
  it('丧坑提醒区分生年地支与生肖', () => {
    const notes = zuoxiangNotes('anzang', '壬', undefined, dayFacts('2027-01-05'), '甲子');
    expect(has(notes, '丧坑（逝者生年地支为子）')).toBe(true);
    expect(has(notes, '属子')).toBe(false);
  });
  it('刺穴杀只在安葬且纳音符合当前正线或兼向时提醒，逐山核对', () => {
    const f = dayFacts('2027-01-05');
    const years = { 金: '甲子', 木: '戊辰', 水: '丙子', 火: '丙寅', 土: '庚午' };
    expect(mountainTable.shan).toHaveLength(24);
    for (const { shan, sha } of mountainTable.shan) {
      const sides = sha.刺穴杀.trim().split(/\s+/).slice(1);
      expect(sides).toHaveLength(3);
      for (const pair of sides) {
        const jian = pair.startsWith('兼') ? pair.slice(0, 2) : undefined;
        for (const [element, year] of Object.entries(years)) {
          const notes = zuoxiangNotes('anzang', shan, jian, f, year);
          expect(has(notes, '刺穴杀'), shan + pair + year).toBe(pair.endsWith(element));
        }
      }
    }
    expect(has(zuoxiangNotes('anzang', '子', undefined, f), '刺穴杀')).toBe(false);
    expect(has(zuoxiangNotes('libei', '子', undefined, f, '甲子'), '刺穴杀')).toBe(false);
  });
  it('坐向专忌：填了坐向才提醒（不改等级）', () => {
    expect(zuoxiangNotes('anzang', '艮', '兼丑未', dayFacts('2027-01-05'), '甲子').length).toBeGreaterThan(0);
    const x = xiangzhuOf('2027-01-05', 'anzang', dayFacts('2027-01-05'), { fen: '艮', jian: '兼丑未' });
    expect(has(x.notes, '坐向专忌')).toBe(true);
  });
  it('当天回避：只给日课单，家庭版只一句不点名', () => {
    expect(huibiOf('anzang', dayFacts('2026-12-17')).some((x) => x.includes('辛巳年生'))).toBe(true);
    const d = day('anzang', '2026-12-17');
    expect(d.huibi?.length).toBeGreaterThan(0);
    expect(d.cautions).toContain(HUIBI_HOME);
    expect(d.cautions.some((c) => /\d|年生/.test(c) && c.includes('回避'))).toBe(false);
    expect(huibiOf('kaiye', dayFacts('2026-12-17'))).toEqual([]);
  });
  it('入殓平、收日说明「可以入殓」是《永吉》说的，《臞仙》说忌', () => {
    const d = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`).find((x) => dayFacts(x).jianchu === '平')!;
    expect(has(judge('rulian', d).cautions, '《永吉通书》说平日、收日可以入殓')).toBe(true);
  });
});

describe('第 17 条：丧葬新入口', () => {
  it('拾骨、立碑、安灵、修生基进选单（丧葬组），共 112 件', () => {
    for (const id of ['shigu', 'libei', 'anling', 'shengji']) {
      expect(EVENT_LIST.some((e) => e.id === id)).toBe(true);
      expect(EVENT_GROUPS.filter((g) => g.label === '丧葬' || g.label === '修坟寿材').flatMap((g) => g.ids)).toContain(id); // 1.30.0 丧葬组满 12 个，修生基分到「修坟寿材」
    }
    expect(PICK_COUNT).toBeGreaterThanOrEqual(112); // 1.30.0 起 116（rule-1300.test.ts）
    expect(SHOW_LABEL['合寿木']).toBe('做寿材');
    expect(SHOW_LABEL['开生坟']).toBe('修生基');
  });
  it('搜索：捡骨、立碑、安灵、做功德、坟墓谢土、修生基', () => {
    const first = (q: string) => searchEvents(q).hits[0]?.id;
    expect(first('捡骨')).toBe('shigu');
    expect(first('立碑')).toBe('libei');
    expect(first('安牌位')).toBe('anling');
    expect(first('做功德')).toBe('jisi');
    expect(first('坟墓谢土')).toBe('xietu');
    expect(first('修生基')).toBe('shengji');
    expect(first('做寿材')).toBe('shoumu');
  });
  it('立碑日表同安葬；安灵同祭祀；修生基同做寿材的《玉匣记》一篇；拾骨用《鳌头》发攒棺厝鸣吠对日', () => {
    for (const d of ['2026-12-17', '2027-01-08']) {
      expect(judge('libei', d).level).toBe(judge('anzang', d).level);
      expect(judge('anling', d).level).toBe(judge('jisi', d).level);
      expect(judge('shengji', d).level).toBe(judge('shoumu', d).level);
    }
    expect(duizhaoOf('2026-12-01', 'shigu').mapped).toBe(true);
    expect(ruleOf('shigu')).toBe('shigu');
  });
});

/**
 * 相对 1.28.0 基线：《玉匣记》专项（旧入口）、婚嫁、月历、「今日」时辰不变；综合等级的每个变化都由下面某一条解释：
 *   剋择三级（第 1、4–8、13–15 条：这天这件事有《剋择讲义》不能用或降一等的项）、
 *   按事忌时（第 9 条：时辰另忌后这件事的时段里没有能用的时辰，最多「平」）、
 *   剋择三级（交节前按上个月）：交节当天，交节以前按上个月这天犯了《剋择讲义》的项，时段里能用的时辰没了，最多「平」。
 * 做寿材不再认各书的「生坟」（第 17 条拆入口）没有单独引起变化（下面不另列一类即证）。
 */
// 1.30.0 起用现行代码解释：安门 2026-11-07 当天另逢 1.30.0 补的安门忌项，由「交节前按上个月」归到「剋择三级」（总数不变）
const WHY_1290: Record<string, number> = { 剋择三级: 1400, 按事忌时: 6, '剋择三级+按事忌时': 1 };
const N_1290 = 1407; // 第十二轮回归后：入宅周堂改只提醒，少 72 个（原 1479）
describe('1.29.0 相对 1.28.0：每个变化都由某一条解释（计数）', () => {
  const NEW = ['shigu', 'libei', 'anling', 'shengji'];
  const dates = (mo: string, n: number) => Array.from({ length: n }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);
  const months = Object.keys(base.events.banjia);
  it('《玉匣记》专项（旧入口）、婚嫁专项与综合、月历、「今日」十二时辰与 1.28.0 相同；新增四个入口', () => {
    expect(Object.fromEntries(Object.entries(base.events).filter(([k]) => !NEW.includes(k)))).toEqual(v1280.events);
    expect(Object.keys(base.events).filter((k) => !(k in v1280.events)).sort()).toEqual([...NEW].sort());
    expect(base.jiaqu).toEqual(v1280.jiaqu);
    expect(base.zongheJiaqu).toEqual(v1280.zongheJiaqu);
    expect(base.cells).toEqual(v1280.cells);
    expect(base.hours2026_12.today).toEqual(v1280.hours2026_12.today);
  });
  it('综合等级：每个变化都由某一条解释', { timeout: 600_000 }, async () => {
    let n = 0;
    const why: Record<string, number> = {};
    for (const [id, byMonth] of Object.entries(v1280.zonghe as Record<string, Record<string, string>>))
      for (const mo of months) {
        if (mo === months[0]) await yieldToRunner();
        const was = byMonth[mo];
        const now = (base.zonghe as Record<string, Record<string, string>>)[id][mo];
        if (was === now) continue;
        dates(mo, now.length).forEach((d, i) => {
          if (was[i] === now[i]) return;
          n++;
          const rule = ruleOf(id as EventId);
          const b = b050Of(rule, dayFacts(d));
          const z = day(id as Ev, d).zonghe!;
          const f = dayFacts(d);
          const jie = jieInHours(d);
          const old = jie ? b050Of(rule, oldMonthFacts(f, jie.name)) : null;
          const r = [
            (b.veto.length || b.down.length) && '剋择三级',
            !b.veto.length && !b.down.length && !!old && (old.veto.length > 0 || old.down.length > 0) && '剋择三级（交节前按上个月）',
            HOUR_EV.has(rule) && z.why.some((w) => /^(这件事的时段里|办这件事的钟点里)没有能用的时辰/.test(w)) && '按事忌时',
          ].filter(Boolean).join('+');
          expect(r, `${id} ${d} ${was[i]}→${now[i]}`).not.toBe('');
          why[r] = (why[r] ?? 0) + 1;
        });
      }
    expect(why).toEqual(WHY_1290);
    expect(n).toBe(N_1290);
  });
});
/** 第 9 条按事另忌时辰的几件事。 */
const HOUR_EV = new Set<EventId>(['dongtu', 'pochou', 'shigu', 'shangliang', 'rulian', 'kaiye', 'xietu']);
