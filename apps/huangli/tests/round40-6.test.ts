/** 第三十三批第 6 组：桌面、锁屏小组件上的话（services/remind.ts widgetJson 写、ios/App/HuangliWidget/Almanac.swift 读）。没有 Xcode，画面放不放得下按字数算。 */
process.env.TZ = 'Asia/Shanghai';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { DAY_TIPS, EVE_TIPS } from '../src/domain/homeSay';
import type { Jia } from '../src/services/jia';
import { oneLine } from '../src/services/remind';
import { setup, store } from './one-voice/kit';

beforeAll(setup);
const ME = { name: '我', single: true, sex: '男', birth: '1998-05-16' } as Jia;
const TWO = { name: '我们家', birth: '1990-05-16', nvBirth: '1992-08-02' } as Jia;
const LS = { 'huangli.picked.v1': { zhuangxiu: ['2026-12-26'], titou: ['2027-01-11'], banjia: ['2027-03-06'] }, 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 28 }] };
interface Day { d: string; w: string; n: string; t: string; s: string; o?: string; h: string; yi: string[] }
interface W { days: Day[]; picks: { d: string; name: string; f?: string }[]; say: Record<string, string> }
/** 和 App 写进手机的那份一样（syncRemind）。 */
async function widget(at: string, jia?: Jia, ls: Record<string, unknown> = {}): Promise<W> {
  vi.setSystemTime(new Date(`${at}T10:05:00+08:00`));
  store({ jia, ls });
  const [{ myDigest }, { myTalks, taiOf }, { widgetJson }, { homeAll }, { jiaDue, loadStore }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind'), import('../src/services/homePlan'), import('../src/services/jia')]);
  const s = loadStore(), j = s.sets[s.cur] ?? {}, days = await myDigest();
  return JSON.parse(widgetJson(days, at, homeAll(at, j), taiOf(j), jiaDue(j, at), await myTalks(days))) as W;
}
/** 小号大字：标点后面才换行，缩到最小（17 × 0.75）一行约十个字，最多三行。 */
const rows = (s: string, n = 10) => (s.match(/[^，、；：。]+[，、；：。]?/g) ?? []).reduce((o, x) => { if (x.replace(/[，、；：。]$/, '').length > n) return [...o, x, '放不下', '放不下']; const last = o.at(-1); return last !== undefined && last.length + x.length <= n ? [...o.slice(0, -1), last + x] : [...o, x]; }, [] as string[]).length;

describe('6.10 小组件', () => {
  it('一行放得下的说法不出半句话', () => {
    expect(['平常办事顺：积着的消息，今天回完', '见面顺：多年不见的，联系下', '冲你，大事另挑', '吉日，宜收账、请客吃饭', '宜请客吃饭，见面顺', '适合换个壁纸'].map((t) => oneLine(t))).toEqual(['平常办事顺', '见面顺：多年不见的，联系下', '冲你，大事另挑', '宜收账、请客吃饭', '宜请客吃饭', '适合换个壁纸']);
    expect(oneLine('12月26日装修', '要留的家具搬开、盖好')).toBe('要留的家具搬开、盖好');
    expect(oneLine('装修的日子', '人看着点，安全要紧')).toBe('装修的日子');
    // 每件事前一晚、当天那半句，小号三行、一行十四个字都要放得下
    expect([...DAY_TIPS, ...EVE_TIPS].filter((x) => rows(x) > 3)).toEqual([]);
    expect(EVE_TIPS.map((x) => oneLine('12月26日', x)).filter((x) => x.length > 14)).toEqual([]);
  });

  it.each([['只填了生日', '2026-12-24', ME, {}], ['有事', '2026-12-24', TWO, LS], ['过年', '2027-02-04', TWO, LS], ['没填', '2027-06-20', undefined, {}]] as const)('%s：往后每一天小号三行、一行的十四个字都放得下', async (_n, at, jia, ls) => {
    const w = await widget(at, jia, ls);
    expect(w.days.length).toBeGreaterThan(28);
    const bad = w.days.flatMap((x) => [rows(x.o ?? x.t) > 3 && `${x.d} 小号 ${x.o ?? x.t}`, x.s.length > 14 && `${x.d} 一行 ${x.s}`, x.s !== x.t && /：/.test(x.s) && `${x.d} 半句 ${x.s}`].filter(Boolean));
    expect(bad).toEqual([]);
    if (at === '2027-02-04') expect(w.days.find((x) => x.d === '2027-03-09')?.n).toBe('龙抬头'); // 原来截成「龙头」
  }, 120_000);

  it('家里的日子最后半个月才倒数；定好的明天、今天就办，写该做什么，不把同一件事写两遍', async () => {
    expect((await widget('2026-12-24', ME)).picks).toEqual([{ d: '2027-05-16', name: '你的生日', f: '2027-05-02' }]);
    const w = await widget('2026-12-24', TWO, LS), day = (d: string) => w.days.find((x) => x.d === d)!;
    expect(w.picks.find((p) => p.name === '搬家')).toEqual({ d: '2027-03-06', name: '搬家' });
    expect([day('2026-12-25').o, day('2026-12-25').s, day('2026-12-26').o]).toEqual(['要留的家具搬开、盖好', '要留的家具搬开、盖好', '人看着点，安全要紧']);
    expect(w.days.filter((x) => x.o).map((x) => x.d)).toEqual(expect.arrayContaining(['2026-12-25', '2026-12-26']));
    for (const x of w.days) if (x.o) expect(w.picks.some((p) => x.t.includes(p.name)), x.t).toBe(true);
  }, 120_000);

  it('App 写的和小组件读的对得上：少一样就整份读不出来', async () => {
    const swift = readFileSync('ios/App/HuangliWidget/Almanac.swift', 'utf8');
    const fields = (name: string) => [...new RegExp(`struct ${name}: Decodable \\{ (.+) \\}`).exec(swift)![1].matchAll(/let ([\w, ]+): (\[?\w+\]?\??)/g)].flatMap((m) => m[1].split(', ').map((k) => [k, m[2]] as const));
    const w = await widget('2026-12-24', TWO, LS);
    for (const [name, xs] of [['Day', w.days], ['Pick', w.picks], ['Say', [w.say]]] as const) for (const x of xs as unknown as Record<string, unknown>[]) {
      for (const [k, type] of fields(name)) if (!type.endsWith('?')) expect(typeof x[k], `${name}.${k}`).toBe(type.startsWith('[') ? 'object' : 'string');
      expect(Object.keys(x).filter((k) => !fields(name).some(([f]) => f === k)), name).toEqual([]);
    }
  }, 120_000);
});
