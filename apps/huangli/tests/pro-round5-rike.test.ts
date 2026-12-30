/**
 * 出日课：第四轮裁决（D-0021）G-57、第 28 点（家用版 G-05、另有不宜 G-08 u3、装修入伙日课 G-09／F-25／F-29）。不改判定；资料一律虚构。
 */
import { eventMonth } from '../server/almanac';
import { isGood } from '../src/domain/almanacShared';
import { BUYI, KE_TYPES, finalize, finalizeProblems, newCommission, orderWarnings, peopleOf, zhuWho, type Commission } from '../src/domain/pro';

const at = (m: Record<string, string>) => (id: string) => m[id];

describe('G-57 纳采与安床同一天', () => {
  it('同一天不提醒，纳采晚于安床仍提醒', () => {
    // 第八轮 K2-5（z5-B7）：同一天给一句提醒（一般先过大礼再安床，按当地习惯同一天也可以），不当排反
    expect(orderWarnings('marriage', at({ nacai: '2027-03-10', anchuang: '2027-03-10' })).map((x) => x.text)).toEqual(['纳采（过大礼）和安床定在同一天（3月10日）：一般先过大礼、再安床，按当地习惯同一天办也可以。']);
    expect(orderWarnings('marriage', at({ nacai: '2027-03-11', anchuang: '2027-03-10' }))[0].text).toContain('过大礼（纳采）应早于安床');
  });
});

describe('G-05 家用版', () => {
  const good = eventMonth('2026-12', 'banjia').days.find(isGood)!;
  const c: Commission = { ...newCommission('ruzhai', '2026-12'), items: ['banjia'], choices: { banjia: { date: good.date } } };
  it('不是家用版仍要馆号、署名；家用版选填，快照记 home', () => {
    expect(finalizeProblems(c)).toEqual(['请填写馆号', '请填写师傅署名']);
    expect(finalizeProblems({ ...c, home: true })).toEqual([]);
    expect(finalize({ ...c, home: true }, () => good).finals[0].home).toBe(true);
    expect(finalize({ ...c, office: '某某堂', master: '某师傅' }, () => good).finals[0].home).toBeUndefined();
  });
});

describe('G-08 u3 另有不宜', () => {
  const bad = eventMonth('2027-01', 'banjia').days.find((d) => !isGood(d))!;
  const c: Commission = { ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'] };
  it('自定日勾了才印；候选里的吉日勾了也不印；候选日因时辰成了凶的照印（第六轮 G-66）', () => {
    const v = finalize({ ...c, choices: { banjia: { date: bad.date, custom: true, note: '另有安排（示例）', buyi: true } } }, () => bad).finals[0];
    expect(v.items[0].buyi).toBe(true);
    expect(BUYI).toBe('此日另有不宜，经师傅权衡选定');
    const good = eventMonth('2027-01', 'banjia').days.find(isGood)!;
    expect(finalize({ ...c, choices: { banjia: { date: good.date, buyi: true } } }, () => good).finals[0].items[0].buyi).toBeUndefined();
    // 第八轮 K8-3：职业版默认不勾，要印再勾；家用版照旧默认印
    expect(finalize({ ...c, choices: { banjia: { date: bad.date } } }, () => bad).finals[0].items[0].buyi).toBeUndefined();
    expect(finalize({ ...c, home: true, choices: { banjia: { date: bad.date } } }, () => bad).finals[0].items[0].buyi).toBe(true);
  });
});

describe('装修入伙日课', () => {
  it('动土→安门→安灶→入宅→安床，用现有事项规则，新建默认全选', () => {
    expect(KE_TYPES.zhuangxiu.items.map((i) => i.ruleEvent)).toEqual(['zhuangxiu', 'anmen', 'anzao', 'banjia', 'anchuang']);
    expect(newCommission('zhuangxiu', '2027-03').items).toEqual(['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang']);
    for (const it of KE_TYPES.zhuangxiu.items) expect(eventMonth('2027-03', it.ruleEvent!).days.length).toBe(31);
  });
  it('排反了提醒（相邻已定的两项比，同一天不算反；没定的跳过）', () => {
    const ok = { dongtu: '2027-03-01', anmen: '2027-03-01', anzao: '2027-04-20', banjia: '2027-04-20', anchuang: '2027-04-22' };
    // 第八轮 F29、K11-2（w2-B1）：没填工期、安门和装修开工同一天，提醒一句（先后不算反）
    // 没答工期的按两个月算（盲审五）：入宅离开工 50 天，也提醒
    expect(orderWarnings('zhuangxiu', at(ok)).map((x) => x.ids)).toEqual([['dongtu', 'banjia'], ['dongtu', 'anmen']]);
    expect(orderWarnings('zhuangxiu', at(ok), false, 30)).toEqual([]);
    const w = orderWarnings('zhuangxiu', at({ ...ok, anmen: '2027-02-20' }), false, 30);
    expect(w.map((x) => x.ids)).toEqual([['dongtu', 'anmen']]);
    expect(w[0].text).toContain('安门（装大门）（2月20日）排在了装修开工（3月1日）之前');
    expect(orderWarnings('zhuangxiu', at({ dongtu: '2027-05-01', banjia: '2027-04-20' })).map((x) => x.ids)).toEqual([['dongtu', 'banjia']]);
    // 入宅后很久才安床，同入宅日课一样提醒
    expect(orderWarnings('zhuangxiu', at({ banjia: '2027-04-01', anchuang: '2027-04-26' }))[0].text).toContain('之后 25 天');
  });
  it('同入宅日课看宅主与女主人', () => {
    const c: Commission = { ...newCommission('zhuangxiu', '2027-03'), zhuBirth: '1988-05-05', nvBirth: '1990-06-06' };
    expect(peopleOf(c, 'anzao').map(([w]) => w)).toEqual(['宅主', '女主人']);
    expect(zhuWho('zhuangxiu')).toBe('宅主');
  });
});
