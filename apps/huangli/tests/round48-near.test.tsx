// @vitest-environment jsdom
/**
 * 出远门「最近」全站只有一天（32k-1）：首页小格、接着看、选日子那张卡、下一趟、出行看日子逐日比。
 * 原来 1月1日首页小格写 5日（那天他面试），几行下写 1月23日，点进去又说 1月15日也能走。
 * 取法：最早能走的（「平」也算；白天走得了的在先，只有夜里走得了的在后），往后一星期里有好日子的直接给好日子；跳过已经定了大事的、冲他的、过年那四天。
 */
process.env.TZ = 'Asia/Shanghai';
import { oftenOf } from '../server/almanac';
import { shyDay } from '../src/domain/familyDays';
import { dayGz } from '../src/domain/ganzhi';
import { isEve, yearEnd } from '../src/domain/nearBest';
import { aheadDay } from '../src/services/ahead';
import { hitsZhi } from '../src/services/hitsZhi';
import type { Jia } from '../src/services/jia';
import { nextTrips } from '../src/services/nextTrip';
import { pickDefaults } from '../src/services/pickArgs';
import { add, see, setup, store, tick } from './one-voice/kit';

const BEN = { single: true, birth: '1993-08-16' } as Jia, MIAN = { 'huangli.picked.v1': { kaoshi: '2027-01-05', qiyue: '2027-01-15' } };
const WHO: [string, Jia | undefined, Record<string, unknown>][] = [['没填、没定事', undefined, {}], ['填了生日、定了面试签约', BEN, MIAN], ['填了生日、没定事', BEN, {}], ['没填、定了面试签约', undefined, MIAN]];
const DAYS = Array.from({ length: 40 }, (_, i) => add('2026-12-23', i));
const set = (d: string, h = 9) => { const [y, m, n] = d.split('-').map(Number); vi.setSystemTime(new Date(y, m - 1, n, h, 20)); };
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 直接从每天的等级数出来的那天，不经过那张卡。 */
function truth(today: string, jia: Jia | undefined, ls: Record<string, unknown>, from = today) {
  const a = pickDefaults('chuxing', jia ?? {}, today), hit = hitsZhi('chuxing', today), busy = Object.values((ls['huangli.picked.v1'] ?? {}) as Record<string, string>);
  // 从近到远数到头一个好日子为止
  let g: { d: string; tier: string } | undefined, p: typeof g, night: typeof g;
  for (let i = 0; i < 12 && !g; i++) for (const x of oftenOf(add(from, i * 8), 8, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }], undefined, true).days) {
    const t = x.tiers[0], d = x.date;
    if (g || /凶/.test(t.tier) || (t.none && t.tier !== '平') || yearEnd('', d) || (hit && dayGz(d)[1] === hit) || busy.includes(d)) continue;
    if (/吉/.test(t.tier)) g = { d, tier: t.tier }; else if (t.none) night ??= { d, tier: t.tier }; else p ??= { d, tier: t.tier };
  }
  p ??= night;
  if (p && g && (Date.parse(g.d) - Date.parse(p.d)) / 864e5 <= 7) p = undefined;
  // 逢杨公忌、四离四绝的，往后一个星期里有一样好、不逢的，给那天（iPhone 看图 A中6、F中8）
  const free = (x: { d: string; tier: string }) => {
    if (!shyDay(x.d)) return x.d;
    const ys = oftenOf(add(x.d, 1), 7, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }], undefined, true).days.filter(({ date: d, tiers: [t] }) => !shyDay(d) && !/凶/.test(t.tier) && !(t.none && t.tier !== '平') && !yearEnd('', d) && !(hit && dayGz(d)[1] === hit) && !busy.includes(d) && R.indexOf(t.tier) <= R.indexOf(x.tier)), y = ys.find((q) => !q.tiers[0].none) ?? ys[0];
    return y?.date ?? x.d;
  }, R = ['上吉', '次吉', '平'];
  return p && (!g || p.d < g.d) ? { d: free(p), up: g?.d } : { d: free(g!), up: undefined };
}
beforeAll(async () => { await setup(); }, 600_000);

it.each(WHO)('那张卡、下一趟逐日取的都是同一天：%s', async (who, jia, ls) => {
  const off: string[] = [];
  for (const d of DAYS) {
    await tick(0); // 让一让，不然测试进程报不了进度
    set(d); store({ jia, ls });
    const t = truth(d, jia, ls), x = (await aheadDay(d, 'chuxing', jia ?? {}))!, near = x.best?.after ? x.best : x;
    if (near.d !== t.d) off.push(`${who} ${d} 卡 ${near.d} 该 ${t.d}`);
    // 站在头一天看以后那天（翻到那天的首页小格、出行看日子叫改到哪天）
    set(DAYS[0]); const y = (await aheadDay(DAYS[0], 'chuxing', jia ?? {}, d))!, z = y.best?.after ? y.best : y;
    if (z.d !== t.d) off.push(`${who} 翻到 ${d} 卡 ${z.d} 该 ${t.d}`);
    set(d);
    const [n] = await nextTrips(d), m = truth(d, jia, ls, add(d, 1));
    if (n?.date !== m.d) off.push(`${who} ${d} 下一趟 ${n?.date} 该 ${m.d}`);
  }
  expect(off).toEqual([]);
}, 600_000);

it('屏上：首页小格、接着看、选日子头两行、出行看日子叫改到的，是同一天', async () => {
  const off: string[] = []; let cells = 0, ons = 0;
  for (const [who, jia, ls] of WHO.slice(0, 2)) for (const d of DAYS.filter((_, i) => i % 5 === 4)) {
    set(d);
    const look = { jia, ls: { ...ls, 'huangli.often': '["chuxing"]', 'huangli.last.v1': { e: 'chuxing' } }, tag: `${who}${d}` }, t = truth(d, jia, ls);
    const home = (await see('#/today', look)).txt, k = /(?:最近的一天|改挑这几天)[\s\S]{0,60}?出远门(?:(\d+)月)?(\d+)日/.exec(home)?.[2], on = /接着看出远门：(?:最近 ?)?(\d+月\d+日|今天|明天)/.exec(home)?.[1];
    if (k) { cells++; if (Number(k) !== Number(t.d.slice(8))) off.push(`${who} ${d} 小格 ${k} 该 ${t.d}`); }
    if (on) ons++;
    if (on && ![md(t.d), ...(t.d === d ? ['今天'] : t.d === add(d, 1) ? ['明天'] : [])].includes(on) && !isEve(add(d, 1))) off.push(`${who} ${d} 接着看 ${on} 该 ${t.d}`);
    const pick = (await see(`#/pick?e=chuxing&m=${d.slice(0, 7)}`, look)).txt;
    if (t.up && !new RegExp(`${md(t.d)}[^月]*平[^月]*能走的`).test(pick)) off.push(`${who} ${d} 选日子没写 ${t.d}`);
  }
  expect(off).toEqual([]);
  expect([cells > 3, ons > 7]).toEqual([true, true]);
}, 600_000);

it('会员那页也一样：卡上荐的那天，月历上不写「不列」；白天走得了的在先（32k-5）', async () => {
  set('2027-01-06');
  const s = (await see('#/pick?e=chuxing&m=2027-01', { jia: BEN, ls: {}, member: true, tag: '会员' })).txt;
  expect(s).toMatch(/1月23日（周六） 平\s*最近能走的，不好不坏，照常走[^月]*1月15日也可以考虑/); // 15 日白天没有合适的时辰
  expect(s).toMatch(/共 2 天/);
  expect(s).not.toMatch(/没有能用的时辰，不列|没吉时|为什么先推/);
}, 200_000);
