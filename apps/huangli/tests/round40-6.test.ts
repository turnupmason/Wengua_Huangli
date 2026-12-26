/** 第三十三批第 6 组：桌面、锁屏小组件上的话（services/remind.ts widgetJson 写、ios/App/HuangliWidget/Almanac.swift 读）。没有 Xcode，画面放不放得下按字数算。 */
process.env.TZ = 'Asia/Shanghai';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { toFan } from '../src/domain/fanti';
import { dayTitle } from '../src/domain/remind'; // 锁屏标题
import { DAY_TIPS, EVE_TIPS } from '../src/domain/errand';
import type { Jia } from '../src/services/jia';
import { nine, oneLine } from '../src/services/remind';
import { setup, store } from './one-voice/kit';

beforeAll(setup);
const ME = { name: '我', single: true, sex: '男', birth: '1998-05-16' } as Jia;
const TWO = { name: '我们家', birth: '1990-05-16', nvBirth: '1992-08-02' } as Jia;
const LS = { 'huangli.picked.v1': { zhuangxiu: ['2026-12-26'], titou: ['2027-01-11'], banjia: ['2027-03-06'] }, 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 28 }] };
interface Day { d: string; w: string; l: string; n: string; t: string; s: string; o?: string; h: string; yi: string[]; ji: string[]; g: string; e?: string; y: string; j: string; r?: true }
interface W { days: Day[]; picks: { d: string; name: string; f?: string }[]; say: Record<string, string> }
/** 和 App 写进手机的那份一样（syncRemind）。 */
async function widget(at: string, jia?: Jia, ls: Record<string, unknown> = {}): Promise<W> {
  vi.setSystemTime(new Date(`${at}T10:05:00+08:00`));
  store({ jia, ls });
  const [{ myDigest }, { myTalks, taiOf }, { widgetJson }, { homeAll }, { jiaDue, loadStore }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind'), import('../src/services/homePlan'), import('../src/services/jia')]);
  const s = loadStore(), j = s.sets[s.cur] ?? {}, days = await myDigest();
  return JSON.parse(widgetJson(days, at, homeAll(at, j), taiOf(j), jiaDue(j, at), await myTalks(days))) as W;
}
/** 同 Almanac.swift fold：标点跟着前半句，一行最多 per 个字。 */
const fold = (s: string, per: number) => (s.match(/[^，、；：。]*[，、；：。]|[^，、；：。]+$/g) ?? []).reduce((o, x) => { const l = o.at(-1); return l !== undefined && l.length + x.length <= per ? [...o.slice(0, -1), l + x] : [...o, x]; }, [] as string[]);
/** 最小那一档字号一行放得下 per 个字，最多 n 行：不靠系统从词中间断开。 */
const fits = (s: string, per: number, n: number) => { const r = fold(s, per); return r.length <= n && r.every((x) => x.length <= per); };

/** 几种人家往后 35 天小组件上所有的字。 */
let said = [...DAY_TIPS, ...EVE_TIPS].join('');

describe('6.10 小组件', () => {
  it('手机在日本时区的，多给六曜；别处一天都不给。点开的去处和今日页同一处', async () => {
    const [{ widgetJson }, { liuyao, LIUYAO_HREF }] = await Promise.all([import('../src/services/remind'), import('../src/domain/liuyao')]);
    const x = { d: '2027-01-21', w: '周四', l: '腊月十四', n: '', t: '宜理发', yi: ['理发'], ji: [], p: { s: '理发', t: '适合理发' } } as unknown as Parameters<typeof widgetJson>[0][number];
    const q = (yao?: typeof liuyao) => JSON.parse(widgetJson([x], '2027-01-21', [], undefined, undefined, [], yao)).days[0].q;
    expect([q(liuyao), q()]).toEqual(['先胜', undefined]);
    expect(readFileSync('ios/App/HuangliWidget/Almanac.swift', 'utf8')).toContain(`"${LIUYAO_HREF}"`);
  });
  it('一行放得下的说法不出半句话', () => {
    expect(['平常办事顺：攒着的消息，今天回完', '见面顺：多年不见的，联系下', '冲你，大事另挑', '吉日，宜收账、请客吃饭', '宜请客吃饭，见面顺', '适合换个壁纸'].map((t) => oneLine(t))).toEqual(['平常办事顺', '见面顺：多年不见的，联系下', '冲你，大事另挑', '宜收账、请客吃饭', '宜请客吃饭', '适合换个壁纸']);
    expect(oneLine('12月26日装修', '要留的家具搬开、盖好')).toBe('要留的家具搬开、盖好');
    expect(oneLine('装修的日子', '人看着点，安全要紧')).toBe('装修的日子');
    expect(['胎神在厨房、灶台、炉子、屋里北边', '胎神在门口、屋里北边'].map((t) => oneLine(t))).toEqual(['胎神在厨房、灶台等处', '胎神在门口、屋里北边']);
    // 每件事前一晚、当天那半句，小号三行、一行十四个字、「撕历」小号十个字都要放得下
    expect([...DAY_TIPS, ...EVE_TIPS].filter((x) => !fits(x, 10, 3) || nine([x]).length > 10)).toEqual([]);
    expect([['宴客开席', '室内装修', '签约交易'], ['动厨房、灶台等处', '出行远行'], ['要留的家具搬开、盖好'], ['今天该约保洁、清垃圾了，搬家的车也可以先问价'], ['人看着点，安全要紧']].map(nine)).toEqual(['宴客开席、室内装修', '动厨房、灶台等处', '要留的家具搬开', '约保洁、清垃圾', '人看着点，安全要紧']);
    expect(EVE_TIPS.map((x) => oneLine('12月26日', x)).filter((x) => x.length > 14)).toEqual([]);
  });

  it.each([['只填了生日', '2026-12-24', ME, {}], ['有事', '2026-12-24', TWO, LS], ['过年', '2027-02-04', TWO, LS], ['没填', '2027-06-20', undefined, {}], ['怀着', '2026-12-24', { ...TWO, pregnant: true } as Jia, {}]] as const)('%s：往后每一天小号三行、中号宜忌各三行、一行的十四个字、「撕历」三种大小都放得下', async (_n, at, jia, ls) => {
    const w = await widget(at, jia, ls);
    said += w.days.flatMap((x) => [x.t, x.o, x.l, x.e, x.g, x.y, x.j, ...x.yi, ...x.ji]).join('') + Object.values(w.say).join('');
    expect(w.days.length).toBeGreaterThan(28);
    const bad = w.days.flatMap((x) => [!fits(x.o ?? x.t, 10, 3) && `${x.d} 小号 ${x.o ?? x.t}`, ...[x.yi.slice(0, 4), x.ji].map((v) => !fits(v.join('、'), 10, 3) && `${x.d} 中号 ${v.join('、')}`), x.s.length > 14 && `${x.d} 一行 ${x.s}`, x.s !== x.t && /：/.test(x.s) && `${x.d} 半句 ${x.s}`,
      ...[x.y, x.j].map((v) => (!v || v.length > 9) && `${x.d} 撕历小号 ${v}`), !fits(x.o ?? x.t, 14, 2) && `${x.d} 撕历大号 ${x.o ?? x.t}`, ...[x.yi.slice(0, 4), x.ji].map((v) => !fits(v.join('、'), 18, 2) && `${x.d} 撕历大号 ${v.join('、')}`)].filter(Boolean));
    expect(bad).toEqual([]);
    if (_n === '怀着') for (const x of w.days) { const p = /^胎神在(.+)$/.exec(x.t)?.[1].split('、') ?? []; if (p[0] && p[0] !== '屋外') expect(x.ji[0], x.d).toMatch(p.length < 2 ? /^动.+（胎神）$/ : new RegExp(`^动${p[0]}(、${p[1]})?(等处)?$`)); }
    if (at === '2027-02-04') expect(w.days.find((x) => x.d === '2027-03-09')?.n).toBe('龙抬头'); // 原来截成「龙头」
  }, 120_000);

  it('宋体收全了：少一个字，整句变黑体（改了话要重跑 scripts/build-ui-fonts.py）', () => {
    let has = '';
    try { has = execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-X', 'utf8', '-c', "from fontTools.ttLib import TTFont\nprint(''.join(map(chr,TTFont('ios/App/HuangliWidget/serif-600.ttf').getBestCmap())))"], { encoding: 'utf8' }); } catch { return; } // 没装 fonttools 的机器跳过，同 ui-fonts.test.ts
    expect([...new Set(said + toFan(said) + '星期一二三四五六日年月')].filter((c) => /[\u4e00-\u9fff]/.test(c) && !has.includes(c)).join('')).toBe('');
  });

  it('选了繁体的，小组件上一个简体字都不剩，自己起的名字照原样；手机是繁体的，小组件库里的名字、介绍、没资料那句也是繁体', async () => {
    const { setLang } = await import('../src/domain/fanti');
    setLang('fan', false);
    try {
      const w = await widget('2026-12-24', { ...TWO, kids: [{ name: '大宝', birth: '2018-01-02' }] } as Jia, LS);
      expect([w.days[0].w, w.days.find((x) => x.h)!.h.slice(-1), w.picks.find((p) => p.name.startsWith('大'))?.name]).toEqual(['週四', '點', '大宝的生日']);
      const all = [...w.days.flatMap((x) => [x.w, x.l, x.n, x.t, x.s, x.o, x.h, x.g, x.e, x.y, x.j, ...x.yi, ...x.ji]), ...Object.values(w.say)].filter(Boolean) as string[];
      expect(all.filter((s) => toFan(s) !== s)).toEqual([]);
    } finally { setLang('jian', false); }
    // Swift 里写死、会显示出来的话，繁体那份一句不少
    const swift = ['HuangliWidget', 'Almanac'].map((n) => readFileSync(`ios/App/HuangliWidget/${n}.swift`, 'utf8')).join('');
    const fixed = [...swift.matchAll(/(?:configurationDisplayName|\.description|NSLocalizedString)\("([^"]+)"/g)].map((m) => m[1]);
    const got = Object.fromEntries([...readFileSync('ios/App/HuangliWidget/zh-Hant.lproj/Localizable.strings', 'utf8').matchAll(/^"([^"]+)" = "([^"]+)";$/gm)].map((m) => [m[1], m[2]]));
    expect(Object.keys(got).sort()).toEqual([...new Set(fixed)].sort());
    for (const [a, b] of Object.entries(got)) expect(b, a).toBe(a === '周' ? '週' : toFan(a)); // 单独一个「周」字表里不转
  }, 120_000);

  it('自带宋体的字都写明按哪种语言排（Serif.say）：中文手机上才不会每个标点后面多空半格、截成「…」', () => {
    const swift = ['Almanac', 'Tear'].flatMap((n) => readFileSync(`ios/App/HuangliWidget/${n}.swift`, 'utf8').split('\n'));
    expect(swift.filter((l) => /\bText\(/.test(l) && /Serif\.font|tries\[/.test(l))).toEqual([]);
  });

  it('家里的日子最后半个月才倒数；定好的明天、今天就办，写该做什么，不把同一件事写两遍', async () => {
    expect((await widget('2026-12-24', ME)).picks).toEqual([{ d: '2027-05-16', name: '你的生日', f: '2027-05-02' }]);
    const w = await widget('2026-12-24', TWO, LS), day = (d: string) => w.days.find((x) => x.d === d)!;
    expect(w.picks.find((p) => p.name === '搬家')).toEqual({ d: '2027-03-06', name: '搬家' });
    expect([day('2026-12-25').o, day('2026-12-25').s, day('2026-12-26').o]).toEqual(['要留的家具搬开、盖好', '要留的家具搬开、盖好', '人看着点，安全要紧']);
    expect(w.days.filter((x) => x.o).map((x) => x.d)).toEqual(expect.arrayContaining(['2026-12-25', '2026-12-26']));
    for (const x of w.days) if (x.o) expect(w.picks.some((p) => x.t.includes(p.name)), x.t).toBe(true);
  }, 120_000);

  it('「撕历」：干支一行、节名另给；喜庆的节抬头换红，家里那天有忌日的不换', async () => {
    const w = await widget('2027-02-04', TWO), day = (d: string) => w.days.find((x) => x.d === d)!;
    expect([day('2027-02-04').g, day('2027-02-06').g]).toEqual(['丁未年 壬寅月 甲寅日', '丁未年 壬寅月 丙辰日']);
    expect(w.days.filter((x) => x.r).map((x) => [x.d, x.e, x.l])).toEqual([['2027-02-05', '除夕', '腊月廿九'], ['2027-02-06', '春节', '正月初一'], ['2027-02-20', '元宵', '正月十五']]);
    const sad = await widget('2027-02-04', TWO, { 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '爷爷', m: 1, d: 1 }] });
    expect(sad.days.filter((x) => x.r).map((x) => x.e)).toEqual(['除夕', '元宵']);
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

describe('6.10 每天那条通知的标题', () => {
  it('锁屏上一行写得完：不带数九，节名放不下农历就只说节；繁体也不超过 14 个字', () => {
    expect(dayTitle('周五', { l: '冬月十七' })).toBe('周五，农历冬月十七');
    expect(dayTitle('周三', { l: '腊月廿九', n: '除夕' })).toBe('周三，农历腊月廿九，除夕');
    expect(dayTitle('明天周三', { l: '腊月廿九', n: '除夕' })).toBe('明天周三，除夕');
    for (const day of ['周五', '明天周五']) for (const n of [undefined, '除夕', '中秋节', '国庆节', '小年（北方）']) expect(toFan(dayTitle(day, { l: '冬月十七', n })).length).toBeLessThanOrEqual(14);
  });
});
