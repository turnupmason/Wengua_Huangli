/**
 * 第二次回归（regress7）后日课组 pr3：s1 O-02、s1 新发现 8、s3 rB 新发现 5、s3 新发现（已查、时辰重试、同一天、k14 0 候选）、s2 新发现（多一个右括号）。资料一律虚构。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { eventMonth } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { afterLabel } from '../src/domain/hourSay';
import { bjLocal, LATE_RE } from '../src/domain/almanacShared';
import { plainCaution } from '../src/domain/plain';
import { chongFamilyOf, dayHits, jieClient, jieText, newlywedChecked, noCandWhy, noUseHour, preJieHour, setJieShift, siZhu } from '../src/domain/pro';
import { partnerLabel } from '../src/services/jia';
import { heiBoth, heidaoFor } from '../src/ui/ProView';

const src = (p: string) => readFileSync(resolve(__dirname, '../src', p), 'utf8');
const LA = (d: string) => (d < '2027-03-14' ? -960 : -900); // 洛杉矶比北京慢 16 小时（夏令时 15 小时）

describe('s1 O-02：日课单海外按当地钟点，交节时刻与时辰同一时区', () => {
  afterEach(() => setJieShift(() => 0));
  it('洛杉矶 2027-01-05（北京 22:10 交小寒＝当地 6:10）：辰时在交节以后，不再说「定的辰时在交节以前」', () => {
    setJieShift(LA);
    expect(jieText('2027-01-05')).toContain('当地当天 6:10 以前仍属十一月');
    expect(preJieHour('2027-01-05', '辰时（7–9点）')).toBe(false);
    expect(preJieHour('2027-01-05', '丑时（1–3点）')).toBe(true);
    // 卯时 5–7 点跨着当地 6:10
    expect(jieClient('2027-01-05', '卯时')).toContain('卯时跨着交节');
    // 四柱：日柱、时柱按当地，月柱按同一刻对节气（当地 8 点＝北京次日 0 点，已交小寒）
    expect(siZhu('2027-01-05', '辰时')).toBe('丙午年 辛丑月 甲申日 戊辰时');
    const late = '只有北京时间 22:10 以后能用：北京时间 22:10 才交小寒，交节以前的时辰仍属上个月，不推荐；交节以后 7–21 点里能用的只有辰时（07–09点）、巳时（09–11点）';
    expect(noUseHour({ cautions: [late], date: '2027-01-05' }, '辰时（7–9点）')).toBe('');
  });
  it('按北京时间（东八区或选了「按北京时间」）与原来一样', () => {
    expect(jieText('2027-01-05')).toContain('当天 22:10 以前仍属十一月');
    expect(preJieHour('2027-01-05', '辰时')).toBe(true);
    expect(siZhu('2027-01-05', '辰时')).toBe('丙午年 庚子月 甲申日 戊辰时');
  });
  it('当地整天都在交节以后的，不说「交节前后按不同的月份」', () => {
    setJieShift(() => -1500); // 假设当地比北京慢 25 小时：北京 22:10 交节在当地前一天
    expect(jieText('2027-01-05')).toContain('当地这一整天都在交节以后');
    expect(jieClient('2027-01-05')).not.toContain('交节前后');
    expect(preJieHour('2027-01-05', '子时')).toBe(false);
  });
  it('当地整天都在交节以前的，写明日子照北京时间、时辰照当地钟点（第三次回归 t1 新发现 4）', () => {
    setJieShift(() => 200); // 假设当地比北京快 200 分钟：北京 22:10 交节，当地已是次日 1:30
    expect(jieText('2027-01-05')).toContain('日子按十二月（丑月）论；当地这一整天的时辰都还在交节以前，时辰仍按十一月（子月）看（日子照北京时间换月，时辰照当地钟点）');
  });
  it('同一天跨页：选日子与日课候选卡的「能用的时辰」同一句（都注当地时间）', () => {
    const d = eventMonth('2027-01', 'banjia', undefined, undefined, LA).days.find((x) => x.date === '2027-01-05')!;
    const late = d.cautions.find((c) => LATE_RE.test(c))!;
    const pick = bjLocal(late, d.date, 'America/Los_Angeles');
    const pro = bjLocal(plainCaution(late), d.date, 'America/Los_Angeles');
    expect(pro).toBe(pick);
    // 原断言：expect(pick).toContain('（当地 1月5日 6:10）')。第八轮 D3-3 起服务器已写「当地 6:10（北京时间 22:10）」，
    // 再注当地就成了括号套括号（第八轮二轮 pro#1，回归 K3-3）：括号里的北京时间不再注当地，当地钟点照样在句里
    // 第十轮复测 p29-6：当地 6:10 就交了节，和白天（7–21 点）能不能用没关系，这句不再拿交节当理由（交节钟点撕页上另有一句）；原断言「当地 6:10（北京时间 22:10）」
    expect(pick).toMatch(/^只有辰时（.+能用：这件事一般在/);
    expect(pick).not.toContain('北京时间');
    expect(pick).not.toContain('（当地 1月5日 6:10）');
    expect(pick).toContain('辰时');
  });
  it('纽约 1/5（当地 9:10 交小寒）：跨交节的巳时写「巳时后段（9:10 以后）」，不写北京的 22:10', () => {
    const si = shichenOf('2027-01-05', 'kaiye', undefined, undefined, -780).hours.find((h) => h.zhi === '巳')!;
    expect(si.notes?.find((n) => n.startsWith('交节注意'))).toContain('在当地 9:10（北京时间 22:10）交小寒之前');
    expect(afterLabel(si)).toBe('巳时后段（9:10 以后，上午）'); // 第九轮 RF5：时段词
    const hai = shichenOf('2027-01-05', 'kaiye').hours.find((h) => h.zhi === '亥')!;
    expect(afterLabel(hai)).toBe('亥时后段（22:10 以后，夜里）'); // 第九轮 RF5：时段词
  });
  it('日课页面：留意、核对单、客户单都过 bjLocal；时辰栏有「改按北京时间」开关', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toMatch(/setJieShift\(proShift\)/);
    expect(s).toMatch(/map\(\(x\) => bjLocal\(yearWord\(tx\(x\), d\.date\), d\.date\)\)/);
    expect(s).toMatch(/const jieClientL = /);
    expect(s).toMatch(/bjLocal\(jieText\(it\.date\), it\.date, zone\)/);
    // 第八轮 K3（x7-B1、x17-B4、z4-B6）：日课单的办事地记在委托里（带入哪一套跟哪一套），资料区给「时辰按哪里的钟点」选，不用全站开关
    expect(s).toContain('aria-label="时辰按哪里的钟点（办事地）"');
    expect(s).toContain('setZoneOverride(c0.where ? { zone: zoneOfWhere(c0.where) } : null)');
  });
});

describe('s1 新发现 8：两种「黑道」合成一句', () => {
  it('吉日又是通用黑道日：只出一句，说清两种黑道都不碍事', () => {
    const out = heidaoFor({ reasons: ['满日，正合所宜'], jianchu: '满' }, true)('按《玉匣记》建除口诀，满、平、收、建这类日子也叫「黑道」（与常说的黄道黑道不是一回事），只影响《玉匣记》这一部书');
    expect(out).toBe(heiBoth('满'));
    expect(out.match(/黑道/g)!.length).toBe(2);
    expect(out).toContain('不碍事'); // 第八轮 T4.5：一句说完「但这件事正宜满日，不碍事」
  });
  it('核对单、候选卡、比较、最吉卡：合成后不再另列「按通用说法是黑道日」', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toMatch(/!\(heiM && isHeiLine\(l\)\)/);
    expect(s).toMatch(/const heiOk = good0 && !heiMerged/);
    expect(s).toMatch(/isGood\(d\) && !heed\.some/);
    expect(s).toMatch(/heiSay\(proSay\(/);
  });
});

describe('s3 rB 新发现 5：「合伙人」不重复', () => {
  it('带入的合伙人有称呼、没称呼都只说一次', () => {
    expect(chongFamilyOf({ family: [{ name: '老王', gz: '庚申', rel: '合伙人' }] }, '丙寅')).toEqual(['合伙人老王（属猴）']);
    expect(chongFamilyOf({ family: [{ name: '合伙人', gz: '庚申', rel: '合伙人' }] }, '丙寅')).toEqual(['合伙人（属猴）']);
    expect(partnerLabel('老王')).toBe('合伙人老王');
    expect(partnerLabel('合伙人')).toBe('合伙人');
    expect(partnerLabel('合伙人小陈')).toBe('合伙人小陈'); // 第三次回归 t3 新发现 1
    expect(partnerLabel('')).toBe('合伙人');
  });
  it('全站拼接处不再写「冲合伙人${…}」再接称呼', () => {
    expect(src('ui/ProView.tsx')).toContain("`${p.name === p.rel ? '' : p.rel ?? ''}${p.name}`"); // 刑、破、害那句（xphOf）
    for (const f of ['ui/ProView.tsx', 'ui/PickView.tsx', 'ui/PickMore.tsx', 'ui/SnapCard.tsx', 'ui/DayDetail.tsx', 'ui/common.tsx', 'ui/AlmanacLeaf.tsx', 'ui/JiaCard.tsx']) expect(src(f)).not.toMatch(/冲合伙人\$\{|冲合伙人\{|`合伙人\$\{p\.name\}`|，合伙人\$\{p\.partner\.name\}/);
  });
});

describe('s3 新发现：核对单「已查」和同一格上面列的冲、刑对得上', () => {
  const u2 = ['这天冲新郎（属龙）', '这天刑新娘的生肖（属牛），不宜', '2027年（未年）太岁冲新娘的生肖（属牛），降一等'];
  it('婚嫁：上面冲新郎、刑新娘，就不再写「当天没有冲、刑」', () => {
    const h = dayHits(u2, ['新郎', '新娘']);
    expect(h).toEqual({ chong: ['新郎'], xing: ['新娘'] });
    expect(newlywedChecked(h)).toBe('');
  });
  it('只冲不刑、只刑不冲：只说没有的那一样；整年的太岁冲不算当天', () => {
    expect(newlywedChecked(dayHits(['这天冲新郎（戊辰年生，正冲），古书说最要避开'], ['新郎', '新娘']))).toBe('新人的生肖、生年：当天没有刑');
    expect(newlywedChecked(dayHits(['这天和新娘的生肖（属牛）相刑，订婚和婚嫁一样不选（不宜）'], ['新郎', '新娘']))).toBe('新人的生肖、生年：当天没有冲');
    expect(newlywedChecked(dayHits([u2[2]], ['新郎', '新娘']), true)).toBe('新人的生肖、生年：当天没有冲、刑（整年的太岁冲、婚凶年见上面）');
  });
  it('入宅、开店等：冲到宅主（店主）的，「已查」不说「没有冲」', () => {
    expect(dayHits(['这天冲宅主（属猴）：只作提醒，不降等'], ['宅主', '女主人']).chong).toEqual(['宅主']);
    expect(dayHits(['这天冲合伙人老王（属猴），只作提醒（不改等级）'], ['店主', '女主人']).chong).toEqual([]);
    const s = src('ui/ProView.tsx');
    expect(s).toMatch(/没有\$\{mainChong \? '' : '冲、'\}羊刃、四煞、空亡/);
    expect(s).toMatch(/lines\.map\(\(\[, x\]\) => x\)\)/);
  });
});

describe('s3 新发现：自定日期的时辰取不到时有「重试」，择日重取好了也跟着重取', () => {
  it('HourPick、两日比较的时辰：出错有重试键，自动再取一次、连上网再取', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toMatch(/errText\(error, '时辰'\)\}<RetryBtn onClick=\{retry\} \/>/);
    expect(s).toMatch(/const \{ tries \} = useRetry\(key, !!error && !data\)/);
    expect(s).toMatch(/wake=\{`/);
    expect(s).toMatch(/"好时辰：", error \?/);
  });
});

describe('s3 新发现：最近的好日子和前一项同一天时不说「之后」', () => {
  it('同一天写「和……同一天」；可同日的下限写「当天起」', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toMatch(/d\.date === bound!\.date \? `和\$\{bound!\.label\}同一天` : bound!\.strict \? `排在「\$\{shortLabel\(bound!\.label\)\}」之后` : bound!\.date < today \? '从今天起' : \(\/前 \\d\+ 天/); // 第九轮回归 z6-B4：入宅前几天起的另说 // 第九轮 J5：起点不早于今天 // fix16 C2-25：可同日的下限卡上也说「当天起」
    expect(s).toMatch(/bound!\.strict \? '之后' : \/ 天（\[\^）\]\*）\$\/\.test\(bound!\.label\) \? '起' : '当天起'/);
  });
});

describe('s2 新发现：页面文字没有多出来的右括号', () => {
  it('源码里没有写死的「））」；整年讲究那句店说「店」、房子说「房子」', () => {
    for (const f of ['ui/ProView.tsx', 'ui/PickView.tsx', 'ui/PickMore.tsx', 'ui/SnapCard.tsx', 'ui/DayDetail.tsx', 'ui/TodayView.tsx', 'ui/common.tsx', 'ui/AlmanacLeaf.tsx', 'domain/pro.ts', 'domain/plain.ts', 'domain/share.ts', 'domain/todayShare.ts', 'domain/calendarShare.ts']) expect(src(f)).not.toContain('））');
    // 第七轮 k12：候选卡与核对单同一个 yearXzLine（店说「店」、房子说「房子」）
    expect(src('ui/ProView.tsx')).toMatch(/yearXzLine\(\[\.\.\.xz\.veto, \.\.\.xz\.minor\], grave \? '坟' : c\.type === 'marriage' \? '' : isShop\(c\.type\) \? '店' : '房子', it\.itemId === 'anmen'\)/);
    expect(src('domain/pro.ts')).toContain('}的朝向有整年的讲究（${names}'); // 第十二轮回归 j2-1：括号里可再带金山冬至一句
  });
});

describe('s3 新发现（待核，k14）：0 候选时把「时段里没有能用的时辰」也说出来', () => {
  const day = (date: string, tier: '平' | '凶', cautions: string[] = []) => ({ date, cautions, zonghe: { tier, why: ['今年（午年）是属猪的新郎不宜娶亲的年份（合婚说的婚凶年，《剋择讲义》），降一等'] } }) as unknown as Parameters<typeof noCandWhy>[0][number];
  it('等级够、但迎亲时段没有能用时辰的，写明哪几天、为什么不列、可以自定', () => {
    const t = noCandWhy([day('2027-01-23', '平', ['只有凌晨 1–3 点、夜里 9–11 点能用：这件事一般在 5–21 点办，这段时间里没有能用的时辰']), day('2027-01-24', '凶')], '2026-12-11', { type: 'marriage' });
    expect(t).toContain('另有 1 天（1月23日）等级是「平」，但这件事一般在 5–21 点办，这段时间里没有能用的时辰，所以不列；要在别的钟点办的，可以自定日期。');
  });
  it('没有这种日子的，说法不变', () => {
    expect(noCandWhy([day('2027-01-24', '凶')], '2026-12-11', { type: 'marriage' })).not.toContain('另有 1 天');
  });
});
