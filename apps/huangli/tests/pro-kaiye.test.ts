/**
 * 开业日课、出日课地址（层级与浏览器返回）、分享图内容。资料一律虚构。
 */
import { finalize, finalizeProblems, newCommission, neededInputs, KE_TYPES, type Commission } from '../src/domain/pro';
import { parseProQuery, proHash } from '../src/ui/ProView';
import { shareImageContent } from '../src/domain/shareImage';
import { eventMonth } from '../server/almanac';
import { EVENT_LIST } from '../src/domain/almanacShared';

describe('开业日课（虚构委托：某某堂 / 某师傅）', () => {
  it('用事只接现有入口（开业开张、签约交易、安门），不问生肖与坐山', () => {
    const ids = new Set(EVENT_LIST.map((e) => e.id));
    expect(KE_TYPES.kaiye.items.map((i) => i.ruleEvent)).toEqual(['kaiye', 'qiyue', 'anmen']);
    for (const it of KE_TYPES.kaiye.items) expect(ids.has(it.ruleEvent!)).toBe(true);
    expect([...neededInputs(newCommission('kaiye', '2027-03'))]).toEqual([]);
  });

  it('各用事按现行规则候选定稿，判语与「选日子」同一口径', () => {
    const pick = (ev: 'kaiye' | 'qiyue' | 'anmen') => eventMonth('2027-03', ev).days.find((d) => d.level !== '忌')!;
    const days = { kaiye: pick('kaiye'), qiyue: pick('qiyue'), anmen: pick('anmen') };
    let c: Commission = { ...newCommission('kaiye', '2027-03'), office: '某某堂', master: '某师傅', choices: { kaiye: { date: days.kaiye.date, hour: '辰时' }, qiyue: { date: days.qiyue.date }, anmen: { date: days.anmen.date } } };
    expect(finalizeProblems(c)).toEqual([]);
    c = finalize(c, (id, date) => (days[id as keyof typeof days].date === date ? days[id as keyof typeof days] : null));
    const v = c.finals[0];
    expect(v.items.map((i) => i.label)).toEqual(['开业开张', '签约交易', '安门（装店门）']);
    expect(v.items[0].judged!.reasons.join()).toContain('开张店肆吉日');
    expect(v.items[0].hourSource).toBe('师傅自填');
    expect(v.couple).toBeNull();
    expect(v.shan).toBeNull();
  });
});

describe('出日课地址：每一层一条历史', () => {
  it('列表 → 委托 → 打印预览，来回解析一致', () => {
    expect(proHash()).toBe('#/pro');
    expect(proHash('K20270301-AB12')).toBe('#/pro?c=K20270301-AB12');
    const h = proHash('K20270301-AB12', { kind: 'client', v: 2 });
    expect(h).toBe('#/pro?c=K20270301-AB12&print=client&v=2');
    expect(parseProQuery(h.split('?')[1])).toEqual({ c: 'K20270301-AB12', print: { kind: 'client', v: 2 } });
    expect(parseProQuery('')).toEqual({ c: null, print: null });
    expect(parseProQuery('c=X&print=other&v=1').print).toBeNull();
    expect(parseProQuery('c=X&print=master').print).toBeNull();
  });
});

describe('分享图内容', () => {
  it('白话：日期、星期、农历、事与等级，最多三条理由，不出内部用语', () => {
    const d = eventMonth('2026-12', 'banjia').days.find((x) => x.date === '2026-12-18')!;
    const x = shareImageContent({ date: d.date, eventLabel: '搬家入宅', judged: d, url: 'wengualabs.com/huangli/app' });
    expect(x.date).toBe('2026年12月18日');
    expect(x.week).toBe('周五');
    expect(x.lunar).toMatch(/^农历.+ · ..日$/);
    expect(['上吉', '次吉', '平', '凶', '大凶']).toContain(x.tier);
    expect(x.lines.length).toBeGreaterThan(0);
    expect(x.lines.length).toBeLessThanOrEqual(3);
    const all = Object.values(x).flat().join('\n');
    expect(all).not.toMatch(/yuxiaji|规则集|审定|底本|专项|未计|请师傅复核|\.ts|docs\//);
  });
});
