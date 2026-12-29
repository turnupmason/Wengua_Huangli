/** 第九轮回归后修复 RF1（日课单）：rg1 的没好、部分、新问题。资料一律虚构。 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { candBound, dayHits, nearOrder, sinkSame, isBlank, newCommission, newlywedChecked, orderClash, orderWarnings, shaWait, sinkTier, type Commission } from '../src/domain/pro';
import { xphSay } from '../src/domain/hourSay';
import { jumpDay, sujiDay, tierOf, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { homeTail, zxPlain } from '../src/ui/ProView';

const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
const at = (d: Record<string, string>) => (id: string) => d[id];

describe('k18-B1、k18-B3：按日子先后排时同级排后不跨档', () => {
  type D = { date: string; t: string; late?: boolean };
  const key = (d: D) => d.t;
  const late = (d: D) => !!d.late;
  it('冲人的上吉后面没有别的上吉：照排第一，不排到次吉后面', () => {
    const xs: D[] = [{ date: '01-23', t: '上吉', late: true }, { date: '02-26', t: '次吉' }, { date: '03-27', t: '次吉' }];
    expect(sinkTier(xs, key, late).map((d) => d.date)).toEqual(['01-23', '02-26', '03-27']);
  });
  it('丧事按日子先后：本命日的「平」挪到后面同为「平」的那天之后（j2：12/24 排在 1/17 之后），其余不动', () => {
    const xs: D[] = [{ date: '12-24', t: '平', late: true }, { date: '01-11', t: '上吉' }, { date: '01-17', t: '平' }, { date: '01-23', t: '次吉' }];
    expect(sinkTier(xs, key, late, late, false).map((d) => d.date)).toEqual(['01-11', '01-17', '12-24', '01-23']);
    expect(sinkTier([{ date: '12-24', t: '平', late: true }, { date: '01-11', t: '上吉' }], key, late, late, false).map((d) => d.date)).toEqual(['12-24', '01-11']);
  });
  it('清明的上吉让给后面的上吉，不让给中间的次吉', () => {
    const xs: D[] = [{ date: '04-05', t: '上吉', late: true }, { date: '04-09', t: '次吉' }, { date: '04-26', t: '上吉' }];
    expect(sinkTier(xs, key, late).map((d) => d.date)).toEqual(['04-26', '04-05', '04-09']);
  });
  it('ProView：冲人、本命日、俗忌走 sinkTier；跨档的只有胎神当天、除夕初一；最上面那张就是列表第一张', () => {
    expect(pro).toContain('const cross = (d: Judged) => Number(tsLate(d)) + Number(!urgent && !!newYearDay(d.date));');
    expect(pro).toContain('urgent ? sinkTier(xs, tierOf, urgentLate, urgentLate, false)');
    expect(pro).toContain("(urgent || (dated && c.type !== 'baobao') ||");
  });
});

describe('协调追问：赤狗、元宵在日课单按日子排时仍跨档（服务器 zonghe.jump，D-0037 Q1 B）', () => {
  const mk = (date: string, tier: string, folk?: string) => ({ date, level: '吉', cautions: folk ? [`民间习俗：${folk}`] : [], zonghe: { tier, key: [0], yes: [], no: [], dengdi: null, why: [], ...(folk ? { jump: [folk] } : {}) } }) as unknown as AlmanacJudgedData;
  // 同 ProView 的 sink：先 nearOrder（jq 跨档），再胎神、除夕初一段内排后，再 sinkTier 同级排后（俗忌算 move）
  const band = (d: AlmanacJudgedData) => (['上吉', '次吉'].includes(tierOf(d)) ? '0' : '1');
  const run = (xs: AlmanacJudgedData[]) => sinkTier(sinkSame(nearOrder(xs, false, true, '2027-01-01', jumpDay), band, () => false), (d) => band(d) + tierOf(d), (d) => sujiDay(d.cautions));
  it('上吉的赤狗日排到更晚的次吉后面；有别的上吉也不会被 sinkTier 提回前面', () => {
    expect(run([mk('2027-02-08', '上吉', '正月初三俗称「赤狗日」'), mk('2027-02-17', '次吉'), mk('2027-03-05', '上吉')]).map((d) => d.date)).toEqual(['2027-02-17', '2027-03-05', '2027-02-08']);
  });
  it('次吉的元宵排到「平」后面；只有它一档时照当第一张', () => {
    expect(run([mk('2027-02-20', '次吉', '正月十五元宵'), mk('2027-03-15', '平')]).map((d) => d.date)).toEqual(['2027-03-15', '2027-02-20']);
    expect(run([mk('2027-02-20', '次吉', '正月十五元宵')]).map((d) => d.date)).toEqual(['2027-02-20']);
  });
});

describe('z6-B4：装修入伙的安床可在入宅前后 7 天', () => {
  const c = { ...newCommission('zhuangxiu', '2027-03'), items: ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'], gongqi: 60 } as Commission;
  it('候选从入宅前 7 天起；入宅前几天安床不算先后反了', () => {
    const dates = { dongtu: '2027-05-01', anmen: '2027-06-01', anzao: '2027-06-02', banjia: '2027-07-31' };
    const b = candBound(c, 'anchuang', at(dates))!;
    expect(b.date).toBe('2027-07-24');
    expect(b.label).toBe('「入宅（入伙）」（7月31日）前 7 天（7月24日）');
    expect(orderClash('zhuangxiu', 'anchuang', '2027-07-28', at(dates))).toEqual([]);
    expect(orderClash('zhuangxiu', 'anchuang', '2027-07-20', at(dates)).length).toBe(1);
    expect(orderWarnings('zhuangxiu', at({ ...dates, anchuang: '2027-07-28' }), true, 60)).toEqual([]);
  });
  it('入宅日课照旧：安床从入宅当天起', () => {
    const r = { ...newCommission('ruzhai', '2027-01') } as Commission;
    expect(candBound(r, 'anchuang', at({ banjia: '2027-01-15' }))!.date).toBe('2027-01-15');
  });
});

describe('N1–N10 与几条低的', () => {
  it('N1：嫁娶卡公婆、女方父母各说一次', () => {
    expect(pro).toContain("勾上${ws.map((w) => `「${w === '公婆' ? '男方父母（公婆）' : '女方父母'}已不在」`).join('或')}就不算");
    expect(pro).toContain("dayHits(others, c.type === 'marriage' ? ['新郎', '新娘', '男方', '女方']");
    expect(pro).not.toContain("`${ws.join('、')}：按老讲究算的");
  });
  it('N2：婚期往前挑的安床不挂丧事那句「这天逢农历七月，介意的用…」', () => {
    expect(pro).toContain('rankMonth(ps, false, prefer, { byDate: true, sang: false })');
  });
  it('N3：安门整年犯三煞，说法和后面照排对上', () => {
    const day = (date: string) => ({ date, zonghe: { xz: { veto: ['房子坐向（酉山）今年逢坐三煞（丁未年三煞在申酉戌、坐煞丙丁）'], minor: [], good: [], notes: [] } } }) as never;
    expect(shaWait([day('2027-03-01')], '2027-02-20', { shop: true, ruzhai: true })).toContain('要先装好门再拜神入伙的，也跟着等明年（下面的拜神入伙先没算装门，照常排）');
    expect(pro).toContain('下面先没算装门，照常排；要先装好门再');
  });
  it('N4：退一步的时辰不两个括号连着', () => {
    expect(xphSay({ h: { zhi: '卯', range: '5–7 点', verdict: '吉' }, kinds: '相害' } as never, '卯辰巳午未申酉戌')).toContain('卯时（5–7 点，清早；也和新人相害）');
  });
  it('N8：「和新郎的出生年正好相冲」算列了冲，「已查」不再说没有冲', () => {
    const h = dayHits(['这天和新郎的出生年正好相冲，旧书说对他的事业、官运不顺'], ['新郎', '新娘']);
    expect(h.chong).toEqual(['新郎']);
    expect(newlywedChecked(h)).toBe('新人的生肖、生年：当天没有刑');
    expect(dayHits(['男方庚辰命正冲天官（甲戌日）：书列大忌，只提醒'], ['新郎', '新娘', '男方', '女方']).chong).toEqual(['男方']);
  });
  it('N9、N5：核对单、定稿区不两个括号连着', () => {
    expect(pro).toContain("joinParen(proXz(x, pl).replace(/（小有不利）/, ''), '（降一等）')");
    expect(pro).toContain('<li key={t}>{tidy(joinParen(t, '); // 第三十三批：定稿前核对改成列表，记号交给样式
  });
  it('N10：来不及排纳采、安床只说一遍', () => {
    expect(pro).not.toContain('前面排不下${soonLack');
  });
  it('v6-B1：家用版日流太岁说白话、说清只提醒', () => {
    expect(zxPlain(['坐向专忌（《剋择讲义》午山）：日流太岁（戊午旬），书说初次旬凶'], '店')).toBe('店的朝向这天另有一条老讲究：日流太岁（按这个朝向，每六十天里有十天轮到「太岁」，这天正在这十天里，书说头一回办事不太顺；老通书的说法），只是提醒、不影响等级；在意的可以另挑一天，或再请懂行的人看');
  });
  it('m3-T4：家用版不讲「本来是上吉…相抵后」', () => {
    expect(homeTail('（本来是「上吉」；这天另有不利，相抵后是「次吉」）', true)).toBe('');
    expect(homeTail('（本来是「上吉」；这天另有不利，相抵后是「次吉」）', false)).toContain('相抵后');
  });
  it('k21-B6：新建的婚嫁算空委托（家用版会默认带入「我家」准备结婚那一套）', () => {
    expect(isBlank(newCommission('marriage', '2026-12'))).toBe(true);
    expect(isBlank(newCommission('ruzhai', '2026-12'))).toBe(true);
  });
  it('n2-T4、ios17p-4、z6-T3', () => {
    expect(pro).toContain("joinParen(p.name === '家' && j.places?.length ? '家（现住）' : p.name, `（坐${p.shan}山）`)");
    expect(pro + readFileSync(resolve('src/ui/ProHome.tsx'), 'utf8')).toMatch(/<span className="sr">新建：<\/span>\{tidy\(KE_TYPES\[t\]\.label\)/); // 第三十三批：上面标题已写「新建一张」，「新建：」只留给读屏
    expect(pro).toContain('(?:白天)?能用的时辰只有');
  });
});
