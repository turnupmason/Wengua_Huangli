/**
 * fix15 fin 组（第七轮收尾 N1–N15）：每条照原复现的资料写，另换一两套「我家」；同一天跨页（选日子、分享、今日）同一说法。
 * 不改等级、不改规则集。界面显示的几条（N5 N6 N7 N9 N12）另在真浏览器量（scratchpad/fix15/fin-evidence），这里守住 CSS 不被改回。
 */
import { fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { eventMonth, handleAlmanacRequest } from '../server/almanac';
import { tierOf, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';
import { taishenMonthWarn } from '../src/domain/taishen';
import { isSelfSet, type Jia, type JiaStore } from '../src/services/jia';
import { setWhereCn } from '../src/services/api';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { TodayView } from '../src/ui/TodayView';
import { chongSay, partnerSay } from '../src/ui/common';
import { toolsSrc } from './toolsSrc';

const src = (f: string) => readFileSync(resolve(f), 'utf8');
let member = true;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 11, 9, 20));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));

const seed = (sets: Jia[], cur = 0) => (localStorage.clear(), setWhereCn(true), sets.length && localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur, sets })));
async function pick(ev: EventId, month: string, o: { sets?: Jia[]; cur?: number; date?: string; free?: boolean } = {}) {
  member = !o.free;
  seed(o.sets ?? [], o.cur);
  const route: PickRoute = { event: ev, month, date: o.date ?? null, bride: '', groom: '' };
  const r = render(<PickView entitlement={o.free ? 'free' : 'member'} onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
  if (o.date) await waitFor(() => expect(r.container.querySelector('.alm-verdict-head')).not.toBeNull(), { timeout: 15000 });
  else if (o.free) await waitFor(() => expect(r.container.querySelector('.alm-teaser')?.textContent ?? '').toMatch(/最好的一天|好日子/), { timeout: 15000 });
  else await waitFor(() => expect([...r.container.querySelectorAll('.pick-sum-title, .alm-calnote')].map((x) => x.textContent).join()).toMatch(/好日子|的日子|能.+的有/), { timeout: 15000 });
  await new Promise((res) => setTimeout(res, 500));
  return r;
}
const T = (r: { container: HTMLElement }, sel?: string) => (sel ? [...r.container.querySelectorAll(sel)].map((e) => e.textContent ?? '').join(' | ') : r.container.textContent ?? '');
async function shareOf(r: { container: HTMLElement }) {
  let got = '';
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => void (got = t) }, configurable: true });
  fireEvent.click([...r.container.querySelectorAll('button')].find((x) => x.textContent === '复制文字')!);
  await waitFor(() => expect(got).not.toBe(''), { timeout: 8000 });
  return got;
}

// 第七轮试用的「我家」（虚构）
const X7: Jia[] = [
  { name: '我们家', engaged: true, nanName: '阿杰', nvName: 'Vivian', birth: '1994-08-12', nvBirth: '1996-03-15', lead: '妻子', noHouse: true },
  { name: '爸妈', nanName: '爸爸', nvName: '妈妈', birth: '1966-11-02', nvBirth: '1968-04-20', shan: '午', lead: '丈夫' },
  { name: '我', single: true, sex: '女', birth: '1996-03-15', nanName: 'Vivian' },
] as Jia[];
const Y4: Jia[] = [{ name: '我', single: true, sex: '男', birth: '2004-05-16' }, { name: '客户1', single: true, sex: '男', birth: '1990-01-01' }] as Jia[];
const X4: Jia = { sex: '男', birth: '2001-08-15', nanName: '小马', noHouse: true, places: [{ name: '小吃门面', shan: '子', shop: true, partner: { name: '老刘', year: 1998 } }], single: true, name: '我' } as Jia;
const Y2: Jia = { name: '我', single: true, sex: '男', birth: '2000-05-14', shan: '乾', kids: [{ name: '外甥', birth: '2026-11-20' }], places: [{ name: '奶茶店', shan: '子', shop: true, partner: { name: '阿伟', year: 1999 } }] } as Jia;
const Y3: Jia = { name: '我们家', birth: '1995-03-12', nvBirth: '1997-06-20', shan: '乾', lead: '妻子', places: [{ name: '设计工作室', shan: '子', shop: true, partner: { name: '阿伟', year: 1992 } }], kids: [{ name: '小糯米', birth: '2027-10-01' }], pregnant: true, elders: [{ name: '妈妈', year: 1968 }] } as Jia;

describe('N1（x7 y4）：替别人那一套看时的提示，切换钮在上面；本人那一套不提示', () => {
  it('isSelfSet：第一套、叫「我」的一个人、生日和第一套本人一样的一个人算自己；客户那套不算', () => {
    const s = (sets: Jia[]): JiaStore => ({ cur: 0, sets });
    expect([0, 1, 2].map((i) => isSelfSet(s(X7), i))).toEqual([true, false, true]);
    expect([0, 1].map((i) => isSelfSet(s(Y4), i))).toEqual([true, false]);
    expect(isSelfSet(s([X7[0], { name: '我自己', single: true, birth: '1996-03-15' } as Jia]), 1)).toBe(true);
  });
  it('x7 爸妈那套：说「在上面「按哪一套资料看」里选「我们家」」；x7「我」那套、y4 本人：不说；y4 客户1：说', async () => {
    const say = (r: { container: HTMLElement }) => [...r.container.querySelectorAll('p.alm-src')].map((e) => e.textContent ?? '').find((x) => x.includes('这一套算')) ?? '';
    let r = await pick('titou', '2026-12', { sets: X7, cur: 1 });
    expect(say(r)).toBe('现在按「爸妈」这一套算；要换别的一套，在上面「按哪一套资料看」里切换。'); // 第八轮 D15-3（m5、w8）：第一套不一定是自己
    expect(T(r)).not.toContain('在下面「我家」里切回');
    r.unmount();
    r = await pick('titou', '2026-12', { sets: X7, cur: 2 });
    expect(say(r)).toBe('');
    r.unmount();
    r = await pick('titou', '2026-12', { sets: Y4, cur: 1 });
    expect(say(r)).toContain('在上面「按哪一套资料看」里切换'); // 第八轮 D15-3
    r.unmount();
    r = await pick('titou', '2026-12', { sets: Y4, cur: 0 });
    expect(say(r)).toBe('');
    r.unmount();
  }, 90_000);
});

// 设计复审 g2-A2（2026-12-20）：本月最好的一天由页头「本月最好…」一句说，日历上方那句只说天数，不再说第二遍
describe('N2（x4 k9）：会员选日子顶上一句也写出本月最好的一天，和免费预告同一天', () => {
  // 1.34.0（D-0031）：12-18 另有说忌的旧书讲究叠到降一等，上吉→次吉；1.40.0（D-0035 F03 B）开业不动土，不再叠加降等，回到上吉；1.43.0：12-17 也成了次吉，本月两天好日子，最好的仍是 12-18
  it('x4 开业 2026-12：会员「本月首选12月18日（周五），上吉」，免费预告同一天同一等级', async () => {
    let r = await pick('kaiye', '2026-12', { sets: [X4] });
    expect(T(r, '.pick-sum-title')).toMatch(/有 2 天好日子/); // 第三十三批：结论挪到上面那张卡
    expect(T(r, '.alm-calnote')).not.toContain('最好的一天是');
    expect(T(r, '.pick-sum-row')).toMatch(/^12月18日（周五） 上吉/); // 1.29.0：另一天逢《剋择讲义》开市周堂值凶等，降成平
    r.unmount();
    r = await pick('kaiye', '2026-12', { sets: [X4], free: true });
    expect(T(r, '.alm-teaser')).toMatch(/12月18日（周五） 上吉/); // 第十一轮结论卡：整行一天，等级跟在日子后面
    r.unmount();
  }, 90_000);
  it('换资料：不填我家的出行、y2 剃胎头（按远近排）——出行照写最好那天；剃胎头不说「最好的一天」', async () => {
    let r = await pick('chuxing', '2026-12');
    expect(T(r, '.pick-sum-row')).toMatch(/\d+月\d+日（周.） (上吉|次吉)/);
    r.unmount();
    r = await pick('titai', '2026-12', { sets: [Y2] });
    expect(T(r, '.alm-calnote')).not.toContain('最好的一天是');
    // 第三十三批：卡上一天一行。「最好」只给等级排第一的那天，离满月最近的那天只叫「最近的好日子」（fix14 K20）
    const rows = [...r.container.querySelectorAll('.pick-sum-row')].map((e) => e.textContent ?? '');
    expect(rows.filter((x) => x.includes('最好的一天'))).toEqual([expect.stringMatching(/^12月27日（周日） 上吉/)]);
    expect(rows.join()).not.toMatch(/12月21日|四离/); // 离满月最近的 12/21 逢四离：荐了点进去又劝人避开，改成不荐（iPhone 第二版看图 F中8）
    r.unmount();
  }, 90_000);
});

describe('N3（y2）：剃胎头分享按孩子说，不写成「和我的配合」', () => {
  it('y2 12/27：分享「要留意」写「和孩子的配合」，详情同一个人（外甥属马）', async () => {
    const r = await pick('titai', '2026-12', { sets: [Y2], date: '2026-12-27' });
    expect(T(r)).toContain('这个月和外甥（属马）的生肖相冲');
    const s = await shareOf(r);
    expect(s).toContain('为孩子（属马）办');
    expect(s).not.toContain('和我的配合');
    expect(s).not.toMatch(/这个月冲孩子|旧俗讲究/); // D-0029：「这个月冲孩子的生肖（属马），只提醒」分享不带；第八轮 S6：它在详情配合栏，不算进「另有 N 条旧俗讲究」（原断言「另有 1 条旧俗讲究」）
    r.unmount();
  }, 60_000);
  it('换资料：夫妻家的孩子（y3 改成已出生的孩子）——分享同样写「和孩子」', async () => {
    const j = { ...Y3, kids: [{ name: '小糯米', birth: '2026-11-20' }] } as Jia;
    const r = await pick('titai', '2026-12', { sets: [j], date: '2026-12-27' });
    expect(await shareOf(r)).not.toMatch(/和(我|家里人)的配合/);
    r.unmount();
  }, 60_000);
});

describe('N4（y2）、N11（y1）：师傅核对单不自相矛盾（源码守住，页面在 e2e 证据里走过）', () => {
  const pv = src('src/ui/ProView.tsx');
  it('值日宿：这件事歌诀忌它的，核对单同候选卡写「这是一般的说法，对X不算」，不打 ✓', () => {
    expect(pv).toMatch(/zh\.lines[^\n]*suClash\(l, j\) \? \['·', `\$\{l\}（这是一般的说法，对\$\{it\.label\}不算）`\]/);
  });
  it('相合不升等：核对单同候选卡带「（这天另有不利，相合不升等）」', () => {
    // fix16 C2-10：核对单与候选卡同一个函数（xzGoodTail）说升没升
    expect(pv).toMatch(/xz\.good\.map\(\(x, k, all\)[^\n]*xzGoodTail\(j\)/);
    expect(pv).toContain('xzGood.join(\'；\'), homeTail(xzGoodTail(d), home)'); // 第九轮回归 m3-T4
    // 第八轮 T4.1（w10-T4、u3-T3）：说成「（但抵不过这天的不利）」，不讲「相合不升等」
    expect(readFileSync(resolve(__dirname, '../src/domain/pro.ts'), 'utf8')).toContain('（但抵不过这天的不利）');
  });
  it('只因行嫁月降等的：核对单合成一句「已降一等」，不打 ✕；表单不再说生年「只提醒、不改吉凶」', () => {
    expect(pv).toMatch(/yxjMonthOnly\(j\) \? \[\['·', yxjMonthLine\(/);
    expect(pv).not.toContain('只提醒、不改吉凶');
    expect(pv).toContain('好坏可能和只填生肖时不同');
  });
  it('y1：生年确实改等级——只选女方属马 3/5 是平；带入阿玲 2002（壬午）后六合升次吉（说明照实写的依据）', () => {
    const d = (c: object) => (eventMonth('2027-03', 'jiaqu', c as never).days as AlmanacJudgedData[]).find((x) => x.date === '2027-03-05')!;
    // 1.34.0（D-0031）曾叠到各低一等；1.40.0（D-0035 F01 ③）婚嫁不再叠加，回到平、次吉；生年照样升一等
    expect(tierOf(d({ bride: '午' }))).toBe('平');
    expect(tierOf(d({ bride: '午', brideGz: '壬午' }))).toBe('次吉');
  });
});

describe('N14（y3）：今日「按我家另算」不把开业、出行算到朝向头上', () => {
  async function today(d: string, sets: Jia[]) {
    member = true;
    seed(sets);
    const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member free={false} />);
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 15000 });
    await new Promise((res) => setTimeout(res, 500));
    return r;
  }
  it('以妻子为主、只填妻子、以丈夫为主：朝向那句只管动工的事，开业、出行另说按出生年算', async () => {
    const noHus = { ...Y3, birth: undefined, lead: undefined } as Jia;
    for (const j of [Y3, noHus, { ...Y3, lead: '丈夫' } as Jia]) {
      const r = await today('2027-04-05', [j]);
      const t = T(r, '.leaf-mine');
      const why = /主要因为[^。]*朝向[^。]*。/.exec(t)?.[0] ?? '';
      if (/不太适合[^。]*(开业开张|出行远行)/.test(t)) {
        expect(t, j.lead ?? '只填妻子').toMatch(/(开业开张|出行远行)[^。]*不看朝向，是按家里人的出生年另算的/);
        expect(/^其中[^。]*主要因为/.test(/其中[^。]*。/.exec(t)?.[0] ?? '') || !why, '朝向那句前面点名是哪几件').toBe(true);
        expect(/其中([^。]*)主要因为/.exec(t)?.[1] ?? '').not.toMatch(/开业开张|出行远行/);
      }
      expect(t).not.toMatch(/搬进去[^。）]*都降一等/);
      r.unmount();
    }
  }, 90_000);
});

describe('N15（y2）：合伙人正冲和家里人同一句式，选日子、分享一致', () => {
  it('partnerSay 与 chongSay 同一句式：「正冲X（己卯年生，属兔）：古书说最要避开」', () => {
    const p = partnerSay([{ name: '阿伟', zheng: true, gz: '己卯' }], '兔', '这天');
    expect(p).toBe('这天正冲合伙人阿伟（己卯年生，属兔）：要一起出面的，可以另挑日子。'); /* 第八轮 T3.3（组 E）＋R5-2：不说「不影响日子的等级」 */ /* 第八轮 R5-2（n3、w2）：合伙人一句不再「最要避开」又「只作提醒」，说要一起出面的另挑 */
    expect(chongSay([{ name: '妈妈', zheng: true, gz: '己卯' }], '兔', '这天')).toMatch(/^这天正冲妈妈（己卯年生，属兔）：古书说最要避开/);
    expect(partnerSay([{ name: '阿伟', zheng: false, gz: '辛卯' }], '兔', '这天')).toBe('这天冲合伙人阿伟（属兔）：只是合伙，能办，当天留意；两位都要到场、由对方主事的，换一天。'); /* 第八轮 T3.3（组 E）＋R5-2：不说「不影响日子的等级」 */ /* 第八轮 R5-2（n3、w2）：合伙人一句不再「最要避开」又「只作提醒」，说要一起出面的另挑 */
  });
  it('y2 开业 12/25（癸酉日正冲 1999 己卯）：详情、分享都说正冲合伙人阿伟、古书说最要避开', async () => {
    const r = await pick('kaiye', '2026-12', { sets: [Y2], date: '2026-12-25' });
    expect(T(r)).toContain('这天正冲合伙人阿伟（己卯年生，属兔）：要一起出面的，可以另挑日子'); /* 第八轮 R5-2（n3、w2）：合伙人一句不再「最要避开」又「只作提醒」，说要一起出面的另挑 */
    expect(T(r)).not.toContain('是正冲，古书说最要避开');
    const s = await shareOf(r);
    expect(s).toMatch(/正冲合伙人阿伟（属兔），要一起出面的可以另挑日子/); // 第九轮 S3（x1-T4）：分享不写「天克地冲」 /* 第八轮 R5-2（n3、w2）：合伙人一句不再「最要避开」又「只作提醒」，说要一起出面的另挑 */
    r.unmount();
  }, 60_000);
  it('换资料：x4 合伙人老刘 1998 戊寅，开业 12/18（不正冲时）只说冲，不说正冲', async () => {
    const r = await pick('kaiye', '2026-12', { sets: [X4], date: '2026-12-18' });
    const t = T(r);
    if (/合伙人老刘/.test(t)) expect(t).not.toMatch(/正冲合伙人老刘/);
    r.unmount();
  }, 60_000);
});

describe('显示（N5 N6 N7 N9 N12）：坏掉的样式不被改回', () => {
  const css = src('src/redesign.css') + src('src/almanac.css');
  it('N2：日历上方那句里的「最好的一天」按行内链接排，不成胶囊钮掉行', () => expect(css).toContain('.app .alm-calnote .alm-calnote-best { display: inline;'));
  it('N5：候选列表里的「只看周末」钮不套列表行网格', () => expect(css).toContain('.app .alm-list .alm-year-wk button { display: inline-flex;'));
  it('N6：交节前「不用」的格子没有吉凶底色；交节角标在格子里', () => {
    expect(css).toContain('.app .zl-clock li.is-off[data-lv] { background: transparent;');
    expect(css).toContain('.app .zl-clock li .zl-now.is-pre { position: static;');
  });
  it('N7：只有做七表第二列不折行', () => {
    expect(css).not.toMatch(/\.app \.dj-table td:nth-child\(2\) \{ white-space: nowrap; \}/);
    expect(toolsSrc()).toContain('dj-table is-short1 dj-zuoqi');
  });
  it('N9：宜忌两栏各占一半，小黄签在本栏内折行', () => expect(css).toMatch(/\.app \.leaf-yiji:has\(> div \+ div\) \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}\r?\n {2}\.app \.leaf-yiji li \{ min-width: 0; overflow-wrap: anywhere; \}\r?\n {2}\.app \.leaf-yiji \.leaf-yi-mark \{ white-space: normal; \}/));
  it('N12：桌面选了事以后搜索框照留（只在 999 以下收起）', () => expect(css).toContain('@media (max-width: 999px) { .alm-pick.is-folded .alm-search'));
});

describe('N13（y3）：安灶胎神汇总写灶；排后与否转主会话（这里只守住说法）', () => {
  it('农历四月（胎神在炉灶的月份）安灶写「炉子、灶台」，不写床', () => {
    const w = taishenMonthWarn('四月初十', 'anzao');
    if (w) expect(w).toMatch(/灶/), expect(w).not.toMatch(/床/);
    expect(src('src/ui/ProView.tsx')).toMatch(/it\.id === 'anzao' \? '安灶可以提前或延后到别的月份'/);
  });
});
