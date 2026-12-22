/**
 * 第九轮 RF5（D-0037 末尾「追加（创始人 2026-12-20）」两项）：
 * ① 出行、签约加「为谁办」（v11-B3）：像求医、考试那样选家里哪一位去办，按那位的出生年看；「拿手机的是我」那位叫「你」。
 * ② 钟点写法统一：交节时刻一律「22:10」；时辰一律带时段词「巳时（9–11 点，上午）」，全站同一来源（hourSay）。
 * 不改等级、判定、排序；规则集仍 1.41.0。全部虚构资料。
 */
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { bjLocal } from '../src/domain/almanacShared';
import { PERIOD, hourLabel, hourTag, runLabel } from '../src/domain/hourSay';
import { jiaojieOf } from '../src/domain/jiaojie';
import { jieText, proHourLabel } from '../src/domain/pro';
import { oneParen } from '../src/domain/say';
import { heedFromCodes, todayHoursLine, todayHoursShort } from '../src/domain/share';
import { type ZiliaoHour } from '../src/domain/almanacShared';
import { FOR_WHO, kidsFor, pickArgs } from '../src/services/pickArgs';
import { RULESET } from '../src/domain/almanacShared';
import { type Jia } from '../src/services/jia';
import { clockSay } from '../src/ui/TodayView';

// v11 的「我家」：准备结婚、没选以谁为主（虚构：阿Ken 1996 丙子、Mandy 1999 己卯）
const V11: Jia = { birth: '1996-02-14', nanName: '阿Ken', nvBirth: '1999-07-21', nvName: 'Mandy', noHouse: true, engaged: true, name: '我们家' } as Jia;
const FAM: Jia = { name: '我们家', nanName: '张磊', nvName: '小芳', birth: '1990-06-15', nvBirth: '1992-03-01', lead: '丈夫', shan: '子', kids: [{ name: '大宝', birth: '2015-05-01' }] } as Jia;
const args = (event: 'chuxing' | 'qiyue', jia: Jia, whoSel: number | null) => pickArgs({ event, jia, today: '2026-12-20', bride: '', groom: '', whoSel });

describe('① 出行、签约「为谁办」（v11-B3）', () => {
  it('出行、签约进 FOR_WHO；规则集不变', () => {
    expect(FOR_WHO.has('chuxing')).toBe(true);
    expect(FOR_WHO.has('qiyue')).toBe(true);
    expect(RULESET.version >= '1.41.0').toBe(true);
  });
  it('准备结婚没选以谁为主：没选为谁办先给通用结论，不再默认按阿Ken', () => {
    for (const ev of ['chuxing', 'qiyue'] as const) {
      const a = args(ev, V11, null);
      expect(a.whoAsk).toBe(true);
      expect(a.unpicked).toBe(true);
      expect(a.zhu).toBeUndefined();
      expect(a.adultNames).toEqual(['阿Ken', 'Mandy']);
    }
  });
  it('选了 Mandy（-2）按 Mandy 的出生年（己卯）；选阿Ken（-1）按阿Ken（丙子），都不带另一位', () => {
    for (const ev of ['chuxing', 'qiyue'] as const) {
      const m = args(ev, V11, -2).zhu!;
      expect(m.gz).toBe('己卯');
      expect(m.nv).toBeUndefined();
      expect(m.who?.[0]).toBe('Mandy');
      const k = args(ev, V11, -1).zhu!;
      expect(k.gz).toBe('丙子');
      expect(k.nv).toBeUndefined();
    }
  });
  it('勾了「拿手机的是我」（Mandy）：为谁办里那位叫「你」', () => {
    const a = args('chuxing', { ...V11, self: '女' }, -2);
    expect(a.adultNames).toEqual(['阿Ken', '你']);
    expect(a.zhu?.who?.[0]).toBe('你');
  });
  it('已婚带孩子：出行能选孩子；签约只列大人（孩子不出面签约）', () => {
    expect(kidsFor(FAM, 'chuxing', '2026-12-20').map((k) => k.name)).toEqual(['大宝']);
    expect(kidsFor(FAM, 'qiyue', '2026-12-20')).toEqual([]);
    expect(args('chuxing', FAM, 0).zhu?.gz).toBe('乙未'); // 大宝 2015 乙未
  });
});

const H = (zhi: string, verdict: string, notes: string[] = []): ZiliaoHour => ({ zhi, range: '', verdict, notes, good: [], bad: [], ref: [], other: [] }) as unknown as ZiliaoHour;
const fix = (h: ZiliaoHour) => ({ ...h, range: PERIOD[h.zhi].replace(/^.时（([^，]+)，.*$/, '$1') });

describe('② 时辰一律带时段词（同一来源 hourSay）', () => {
  it('十二个时辰都带时段词；PERIOD 与 hourLabel 同一句', () => {
    expect(PERIOD.巳).toBe('巳时（9–11 点，上午）');
    expect(PERIOD.子).toBe('子时（23–1 点，半夜）');
    expect(PERIOD.辰).toBe('辰时（7–9 点，早上）');
    expect(PERIOD.亥).toBe('亥时（21–23 点，夜里）');
    for (const z of '子丑寅卯辰巳午未申酉戌亥') {
      expect(hourTag(z)).toMatch(/^(半夜|凌晨|清早|早上|上午|中午|下午|傍晚|晚上|夜里)$/);
      expect(hourLabel({ zhi: z, range: PERIOD[z].slice(3, PERIOD[z].indexOf('，')) })).toBe(PERIOD[z]);
    }
    expect(Object.values(PERIOD).join()).not.toMatch(/夜间/); // 原 C-03「夜间」并进时段词表
  });
  it('连着的时辰一段：时辰在前、带时段词，附注放同一个括号', () => {
    expect(runLabel(['辰', '巳'])).toBe('辰时、巳时（7–11 点，早上到上午）');
    expect(runLabel(['未', '申'])).toBe('未时、申时（13–17 点，下午）');
    expect(runLabel(['申'], '，已过')).toBe('申时（15–17 点，下午，已过）');
    expect(clockSay(['申', '酉', '戌', '亥'], new Set(), (z) => (z === '戌' ? '冲丈夫' : ''))).toEqual(['申时、酉时、戌时、亥时（15–23 点，下午到夜里；戌时冲丈夫）']); // 第十轮复测 p37-N1：时辰不连写
    expect(clockSay(['戌'], new Set(), () => '冲丈夫')).toEqual(['戌时（19–21 点，晚上，冲丈夫）']);
  });
  it('今日首屏短写法与分享长写法：都是时辰在前；分享带时段词，首屏不比原来长', () => {
    const hs = [fix(H('辰', '大吉')), fix(H('巳', '大吉')), fix(H('未', '大吉'))];
    expect(todayHoursShort(hs)).toBe('好时辰：辰时、巳时、未时（7–11、13–15 点，大吉）'); // 第十轮复测 p37-N1：时辰不连写 // 第九轮 iOS 终版：大吉也标 // 首屏短写：时辰在前、字数同原来「7–11、13–15 点（辰巳未时）」，时段词在展开处
    expect(todayHoursLine(hs)).toBe('好时辰：辰时（7–9 点，早上）、巳时（9–11 点，上午）、未时（13–15 点，下午）');
    expect(todayHoursShort([fix(H('巳', '吉'))])).toBe('好时辰：巳时（9–11 点，吉）');
    expect(todayHoursShort([fix(H('辰', '吉')), fix(H('未', '吉'))])).toBe('好时辰：辰时、未时（7–9、13–15 点，吉）');
  });
  it('日课单时辰同一说法；括号里再接说明不出「）（」', () => {
    expect(proHourLabel('巳', '09–11点')).toBe('巳时（9–11 点，上午）');
    expect(proHourLabel('子', '', '2027-01-05')).toBe('子时（1月4日 23 点到 1月5日 1 点，半夜）');
    expect(proHourLabel('午', '11–13 点', undefined, '，凶')).toBe('午时（11–13 点，中午，凶）');
    // say.ts oneParen：时段词进了括号以后，后面再接括号仍合成一个
    expect(oneParen(`${PERIOD.卯}（和新人的生肖相害）`)).toBe('卯时（5–7 点，清早；和新人的生肖相害）');
  });
});

describe('② 交节时刻一律「22:10」', () => {
  it('交节一句、日课单、时辰盘注、选日子留意都写 22:10，不再「22时10分」', () => {
    expect(jiaojieOf('2027-01-05')).toBe('北京时间 22:10 交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月');
    expect(jieText('2027-01-05')).toMatch(/^北京时间 22:10 交小寒：.*当天 22:10 以前仍属/);
    const notes = shichenOf('2027-01-05').hours.flatMap((h) => h.notes);
    expect(notes.some((n) => n.includes('在北京时间 22:10 交小寒之前'))).toBe(true);
    const day = eventMonth('2027-01', 'banjia').days.find((d) => d.date === '2027-01-05')!;
    expect(day.cautions.join()).toContain('只有北京时间 22:10 以后能用');
    const all = [jiaojieOf('2027-01-05'), jieText('2027-01-05'), ...notes, ...day.cautions].join();
    expect(all).not.toMatch(/\d时\d{2}分/);
    // 第九轮 RF5 追加：钟点数字前后接汉字一律留一个空格（「北京时间 22:10 交小寒」「当天 22:10 以前」）
    expect(all).not.toMatch(/[一-鿿]\d{1,2}:\d{2}|\d:\d{2}[一-鿿]/);
    // 海外（洛杉矶比北京晚 16 小时）：时辰盘注「当地 6:10（北京时间 22:10）」
    const la = shichenOf('2027-01-05', undefined, undefined, undefined, -960).hours.flatMap((h) => h.notes).join();
    expect(la).toContain('在当地 6:10（北京时间 22:10）交小寒之前');
  });
  it('首屏短写只比原来多「时、」（第十轮复测 p37-N1 不连写；原「7–11、13–15 点（辰巳未时）」）', () => {
    const hs = [fix(H('辰', '大吉')), fix(H('巳', '大吉')), fix(H('未', '大吉'))];
    expect(todayHoursShort(hs)!.length).toBe('好时辰：7–11、13–15 点（辰时、巳时、未时）'.length + '，大吉'.length); // 第九轮 iOS 终版：大吉也标（等级不再时有时无），只多这三个字；首屏 36 屏 WebKit 量过宜、忌仍在底栏上方
  });
  it('海外写「当地 1月5日 6:10（北京时间 22:10）」；落地页短码 J2210 也是 22:10', () => {
    expect(bjLocal(jiaojieOf('2027-01-05'), '2027-01-05', 'America/Los_Angeles')).toMatch(/^当地 1月5日 6:10（北京时间 22:10）交小寒/);
    expect(heedFromCodes('J2210')).toEqual(['这天交节，只有北京时间 22:10 以后能用']);
  });
});
