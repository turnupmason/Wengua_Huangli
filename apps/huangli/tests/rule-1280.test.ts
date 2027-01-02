/** 规则集 1.28.0（D-0024 第七轮裁决，R-YXJ-1R0-001～018）：各条正反、边界例。基线逐日变化见 tests/baseline.test.ts 第 26 项。 */
import { eventMonth, teaserOf } from '../server/almanac';
import { AO_SLOT, duizhaoOf, dongXi } from '../server/duizhao';
import { classOf, xiangzhuOf } from '../server/xiangzhu';
import { WANG_NO_UP } from '../server/zonghe';
import { dayFacts, judge, wangGuiOf } from '../server/yuxiaji';
import { EVENT_GROUPS, EVENT_LIST, RULESET, ruleOf, shuBackOf, tierOf, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { KE_TYPES } from '../src/domain/pro';
import { bookVote, plainXz, tierTrace } from '../src/domain/plain';
import { heedItems } from '../src/domain/share';
import { judgeMarriage } from '../server/yuxiaji';
import { rankMonth } from '../src/domain/rank';
import { searchEvents } from '../src/domain/eventSearch';
import { taishenDayHit, taishenMonthWarn, taishenPrefer, taishenRank } from '../src/domain/taishen';
import { pickArgs } from '../src/services/pickArgs';

type Ev = Parameters<typeof eventMonth>[1];
const day = (ev: Ev, d: string, c?: Parameters<typeof eventMonth>[2], zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(d.slice(0, 7), ev, c, zhu).days.find((x) => x.date === d)!;

it('规则集版本 1.28.0 起（1.29.0 见 rule-1290.test.ts）', () => expect(RULESET.version >= '1.28.0').toBe(true));

describe('第 1 点：《鳌头通书》专门名单与逐日表合成一票', () => {
  it('19 个说得到的入口（24 个鳌头入口里逐日表有名目的，加满月酒）', () => {
    const al = [...AO_SLOT].filter((e) => duizhaoOf('2026-12-01', e).mapped);
    expect(al.length + 1).toBe(20); // 满月酒按宴客开席判（ruleOf），宴客在内；1.29.0 加拾骨（启攒，《鳌头》发攒棺厝鸣吠对日），D-0025 第 17 点
    expect(AO_SLOT.has(ruleOf('manyue'))).toBe(true);
  });
  it('满月酒 2027-01-23：逐日表那一行标「合算一票」，不进说宜说忌；页面数票时算 merged', () => {
    const dz = duizhaoOf('2027-01-23', 'yanke');
    const ao = dz.books.find((b) => b.id === 'aotou')!;
    expect(ao.one).toBe(true);
    expect(ao.note).toContain('名单上面已经列了；它的逐日表说这天可以，以名单为准');
    expect(bookVote(ao, dz.books)).toBe('merged');
    const z = day('manyue', '2027-01-23').zonghe!;
    expect([...z.yes, ...z.no]).not.toContain('鳌头通书');
    expect(z.slot).toBe('鳌头通书');
  });
  // 1.43.0 换例：1 月 23 日天宁也算一票宜，成了上吉；2 月 14 日（甲子）仍是两部书说宜、逢赤口
  it('满月酒 2027-02-14：1.27.0 上吉（专门名单、逐日表各一票，3 票）→ 次吉（2 部书）；1.32.0 再逢赤口降一等', () => {
    const d = day('manyue', '2027-02-14');
    expect(duizhaoOf('2027-02-14', 'yanke').books.find((b) => b.id === 'aotou')!.one).toBe(true);
    // 1.32.0（D-0028 Q22）：这天赤口，宴客（满月酒同）降一等，次吉→平；几部书合看仍是次吉（base），票数照旧
    expect(d.zonghe!.base).toBe('次吉');
    expect(d.zonghe!.tier).toBe('平');
    expect(d.zonghe!.yes).toEqual(['玉匣记', '历学会通']);
  });
  it('反例：《玉匣记》有专篇的事（剃头、搬家）《鳌头》照算一票', () => {
    expect(duizhaoOf('2026-12-23', 'titou').books.find((b) => b.id === 'aotou')!.one).toBeUndefined();
    expect(duizhaoOf('2026-12-05', 'banjia').books.find((b) => b.id === 'aotou')!.one).toBeUndefined();
  });
});

describe('第 2 点：《董公》干支细判点名的事记票，「百事皆吉」不记', () => {
  it('搬家 2027-01-14（癸巳）：细判「娶亲、开张、出行、入宅…不宜」→ 记一票说不宜，次吉→平', () => {
    const dong = duizhaoOf('2027-01-14', 'banjia').books.find((b) => b.id === 'dong')!;
    expect(dong.verdict).toBe('忌');
    expect(dong.hits[0]).toMatch(/^干支细判：/);
    expect(day('banjia', '2027-01-14').zonghe!.tier).toBe('平'); // 1.43.0：「天宁」算一票宜，二宜一忌（原来一宜一忌是凶）
  });
  it('笼统「百事」「诸事」说忌照记（D-0010）；只笼统说吉的不记', () => {
    expect(dongXi('banjia', { xi: '诸事不利', xl: '凶' })).toEqual({ v: '忌', named: true });
    expect(dongXi('banjia', { xi: '天月二德、黄罗紫檀盖照，十全大吉；百事皆吉', xl: '上吉' })).toEqual({ v: '宜', named: false });
    expect(dongXi('banjia', { xi: '宜修造、入宅、婚姻、开张、出行', xl: '吉' })).toEqual({ v: '宜', named: true });
  });
  it('只笼统说吉的那天（签约 2027-01-20 己亥「诸事可用」）：不算票，页面如实说没算票（unvoted）', () => {
    const dong = duizhaoOf('2027-01-20', 'qiyue').books.find((b) => b.id === 'dong')!;
    expect([dong.verdict, dong.xi]).toEqual(['未提', '宜']);
    expect(dong.note).toContain('没说到这件事，没算进去');
    expect(day('qiyue', '2027-01-20').zonghe!.unvoted).toContain('没说到这件事');
    // 同一句点名的事（修造「起造营为百事皆吉」）记票
    expect(duizhaoOf('2026-12-27', 'xiuzao').books.find((b) => b.id === 'dong')!.verdict).toBe('宜');
  });
});

describe('第 3 点：只写「破土」不算赞成安葬；另加入殓、出殡（移柩）', () => {
  it('安葬 2027-01-15：书里只宜「破土」的不算说可以，平→凶；说忌破土的照算', () => {
    const dz = duizhaoOf('2027-01-15', 'anzang');
    expect(dz.books.some((b) => b.note?.includes('没写「安葬」，不能算它说可以安葬'))).toBe(true);
    expect(dz.books.every((b) => b.verdict !== '宜' || b.hits.some((h) => h.includes('安葬')))).toBe(true);
    expect(day('anzang', '2027-01-15').zonghe!.tier).toBe('凶');
  });
  it('入殓、出殡在丧葬组、在选事里；出处《永吉通书》卷十三', () => {
    expect(EVENT_GROUPS.find((g) => g.label === '丧葬')!.ids).toEqual(expect.arrayContaining(['rulian', 'chubin']));
    expect(EVENT_LIST.map((e) => e.id)).toEqual(expect.arrayContaining(['rulian', 'chubin', 'bairi']));
    expect(day('chubin', '2026-12-05').zonghe!.slot).toBe('永吉通书');
    expect(classOf('rulian')).toBe('葬事');
    expect(classOf('chubin')).toBe('葬事');
  });
  it('出殡忌破、平、收日，重丧，巳亥重复；入殓忌重丧、巳亥重复，不忌破平收（另照百事忌）', () => {
    const f = (d: string) => dayFacts(d);
    expect(judge('chubin', '2026-12-06').ji.some((x) => x.startsWith('平日'))).toBe(true); // 平日
    expect(judge('rulian', '2026-12-06').ji.some((x) => x.startsWith('平日'))).toBe(false);
    expect(judge('rulian', '2026-12-04').ji).toContain('重丧日（十月壬日）：殡殓所忌'); // 壬子
    expect(f('2026-12-04').ganzhi).toBe('壬子');
    const si = eventMonth('2026-12', 'rulian').days.find((x) => x.ganzhi[1] === '巳')!;
    expect(si.ji.some((x) => x.startsWith('重复日'))).toBe(true);
  });
  it('只列忌、不列宜：《永吉》那一栏最多「吉」；上吉只在九星能解诸凶、又有《臞仙》说宁的日子（各书无名目的事两部即上吉，同 1.13.0）', () => {
    for (const ev of ['rulian', 'chubin'] as Ev[])
      for (const d of eventMonth('2027-03', ev).days)
        if (d.zonghe!.tier === '上吉') expect([d.reasons.some((r) => r.startsWith('九星值')), d.zonghe!.yes.length, d.zonghe!.mapped], `${ev} ${d.date}`).toEqual([true, 2, false]);
  });
  it('填了过世的人：出殡忌入座日（寅年生忌丁亥）、冲过世的人降一等；入殓忌落枕空亡（寅年生忌子丑日）', () => {
    const d = day('chubin', '2027-01-08', undefined, { wang: '丙寅' });
    expect(d.ganzhi).toBe('丁亥');
    // 1.29.0（D-0025 第 4 点）：入座日（正八座）改按当年年支、人人都算，不再按过世的人的生年（R-YXJ-1S0-004）
    expect(d.zonghe!.xz!.veto.some((v) => v.startsWith('入座日'))).toBe(false);
    // 1.29.0（D-0025 第 10 点，R-YXJ-1S0-010）：落枕空亡只纳音剋命的两个干支（丙寅命：丙子、丁丑）不选，同支其余只提醒
    const r = day('rulian', '2026-12-04', undefined, { wang: '丙寅' });
    expect(r.zonghe!.xz!.veto).toEqual([]);
    expect(r.zonghe!.xz!.notes.some((n) => n.startsWith('落枕空亡'))).toBe(true);
    const bz = eventMonth('2027-02', 'rulian', undefined, { wang: '丙寅' }).days.find((x) => x.ganzhi === '丙子' || x.ganzhi === '丁丑')!;
    expect(bz.zonghe!.xz!.veto.some((v) => v.startsWith('落枕空亡'))).toBe(true);
    // 冲过世的人（申日冲寅）：出殡降一等、入殓只提醒
    const sh = eventMonth('2027-01', 'chubin', undefined, { wang: '丙寅' }).days.find((x) => x.ganzhi[1] === '申' && x.ganzhi[0] !== '庚')!; // 庚申天克地冲另算不选
    expect(sh.zonghe!.xz!.minor).toEqual(['日支申冲亡命本命寅']);
    const sr = day('rulian', sh.date, undefined, { wang: '丙寅' });
    // 1.30.0（D-0026，ZHENGLI 16B-23，R-YXJ-1T0-007）：这句后面加「能避就避」
    expect(sr.zonghe!.xz!.notes.some((n) => n.startsWith('只提醒：日支申冲亡命本命寅'))).toBe(true);
  });
  it('搜索：入殓、大殓到「入殓」；出殡、移柩、发引到「出殡（移柩）」与安葬', () => {
    expect(searchEvents('入殓').hits.map((h) => h.id)).toEqual(['rulian']);
    expect(searchEvents('移柩').hits.map((h) => h.id)).toEqual(['chubin', 'anzang']);
    expect(searchEvents('下葬').hits[0].id).toBe('anzang');
  });
});

describe('第 4 点：出行、搬家逢往亡，和我家相合不升回', () => {
  it('出行 2026-12-26（往亡）属虎戊寅：日支戌三合，1.27.0 升一等再降成平进候选；现在不升，降成凶', () => {
    expect(wangGuiOf(dayFacts('2026-12-26'))).toEqual(expect.arrayContaining(['往亡']));
    const d = day('chuxing', '2026-12-26', undefined, { gz: '戊寅' });
    expect(d.zonghe!.xz!.good).toContain('日支戌与本命寅三合');
    expect(d.zonghe!.why).toContain(WANG_NO_UP);
    expect(d.zonghe!.tier).toBe('凶');
    expect(tierTrace(d).text).toContain('但这天逢往亡、气往亡，不升等');
  });
  it('追加（创始人 2026-12-12）：归忌一并管——出行 2027-05-22（归忌）属虎戊寅相合不升回', () => {
    expect(wangGuiOf(dayFacts('2027-05-22'))).toEqual(['归忌']);
    const d = day('chuxing', '2027-05-22', undefined, { gz: '戊寅' });
    expect(d.zonghe!.why).toContain(WANG_NO_UP);
    expect(tierTrace(d).text).toContain('但这天逢归忌，不升等');
  });
  it('反例：不逢往亡、归忌的相合日照升；嫁娶不走这一条', () => {
    const m = eventMonth('2026-12', 'chuxing', undefined, { gz: '戊寅' }).days;
    for (const d of m) if (!wangGuiOf(dayFacts(d.date)).length) expect(d.zonghe!.why, d.date).not.toContain(WANG_NO_UP);
  });
});

describe('第 5 点：百日宴入口，判定同满月酒', () => {
  it('逐日同满月酒（2027 全年）', () => {
    for (const mo of ['2027-02', '2027-08']) expect(eventMonth(mo, 'bairi').days.map((d) => tierOf(d))).toEqual(eventMonth(mo, 'manyue').days.map((d) => tierOf(d)));
  });
  it('宝宝日课「百日」接百日宴；搜索「百日宴」「百天」到百日宴', () => {
    expect(KE_TYPES.baobao.items.find((i) => i.id === 'bairi')!.ruleEvent).toBe('bairi');
    expect(searchEvents('百日宴').hits.map((h) => h.id)).toEqual(['bairi']);
    expect(searchEvents('百天').hits.map((h) => h.id)).toEqual(['bairi']);
  });
  it('「我家」有孩子：从出生第 100 天起挑（同满月酒从满月起）', () => {
    const jia = { kids: [{ name: '糯米', birth: '2026-11-10' }] };
    const a = pickArgs({ event: 'bairi', jia, today: '2026-12-12', bride: '', groom: '', whoSel: null });
    expect(a.kid?.name).toBe('糯米');
    expect(a.zhu?.gz).toBe('丙午');
  });
});

describe('第 6 点：头七、做七、祭祀填了过世的人，按亡命算（同葬事）', () => {
  it('填了过世的人：类别葬事，主事人的羊刃、旬空不再降等；没填照旧按主事人', () => {
    expect(classOf('jisi')).toBe('通用');
    expect(classOf('jisi', { wang: '丙寅' })).toBe('葬事');
    let diff = 0;
    for (const d of eventMonth('2026-12', 'jisi', undefined, { gz: '甲子' }).days) {
      if (!d.zonghe!.xz?.minor.length) continue;
      const w = day('jisi', d.date, undefined, { gz: '甲子', wang: '丙寅' });
      expect(w.zonghe!.xz!.cls).toBe('葬事');
      expect(w.zonghe!.xz!.minor.some((x) => /羊刃|旬空|四煞/.test(x))).toBe(false);
      if (tierOf(w) !== tierOf(d)) diff++;
    }
    expect(diff).toBeGreaterThan(0);
  });
  it('过世的人天克地冲照不选；单冲只提醒（不是安葬）', () => {
    const f = dayFacts('2026-12-02');
    const x = xiangzhuOf('2026-12-02', 'jisi', f, { wang: `${'甲乙丙丁戊己庚辛壬癸'[('甲乙丙丁戊己庚辛壬癸'.indexOf(f.gan) + 6) % 10]}${'子丑寅卯辰巳午未申酉戌亥'[('子丑寅卯辰巳午未申酉戌亥'.indexOf(f.zhi) + 6) % 12]}` });
    expect(x.veto.length).toBe(1);
  });
  it('选日子：祭祀拜神填了过世的人才发 wang，不发坟的坐山；没填照旧按我家', () => {
    const jia = { birth: '1984-05-01', nvBirth: '1986-03-02' };
    const a = pickArgs({ event: 'jisi', jia, today: '2026-12-12', bride: '', groom: '', whoSel: null, fen: '子', wangBirth: '1938-04-05' });
    expect(a.zhu).toMatchObject({ wang: '戊寅' });
    expect(a.zhu?.fen).toBeUndefined();
    const b = pickArgs({ event: 'jisi', jia, today: '2026-12-12', bride: '', groom: '', whoSel: null, fen: '子' });
    expect(b.zhu?.wang).toBeUndefined();
    expect(b.zhu?.gz).toBe('甲子');
  });
});

describe('第 7、13 点：家有孕妇，安床日胎神在床同级排后；安灶胎神在灶的月份同安床', () => {
  const fake = (date: string, lunarLabel: string, ganzhi: string): AlmanacJudgedData => ({ date, lunarLabel, ganzhi, level: '吉', reasons: [], cautions: [], ji: [], jianchu: '成', zonghe: { tier: '上吉', key: [0, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0], yes: [], no: [], dengdi: null, why: [] } }) as AlmanacJudgedData;
  it('先后：没碰上 2 ＞ 日胎神在床 1 ＞ 月胎神 0；安灶只看月份', () => {
    const bed = '癸巳'; // 《剋择讲义》六十甲子日胎神：癸巳占房床
    expect(taishenDayHit(bed, 'anchuang')).toBe(true);
    expect(taishenRank('冬月初九', bed, 'anchuang')).toBe(1);
    const zao = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'].find((m) => taishenMonthWarn(`${m}月初一`, 'anzao'))!;
    expect(taishenRank(`${zao}月初一`, '甲子', 'anzao')).toBe(0);
    expect(taishenRank(`${zao}月初一`, bed, 'anzao')).toBe(0);
  });
  it('安床：同为上吉，日胎神在床那天排在后面，最吉换成没碰上的；理由说「同级排后」', () => {
    const lab = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'].find((m) => !taishenMonthWarn(`${m}月初一`, 'anchuang'))!;
    const a = fake('2027-03-01', `${lab}月初一`, '癸巳');
    const b = fake('2027-03-02', `${lab}月初二`, '甲午');
    expect(taishenRank(b.lunarLabel, b.ganzhi, 'anchuang')).toBe(2);
    const r = rankMonth([a, b], true, taishenPrefer('anchuang'));
    expect(r.best.map((d) => d.date)).toEqual(['2027-03-02']);
    expect(r.behind[0].why).toBe('「上吉」，但这天胎神正在床（家有孕妇），有别的日子就先选别的'); // D-0037 Q2 B 起跨档排后（原「安床同级排后」）
  });
  it('只剩日胎神在床的上吉时，仍当最吉（只排后、不让位）', () => {
    const lab = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'].find((m) => !taishenMonthWarn(`${m}月初一`, 'anchuang'))!;
    const a = fake('2027-03-01', `${lab}月初一`, '癸巳');
    expect(rankMonth([a], true, taishenPrefer('anchuang')).best.map((d) => d.date)).toEqual(['2027-03-01']);
  });
  it('免费预告同一挑法（安灶胎神月有别的上吉、次吉时不当最好）', () => {
    for (const mo of ['2027-01', '2027-04', '2027-07', '2027-10']) {
      const t = teaserOf(mo, 'anzao', undefined, null, undefined, undefined, true);
      const all = eventMonth(mo, 'anzao').days.filter((d) => (d.zonghe!.tier === '上吉' || d.zonghe!.tier === '次吉'));
      const alt = all.some((d) => !taishenMonthWarn(d.lunarLabel, 'anzao'));
      if (t.best && alt) expect(taishenMonthWarn(eventMonth(mo, 'anzao').days.find((d) => d.date === t.best!.date)!.lunarLabel, 'anzao'), mo).toBe('');
    }
  });
});

describe('第 16 点：婚嫁农历七月（鬼月）、中元同级排后', () => {
  it('鬼月的婚嫁日排序键第一项比别的俗忌日再低一位；别的事不变', () => {
    const c = { bride: '子', groom: '寅' };
    const m = eventMonth('2027-08', 'jiaqu', c).days;
    const gui = m.filter((d) => d.cautions.some((x) => /^民间习俗：(七月十五|农历七月)/.test(x)));
    expect(gui.length).toBeGreaterThan(0);
    for (const d of gui) expect(d.zonghe!.key[0], d.date).toBeLessThanOrEqual(-2);
    const yk = eventMonth('2027-08', 'yanke').days.filter((d) => d.cautions.some((x) => /^民间习俗：农历七月/.test(x)));
    for (const d of yk) expect(d.zonghe!.key[0], d.date).toBeGreaterThanOrEqual(shuBackOf(d).length ? -2 : -1); // D-0037 Q3：宴客赤口、破家日另排后一位
  });
});

describe('第 18 点：准备结婚的一对，一个人办的事只看本人', () => {
  const jia = { engaged: true, birth: '1996-05-01', nvBirth: '1997-03-02' };
  it('签约、出行：不发另一位（时辰不避另一位）；婚嫁以外的两人的事（搬家、安床）仍两人都看', () => {
    for (const ev of ['qiyue', 'chuxing'] as const) expect(pickArgs({ event: ev, jia, today: '2026-12-12', bride: '', groom: '', whoSel: null }).zhu?.nv, ev).toBeUndefined();
    for (const ev of ['banjia', 'anchuang'] as const) expect(pickArgs({ event: ev, jia, today: '2026-12-12', bride: '', groom: '', whoSel: null }).zhu?.nv, ev).toBeTruthy();
  });
  // D-0037 追加（创始人 2026-12-20）：签约改为「为谁办」，已婚夫妻也只按去办的那一位；没选时给通用结论。原反例「已婚夫妻签约照旧两人都看（D-0019）」改用开业
  it('反例：已婚夫妻开业照旧两人都看（D-0019）；签约改为选为谁办', () => {
    expect(pickArgs({ event: 'kaiye', jia: { ...jia, engaged: false }, today: '2026-12-12', bride: '', groom: '', whoSel: null }).zhu?.nv).toBeTruthy();
    expect(pickArgs({ event: 'qiyue', jia: { ...jia, engaged: false }, today: '2026-12-12', bride: '', groom: '', whoSel: null }).zhu).toBeUndefined();
    expect(pickArgs({ event: 'qiyue', jia: { ...jia, engaged: false }, today: '2026-12-12', bride: '', groom: '', whoSel: -2 }).zhu?.nv).toBeUndefined();
  });
});

describe('第 19 点追加：本命日只提醒、不改等级', () => {
  it('搬家、竖造、上任：日柱与主事人生年同干支（戊寅生逢戊寅日 2026-12-30）出一句；不降等', () => {
    for (const ev of ['banjia', 'xiuzao', 'shangren'] as Ev[]) {
      const d = day(ev, '2026-12-30', undefined, { gz: '戊寅' });
      const n = d.zonghe!.xz!.notes.find((x) => x.startsWith('本命日'))!;
      expect(n, ev).toBeTruthy();
      expect([...d.zonghe!.xz!.veto, ...d.zonghe!.xz!.minor].some((x) => x.includes('本命日'))).toBe(false);
      const t = plainXz(n, false, false, { 寅: '阿凯' });
      expect(t).toMatch(/^这天是阿凯（属虎）的本命日（干支和出生年一样，都是戊寅）：《鳌头通书》等部分通书说(入宅|竖造|上官)忌本命日，《协纪辨方书》不作通忌，只提醒$/);
      // 分享「要留意」同一句
      expect(heedItems(d, [], { owners: { 寅: '阿凯' } }).map((x) => x.text)).toContain(t);
    }
  });
  it('反例：签约、看病、祭祀不加；只同地支（甲寅、庚寅日）不算；没填生年不算', () => {
    for (const ev of ['qiyue', 'qiuyi', 'jisi'] as Ev[]) expect(day(ev, '2026-12-30', undefined, { gz: '戊寅' }).zonghe!.xz?.notes.some((x) => x.startsWith('本命日')) ?? false, ev).toBe(false);
    for (const d of eventMonth('2027-01', 'banjia', undefined, { gz: '戊寅' }).days.filter((x) => x.ganzhi[1] === '寅')) expect(d.zonghe!.xz!.notes.some((x) => x.startsWith('本命日')), d.date).toBe(d.ganzhi === '戊寅');
    expect(day('banjia', '2026-12-30').zonghe!.xz).toBeUndefined();
  });
});

describe('第 19 点追加：自刑不算（婚嫁对新人的相刑提醒）', () => {
  it('男方属鸡逢酉日不再出「相刑」提醒；子刑卯照旧', () => {
    const c = { bride: '卯', groom: '酉' };
    const you = eventMonth('2027-01', 'jiaqu', c).days.find((d) => d.ganzhi[1] === '酉')!;
    expect(judgeMarriage(dayFacts(you.date), c).cautions.some((x) => x.includes('男方本命（属鸡）相刑'))).toBe(false);
    const zi = eventMonth('2027-01', 'jiaqu', c).days.find((d) => d.ganzhi[1] === '子')!;
    expect(judgeMarriage(dayFacts(zi.date), c).cautions.some((x) => x.includes('女方本命（属兔）相刑'))).toBe(true);
  });
});
