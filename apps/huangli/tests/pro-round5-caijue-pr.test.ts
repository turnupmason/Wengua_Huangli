/**
 * 出日课：第五轮裁决（D-0022）第 27、37、38、47 点。不改等级；资料一律虚构。
 */
import { Solar, LunarMonth } from 'lunar-javascript';
import { eventMonth } from '../server/almanac';
import { isGood } from '../src/domain/almanacShared';
import { KE_TYPES, afterBound, babyDays, candBound, finalize, finalizeProblems, newCommission, noCandWhy, orderWarnings, peopleOf, prevBound, zhaiNames, zhouTang, zhouTangText, type Commission } from '../src/domain/pro';

const at = (m: Record<string, string>) => (id: string) => m[id];

describe('第 38 点：新日课与改名', () => {
  it('宝宝日课：满月酒、剃胎头、百日，用选日子同名事项的规则（1.28.0 起百日接「百日宴」，判定仍同满月酒）', () => {
    expect(KE_TYPES.baobao.items.map((i) => [i.label, i.ruleEvent])).toEqual([['满月酒', 'manyue'], ['剃胎头', 'titai'], ['百日宴', 'bairi']]);
    expect(newCommission('baobao', '2027-03').items).toEqual(['manyue', 'titai', 'bairi']);
  });
  it('开业开店日课（D-0023 第 20 点合并）：签约→装修开工→安门→拜神入伙→开张，用现有事项规则', () => {
    expect(KE_TYPES.kaidian.items.map((i) => [i.label, i.ruleEvent])).toEqual([['签约交易', 'qiyue'], ['装修开工', 'zhuangxiu'], ['安门（装店门）', 'anmen'], ['拜神入伙', 'banjia'], ['开业开张', 'kaiye']]);
    for (const it of KE_TYPES.kaidian.items) expect(eventMonth('2027-03', it.ruleEvent!).days.length).toBe(31);
    const w = orderWarnings('kaidian', at({ qiyue: '2027-03-10', dongtu: '2027-03-05' }));
    expect(w[0].text).toBe('开业开店一般按签约交易、装修开工、安门、拜神入伙、开业开张的先后：现在装修开工（3月5日）排在了签约交易（3月10日）之前。');
  });
  it('「造葬日课」改名「建房安葬日课」', () => {
    expect(KE_TYPES.zaozang.label).toBe('建房安葬日课');
  });
});

describe('第 37 点（G-07）：后一件的候选只列前一件定的日子之后的', () => {
  it('装修入伙：取排在前面已定的最晚那一天，同一天可以', () => {
    const b = prevBound('zhuangxiu', 'anchuang', at({ dongtu: '2027-01-05', anzao: '2026-12-23' }));
    expect(b).toEqual({ date: '2027-01-05', strict: false, label: '「装修开工」（1月5日）' });
    expect(afterBound('2027-01-05', b)).toBe(true);
    expect(afterBound('2027-01-04', b)).toBe(false);
    expect(prevBound('zhuangxiu', 'dongtu', at({ anchuang: '2027-01-05' }))).toBeUndefined(); // 只管后一件，不管前一件
  });
  it('婚嫁：安床之后才嫁娶，不能同一天', () => {
    const b = prevBound('marriage', 'jiaqu', at({ anchuang: '2027-03-10', nacai: '2027-03-01' }))!;
    expect(b.strict).toBe(true);
    expect(afterBound('2027-03-10', b)).toBe(false);
    expect(afterBound('2027-03-11', b)).toBe(true);
  });
  it('宝宝：满月酒、剃胎头从满月那天起（同选日子），百日在满月之后', () => {
    const c: Commission = { ...newCommission('baobao', '2027-03'), zhuBirth: '2027-02-10' };
    expect(babyDays(c)).toEqual({ manyue: '2027-03-11', bairi: '2027-05-20' });
    expect(candBound(c, 'manyue', at({}))).toEqual({ date: '2027-03-11', strict: false, label: '满月（3月11日）' });
    // 第六轮 G-11：百日不早于出生第 100 天
    expect(candBound(c, 'bairi', at({ manyue: '2027-03-13' }))!.date).toBe('2027-05-20');
    expect(candBound({ ...c, zhuBirth: undefined }, 'manyue', at({}))).toBeUndefined();
  });
});

describe('第 37 点：家用版自定日期备注选填（G-39）、说法不吓人（G-66）', () => {
  const bad = eventMonth('2027-01', 'banjia').days.find((d) => !isGood(d))!;
  const c: Commission = { ...newCommission('ruzhai', '2026-12'), items: ['banjia'], choices: { banjia: { date: bad.date, custom: true } } };
  it('家用版不写备注也能定稿；职业版仍须写意见', () => {
    expect(finalizeProblems({ ...c, home: true })).toEqual([]);
    expect(finalizeProblems({ ...c, office: '某某堂', master: '某师傅' })[0]).toContain('须写明意见');
  });
  it('整年都犯的：说是整年的讲究，不是这些天不好', () => {
    const day = (date: string) => ({ date, zonghe: { tier: '平', key: [], yes: [], no: [], dengdi: null, why: [], xz: { cls: '山重', veto: ['房子朝向今年逢岁破'], minor: [], good: [], notes: [] } } }) as never;
    const t = noCandWhy([day('2026-12-10'), day('2026-12-11')], '2026-12-08', { type: 'kaiye', shan: '子' });
    expect(t).toContain('不是这些天本身不好');
    expect(t).not.toContain('所以没有合适的日子');
  });
});

describe('第 27、47 点：以谁为主', () => {
  const c: Commission = { ...newCommission('zhuangxiu', '2027-03'), office: '某某堂', master: '某师傅', zhuBirth: '1992-09-10', nvBirth: '1994-10-10', nvLead: true };
  it('以女主人为主：女主人当宅主，另一位叫男主人；快照记下', () => {
    expect(zhaiNames(c)).toEqual(['男主人', '女主人']);
    expect(zhaiNames({ ...c, nvLead: undefined })).toEqual(['宅主', '女主人']);
    expect(peopleOf(c, 'anmen').map(([w]) => w)).toEqual(['男主人', '女主人']);
    const good = eventMonth('2027-03', 'zhuangxiu').days.find(isGood)!;
    const v = finalize({ ...c, items: ['dongtu'], choices: { dongtu: { date: good.date } } }, () => good).finals[0];
    expect(v.nvLead).toBe(true);
    expect(finalize({ ...c, nvLead: undefined, items: ['dongtu'], choices: { dongtu: { date: good.date } } }, () => good).finals[0].nvLead).toBeUndefined();
  });
});

describe('第 38 点：嫁娶周堂（只作资料）', () => {
  // 《协纪辨方书》卷三十五逐日表：大月值翁姑 2、4、10、12、18、20、26、28；小月 4、6、12、14、20、22、28
  const WG = { big: [2, 4, 10, 12, 18, 20, 26, 28], small: [4, 6, 12, 14, 20, 22, 28] };
  const FUFU = [1, 7, 9, 15, 17, 23, 25]; // 值夫、值妇（与规则集里的提醒同一组日子）
  it('2027 年逐日：值翁姑的日子与原表一致，值夫妇的日子与规则集提醒一致', () => {
    let d = Solar.fromYmd(2027, 1, 1);
    for (let i = 0; i < 365; i++, d = d.next(1)) {
      const l = d.getLunar();
      const big = LunarMonth.fromYm(l.getYear(), l.getMonth()).getDayCount() === 30;
      const z = zhouTang(d.toYmd());
      expect(z.big).toBe(big);
      expect(['翁', '姑'].includes(z.pos)).toBe((big ? WG.big : WG.small).includes(l.getDay()));
      expect(['夫', '妇'].includes(z.pos)).toBe(FUFU.includes(l.getDay()));
      if (l.getDay() === 1) expect(z.pos).toBe(big ? '夫' : '妇');
    }
  });
  it('值翁姑说旧俗暂避；男方父母已不在的不必理会；值第堂厨灶说可用', () => {
    let d = Solar.fromYmd(2027, 3, 1);
    while (zhouTang(d.toYmd()).pos !== '翁') d = d.next(1);
    expect(zhouTangText(d.toYmd())).toMatch(/^周堂值翁（[大小]月从[夫妇][顺逆]数）：旧俗新人进门时，公公暂时出门回避/);
    expect(zhouTangText(d.toYmd(), true)).toContain('男方父母已不在，不必理会');
    while (zhouTang(d.toYmd()).pos !== '第') d = d.next(1);
    expect(zhouTangText(d.toYmd())).toContain('古书说可用');
  });
});
