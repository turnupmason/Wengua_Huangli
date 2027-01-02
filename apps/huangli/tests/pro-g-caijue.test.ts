/**
 * 出日课：第三轮裁决「按建议执行」（D-0020）G-01、G-06、G-09、G-14、G-32 第一步。不改判定；资料一律虚构。
 */
import { eventMonth } from '../server/almanac';
import { isGood, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { chongLine, clientReasons, cnDate, exportText, finalize, finalizeProblems, importText, listSay, loadCommissions, newCommission, orderWarnings, saveCommission, type Commission } from '../src/domain/pro';

const base = (): Commission => ({ ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'] });

describe('G-01 师傅自定日期', () => {
  const bad = eventMonth('2027-01', 'banjia').days.find((d) => !isGood(d))!;
  it('自定的日子须写意见；写了才能定稿，快照标「师傅自定」并照存判语', () => {
    const c = { ...base(), choices: { banjia: { date: bad.date, custom: true } } };
    expect(finalizeProblems(c)).toContain('入宅（搬家入宅）是自定的日子，须写明意见：填在这一项的「师傅意见」栏');
    const v = finalize({ ...c, choices: { banjia: { ...c.choices.banjia, note: '宅主另有安排（示例）' } } }, () => bad).finals[0];
    expect(v.items[0].dateSource).toBe('师傅自定');
    expect(v.items[0].judged?.zonghe?.tier).toBe(bad.zonghe?.tier);
    expect(v.items[0].note).toBe('宅主另有安排（示例）');
  });
  it('旧数据没有 custom：仍是规则候选，不要求意见', () => {
    const good = eventMonth('2026-12', 'banjia').days.find(isGood)!;
    const c = { ...base(), choices: { banjia: { date: good.date } } };
    expect(finalizeProblems(c)).toEqual([]);
    expect(finalize(c, () => good).finals[0].items[0].dateSource).toBe('规则候选');
  });
});

describe('G-06 冲煞加岁数', () => {
  it('虚岁按办事那年（立春换年）算，取最近一轮', () => {
    // 2027-02-04 甲寅日冲戊申，丁未年：1968 年生，虚岁 60
    // 第五轮 G-69、G-74：不说「回避」；再大一轮到 100 岁也列
    // 第八轮 K13-4、R12（k18-T8、x19-T2、w2-T5）：和今日页同一套——两个正冲干支都列，九十岁以上不列
    expect(chongLine('2027-02-04')).toBe('冲猴（戊申、庚申正冲），煞北，属猴 48、60 岁的人当天多留意');
    expect(chongLine('2027-03-06')).toMatch(/^冲\S（\S\S、\S\S正冲），煞[东南西北]，属\S \d+(、\d+)* 岁的人当天多留意$/);
  });
  it('红单日期写汉字', () => {
    expect(cnDate('2027-03-15')).toBe('二〇二七年三月十五日');
    expect(cnDate('2026-12-20')).toBe('二〇二六年十二月二十日');
    expect(cnDate('2027-01-31')).toBe('二〇二七年一月三十一日');
  });
});

describe('G-09 客户单理由', () => {
  it('最多两条；不印九星长句、大利月、名字带「煞」「杀」的；吉神在前', () => {
    const d = eventMonth('2027-05', 'jiaqu', { bride: '丑', groom: '巳' }).days.find((x) => x.date === '2027-05-24')!;
    const rs = clientReasons(d);
    expect(rs.length).toBeGreaterThan(0);
    expect(rs.length).toBeLessThanOrEqual(2);
    expect(rs.join('')).not.toMatch(/煞|杀|利月|九星/);
    expect(rs[0]).toContain('母仓');
  });
  it('名字带「煞」的吉神去掉，其余照列；都没有时说几部古书说可以', () => {
    const z = (why: string[], yes: string[] = []) => ({ level: '次吉', reasons: [], zonghe: { tier: '次吉', key: [], yes, no: [], dengdi: null, why: ['说宜：无', ...why] } }) as unknown as AlmanacJudgedData;
    expect(clientReasons(z(['大吉神：天德、月煞', '黑道，角木蛟（吉）']))).toEqual(['这天有天德吉神', '值日的角宿古书说吉利']);
    expect(clientReasons(z([], ['玉匣记', '鳌头通书']))).toEqual(['说到的 2 部古书都说可以']); // 第十一轮 r20-3：和排期页同一句（plainVotes）
  });
  it('师傅删改的存进快照（去空、最多两条）；没改用建议', () => {
    const good = eventMonth('2026-12', 'banjia').days.find(isGood)!;
    const edited = finalize({ ...base(), choices: { banjia: { date: good.date, reasons: [' 宅主喜欢这天（示例） ', ''] } } }, () => good).finals[0];
    expect(edited.items[0].clientReasons).toEqual(['宅主喜欢这天（示例）']);
    const dflt = finalize({ ...base(), choices: { banjia: { date: good.date } } }, () => good).finals[0];
    expect(dflt.items[0].clientReasons).toEqual(clientReasons(good).map(listSay));
  });
});

describe('G-14 婚嫁次序提醒', () => {
  const at = (d: Record<string, string>) => (id: string) => d[id];
  it('过大礼应早于安床；安床离婚期超过 7 天提醒一句，7 天以内不提醒', () => {
    expect(orderWarnings('marriage', at({ nacai: '2027-03-10', anchuang: '2027-03-08' }))[0].text).toContain('纳采（过大礼）应早于安床');
    const far = orderWarnings('marriage', at({ anchuang: '2027-03-01', jiaqu: '2027-03-17' }));
    expect(far).toHaveLength(1);
    // 第八轮 K8-6（z15-T4）：不说「可不必理会」
    expect(far[0].text).toBe('安床定在3月1日，离嫁娶（3月17日）有 16 天：通常婚前几天安床，按当地习惯早些安床也可以。');
    expect(orderWarnings('marriage', at({ anchuang: '2027-03-10', jiaqu: '2027-03-17' }))).toEqual([]);
  });
});

describe('G-32 馆址电话、导出导入', () => {
  beforeEach(() => localStorage.clear());
  it('馆址、电话填了才进快照（旧定稿内容不变）', () => {
    const good = eventMonth('2026-12', 'banjia').days.find(isGood)!;
    const c = { ...base(), choices: { banjia: { date: good.date } } };
    expect('addr' in finalize(c, () => good).finals[0]).toBe(false);
    const v = finalize({ ...c, addr: '某某路某号（虚构）', phone: '000-0000' }, () => good).finals[0];
    expect([v.addr, v.phone]).toEqual(['某某路某号（虚构）', '000-0000']);
  });
  it('导出再导入：换机后委托齐全；本机已有同号的不覆盖；认不出的不收', () => {
    const a = { ...base(), id: 'K20261208-AAAA', client: '甲先生（虚构）' };
    const old = { ...a, id: 'K20261208-BBBB' } as Partial<Commission>;
    delete old.fen; // 旧数据没有新字段也收
    const text = exportText([a, old as Commission]);
    expect(importText(text)).toEqual({ added: 2, skipped: 0, bad: 0, long: 0, ok: true });
    expect(loadCommissions().map((c) => c.id).sort()).toEqual(['K20261208-AAAA', 'K20261208-BBBB']);
    saveCommission({ ...a, client: '本机改过（虚构）' });
    const r = importText(JSON.stringify({ commissions: [a, { id: 'x', type: 'toString' }, 'junk'] }));
    expect(r).toEqual({ added: 0, skipped: 1, bad: 2, long: 0, ok: true });
    expect(loadCommissions().find((c) => c.id === a.id)!.client).toBe('本机改过（虚构）');
    expect(importText('不是 JSON')).toBeNull();
    expect(importText('{"a":1}')).toBeNull();
  });
});
