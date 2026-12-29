import { isGood } from '../src/domain/almanacShared';
/**
 * 开业日课、出日课地址（层级与浏览器返回）、分享图内容。资料一律虚构。
 */
import { finalize, finalizeProblems, newCommission, neededInputs, KE_TYPES, type Commission } from '../src/domain/pro';
import { parseProQuery, proHash } from '../src/ui/ProView';
import { shareImageContent } from '../src/domain/shareImage';
import { eventMonth } from '../server/almanac';
import { EVENT_LIST } from '../src/domain/almanacShared';

describe('开业开店日课（虚构委托：某某堂 / 某师傅；D-0023 第 20 点合并）', () => {
  it('用事只接现有入口（签约、装修开工、安门、拜神入伙、开张），不问生肖与坐山；旧的开业日课按合并后的看', () => {
    const ids = new Set(EVENT_LIST.map((e) => e.id));
    expect(KE_TYPES.kaidian.items.map((i) => i.ruleEvent)).toEqual(['qiyue', 'zhuangxiu', 'anmen', 'banjia', 'kaiye']);
    expect(KE_TYPES.kaiye.items).toEqual(KE_TYPES.kaidian.items);
    for (const it of KE_TYPES.kaidian.items) expect(ids.has(it.ruleEvent!)).toBe(true);
    expect([...neededInputs({ ...newCommission('kaiye', '2027-03'), items: ['kaiye', 'qiyue', 'anmen'] })]).toEqual([]);
    // 进去勾要哪几项：新建不默认勾
    expect(newCommission('kaidian', '2027-03').items).toEqual([]);
  });

  it('各用事按现行规则候选定稿，判语与「选日子」同一口径', () => {
    const pick = (ev: 'kaiye' | 'qiyue' | 'anmen') => eventMonth('2027-03', ev).days.find((d) => d.level !== '忌')!;
    const days = { kaiye: pick('kaiye'), qiyue: pick('qiyue'), anmen: pick('anmen') };
    let c: Commission = { ...newCommission('kaiye', '2027-03'), items: ['kaiye', 'qiyue', 'anmen'], office: '某某堂', master: '某师傅', choices: { kaiye: { date: days.kaiye.date, hour: '辰时' }, qiyue: { date: days.qiyue.date }, anmen: { date: days.anmen.date } } };
    expect(finalizeProblems(c)).toEqual([]);
    c = finalize(c, (id, date) => (days[id as keyof typeof days].date === date ? days[id as keyof typeof days] : null));
    const v = c.finals[0];
    expect(v.items.map((i) => i.label)).toEqual(['签约交易', '安门（装店门）', '开业开张']);
    expect(v.items[2].judged!.reasons.join()).toContain('开张店肆吉日');
    expect(v.items[2].hourSource).toBe('师傅自填');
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
    const x = shareImageContent({ date: d.date, eventLabel: '搬家入宅', judged: d });
    expect(x.date).toBe('2026年12月18日');
    expect(x.week).toBe('周五');
    expect(x.lunar).toMatch(/^农历.+ · ..日$/);
    expect(['上吉', '次吉', '平', '凶', '大凶']).toContain(x.tier);
    expect(x.lines.length).toBeGreaterThan(0);
    // 理由最多三条（要留意、冲煞、时辰、方位、胎神另算，第六轮根因④）
    expect(x.lines.filter((l) => !/^(要留意|这天冲|好时辰|方位|胎神)/.test(l)).length).toBeLessThanOrEqual(3);
    expect(x.url).toBe('wengualabs.com/huangli');
    const all = Object.values(x).flat().join('\n');
    expect(all).not.toMatch(/yuxiaji|规则集|审定|底本|专项|未计|请师傅复核|\.ts|docs\//);
  });
  it('好日子只列好话、带好时辰；坏日子只列不利的（AI 用户 u4、n1、n2）', () => {
    const days = eventMonth('2026-12', 'banjia').days;
    const hours = [{ zhi: '子', range: '23–01', verdict: '大吉' }, { zhi: '巳', range: '09–11', verdict: '吉' }, { zhi: '午', range: '11–13', verdict: '凶' }] as never;
    for (const d of days.filter(isGood)) {
      const x = shareImageContent({ date: d.date, eventLabel: '搬家入宅', judged: d, hours });
      const all = x.lines.join('|');
      expect(all).not.toMatch(/灾|丧|血光|受死|黑道|宿古书说不吉|老说法不吉/);
      // 玉匣记判不宜时，不再同时说它「名单里」有这天
      if (d.level === '忌') expect(all).not.toContain('名单里');
      expect(all).toContain('好时辰：巳时（09–11，上午）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    }
    const bad = days.find((d) => !isGood(d))!;
    expect(shareImageContent({ date: bad.date, eventLabel: '搬家入宅', judged: bad, hours }).lines.join('')).not.toContain('好时辰');
  });
});
