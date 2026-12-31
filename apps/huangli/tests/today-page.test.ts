/**
 * 今日页第二批（第二轮试用 F）：总评、宜栏次序、撕页标签、时辰一句结论、今日分享。只测文字与挑选，不碰判定。
 */
import { todayZiliao } from '../server/today-extra';
import { leafOf } from '../server/almanac';
import { leafSummary, leafTags, starPlain, yiOrder, yiTop } from '../src/domain/plain';
import { farHour, hourSay, isDayHour, jieTag } from '../src/domain/hourSay';
import { todayHoursLine, todayShare, todayShareText } from '../src/domain/share';
import { zhiAt } from '../src/ui/TodayView';

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const hour = (d: string, zhi: string) => todayZiliao(d).hours.find((h) => h.zhi === zhi)!;

describe('撕页总评 leafSummary', () => {
  it('诸事不宜：讲清只指大事，小事挑好时辰；今天、这天分开说', () => {
    expect(leafSummary('黑道', [], ['诸事不宜'], '今天').text).toBe('总的来说：今天上班、平常出门照常；大事另挑日子。' /* 第十轮复测 p28-1 */) // 第十轮 p01-7、p02-3：先说能照做的，不说「诸事不宜」；第六轮 H-22、H-01：短一点，月忌同一句;
    expect(leafSummary('黑道', [], ['诸事不宜']).text).toMatch(/^总的来说：这天上班、平常出门照常；大事另挑日子/);
  });
  it('丧葬不进总评，常用事在前（n2：填「我家」后总评成了「宜安床、安葬、合寿木开生坟」）', () => {
    const s = leafSummary('黄道', ['安床', '安葬', '合寿木开生坟', '裁衣做衣', '宴客开席', '买猪'], []).text;
    expect(s).toBe('总的来说：吉利的一天，宜宴客开席等。'); // D-0042：举的几件和「每天一句」同一份，裁衣这类不举
    expect(s).not.toMatch(/安葬|寿木/);
    // 只剩丧葬类时照说
    expect(leafSummary('黄道', ['安葬', '修坟改葬'], []).text).toBe('总的来说：这天上班、平常出门照常；没有特别宜办的大事；家里有丧事的，安葬、修坟改葬可以办。');
  });
  it('宜栏按常用程度排：常用事在前，丧葬靠后，农事、畜牧最后（第三轮 H-03、H-04）', () => {
    expect(yiOrder(['买猪', '安床', '教马驹', '安葬', '栽种', '裁衣做衣'])).toEqual(['安床', '裁衣做衣', '安葬', '买猪', '教马驹', '栽种']);
    // 填了「我家」后安葬排第一的那种：搬家、开业挪到前面，总评说的事都在宜栏前 8 项里
    const yi = ['安葬', '合寿木开生坟', '斩草破土（葬）', '除灵', '扫墓祭墓', '修坟改葬', '安床', '搬家入宅', '开业开张'];
    const order = yiOrder(yi);
    expect(order.slice(0, 3)).toEqual(['搬家入宅', '开业开张', '安床']);
    for (const x of yiTop(yi).slice(0, 3)) expect(order.slice(0, 8)).toContain(x);
    expect(yiTop(['作羊栈', '修路建桥', '婚嫁'])).toEqual(['婚嫁', '修路建桥', '作羊栈']);
  });
});

describe('撕页标签与九星', () => {
  it('只留黄黑道与建除两个标签', () => {
    expect(leafTags({ huangHei: '黑道', jianchu: '平' }).map((t) => t.text)).toEqual(['黑道日：不太吉利', '建除平日：平治道路'] /* 复审：标签不用「 · 」 */); // 第九轮 D3（v3-B4）：「平平常常」配一排凶像结论
  });
  it('诸事不宜、破日那天黄道标签不写「吉利」、不标绿（第三轮 A-02）', () => {
    expect(leafTags({ huangHei: '黄道', jianchu: '成', ji: ['诸事不宜'] })[0]).toEqual({ text: '大事都不宜', good: null } /* 第十一轮 r04-8、r36-8 */);
    expect(leafTags({ huangHei: '黄道', jianchu: '破', ji: [] })).toEqual([{ text: '逢破日：大事不宜', good: false }]); // 第三十三批：原来「逢破日」「破日：大事不宜」两枚挨着说同一件事
    expect(leafTags({ huangHei: '黄道', jianchu: '成', ji: [] })[0]).toEqual({ text: '黄道日：吉利', good: true });
  });
  it('九星写成「立早（凶星）」配白话；煞贡说清是吉星', () => {
    expect(starPlain('立早')).toEqual({ name: '立早（凶星）', text: '古书说修造、嫁娶、开店、上任碰上它，一年内家人离散、做事不顺', good: false });
    expect(starPlain('煞贡').name).toBe('煞贡（吉星）');
    expect(starPlain('煞贡').text).toMatch(/^名字里有「煞」字，其实是吉星，能化解不吉/);
  });
});

describe('时辰一句结论 hourSay', () => {
  it('2026-12-07：先一句「几点好不好」，再说原因；黄道判凶、黑道判大吉都点明原因（第三轮 C-16）', () => {
    expect(hourSay(hour('2026-12-07', '午'))).toBe('中午 11–13 点不宜，避开：虽是黄道，但和这个月相冲、碰上凶神。');
    expect(hourSay(hour('2026-12-07', '酉'))).toBe('傍晚 17–19 点不宜，避开：虽是黄道，但和这天相冲。');
    expect(hourSay(hour('2026-12-07', '丑'))).toBe('交节前按上个月算很好：虽是黑道，但有贵人当值，凶神都躲开；只是坐车、开车出远门和嫁娶、上任、修造的都避开。' /* 第十一轮 r08-1：和「出门避」同一份名单 */); // 第八轮 F20：交节前照写按上个月的好坏
    // 1.23.0（O-01）：这天 10:53 交大雪，巳时（9–11 点）有一部分在交节前，仍属亥月，巳冲亥；D-0021 第 3 点：时冲月建优先，贵人登天门也算凶
    expect(hourSay(hour('2026-12-07', '巳'))).toBe('交节前不用；10:53 至 11:00 不宜，避开：虽有贵人当值，但和这天相克、和这个月相冲。');
    // 冲太岁只忌大事：不再「大吉……大事不用」（n3）
    expect(hourSay(hour('2026-12-16', '子'))).toBe('半夜 23–1 点办小事很好：黄道，又有贵人当值；和今年太岁相冲，婚嫁、搬家等大事不用。');
    // 相犯只说一次，「介意的可避开」紧跟着它（u4）
    expect(hourSay(hour('2026-12-08', '辰'))).toBe('早上 7–9 点还行：有贵人当值，本来很好，但和这天相克、稍有相犯，所以差一点，介意的可避开；只是坐车、开车出远门的避开。');
  });
  it('交节后段按办事地钟点写到时辰结束，跨午夜也不把凶时说成可用', () => {
    const ny = todayZiliao('2027-01-05', -780).hours.find((h) => h.zhi === '巳')!;
    expect(hourSay(ny)).toContain('9:10 至 11:00');
    expect(hourSay(hour('2031-05-06', '子'))).toContain('0:35 至 1:00 不宜，避开');
    expect(hourSay(hour('2031-08-08', '子'))).toContain('0:43 至 1:00 别用');
  });
  it('六十日逐时：一句话、不出书名和术语，原因不重复等级，且与等级同向', () => {
    for (let i = 0; i < 60; i++) {
      for (const h of todayZiliao(addDays('2026-12-01', i)).hours) {
        const s = hourSay(h);
        expect(s).not.toMatch(/《|协纪|月将|阳贵|阴贵|空亡|五不遇|相刑|天罡|河魁|登天门|一天里最好/);
        expect(s.match(/。/g)).toHaveLength(1);
        expect(s.split('：')[1]).not.toMatch(/大吉|次吉|平平/);
        if (jieTag(h) === '交节前，按上月') expect(s).toMatch(/^交节前按上个月算/); // 第八轮 F20
        else if (['凶', '大凶'].includes(h.verdict)) expect(s).toMatch(/^(?:\S+ (?:\d+–\d+|\d+ 点到 \d+) 点|交节前不用；\d+:\d+ 至 \d+:00 )(?:不宜，避开|别用)：/);
        else expect(s).not.toMatch(/避开：/);
        expect((s.match(/相犯/g) ?? []).length).toBeLessThanOrEqual(1);
      }
    }
  });
  it('白天时辰是 7–21 点', () => {
    expect([...'子丑寅卯辰巳午未申酉戌亥'].filter(isDayHour).join('')).toBe('辰巳午未申酉戌');
  });
});

describe('今日分享', () => {
  it('内容：日期、农历、总评一句、宜几项（不含丧葬）、好时辰；不出内部用语', () => {
    const d = '2026-12-08';
    const leaf = leafOf(d);
    const t = todayShare(leaf, todayZiliao(d).hours);
    expect(t.date).toBe('2026年12月8日');
    expect(t.lunar).toBe(`农历${leaf.lunarLabel} · ${leaf.ganzhi}日`);
    // 1.21.0 青龙起例：12-08 丙辰为天牢黑道；D-0022 第 34 点（H-39）黑道日不用「不太吉利」；第七轮 k9：页面总评已是「不算吉日，但宜……」的，分享照页面同一句
    expect(t.summary).toMatch(/^宜[^；]+；上班、平常出门照常，(?:出远门另挑日子，)?别的大事看宜忌。$/ /* 第十轮复测 p03-5；宜栏里大事多的，不叫人都另挑（盲审三 t05m-7） */);
    expect(t.summary).toBe(leafSummary(leaf.huangHei, leaf.yi, leaf.ji, '这天', leaf.tiers).text.replace(/^总的来说：/, ''));
    expect(t.yi.length).toBeLessThanOrEqual(6);
    expect(t.yi.join()).not.toMatch(/安葬|寿木/);
    expect(t.hours).toMatch(/^好时辰：/);
    const text = todayShareText(leaf, todayZiliao(d).hours);
    expect(text.split('\n').at(-1)).toBe('wengualabs.com/huangli');
    expect(text).not.toMatch(/玉匣记|规则集|版本|底本|yuxiaji|localhost/);
    // 按我家调过的宜忌，分享时说一句（第三轮 H-04：转给亲戚，对方看到的不一样）
    expect(text).not.toContain('按我家');
    expect(todayShareText(leaf, todayZiliao(d).hours, undefined, true)).toContain('按我家的出生年、房子朝向调过');
    expect(todayShare(leaf, undefined, undefined, true).mine).toMatch(/别人手机上看到的可能不一样/);
  });
  it('好时辰与今日页「最好」同一挑法：白天的大吉；白天没有才列夜里的并注明（第三轮 C-04、E-03）', () => {
    for (let i = 0; i < 40; i++) {
      const hours = todayZiliao(addDays('2026-12-01', i)).hours;
      // 第八轮 D2（x6、k14、w9）：白天先按等级挑（大吉→吉→次吉），白天一个都没有才推夜里
      const ok = hours.filter((h) => !jieTag(h)); // 交节前的不推荐（D-0021 第 6 点）
      // D-0045：同一等里先给没标「长途避」的，全标了的照样推；白天有好的，不拿夜里的顶
      const some = ok.some((h) => /吉/.test(h.verdict) && isDayHour(h.zhi));
      const lv = (v: string, d: boolean) => ((xs) => { const near = xs.filter((h) => !farHour(h)); return (near.length ? near : xs).map((h) => h.zhi); })(ok.filter((h) => h.verdict === v && (d || some ? isDayHour(h.zhi) : true)));
      const want = [lv('大吉', true), lv('吉', true), lv('次吉', true), lv('大吉', false), lv('吉', false), lv('次吉', false)].find((x) => x.length) ?? [];
      const got = [...(todayHoursLine(hours) ?? '').matchAll(/(\S)时（/g)].map((m) => m[1]);
      expect(got).toEqual(want);
      if (want.length && !want.some(isDayHour)) expect(todayHoursLine(hours)).toMatch(/夜间|清早/); // 第四轮 C-03：全站同一时段说法
    }
    expect(todayShare(leafOf('2026-12-07'), todayZiliao('2026-12-07').hours).ji).not.toContain('诸事不宜');
  });
  it('当前时辰：23 点起算子时', () => {
    expect([23, 0, 1, 3, 11, 12, 13, 22].map(zhiAt).join('')).toBe('子子丑寅午午未亥');
  });
  it('诸事不宜的日子：不列宜，总评不说「下面」', () => {
    const d = '2026-12-07';
    const t = todayShare(leafOf(d), todayZiliao(d).hours);
    expect(t.yi).toEqual([]);
    expect(t.summary).toBe('这天上班、平常出门照常；大事小事都另挑日子。'); // 第十一轮：开头和今日页首屏同一句 // 第十轮 p01-7：小事也忌的只说「上班、平常出门」照常；p33-11：分享没点名看病的不接「真有病照常看医生」；第六轮回归 A-03：小事也忌的日子不说「照常」
  });
});

describe('今日分享带冲煞与胎神（第三轮 E-05）', () => {
  it('文字里有冲煞、胎神两行', () => {
    const d = '2026-12-08';
    const t = todayShareText(leafOf(d), todayZiliao(d).hours, '占门床外东南。');
    expect(t).toMatch(/冲\S+（\S+），煞\S+/);
    expect(t).toContain('胎神：占门床外东南');
  });
});
