/**
 * 职业日课：委托 → 定稿 → 重印。资料一律虚构。
 */
import { hoursLine } from '../src/domain/share';
import { finalize, finalizeProblems, newCommission, reprintNote, neededInputs, orderWarnings, sortHours, hourSpan, chongAnimal, KE_TYPES, type Commission } from '../src/domain/pro';
import { judge } from '../server/yuxiaji';
import { eventMonth } from '../server/almanac';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

const couple = { bride: '子', groom: '寅' };
/** 日课项目 → 规则事项（与 KE_TYPES 的 ruleEvent 一致）。 */
const asData = (item: string, date: string): AlmanacJudgedData => {
  const id = KE_TYPES.marriage.items.concat(KE_TYPES.ruzhai.items).find((i) => i.id === item)!.ruleEvent!;
  const j = judge(id, date, id === 'jiaqu' ? couple : undefined);
  return { date, level: j.level, reasons: j.reasons, cautions: j.cautions, ji: j.ji, lunarLabel: j.facts.lunarLabel, ganzhi: j.facts.ganzhi, jianchu: j.facts.jianchu };
};

describe('婚嫁日课（虚构委托：某某堂 / 某师傅）', () => {
  it('只收集会影响推算的资料：只有嫁娶要生肖；入宅日课不问生肖', () => {
    const c = newCommission('marriage', '2027-03');
    expect([...neededInputs(c)]).toEqual(['couple']);
    expect([...neededInputs({ ...c, items: ['nacai', 'anchuang'] })]).toEqual([]);
    expect([...neededInputs(newCommission('ruzhai', '2027-03'))]).toEqual([]);
  });

  it('纳采接「订婚定亲」规则（纳婿定亲吉日）：有规则候选，不再要求师傅意见', () => {
    expect(KE_TYPES.marriage.items.find((i) => i.id === 'nacai')!.ruleEvent).toBe('dinghun');
    const nacaiDays = eventMonth('2027-03', 'dinghun').days.filter((d) => d.level !== '忌');
    expect(nacaiDays.length).toBeGreaterThan(0);
    expect(nacaiDays[0].reasons[0]).toContain('纳婿定亲吉日');
    const c = { ...newCommission('marriage', '2027-03'), office: '某某堂', master: '某师傅', couple, choices: { nacai: { date: nacaiDays[0].date }, anchuang: { date: '2027-03-06' }, jiaqu: { date: '2027-03-10' } } };
    expect(finalizeProblems(c)).toEqual([]);
  });

  it('同一天对安床与嫁娶可以得出不同结论（现行规则）', () => {
    // 在 2027 年里找一天：安床为吉，嫁娶（女属鼠、男属虎）为忌
    const days = eventMonth('2027-03', 'anchuang').days.concat(eventMonth('2027-04', 'anchuang').days).filter((d) => d.level !== '忌');
    const split = days.find((d) => judge('jiaqu', d.date, couple).level === '忌');
    expect(split).toBeTruthy();
    const j = judge('jiaqu', split!.date, couple);
    expect(j.ji.length).toBeGreaterThan(0);
    // 记下样例，便于界面与文档引用
    expect(split!.date).toMatch(/^2027-0[34]-\d\d$/);
  });

  it('三项异日定稿，记下规则版本、时间基准、时辰来源与师傅意见；规则更新后重印按快照', () => {
    const jiaquDay = eventMonth('2027-03', 'jiaqu', couple).days.find((d) => d.level !== '忌')!.date;
    const anchuangDay = eventMonth('2027-03', 'anchuang').days.find((d) => d.level !== '忌' && d.date !== jiaquDay)!.date;
    const nacaiDay = eventMonth('2027-02', 'dinghun').days.find((d) => d.level !== '忌')!.date;
    let c: Commission = {
      ...newCommission('marriage', '2027-03'),
      office: '某某堂',
      master: '某师傅',
      client: '甲先生、乙女士（虚构）',
      couple,
      print: { client: true, couple: false },
      choices: { nacai: { date: nacaiDay, note: '师傅补充：女方家另择吉时（示例）' }, anchuang: { date: anchuangDay }, jiaqu: { date: jiaquDay, hour: '巳时' } },
    };
    expect(finalizeProblems(c)).toEqual([]);
    c = finalize(c, asData, new Date('2026-12-06T10:00:00Z'), 'yuxiaji-compat@1.0.0');
    const v = c.finals[0];
    expect(v.version).toBe(1);
    expect(v.ruleset).toBe('yuxiaji-compat@1.0.0');
    expect(v.timeBasis).toContain('月份以节气为界');
    expect(v.items.map((i) => i.itemId)).toEqual(['nacai', 'anchuang', 'jiaqu']);
    expect(new Set(v.items.map((i) => i.date)).size).toBe(3);
    expect(v.items[0]).toMatchObject({ dateSource: '规则候选', note: '师傅补充：女方家另择吉时（示例）' });
    expect(v.items[0].judged!.reasons[0]).toContain('纳婿定亲吉日');
    expect(v.items[2]).toMatchObject({ hour: '巳时（9–11 点，上午）', hourSource: '师傅自填', dateSource: '规则候选' });
    expect(v.items[1].hourSource).toBe('未选');
    expect(v.items[2].judged!.level).not.toBe('忌');
    // 规则升级后：快照不变，重印注明
    expect(reprintNote(v, 'yuxiaji-compat@1.0.0')).toBeNull();
    expect(reprintNote(v, 'yuxiaji-compat@1.1.0')).toContain('重印按定稿时的内容');
    const v2 = finalize(c, asData, new Date(), 'yuxiaji-compat@1.1.0').finals;
    expect(v2.map((x) => x.version)).toEqual([1, 2]);
    expect(v2[0]).toEqual(v);
  });
});

describe('入宅日课（非婚嫁复核通用流程）', () => {
  it('只出现入宅与安床，用 2026-12 的真实候选定稿，不含生肖', () => {
    const banjia = eventMonth('2026-12', 'banjia').days.filter((d) => d.level !== '忌').map((d) => d.date);
    expect(banjia).toEqual(['2026-12-05', '2026-12-08', '2026-12-18']);
    let c: Commission = { ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'], choices: { banjia: { date: '2026-12-18' } } };
    c = finalize(c, asData);
    expect(c.finals[0].couple).toBeNull();
    expect(c.finals[0].items).toHaveLength(1);
    expect(c.finals[0].items[0].judged!.reasons[0]).toContain('入宅移居吉日');
  });
});

describe('第二轮试用：时辰来源、先后次序、推荐时辰排序', () => {
  it('点推荐带入的时辰记为「推荐」，手填与旧数据记为「师傅自填」；时间基准不再写「按你手机所在地」', () => {
    const day = eventMonth('2026-12', 'banjia').days.find((d) => d.level !== '忌')!.date;
    const base = { ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'] };
    const pick = finalize({ ...base, choices: { banjia: { date: day, hour: '巳时（9–11 点）', hourFrom: 'pick' as const } } }, asData).finals[0];
    expect(pick.items[0].hourSource).toBe('推荐');
    expect(pick.timeBasis).not.toContain('手机');
    const old = finalize({ ...base, choices: { banjia: { date: day, hour: '巳时' } } }, asData).finals[0];
    expect(old.items[0].hourSource).toBe('师傅自填');
  });

  it('先后次序只提醒：纳采、安床晚于嫁娶，安床早于入宅，安门晚于开业', () => {
    const at = (d: Record<string, string>) => (id: string) => d[id];
    expect(orderWarnings('marriage', at({ nacai: '2027-02-17', anchuang: '2027-02-05', jiaqu: '2027-01-23' })).map((w) => w.ids)).toEqual([['nacai', 'anchuang'], ['nacai', 'jiaqu'], ['anchuang', 'jiaqu']]);
    expect(orderWarnings('marriage', at({ nacai: '2027-01-02', anchuang: '2027-01-20', jiaqu: '2027-01-23' }))).toEqual([]);
    expect(orderWarnings('marriage', at({ jiaqu: '2027-01-23' }))).toEqual([]);
    expect(orderWarnings('ruzhai', at({ banjia: '2026-12-18', anchuang: '2026-12-18' }))).toEqual([]);
    expect(orderWarnings('ruzhai', at({ banjia: '2026-12-18', anchuang: '2026-12-08' }))[0].text).toContain('安床和入宅同一天合适就一起办，不合适另挑一天，前几天先安好也行');
    expect(orderWarnings('kaiye', at({ kaiye: '2027-03-05', anmen: '2027-03-05' }))[0].text).toContain('安门（装店门）和开业开张定在同一天（3月5日）');
  });

  it('推荐时辰：不删不改等级；先 7–21 点，再清早卯时，夜间（亥子丑寅）不论等级排最后；夜间标出，子时注跨日', () => {
    const hs = ['子', '丑', '辰', '申', '寅', '卯', '亥'].map((zhi, i) => ({ zhi, verdict: (i === 4 ? '大吉' : i === 6 ? '次吉' : '吉') as '吉' | '大吉' | '次吉' }));
    // 第四轮 C-06：亥时（21–23 点）也算夜间，和选日子同一口径
    expect(sortHours(hs).map((h) => h.zhi)).toEqual(['辰', '申', '卯', '寅', '子', '丑', '亥']);
    expect(sortHours(hs).map((h) => h.verdict)).toEqual(['吉', '吉', '吉', '大吉', '吉', '吉', '次吉']);
    expect(hourSpan('亥', '21–23 点').night).toBe(true);
    // 和选日子分享的「好时辰」同一挑法：白天的大吉、吉排最前，卯时大吉也排在白天的吉后面（第三轮 C-04）
    const hs2 = [{ zhi: '卯', verdict: '大吉' as const, range: '5–7 点' }, { zhi: '辰', verdict: '次吉' as const, range: '7–9 点' }, { zhi: '申', verdict: '吉' as const, range: '15–17 点' }];
    expect(sortHours(hs2).map((h) => h.zhi)).toEqual(['申', '辰', '卯']); // 第四轮：7–21 点的都在清早卯时前
    expect(hoursLine(hs2)).toBe('好时辰：申时（15–17 点，下午）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    expect(hourSpan('子', '23–1 点')).toEqual({ span: '23 点到次日 1 点', night: true });
    expect(hourSpan('丑', '1–3 点')).toEqual({ span: '1–3 点', night: true });
    expect(hourSpan('巳', '9–11 点')).toEqual({ span: '9–11 点', night: false });
    expect(chongAnimal('甲子')).toBe('马');
  });
});
