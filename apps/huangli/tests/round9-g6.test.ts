/** 第九轮修6：服务器原句白话（不改等级、不改判定）。F1 丧事回避与「请师傅」、F2 页顶逐日句、F3 其他原句；「最多只算凶」不写在大凶下。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pickSource } from './pickSource';
import { eventMonth } from '../server/almanac';
import { HUIBI_HOME, HUIBI_HOME_CHULING, huibiOf, ziliaoOf } from '../server/b050';
import { todayZiliao } from '../server/today-extra';
import { dayFacts, judge } from '../server/yuxiaji';
import { tipKind } from '../src/domain/almanacShared';
import { plainCaution } from '../src/domain/plain';
import { say } from '../src/domain/say';

const shown = (c: string) => say(plainCaution(c));
const monthCautions = (ev: Parameters<typeof eventMonth>[1], mo: string) => [...new Set(eventMonth(mo, ev).days.flatMap((d) => d.cautions))];

describe('F1 丧事回避名目、「请师傅」一种说法', () => {
  it('的呼、太岁压说清是老规矩的名目；周堂不出单字「婿」「女夫」', () => {
    const f = dayFacts('2027-03-06'); // 移柩周堂值婿、葬日周堂值女夫
    const all = [...huibiOf('chubin', f), ...huibiOf('anzang', f)].join('｜');
    expect(all).toContain('（老规矩叫「的呼」）');
    expect(all).toContain('老规矩叫「太岁压」');
    expect(all).toContain('移柩周堂值「女婿」：过世的人的女婿避在门外');
    expect(all).toContain('葬日周堂值「女婿」');
    expect(all).not.toMatch(/（的呼）|值「婿」|的婿|女夫|每九年一轮/);
  });
  it('家庭版那一句和「没有算」的几句都说「在意的可以再请懂行的人看」，不叫人找师傅', () => {
    for (const s of [HUIBI_HOME, HUIBI_HOME_CHULING]) expect(s).toMatch(/按自家习惯；在意的可以再请懂行的人看）$/);
    const anzang = monthCautions('anzang', '2027-02').map(shown).join('｜');
    expect(anzang).toContain('另有勾绞、土禁、八座冰消等讲究，在意的可以再请懂行的人看');
    expect(anzang).not.toMatch(/请师傅/);
    // v2-T2 认亲结拜页顶
    expect(judge('jiebai', '2026-12-20').cautions.map(shown).join()).toContain('另有五离、八绝、天败等讲究，在意的可以再请懂行的人看');
  });
});

describe('F2 页顶不出「这天」「伪说」', () => {
  it('天贼、红纱、披麻、正绝烟火这几句纯说明照旧是 S 类（页顶说一次），读出来不带「这天」「伪说」，也不两个冒号连着', () => {
    const cs = [...monthCautions('anzang', '2027-02'), ...monthCautions('banjia', '2027-04'), ...monthCautions('zhuangxiu', '2027-03')].filter((c) => tipKind(c) === 'S');
    const want = ['天贼日各书排法不全一样', '红纱日这一条', '正绝烟火这一条'];
    for (const w of want) expect(cs.some((c) => c.startsWith(w)), w).toBe(true);
    for (const c of cs.filter((x) => want.some((w) => x.startsWith(w)))) {
      expect(shown(c), c).not.toMatch(/这天|伪说|^《剋择讲义》：[^：]+：/);
    }
  });
  it('「伪说」改成白话（大退、横天朱雀）；大退先说多数地方不忌，仍是只提醒的那一类', () => {
    const cs = [...monthCautions('anzang', '2027-02'), ...monthCautions('banjia', '2027-04')];
    expect(cs.join()).not.toContain('伪说');
    const dt = cs.find((c) => c.includes('大退日'))!;
    expect(dt).toContain('多数地方不忌，只有闽广一带避');
    expect(tipKind(dt)).toBe('J');
  });
});

describe('F3 其他原句', () => {
  it('求医：《千金要方》男女分开说时写明只管哪一方', () => {
    const cs = monthCautions('qiuyi', '2026-12');
    expect(cs).toContain('《千金要方》说女子看病避破日、巳日（只说女子，男子不论）；看病照常去，只提醒');
    expect(cs).toContain('《千金要方》说男子看病避除日、戌日（只说男子，女子不论）；看病照常去，只提醒');
  });
  it('《解梦灵书》说明是民间杂占书', () => {
    const cs = monthCautions('kaiye', '2027-01').filter((c) => c.includes('《解梦灵书》'));
    expect(cs.length).toBeGreaterThan(0);
    for (const c of cs) expect(c).toContain('民间杂占书《解梦灵书》');
  });
  it('安床周堂值凶：留意里不出「显曲传到此」，化解办法只进核对单资料', () => {
    const cs = monthCautions('anchuang', '2027-03').filter((c) => c.includes('安床周堂'));
    expect(cs.length).toBeGreaterThan(0);
    for (const c of cs) { expect(c).not.toMatch(/显曲|凶位/); expect(tipKind(c)).toBe('J'); }
    const d = eventMonth('2027-03', 'anchuang').days.find((x) => x.cautions.some((c) => c.includes('安床周堂')))!;
    expect(ziliaoOf('anchuang', dayFacts(d.date)).join()).toContain('贴黄纸写「显曲传到此」');
  });
  it('冬月卯日：臞仙吉凶日天罡与受死同位，两个名都说', () => {
    for (const d of ['2026-12-19', '2026-12-31']) expect(todayZiliao(d).sections.find((s) => s.id === 'zhuyue')!.now).toBe('「天罡」日（同一天也是「受死」日），凶，宜回避。');
    expect(todayZiliao('2027-01-18').sections.find((s) => s.id === 'zhuyue')!.now).toBe('「受死」日，凶，宜回避。');
  });
});

describe('大凶不说「最多只算凶」（v8-B2、v9-B1）', () => {
  const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
  it('选日子「和你家的配合」、推算房子朝向配日子按等级换说法', () => {
    expect(pickSource).toContain("const dx = !!j && tierOf(j) === '大凶';"); // 合并修2：同一处修2 写法（dx），意思不变
    expect(pickSource).toContain("capSay = dx ? '单这一条就不宜' : '最多只算凶'");
    expect(pickSource).toContain('dx ? "✕ 不宜：" : "✕ 不宜（最多只算凶）："');
    // 合并修5：推算房子朝向这句修5（T6）已改成按等级说哪一条，大凶说「这一天本身就是大凶」，不再有「最多算凶」
    expect(src('ui/dianji/Tools.tsx')).toContain("lv === '大凶' ? `几部古书合看，这一天本身就是大凶");
    expect(src('ui/dianji/Tools.tsx')).not.toContain("，这天最多算凶'"); // 注释里提到的不算
  });
});
