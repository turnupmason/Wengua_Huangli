/**
 * 第三十一批甲组第三轮（D-0047 第 92 条）：头一年有白事的家，过年那些天各处的话。
 * 腊月廿三到正月十五逐天，五处出口（今日页、提醒、小组件、过年安排页、放进手机日历的）都不叫人贴春联、派红包、拜年、放鞭炮，说的是同一个意思；
 * 没有白事的家照旧。「有没有白事」只在 services/family.ts mournYear 一处算（忌日记了哪天走的，或排过做七）。
 * 订到手机日历的那份在服务器上出、不带家里的事，改不成（提醒页写明），不在这五处里。
 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Solar } from 'lunar-javascript';
import type { RemindSet } from '../src/domain/remind';
import { jiesuRest } from '../src/domain/plain';
import { mournYear } from '../src/services/family';
import type { Jia } from '../src/services/jia';
import { see, setup, store, tap, tick } from './one-voice/kit';

beforeAll(setup);
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const Z = (s?: string | null) => (s ?? '').replace(/[\u200b\u2060]/g, '');
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
const ALL: Required<RemindSet> = { daily: '21:00', wd: '12345', picked: true, moon: true, moonAm: true, moonAt: '23:30', moonAmAt: '06:30', ya: true, birth: true, fest: true, call: '2027-02-05', week: true, cut: true, fang: true, gods: ['观音'], ta: true, zao: '23', full: true };
const JIA = { single: true, birth: '1995-08-14', name: '我' } as Jia;
const l = Solar.fromYmd(2026, 6, 10).getLunar();
const JI = { 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外公', m: Math.abs(l.getMonth()), d: l.getDay(), from: '2026-06-10' }] };
/** 只在做七工具里排过（2026-12-19 走的），没记进家里的日子。工具存的是带引号的日子。 */
const QI = { 'huangli.zuoqi': '"2026-12-19"' };
const [LA23, EVE, CHU1, CHU2, YUAN] = ['2027-01-30', '2027-02-05', '2027-02-06', '2027-02-07', '2027-02-20']; // 腊月廿三、除夕、初一、初二、正月十五

/** 那几个词。问长辈的、说「不去」的句式不算叫人去做。 */
const WORDS = /春联|挥春|红包|利是|拜年|鞭炮|压岁/;
const ASK = /不贴红春联、不出门拜年，先问家里长辈|不出门拜年访客|也不去拜年/g;
const told = (s: string) => WORDS.test(Z(s).replace(ASK, ''));

interface Out { 提醒页: string; 今日: Record<string, string[]>; 首句: Record<string, string>; 节俗: Record<string, string>; 提醒: string[]; 小组件: Record<string, string>; 过年安排: string[]; 日历: string[] }
/** 五处出口这一家的话。 */
async function outlets(tag: string, ls: Record<string, unknown>): Promise<Out> {
  const o: Out = { 提醒页: '', 今日: {}, 首句: {}, 节俗: {}, 提醒: [], 小组件: {}, 过年安排: [], 日历: [] };
  for (let d = LA23; d <= YUAN; d = plus(d, 1)) {
    at(`${d}T10:00`);
    const p = await see('#/today', { jia: JIA, member: true, ls, tag: `${tag}${d}` });
    o.今日[d] = p.lines.map(Z);
    o.首句[d] = Z(p.el.querySelector('.leaf-sum')?.textContent);
    o.节俗[d] = [...p.el.querySelectorAll('#lore-jiesu summary, #lore-jiesu p')].map((x) => Z(x.textContent)).join('') /* 行头和点开连着读：不说两遍 */;
  }
  at('2027-01-29T10:00');
  o.提醒页 = (await see('#/tixing', { jia: JIA, member: true, ls, tag })).lines.map(Z).join('\n');
  let blob: Blob | undefined;
  const old = URL.createObjectURL;
  URL.createObjectURL = (b) => { blob = b as Blob; return 'blob:x'; };
  URL.revokeObjectURL ??= () => {};
  o.过年安排 = (await see('#/guonian', { jia: JIA, member: true, ls, tag, act: async (c) => { await tap(/^一次放进手机日历/)(c); for (let i = 0; i < 100 && !blob; i++) await tick(10); } })).lines.map(Z);
  URL.createObjectURL = old;
  if (blob) o.日历.push(...(await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(blob!); })).replace(/\r?\n /g, '').split(/\r?\n/).filter((s) => /^(SUMMARY|DESCRIPTION)/.test(s)).map((s) => `过年安排那份 ${s}`));
  for (const now of ['2027-01-29T10:00', '2027-02-05T10:00']) {
    at(now);
    store({ jia: JIA, ls });
    const [{ myDigest }, { myTalks }, { planned, widgetJson }, { dailyIcs }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind'), import('../src/services/pickedIcs')]);
    const days = await myDigest(), talks = await myTalks(days);
    o.提醒.push(...(await planned(ALL, days, talks)).filter((x) => x.at >= LA23 && x.at.slice(0, 10) <= YUAN).map((x) => `${x.at} ${x.title}｜${x.body}`));
    for (const x of JSON.parse(widgetJson(days, now.slice(0, 10), [], () => '', undefined, talks)).days as { d: string; t: string; yi: string[]; n: string }[]) if (x.d >= LA23 && x.d <= YUAN) o.小组件[x.d] = `${x.n}｜${x.t}｜${x.yi.join('、')}`;
    for (const eve of [false, true]) o.日历.push(...(await dailyIcs(eve)).filter((x) => x.date >= plus(LA23, -1) && x.date <= YUAN).map((x) => `每天一句${eve ? '（前一晚）' : ''} ${x.date} ${x.title}｜${x.note ?? ''}`));
  }
  return o;
}
const all = (o: Out) => [...o.提醒页.split('\n').map((s) => `提醒页｜${s}`), ...Object.entries(o.今日).flatMap(([d, xs]) => xs.map((s) => `今日 ${d}｜${s}`)), ...o.提醒.map((s) => `提醒｜${s}`), ...Object.entries(o.小组件).map(([d, s]) => `小组件 ${d}｜${s}`), ...o.过年安排.map((s) => `过年安排｜${s}`), ...o.日历.map((s) => `日历｜${s}`)];

it('有没有白事只在一处算：忌日记了哪天走的、排过做七都算，满一年就不算', () => {
  const on = (ls: Record<string, unknown>, d: string) => { store({ ls }); return mournYear(d); };
  expect(on({}, CHU1)).toBe(false);
  expect(on(JI, CHU1)).toBe(true);
  expect(on(QI, CHU1)).toBe(true);
  expect(on(QI, '2026-12-18')).toBe(false); // 人还在
  expect(on({ 'huangli.zuoqi': '"2026-01-10"' }, CHU1)).toBe(false); // 过了一年
  expect(on({ 'huangli.zuoqi': '不是日子' }, CHU1)).toBe(false);
  // 节俗那一行：有白事的换说法，发给别人的那份不传这一项，照旧
  const rows: [string, string][] = [['春节', '农历新年第一天，拜年、派红包（粤港叫「利是」）。']];
  expect(jiesuRest(rows, ['春节'], true)).toBe('春节：今年过年从简，照家里长辈说的办。');
  expect(jiesuRest(rows, [], true)).toBe('春节：今年过年从简，照家里长辈说的办。');
  expect(jiesuRest(rows, ['春节'])).toContain('派红包');
});

describe('腊月廿三到正月十五，逐天', () => {
  it('记了忌日（去年六月走的）的家：五处都不叫人贴春联、派红包、拜年，说的是同一个意思', async () => {
    const o = await outlets('忌日', JI);
    expect(all(o).filter(told)).toEqual([]);
    // 今日页那三天
    expect(o.首句[EVE]).toContain('除夕：一家人坐下来，吃顿团年饭');
    expect(o.首句[CHU1]).toContain('大年初一：在家陪陪家里人，照家里长辈说的办');
    expect(o.首句[CHU2]).toContain('正月初二：走不走亲戚，照家里长辈说的办');
    expect(o.节俗[EVE]).toBe('节俗除夕：今年过年从简照家里长辈说的办。') /* 前半句是行头，点开是后半句，不说两遍 */ /* 头一年不提春联、拜年（D-0047 第 155 条） */;
    expect(o.节俗[CHU1]).toBe('节俗春节：今年过年从简照家里长辈说的办。');
    expect(o.今日[EVE].join('\n')).toMatch(/拜祖先挑 [\d–、]+ 点/);
    // 五处说到这三天的，都是同一个意思
    const same: [string, RegExp, RegExp][] = [[EVE, /除夕/, /团年饭|年夜饭/], [CHU1, /大年初一|正月初一/, /陪陪家里人/], [CHU2, /正月初二/, /照家里长辈说的办|陪陪家里人/]];
    const off: string[] = [];
    for (const [d, name, mean] of same) {
      expect(o.首句[d], d).toMatch(mean);
      expect(o.小组件[d], d).toMatch(mean);
      const tx = o.提醒.filter((s) => name.test(s) && !/下周怎么安排|｜要上头香、拜神、吃斋的，今晚先备好。$|｜上炷香，今天吃素的别忘了。$|做牙｜/.test(s) /* 只报是哪几天；初一上香、初二做牙那两条不说过年的事 */), gn = o.过年安排.filter((s) => mean.test(s)), cal = o.日历.filter((s) => name.test(s) && !/点开再放|一天管一样/.test(s)); // 初七人日那句古话里提到初一到初八，不是说初一
      if (d !== CHU2) expect(tx.length, `提醒 ${d}`).toBeGreaterThan(0); // 初二前一晚那条让给做牙了，没有单说初二的
      off.push(...tx.filter((s) => !mean.test(s)).map((s) => `提醒 ${d}｜${s}`));
      expect(gn.length, `过年安排 ${d}`).toBeGreaterThan(0);
      expect(cal.length, `日历 ${d}`).toBeGreaterThan(0);
      off.push(...cal.filter((s) => !mean.test(s) && !/^过年安排那份 (SUMMARY|DESCRIPTION:明天：)/.test(s) /* 标题和前一晚的闹钟只报是哪天 */).map((s) => `日历 ${d}｜${s}`));
    }
    expect(off).toEqual([]);
    expect(o.过年安排.join('\n')).toContain('人情记一笔');
    expect(o.提醒页).toContain('这份是大家通用的，过年那几天照通常的老习俗写；你家今年从简，照家里长辈说的办。'); // 订到手机日历的那份改不成，先说明白
    expect(o.提醒.find((s) => /明天是除夕/.test(s))).toContain('年夜饭的菜再对一遍');
  }, 600000);

  it('只排过做七的家：一样', async () => {
    const o = await outlets('做七', QI);
    expect(all(o).filter(told)).toEqual([]);
    expect(o.首句[EVE]).toContain('除夕：一家人坐下来，吃顿团年饭');
    expect(o.首句[CHU1]).toContain('大年初一：在家陪陪家里人，照家里长辈说的办');
    expect(o.节俗[CHU1]).toBe('节俗春节：今年过年从简照家里长辈说的办。');
    expect(o.小组件[CHU1]).toContain('陪陪家里人');
  }, 600000);

  it('没有白事的家：照旧', async () => {
    const o = await outlets('没有', {});
    expect(o.首句[CHU1]).toContain('大年初一：拜年、派红包，见面说句吉利话');
    expect(o.节俗[CHU1]).toContain('派红包'); // 春联除夕贴，初一那行不再说（第三十三批 9.01）
    expect(o.节俗[EVE]).toMatch(/贴春联.*压岁钱/);
    expect(o.今日[EVE].join('\n')).toMatch(/贴春联、拜祖先赶在团年饭以前就好；想挑时辰的挑 [\d–、]+ 点/); // 32h-4
    expect(o.提醒.find((s) => /明天是除夕/.test(s))).toContain('春联、红包今晚找出来');
    expect(o.小组件[CHU1]).toContain('拜年、派红包');
    expect(o.过年安排.join('\n')).toContain('拜年、派红包。');
    expect(o.过年安排.join('\n')).toContain('红包记一笔');
    expect(o.提醒页).not.toContain('这份是大家通用的');
    expect(o.日历.some((s) => /每天一句 2027-02-06 大年初一：拜年、派红包/.test(s))).toBe(true);
    expect(o.日历.some((s) => /^过年安排那份 DESCRIPTION.*拜年、派红包/.test(s))).toBe(true);
  }, 600000);
});
