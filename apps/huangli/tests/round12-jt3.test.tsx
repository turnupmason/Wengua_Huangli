/**
 * 第二次回归后（BRIEF3）jt3 组：regress7/s1 里 A-06、A-07、H-34、rA 新 1、rH 新 4 与新发现 3–7。
 * 同一天跨页对比：今日页与选日子详情页的撕页（总评、「按我家另算」）同一句。
 */
import { render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest, leafOf, oftenOf } from '../server/almanac';
import { EVENT_LIST, type EventId } from '../src/domain/almanacShared';
import { exampleOf, leafSummary, smallBad, xzOwners, yiNone, yiOrder } from '../src/domain/plain';
import { todayShareText } from '../src/domain/share';
import { setWho, shareFam, zhuFor, type Jia } from '../src/services/jia';
import { pickDefaults } from '../src/services/pickArgs';
import { fullSum } from './leafSum';
import { TodayView } from '../src/ui/TodayView';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { noKao } from '../src/ui/common';

let member = true;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));

const at = (d: string) => { const [y, m, dd] = d.split('-').map(Number); vi.setSystemTime(new Date(y, m - 1, dd, 10, 0)); };
const seed = (jia?: Jia) => (localStorage.clear(), jia && localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] })));
/** 今日页：等常看、总评，以及宜栏旁的等级（useYiTier）取到。 */
async function today(d: string, o: { jia?: Jia; free?: boolean; now?: string; hair?: boolean } = {}) {
  member = !o.free;
  seed(o.jia);
  if (o.hair) localStorage.setItem('huangli.last.v1', JSON.stringify({ e: 'titou' })); // 看过理发的，首句才天天说「理发改天」（N13g-4）
  at(o.now ?? d);
  const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member={!o.free} free={!!o.free} />);
  await waitFor(() => expect(r.container.querySelector('.today-hero button.is-often b')).not.toBeNull(), { timeout: 8000 });
  await waitFor(() => expect(r.container.querySelector('.leaf-sum:not(.is-wait)')).not.toBeNull(), { timeout: 8000 });
  if (o.jia && !o.free) await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 8000 });
  await new Promise((res) => setTimeout(res, 400));
  await waitFor(() => expect(r.container.querySelector('.leaf-sum.is-wait')).toBeNull(), { timeout: 10000 });
  return r;
}
async function pick(ev: EventId, d: string, o: { jia?: Jia; now?: string } = {}) {
  member = true;
  seed(o.jia);
  at(o.now ?? d);
  const route: PickRoute = { event: ev, month: d.slice(0, 7), date: d, bride: '', groom: '' };
  const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
  await waitFor(() => expect(r.container.querySelector('.leaf-sum:not(.is-wait)')).not.toBeNull(), { timeout: 10000 });
  if (o.jia) await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 10000 });
  await new Promise((res) => setTimeout(res, 600));
  await waitFor(() => expect(r.container.querySelector('.leaf-sum.is-wait')).toBeNull(), { timeout: 10000 });
  return r;
}
const T = (r: { container: HTMLElement }, sel?: string) => (sel ? [...r.container.querySelectorAll(sel)].map((e) => e.textContent ?? '').join(' | ') : r.container.textContent ?? '');
/** 总评那一句（选定事项判凶时，用「其他事项」区分通用例子）去掉前缀，只留到第一个句号。 */
const sumOf = (t: string) => /(?:通用说法(?:（[^）]*）)?：|别的事：)([^。]*。)/ /* 补做2（v9-T3）：「通用说法（不论办什么事，不影响「X」）：」 */.exec(t)?.[1] ?? /^(?:[^。：|]{1,4}：[^。]*。)?([^。|]*。)/.exec(t)?.[1] ?? ''; // 2026-12-17：总评不再挂「总的来说：」
/** 「按我家另算：……。」那一句（今日页前面另有「这天冲谁；」）。 */
const mineOf = (t: string) => /对\S+?来说，([^。]*。)/.exec(t)?.[1] ?? '';
const ID = (label: string) => (label === '请客吃饭' ? 'yanke' : EVENT_LIST.find((e) => e.label === label || e.label.startsWith(label))?.id) as EventId;

const WIFE: Jia = { name: '我们家', birth: '1990-03-02', nvBirth: '1993-08-09', lead: '妻子' };
const CLEAN: Jia = { name: '我们家', birth: '1986-04-10', nvBirth: '1988-07-20', pregnant: true, shan: '子', kids: [{ name: '小宝', birth: '2017-08-01' }] };
const BAMA: Jia = { name: '爸妈家', birth: '1962-08-08', nvBirth: '1964-10-10', nanName: '爸爸', nvName: '妈妈', lead: '丈夫', shan: '子', places: [{ name: '新房', shan: '卯', newHome: true }] };
const AKAI: Jia = { name: '我', single: true, nanName: '阿凯', sex: '男', birth: '1998-03-15' };
const XZ: Jia = { name: '我', single: true, nanName: '小周', sex: '男', birth: '2006-08-15' };
const XZ2: Jia = { name: '我自己', single: true, sex: '男', birth: '2006-08-15', kids: [{ name: '团团', birth: '2014-06-01' }], elders: [{ name: '奶奶', year: 1950 }] };

describe('A-06、新发现 3、4：「日常照常」「平常干活、买卖照常」只在理发、洗澡、看病、考试四件都不凶时说', () => {
  const DAYS = ['2026-12', '2027-01', '2027-02'].flatMap((m) => Array.from({ length: 28 }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`));
  it('三个月逐日：有一件凶的，宜栏空那句、总评都不说照常一类的话', () => {
    const off: string[] = [];
    for (const d of DAYS) {
      const f = leafOf(d);
      const s = leafSummary(f.huangHei, f.yi, f.ji, '这天', f.tiers).text;
      const n = yiNone(f.ji, f.tiers);
      if (smallBad(f.tiers).length && (/日常照常|日常小事照常|小事可以办|干活、(出门、)?买卖照常|干活、出门照常|小事、日常出门照常/.test(s + n))) off.push(`${d} ${s} ${n}`);
    }
    expect(off).toEqual([]);
  });
  it('12/13（月忌）、2/3（四绝）会员、免费：宜栏不说「日常照常」，总评不说「平常干活、买卖照常」', async () => {
    for (const free of [false, true]) for (const d of ['2026-12-13', '2027-02-03']) {
      const r = await today(d, { free, hair: true });
      expect(T(r, '.leaf-yiji .is-yi .none')).toBe('没有特别宜办的大事；做家务、收拾屋子这些照常'); // D-0042（L02-2）：空着的宜栏写照常能做的
      expect(T(r)).not.toMatch(/日常照常/);
      if (d === '2027-02-03') {
        expect(T(r, '.leaf-ji-note')).not.toMatch(/小事也都不宜/); // 2026-12-17：总评已说，宜忌说明不再说一遍
        expect(T(r, '.leaf-sum')).not.toMatch(/平常干活|买卖照常/);
        await waitFor(() => expect(fullSum(r)).not.toContain('正在翻书')); // 理发那句等齐了一起出（盲审五 w46m-L7）
        expect(fullSum(r)).toMatch(/叫四绝，说不宜出远门。近处走动、上班不管。.*理发(?:另|：)[^。]*(?:说不宜|说今天不宜)/ /* 第 14 组分成几小段，理发按几部书合看说 */);
        expect(fullSum(r)).not.toMatch(/今天逢四绝日|上班、平常出门照常/); // 刚答过的不再说一遍 // D-0042（L01-5）：点「为什么」说原因；第九轮 D3（k10-T1）：说出是哪条
      }
      r.unmount();
    }
  }, 60_000);
  it('今日分享 2/3：黑道日不说「宜平常干活、买卖」', () => {
    const t = todayShareText(leafOf('2027-02-03'));
    expect(t).not.toMatch(/平常干活|买卖照常/);
    expect(t).toMatch(/理发这类小事也不宜/);
  });
});

describe('A-07、新发现 5：总评举例只举按这套我家合看不凶的；今日与选日子同一句', () => {
  it('以妻子为主 2/5：今日总评、选日子「不论办什么事」举的每一项，按选日子默认按的人合看都是吉', async () => {
    const r = await today('2027-02-05', { jia: WIFE });
    // 第九轮 D8（k21-B1，F22 C）：2/5 冲到以谁为主的妻子，首句先说冲妻子，不再举宜的事；等级变了不冲时照下面逐项核
    if (/冲妻子，大事(另挑日子|年后再办)/.test(T(r, '.leaf-sum'))) return;
    const s = sumOf(fullSum(r));
    expect(s).toMatch(/宜/);
    const ex = (/宜(.+?)(等)?；/.exec(s)?.[1] ?? '').split('、');
    expect(ex.length).toBeGreaterThan(0);
    for (const l of ex) {
      const id = ID(l);
      const a = pickDefaults(id, WIFE, '2027-02-05');
      expect([l, oftenOf('2027-02-05', 1, [{ e: id, ...(a.zhu ? { zhu: a.zhu } : {}) }]).days[0].tiers[0].tier]).toEqual([l, expect.stringMatching(/吉/)]);
    }
    expect(s).not.toMatch(/出行远行|祭祀拜神|宴客开席/);
    r.unmount();
    const p = await pick('qiuyi', '2027-02-05', { jia: WIFE });
    expect(sumOf(T(p, '.leaf-sum, .leaf-gen'))).toBe(s);
    p.unmount();
  }, 60_000);
  it('换资料：不填、一个人（阿凯）12/12、有孩子 2/5、准备结婚 2/5，今日与选日子总评同一句，且不举同屏标凶的', async () => {
    const cases: [Jia | undefined, string, EventId][] = [[undefined, '2027-02-05', 'kaiye'] /* 第十一轮 r10-1：看病页不接通用说法，换一件事比 */, [AKAI, '2026-12-12', 'kaoshi'], [CLEAN, '2027-02-05', 'kaiye'], [{ name: '我们俩', engaged: true, birth: '1995-04-02', nvBirth: '1997-09-09' }, '2027-02-05', 'chuxing']];
    for (const [jia, d, ev] of cases) {
      const r = await today(d, { jia });
      const s = sumOf(fullSum(r)); // 第十一轮 r01-9：整句点「为什么」看
      for (const b of [...r.container.querySelectorAll('.leaf-yiji .is-yi li')]) {
        const t = b.querySelector('.leaf-yi-tier')?.textContent ?? '';
        if (/凶|平/.test(t)) expect(s).not.toContain(b.firstChild?.textContent ?? '@@');
      }
      r.unmount();
      const p = await pick(ev, d, { jia });
      // 该事项判凶时，不重复通用的「吉利的一天」。具体宜忌例子及就医提醒仍须逐字一致。
      const conflict = !!p.container.querySelector('.leaf-sum.is-ji') && s.startsWith('吉利的一天，');
      const picked = T(p, '.leaf-sum, .leaf-gen');
      if (conflict) {
        expect(picked).toContain('别的事：');
        expect(picked).not.toContain('吉利的一天');
      }
      // 回归 rg2 N2：考试页凶日第一句已说「照常去考」，通用那句去掉考试（noKao），其余逐字一致
      const s2 = ev === 'kaoshi' && picked.includes('照常去考') ? noKao(s) : s;
      // 第十一轮 D-0039（r32-10）：考试不宜的日子只说照常去和钟点，不接通用说法
      if (ev === 'kaoshi' && picked.includes('照常去考')) { expect(picked).toContain('还能挑日子的点这里'); p.unmount(); continue; }
      const bare = (t: string) => (p.container.querySelector('.leaf-sum.is-yi') ? t.replace(/，别的大事(另挑日子|看宜忌)/, '') : t); // 这件事当天能办的，选日子不接这半句（盲审 s18）
      expect([jia?.name, d, bare(sumOf(picked))]).toEqual([jia?.name, d, bare(conflict ? s2.slice('吉利的一天，'.length) : s2)]);
      p.unmount();
    }
  }, 120_000);
});

describe('rA 新 1：以妻子为主，冲的是妻子，不写成丈夫', () => {
  it('撕页「按我家另算」的称呼按撕页自己的 zhu 取', () => {
    expect(xzOwners(zhuFor(WIFE), false)['酉']).toBe('妻子');
    expect(xzOwners(zhuFor(WIFE), false)['午']).toBe('丈夫');
  });
  it('选日子求医 2/5：「主要因为这天和妻子的生肖（属鸡）相冲」，不再「丈夫的生肖（属鸡）」', async () => {
    const p = await pick('qiuyi', '2027-02-05', { jia: WIFE });
    expect(T(p)).not.toMatch(/丈夫的生肖（属鸡）|丈夫（属鸡）/);
    expect(T(p, '.leaf-mine')).toMatch(/妻子的生肖（属鸡）相冲/);
    p.unmount();
  }, 30_000);
});

describe('新发现 6：同一天同一套我家，今日页与选日子页「按我家另算」同一句', () => {
  it('以妻子为主 2/5（求医、搬家）、有孩子坐子山 2/5（开业）、爸妈家 12/12（理发）：同一句', async () => {
    const cases: [Jia, string, EventId[]][] = [[WIFE, '2027-02-05', ['qiuyi', 'banjia']], [CLEAN, '2027-02-05', ['kaiye', 'kaoshi']], [BAMA, '2026-12-12', ['titou']]];
    for (const [jia, d, evs] of cases) {
      const r = await today(d, { jia, now: d });
      const t = mineOf(T(r, '.leaf-mine'));
      expect(t).not.toBe('');
      r.unmount();
      for (const ev of evs) {
        const p = await pick(ev, d, { jia, now: d });
        // 选日子页上正在看的那件事不在这一行列（skip），其余一字不差
        const label = EVENT_LIST.find((e) => e.id === ev)!.label;
        const strip = (x: string) => x.replace(new RegExp(`${label}、?|、${label}`, 'g'), '').replace(/等 \d+ 项/, '等 N 项');
        expect([ev, strip(mineOf(T(p, '.leaf-mine')))]).toEqual([ev, strip(t)]);
        p.unmount();
      }
    }
  }, 180_000);
});

describe('H-34：举例只举常见的，全站一个次序', () => {
  it('exampleOf：一项常见的都没有才按次序举；工序术语排在居家常见事后面', () => {
    expect(exampleOf(['定磉立柱础', '泥壁粉刷', '修厨房', '起工架马', '彩画装饰'])).toEqual(['修厨房']);
    expect(yiOrder(['定磉立柱础', '泥壁粉刷', '修厨房', '安门'])).toEqual(['安门', '修厨房', '定磉立柱础', '泥壁粉刷']);
    expect(exampleOf(['定磉立柱础', '起工架马'])).toEqual(['定磉立柱础', '起工架马']);
  });
  it('爸妈家、阿凯、阿哲 12/12：列举不拿「定磉立柱础」「泥壁粉刷」打头', async () => {
    for (const [jia, now] of [[BAMA, '2026-12-12'], [AKAI, '2026-12-12'], [{ name: '我', nanName: '阿哲', single: true, sex: '男', birth: '1998-05-16' } as Jia, '2026-12-10']] as [Jia, string][]) {
      const r = await today('2026-12-12', { jia, now });
      const t = T(r, '.leaf-yiji .leaf-ji-note') + T(r, '.leaf-mine');
      expect(t).not.toMatch(/(里，|宜里，|适合|；)(定磉立柱础|泥壁粉刷|起工架马)/);
      r.unmount();
    }
  }, 60_000);
});

describe('rH 新 4：一个人的我家只用一种叫法', () => {
  it('setWho、shareFam：填了称呼写称呼，没填写「你」「我」，不用自己起的套名', () => {
    expect(setWho(XZ)).toBe('小周');
    expect(setWho(XZ2)).toBe('你');
    expect(setWho({ single: true })).toBe('你');
    expect(setWho({ name: '爸妈家' })).toBe('爸妈家'); // 第九轮 D5：套名不带引号进句子
    expect(shareFam(XZ2)).toBe('我');
    expect(shareFam(XZ)).toBe('小周');
  });
  it('小周 1/1 今日、选日子：不出现「按你另算」「按你的情况」；没填称呼的不出现「我自己」', async () => {
    const r = await today('2027-01-01', { jia: XZ });
    expect(T(r)).not.toMatch(/按你另算|按你的情况|对你不太合适/);
    expect(T(r, '.leaf-mine')).toMatch(/冲小周；对小周来说/);
    r.unmount();
    const p = await pick('anchuang', '2027-01-01', { jia: XZ });
    expect(T(p)).not.toMatch(/按你另算|按你的情况/);
    p.unmount();
    const r2 = await today('2027-01-01', { jia: XZ2 });
    expect(T(r2)).not.toMatch(/「我自己」/);
    expect(T(r2, '.leaf-mine')).toMatch(/冲你；对你来说/);
    r2.unmount();
  }, 60_000);
});

describe('新发现 7：诸事不宜日忌栏「这天诸事不宜：」', () => {
  it('12/28 今日、选日子理发：不说「逢诸事不宜」', async () => {
    const r = await today('2026-12-28');
    expect(T(r, '.leaf-yiji .leaf-xiang')).toMatch(/(这|今)天诸事不宜/); // 第三十三批第 1 组：宜忌两栏下面的小字合成一段
    expect(T(r)).not.toMatch(/逢诸事不宜/);
    r.unmount();
    const p = await pick('titou', '2026-12-28');
    expect(T(p)).not.toMatch(/逢诸事不宜/);
    expect(T(p, '.leaf-yiji .leaf-xiang')).toMatch(/(这|今)天诸事不宜/);
    p.unmount();
  }, 30_000);
});
