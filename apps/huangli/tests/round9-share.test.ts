/**
 * 第九轮修复组「修4 分享与落地页」（S1–S7）：只改说法、链接短码与折行，不改等级。每条照原报告的资料走一遍。
 */
import { describe, expect, it } from 'vitest';
import { basisOf, eventMonth } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { type AlmanacJudgedData, type Couple, type EventId, type ZiliaoHour, type Zhu } from '../src/domain/almanacShared';
import { babyDayHours, banquetLine, dayShareLines, detailCautions, heedFromCodes, heedPlain, hoursLine, jiBody, minorWay, shareText, snapChongLine, spouseWay, todayHoursLine, todayShare, todayShareText, type DayShareOpts } from '../src/domain/share';
import { cutNote, NOTE_MAX, wrapRows } from '../src/domain/shareImage';

const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => (eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]).find((x) => x.date === d)!;
const opts = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu, x: Partial<DayShareOpts> = {}) =>
  ({ date: d, eventLabel: ev, judged: day(ev, d, couple, zhu), hours: basisOf(d, ev, couple, zhu).hours, ev, shan: zhu?.shan, couple, ...x }) as DayShareOpts & { judged: AlmanacJudgedData };
const ME = (_gz: string, zhi: string) => ({ jiaWord: '我', single: true, fam: '我', owners: { [zhi]: '我' } });

describe('S1 升降一句的收尾和等级同向', () => {
  it('k1-B2 婚嫁 2027-02-21（次吉→上吉）：不说「好坏相抵」，说「总的还是好一些」', () => {
    const t = shareText(opts('jiaqu', '2027-02-21', { bride: '亥', groom: '酉', brideGz: '乙亥', groomGz: '癸酉' }, undefined, { jiaWord: '新人' }));
    expect(t).toContain('上吉');
    expect(t).toContain('总的还是好一些；不看家里的情况时是「次吉」');
    expect(t).not.toContain('好坏相抵');
  });
  it('k11-B3 婚嫁 2027-02-26（不看家里是平、结论次吉）：不写「所以差一些」', () => {
    const t = shareText(opts('jiaqu', '2027-02-26', { bride: '辰', groom: '寅', brideGz: '庚辰', groomGz: '戊寅' }, undefined, { jiaWord: '新人' }));
    // D-0037 Q5：降等的一条是天嗣（女方庚辰），分享不说；第九轮回归（k11-B3）：升降照原来的步骤算，说相合的原因、总的好一些（原断言「这个月对新娘的父母稍有不利，所以差一些」）
    expect(t).toContain('和新人的生肖三合，但这个月不是新娘的大利月，总的还是好一些；不看家里的情况时是「平」'); // r14h-1（9ca441b2）：外面不写对谁不利，是哪一方在「每部书怎么说」里
    expect(t).not.toMatch(/天嗣|求子|生孩子|所以差一些/);
  });
  it('y2-T3 开业 12/25 大凶：不说「所以差一些」', () => {
    const t = shareText(opts('kaiye', '2026-12-25', undefined, { gz: '庚辰', shan: '乾' }, { ...ME('庚辰', '辰'), shop: true }));
    expect(t).toContain('大凶');
    expect(t).toContain('所以不宜');
    expect(t).not.toContain('所以差一些');
  });
  it('k22-R4 出行 12/26：往亡在前、不算账，四煞「这天又是」', () => {
    const t = shareText(opts('chuxing', '2026-12-26', undefined, { gz: '己卯' }, ME('己卯', '卯')));
    expect(t).toContain('和我很合，可这天逢往亡、气往亡');
    expect(t).toContain('这天又是我的四煞日，所以不宜');
    expect(t).not.toMatch(/抵不掉|所以差一些/);
  });
  it('x10-T1、x10-B2 出行 12/30 只因归忌：出发可以、回程另挑，不再接「这天不宜出门」，好时辰照给', () => {
    const t = shareText(opts('chuxing', '2026-12-30', undefined, { gz: '甲戌' }, ME('甲戌', '戌')));
    expect(t).toContain('和我很合，可这天逢归忌（《协纪》忌远回、归家），出发可以，回老家、回程的另挑日子');
    expect(t).not.toMatch(/这天不宜出门|抵不掉/);
    expect(t).toMatch(/好时辰：/);
  });
});

describe('S2 落地页', () => {
  it('w6-B3、x3-B5 安葬落地页不写「过世的人属虎的，安葬降一等」', () => {
    const t = snapChongLine('anzang', '虎');
    expect(t).toBe('这天冲属虎的人：属虎的孝子当天留意即可。');
    expect(t).not.toMatch(/降一等|过世的人属/);
  });
  it('w10-B3、x1-B2 收件人家里正冲：用今日页同一句（调用处给 chongSay），不说轻成「当天留意即可」', () => {
    const t = snapChongLine('titou', '虎', true, '', '', '正冲林先生（庚寅年生，属虎）：林先生主事的大事另挑日子');
    expect(t).toContain('按你填的「我家」，正冲林先生（庚寅年生，属虎）：林先生主事的大事另挑日子。');
    expect(t).not.toMatch(/林先生属虎，当天留意即可/);
  });
  it('x5-B3 凶日交节：落地页不说「9:46 以后能用」', () => {
    expect(heedFromCodes('J0946', {}, '凶')[0]).toBe('这天北京时间 9:46 才交节，交节以前的时辰不推荐，交节以后也只是相对好一点');
    expect(heedFromCodes('J0946', {}, '次吉')[0]).toContain('以后能用');
  });
  it('v4-T3 婚嫁 2027-05-20 大凶：链接带几部书说不宜、月破、亥日，落地页不只说往亡', () => {
    const o = opts('jiaqu', '2027-05-20', { bride: '辰', groom: '丑', brideGz: '庚辰', groomGz: '丁丑' }, undefined, { jiaWord: '新人' });
    const h = dayShareLines(o).heedCodes;
    const land = heedFromCodes(h, {}, '大凶').join('；');
    expect(land).toContain('说到的 5 部古书都说不宜');
    expect(land).toContain('月破日');
    expect(land).toContain('亥不嫁娶');
    expect(land).toContain('往亡');
  });
});

describe('S3 分享行话与重复', () => {
  it('x1-T4、x3-T1、x8-B2：冲家人不写「天克地冲」；订婚说「订婚日子」', () => {
    expect(minorWay('dinghun')).toBe('订婚日子按新人定，不必为此另挑');
    expect(minorWay('anzang')).not.toMatch(/即可/); // n1-T1：两个「即可」
  });
  it('k21-R6、z14-A4：搬家、装修不说「X也要去的，可以另挑」', () => {
    expect(spouseWay('阿傑', 'banjia')).toBe('');
    expect(spouseWay('阿傑', 'zhuangxiu')).toBe('');
    expect(spouseWay('阿傑', 'chuxing')).toBe('阿傑也要去的，可以另挑');
  });
  it('x6-T2、z4-T3、z4-T2 搬家 2027-01-15 爸妈家：不说「和它相冲」，六合与「很合」不说两遍', () => {
    const t = shareText(opts('banjia', '2027-01-15', undefined, { gz: '丁未', nv: '乙巳', shan: '子' }, { jiaWord: '爸妈家', fam: '家里人', owners: { 未: '妈妈', 巳: '爸爸' } }));
    expect(t).not.toContain('和它');
    expect(t).toContain('2026年逢坐三煞，这天又和朝向相冲'); // 第十轮 p11-10：分享写明是哪一年（1月15日还在立春前，算 2026 年）
    expect(t).not.toMatch(/六合、和爸妈家很合/);
  });
  it('x6-B2 婚嫁 2027-10-01：月份原因只说一次，白虎大杀、箭刃名目不进分享', () => {
    const t = shareText(opts('jiaqu', '2027-10-01', { bride: '卯', groom: '丑', brideGz: '己卯', groomGz: '丁丑' }, undefined, { jiaWord: '新人' }));
    expect(t).not.toMatch(/白虎大杀|箭刃|出嫁对新娘本人不利/);
  });
  it('k14-T3、m5-T3：驿马、周堂说白话', () => {
    expect(heedPlain('这天会让男方出生年的「驿马」落空，《选择求真》说不宜')).toBe('这天对新郎出门、走动不太顺（老书说法）');
    expect(heedPlain('农历十七这天，按「周堂」的排法（大月从夫顺数）正落在新郎身上：《剋择讲义》《永吉通书》忌嫁娶（清代官修的书已不用周堂这个说法）')).toBe('周堂落在新郎，老书说忌嫁娶，清代官书已经不讲了');
  });
  it('n2-T2、w7-B3 除夕剃胎头、出行：不挂「不办喜事」', () => {
    for (const ev of ['titai', 'chuxing'] as EventId[]) {
      const t = shareText(opts(ev, '2027-02-05', undefined, ev === 'chuxing' ? { gz: '己卯' } : undefined));
      expect(t).not.toContain('不办喜事');
      expect(t).toContain('除夕多数人放假');
    }
  });
  it('v3-T3 签约 2027-01-23：「《玉匣记》说不宜」只说一次', () => {
    const t = shareText(opts('qiyue', '2027-01-23', undefined, { gz: '戊寅', shan: '子' }, { jiaWord: '大伟', single: true, fam: '大伟', owners: { 寅: '大伟' } }));
    expect(t.match(/《玉匣记》说不宜/g)?.length).toBe(1);
  });
  it('w6-R5 安葬 2027-01-17：虚宿只说一次', () => {
    const t = shareText(opts('anzang', '2027-01-17', undefined, { gz: '戊辰', wang: '乙未', fen: '子' }, { jiaWord: '过世的人', grave: true, fam: '过世的人' }));
    expect(t.match(/虚宿/g)?.length).toBe(1);
  });
  it('w7-R6 出行 2027-02-26：时段外只说一次', () => {
    const t = shareText(opts('chuxing', '2027-02-26', undefined, { gz: '己卯' }, ME('己卯', '卯')));
    expect(t).not.toContain('这件事一般办的时段里没有能用的时辰');
    expect(t).toMatch(/7–21 点没有好时辰/);
  });
  it('v8-T3、v12-T1：坐向专忌、兼向三煞不露名目；门朝东南不算东门', () => {
    const v8 = shareText(opts('dongtu', '2027-05-15', undefined, { gz: '丁卯', nv: '己巳', shan: '子' }, { jiaWord: '我家' }));
    expect(v8).not.toMatch(/坐向专忌|日流太岁/);
    const o = opts('anmen', '2027-04-17', undefined, { gz: '丙子', nv: '丁丑', shan: '乾' }, { jiaWord: '我家' });
    const v12 = shareText(o);
    expect(v12).not.toMatch(/东门|造葬犯三煞|山方杀日|坐向专忌/);
    expect(detailCautions(o.judged, 'anmen', '乾').some((c) => /东门/.test(c.text))).toBe(false);
    expect(detailCautions(o.judged, 'anmen', '酉').some((c) => /东门/.test(c.text))).toBe(true); // 大门朝东照说
  });
  it('v7-T3 开席不说「请师傅再看」', () => {
    expect(banquetLine([{ zhi: '酉', verdict: '凶' }, { zhi: '戌', verdict: '凶' }])).not.toContain('请师傅');
  });
});

describe('S4 今日分享与页面一致', () => {
  it('v14-B1 2027-01-15：好时辰里巳时逢旬空，出远门不叫人挑巳时（和选日子出行同一判法）', () => {
    const l = todayHoursLine(todayZiliao('2027-01-15').hours) ?? ''; // D-0042（L02-9）：好的几个都要避开的，不推荐
    expect(l).not.toMatch(/出远门的挑巳/);
    const ch = basisOf('2027-01-15', 'chuxing').hours ?? [];
    const m = /出远门的挑(\S)时/.exec(l);
    if (m) expect(ch.find((h) => h.zhi === m[1])!.verdict).toMatch(/吉/);
  });
  it('z10-B2、x19-B1：出远门的讲究单独一行，不说「今天」，也不写归忌这个名字', () => {
    const leaf = { date: '2026-12-18', lunarLabel: '冬月初十', ganzhi: '乙丑', huangHei: '黄道', yi: ['出行远行'], ji: [] } as Parameters<typeof todayShare>[0];
    const t = todayShareText(leaf, undefined, undefined, false, undefined, { wg: '归忌', chong: '这天正冲晓晴（属羊）' });
    expect(t).toContain('出远门：这天出门可以，回家、回程的另挑一天。');
    expect(t).not.toMatch(/今天|归忌/);
    expect(t).not.toMatch(/晓晴（属羊）；/);
  });
  it('k6-T1、k9-T1：「这天冲我，我的大事另挑」；一个人说「按我的出生年」', () => {
    const leaf = { date: '2026-12-13', lunarLabel: '冬月初五', ganzhi: '庚申', huangHei: '黄道', yi: [], ji: [] } as Parameters<typeof todayShare>[0];
    const t = todayShare(leaf, undefined, undefined, true, undefined, { chong: '这天冲我（属虎）：我办的大事这天不太合适', single: true, noHouse: true });
    expect(t.mine).toContain('这天冲我（属虎），我的大事另挑');
    expect(t.mine).toContain('按我的出生年调过');
  });
  it('x8-B3、v8-B6：只一个时说「这个」；夜里另有大吉说「白天没有大吉的」', () => {
    const h = (zhi: string, verdict: ZiliaoHour['verdict']) => ({ zhi, verdict, notes: [], range: '', dao: '', huang: true, yiBy: [], jiBy: [], yi: '', good: [], bad: [], ref: [], other: [] }) as ZiliaoHour;
    expect(todayHoursLine([h('午', '吉')])).toContain('这天没有大吉的，这个是吉');
    expect(todayHoursLine([h('寅', '大吉'), h('午', '吉'), h('未', '吉')])).toContain('白天没有大吉的，这几个是吉');
  });
  it('N25g-1（改 N13-3）：写那一天全天的，几点发都一样', () => {
    const z = todayZiliao('2026-12-19');
    const leaf = { date: '2026-12-19', lunarLabel: '冬月十一', ganzhi: '丁卯', huangHei: '黄道', yi: [], ji: [] } as Parameters<typeof todayShare>[0];
    expect(todayShare(leaf, z.hours).hours).toBe(todayHoursLine(z.hours));
  });
  it('v6-T2：只逢诸事不宜，忌一栏不说两遍', () => {
    expect(jiBody({ ji: ['祈福还愿'], jiMore: false, jiNote: '诸事不宜' })).toBe('诸事不宜');
  });
  it('x19-B2：满月酒剃头时辰白天、晚上分开说', () => {
    const h = (zhi: string, verdict: ZiliaoHour['verdict']) => ({ zhi, verdict, notes: [], range: '', dao: '', huang: true, yiBy: [], jiBy: [], yi: '', good: [], bad: [], ref: [], other: [] }) as ZiliaoHour;
    const t = babyDayHours([h('巳', '大吉'), h('戌', '大吉')]);
    expect(t).not.toContain('白天剃头');
    expect(t).toMatch(/挑巳时.*；晚上的话戌时/);
  });
  it('v6-T3：时段外能用的都在清早，说「最好赶早」', () => {
    const h = (zhi: string, verdict: ZiliaoHour['verdict']) => ({ zhi, verdict, notes: [], range: '', dao: '', huang: true, yiBy: [], jiBy: [], yi: '', good: [], bad: [], ref: [], other: [] }) as ZiliaoHour;
    const l = hoursLine([h('辰', '大吉'), ...[...'巳午未申酉'].map((z) => h(z, '凶'))], undefined, '巳午未申酉')!;
    expect(l).toMatch(/没有好时辰，最好赶早：辰时/);
  });
});

describe('S6 分享图排版', () => {
  it('k4-R2：图上一行字放两行，「陈记新店开张 · 电话 8123 4567（虚构）」不截', () => {
    const s = '陈记新店开张 · 电话 8123 4567（虚构）';
    expect(NOTE_MAX).toBeGreaterThanOrEqual(s.length);
    expect(cutNote(s)).toBe(s);
  });
  it('v2-U1：「未时（13–15 点）」不拆两行', () => {
    const rows = wrapRows((x) => [...x].length * 10, '好时辰：巳时（9–11 点）、未时（13–15 点）', 230);
    expect(rows.some((r) => r.includes('未时（13–15 点）'))).toBe(true);
  });
});

describe('S5 免费分享的宜忌和免费页面同一份', () => {
  it('x3-B2 12/24（按我家凶）：不再下一句「宜」同一件事；看病的不写凶', () => {
    // 第三十三批第 11 组：看病的日子是医院定的，发出去只写「照定好的时间去」（D-0042）；「宜」和等级不打架这一条改拿理发来核
    expect(shareText({ date: '2026-12-24', eventLabel: '求医就诊', ev: 'qiuyi', previewTier: '凶', previewMine: true })).toMatch(/^求医就诊[^凶]*照定好的时间去[^凶]*$/);
    const t = shareText({ date: '2026-12-24', eventLabel: '理发剃头', ev: 'titou', previewTier: '凶', previewMine: true, leaf: { yi: ['理发剃头', '祭祀拜神'], ji: [], lunarLabel: '冬月十六', tiers: {} } });
    expect(t).toContain('：凶（按我家的情况）' /* 复审：不用「——」 */);
    expect(t).toContain('这天的宜忌（按我家调过）');
    expect(t).not.toMatch(/宜[^；\n]*理发/);
  });
  it('x8-B1 订婚 2027-02-08（赤狗日）：宜里不列喜事，带赤狗日那句', () => {
    const t = shareText({ date: '2027-02-08', eventLabel: '订婚定亲', ev: 'dinghun', leaf: { yi: ['订婚定亲', '宴客开席', '祭祀拜神'], ji: [], lunarLabel: '正月初三', tiers: {} } });
    expect(t).not.toMatch(/宜[^；\n]*(订婚|宴客)/);
    expect(t).toContain('赤狗日');
  });
  it('x10-B1 出行（常看凶）：带页面同一个等级，不说「未作专项判断」', () => {
    const t = shareText({ date: '2026-12-19', eventLabel: '出行远行', ev: 'chuxing', leaf: { yi: [], ji: ['出行远行'], lunarLabel: '冬月十一', tiers: { chuxing: '凶' } } });
    expect(t).toContain('：凶（没按个人生肖算）');
    expect(t).not.toContain('未作专项判断');
  });
  it('z2-B1：「图上加一行字」不进复制文字', () => {
    const t = shareText(opts('kaiye', '2027-02-20', undefined, undefined, { note: '陈记新店开张（虚构）' }));
    expect(t).not.toContain('陈记新店开张');
  });
});
