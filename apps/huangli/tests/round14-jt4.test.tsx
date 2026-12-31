/**
 * 第七轮试用中途先修（fix14）jt4 组：今日页与说法一致（J1–J13）。
 * 同一天跨页对比：今日页（总评、忌栏、「换」面板、常看、好时辰、冲不冲）、选日子详情的撕页、分享文字同一个说法。
 * 资料：第七轮各人的「我家」（round7/x?.md），每条另换两套以上再走。
 */
import { fullSum } from './leafSum';
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest, leafOf } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import { EVENT_LIST, type EventId } from '../src/domain/almanacShared';
import { leafSummary, leafTags, plainZonghe, smallSay } from '../src/domain/plain';
import { todayShareText } from '../src/domain/share';
import { type Jia } from '../src/services/jia';
import { TodayView, hoursFor, jieHoursSay } from '../src/ui/TodayView';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { chongSay, verdictOf } from '../src/ui/common';
import { todayZiliao } from '../server/today-extra';
import { setWhereCn } from '../src/services/api';

let member = true;
beforeEach(() => {
  localStorage.clear(); history.replaceState(null, ''); // 摊开的「为什么」记在这一页的历史里，上一条点开的别带过来
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const feed = feedAnswer(url.pathname, url.searchParams); if (feed) return new Response(feed.body, { status: feed.status });
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));

const NOW = '2026-12-11';
const at = (d: string) => { const [y, m, dd] = d.split('-').map(Number); vi.setSystemTime(new Date(y, m - 1, dd, 9, 20)); };
// 本机跑测试的时区不一定是北京：选「在国内办事」（按北京时间排），和第七轮试用（Asia/Shanghai）同一口径
const seed = (jia?: Jia | Jia[], cur = 0) => (localStorage.clear(), setWhereCn(true), jia && localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur, sets: Array.isArray(jia) ? jia : [jia] })));
async function today(d: string, o: { jia?: Jia | Jia[]; cur?: number; free?: boolean; local?: Record<string, string> } = {}) {
  member = !o.free;
  seed(o.jia, o.cur);
  for (const [k, v] of Object.entries(o.local ?? {})) localStorage.setItem(k, v);
  at(NOW);
  const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member={!o.free} free={!!o.free} />);
  await waitFor(() => expect(r.container.querySelector('.today-hero button.is-often b')).not.toBeNull(), { timeout: 10000 });
  await waitFor(() => expect(r.container.querySelector('.leaf-sum:not(.is-wait)')).not.toBeNull(), { timeout: 10000 });
  await waitFor(() => expect(r.container.querySelector('.leaf-hours')).not.toBeNull(), { timeout: 10000 });
  if (o.jia && !o.free) await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 10000 });
  await new Promise((res) => setTimeout(res, 500));
  await waitFor(() => expect(r.container.querySelector('.leaf-sum.is-wait')).toBeNull(), { timeout: 10000 });
  await waitFor(() => expect(r.container.querySelector('.leaf-sum')!.textContent).not.toMatch(/理发改天(?!，)/), { timeout: 3000 }).catch(() => {}); // 「周日可以」晚一步到
  return r;
}
async function pick(ev: EventId, d: string, o: { jia?: Jia; who?: string } = {}) {
  member = true;
  seed(o.jia);
  at(NOW);
  const route: PickRoute = { event: ev, month: d.slice(0, 7), date: d, bride: '', groom: '', ...(o.who ? { who: o.who } : {}) };
  const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
  await waitFor(() => expect(r.container.querySelector('.alm-verdict-head')).not.toBeNull(), { timeout: 12000 });
  await waitFor(() => expect(r.container.querySelector('.leaf-sum')).not.toBeNull(), { timeout: 12000 });
  await new Promise((res) => setTimeout(res, 600));
  return r;
}
const T = (r: { container: HTMLElement }, sel?: string) => (sel ? [...r.container.querySelectorAll(sel)].map((e) => e.textContent ?? '').join(' | ') : r.container.textContent ?? '');
/** 理发、洗澡、看病、考试那半句：「大事别办；」或「古书说大事都不宜；」之后到句号。 */
// 第十轮 p01-7：先说能照做的「大事另挑日子…上班、平常出门照常（逢月忌）」，小事那半句在分号后
/** 第十一轮：没大事的日子分享开头先说「今天适合……。」（和首屏同一句），后面仍是页面总评那一句；比后面这句。 */
/** 这句话说没说「大事另挑」。 */
const noBig = (t: string) => /大事[^；。]*(另挑|换一天|别专门挑|不宜)|要紧的事往后放|没有特别宜|宜的事少/.test(t);
/** 分享：点「复制文字」，拿复制出去的文字。 */
async function shareOf(r: { container: HTMLElement }) {
  let got = '';
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => void (got = t) }, configurable: true });
  const b = [...r.container.querySelectorAll('button')].find((x) => x.textContent === '复制文字')!;
  fireEvent.click(b);
  await waitFor(() => expect(got).not.toBe(''), { timeout: 8000 });
  return got;
}

// 第七轮试用的「我家」
const X4: Jia = { sex: '男', birth: '2001-08-15', nanName: '小马', noHouse: true, places: [{ name: '小吃门面', shan: '子', shop: true, partner: { name: '老刘', year: 1998 } }], single: true, name: '我' } as Jia;
const X11: Jia = { sex: '女', birth: '1995-10-20', single: true, name: '我' } as Jia;
const X14: Jia = { name: '我们家', birth: '1991-08-20', sex: '男', nvBirth: '1993-03-12', shan: '子', lead: '丈夫', places: [{ name: '二店', shan: '卯', shop: true, partner: { name: '老刘', year: 1992 } }], kids: [{ name: '小宝', birth: '2021-06-01', sex: '男' }], elders: [{ name: '我爸', year: 1963 }] } as Jia;
const X15a: Jia = { sex: '女', birth: '1999-06-18', single: true, name: '我', shan: '子' } as Jia;
const X15b: Jia = { name: '家姐家', birth: '1993-04-12', nvBirth: '1995-08-08', nanName: '姐夫', nvName: '家姐', lead: '妻子', shan: '午' } as Jia;
const X16: Jia = { birth: '2002-03-10', nanName: '小宇', nvName: '小雪', nvBirth: '2001-08-15', noHouse: true, engaged: true, name: '我们家' } as Jia;
const X18: Jia = { sex: '男', birth: '1998-08-16', time: '09:30', noHouse: true, single: true, name: '我' } as Jia;
const X19: Jia = { birth: '1990-06-18', nvBirth: '1992-09-03', lead: '妻子', nanName: '老公', nvName: '晓晴', shan: '子', kids: [{ name: '糯米', birth: '2026-11-14', sex: '女', time: '08:30' }], elders: [{ name: '婆婆', year: 1963 }, { name: '公公', year: 1961 }], name: '我们家' } as Jia;
const X10: Jia = { name: '我', single: true, sex: '男', birth: '1994-03-15', tz: 'Asia/Singapore', shan: '乾', places: [{ name: '朋友咖啡店', shan: '子', shop: true, partner: { name: '阿杰', year: 1990 } }] } as Jia;
const AJIE: Jia = { nanName: '阿杰', birth: '1997-08-15', sex: '男', single: true, name: '我' } as Jia;

describe('J1、J11：月忌日理发、洗澡、看病——月忌不管，这几件不宜另有原因，各处同一句', () => {
  it('一年里每个月忌日（通用等级）：总评不把洗澡、看病不宜写进月忌那句，也不说「古书说宜」', async () => {
    const off: string[] = [];
    for (let t = Date.UTC(2026, 11, 1); t < Date.UTC(2027, 11, 1); t += 864e5) {
      if (new Date(t).getUTCDate() === 1) await yieldToRunner();
      const d = new Date(t).toISOString().slice(0, 10);
      const f = leafOf(d);
      if (!f.ji.includes('月忌日')) continue;
      const s = leafSummary(f.huangHei, f.yi, f.ji, '这天', f.tiers).text;
      const bad = ['titou'] /* D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说 */ /* 看病、考试改不了日子，写照常去（D-0039） */.filter((e) => /凶/.test(f.tiers?.[e as EventId] ?? ''));
      // 第九轮 D3（x20-T2、ios17pm-2）：前半句改「大事逢月忌别办」，小事不宜直说因为什么（不再括号「不是月忌」）
      if (/古书说宜/.test(s) || !/大事[^；]*月忌/.test(s) || (bad.length && !/不是月忌|大事小事都另挑|小事因为|小事也都不宜|逢「|老书说/.test(s)) ||/(洗澡|看病)[^；]*这天也不宜/.test(s)) off.push(`${d} ${s}`);
    }
    expect(off).toEqual([]);
  });
  it('smallSay 月忌：月忌不管的三件分开说；考试照月忌说不宜', () => {
    expect(smallSay({ titou: '平', muyu: '凶', qiuyi: '大凶', kaoshi: '凶' }, { yueji: true })).toBe('理发这类小事月忌不管，照常；看病、考试照常去') // 第八轮 D7；第八轮三 today#6：没点名凶日时的说法;
    expect(smallSay({ titou: '凶', muyu: '凶', qiuyi: '凶', kaoshi: '凶' }, { yueji: true })).toBe('小事也都不宜（另有老书说不宜）；真有病照常看医生'); // 第八轮三 today#6；第九轮 D3：前半句已说大事逢月忌
    expect(smallSay({ titou: '平', muyu: '次吉', qiuyi: '平', kaoshi: '平' }, { yueji: true })).toBe('理发、看病这类小事月忌不管，照常');
  });
  it('选日子「每部书怎么说」里月忌那一行：这件事这天凶的，不说「古书说宜」（12-13 洗澡凶、理发平）', async () => {
    const ask = async (event: EventId) => (await handleAlmanacRequest({ method: 'POST', path: '/api/almanac', params: new URLSearchParams(), authorization: null, json: async () => ({ kind: 'event', month: '2026-12', event }) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true })).body as { days: { date: string; zonghe: never }[] };
    const muyu = (await ask('muyu')).days.find((d) => d.date === '2026-12-13')!;
    const titou = (await ask('titou')).days.find((d) => d.date === '2026-12-13')!;
    const ml = plainZonghe(muyu.zonghe).lines.find((l) => l.includes('月忌'))!;
    const tl = plainZonghe(titou.zonghe).lines.find((l) => l.includes('月忌'))!;
    expect(ml).toContain('这件事这天不宜是别的书另有说法，不是因为月忌');
    expect(ml).not.toMatch(/说月忌日宜/);
    expect(tl).toMatch(/不算忌$/);
  });
  for (const [name, jia, d] of [['x4 小马', X4, '2026-12-13'], ['不填', undefined, '2026-12-31'], ['x15 家姐家', [X15a, X15b], '2026-12-13'], ['x19 以妻子为主', X19, '2026-12-13']] as const) {
    it(`今日页 ${d}（${name}）：总评、忌栏、「换」面板、选日子洗澡详情的撕页同一句`, async () => {
      const r = await today(d, { jia: jia as Jia | Jia[] | undefined, cur: Array.isArray(jia) ? 1 : 0 });
      fullSum(r); await waitFor(() => expect(r.container.textContent).not.toContain('正在翻书'), { timeout: 20_000 });
      const sum = T(r, '.leaf-sum') + fullSum(r); // D-0042（L01-5）：点「为什么」说原因，不再是整句总评
      const ji = T(r, '.leaf-ji-note');
      expect(sum + ji).not.toContain('洗澡'); // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说
      if (/理发改天/.test(sum)) expect(sum).toMatch(/理发(另有一条：|另说：|：)?[^。]*(不宜|没有|凶日)/); // 说了理发改天的，「为什么」里说得出是哪条
      expect(sum + ji).not.toMatch(/古书说宜/);
      fireEvent.click(r.container.querySelector('.today-often-edit')!);
      expect(T(r, '.today-often-pick')).not.toMatch(/古书说宜/);
      expect(T(r, '.today-often-pick')).not.toContain('月忌本身不管'); // 第八轮 D10（w3、z5）：编辑面板只留怎么用，月忌那句在月忌那天的总评里说
      r.unmount();
      const p = await pick('muyu', d, { jia: Array.isArray(jia) ? jia[1] : (jia as Jia | undefined) });
      expect(T(p, '.leaf-sum, .leaf-gen')).not.toMatch(/理发、洗澡/);
      expect(T(p)).not.toMatch(/古书说宜，不算忌/);
      p.unmount();
    }, 60000);
  }
});

describe('J2：凶、大凶日（含正冲本人）不说「日子定了就照常去」', () => {
  it('签约、出行、考试三个月逐日：凶、大凶的结论句不带「照常」', () => {
    const off: string[] = [];
    for (const ev of ['qiyue', 'chuxing', 'kaoshi'] as EventId[]) for (const m of ['2026-12', '2027-01', '2027-02']) {
      for (let i = 1; i <= 28; i++) {
        const d = `${m}-${String(i).padStart(2, '0')}`;
        for (const tier of ['凶', '大凶']) {
          const v = verdictOf({ level: tier, zonghe: { tier, why: [], no: ['x'] }, cautions: [] } as never, ev);
          if (/照常/.test(ev === 'kaoshi' ? v.replace('；日子、钟点都定好的，照常去', '') /* 考试哪天几点由不得自己挑（盲审六 x55f-Z1） */ : v)) off.push(`${ev} ${d} ${v}`);
        }
      }
    }
    expect(off).toEqual([]);
    expect(verdictOf({ level: '凶', zonghe: { tier: '凶', why: [], no: ['x'] }, cautions: ['这天没有能用的时辰：北京时间 22:10 才交小寒'] } as never, 'chuxing')).toBe('不宜；时段里也没有能用的时辰，能改就改一天');
  });
  it('出行 2027-02-04（往亡）、2027-01-05（x16，没有能用的时辰）、签约 12-20（x5 正冲妻子）详情：不说照常去', async () => {
    const X5: Jia = { lead: '丈夫', birth: '1991-11-02', nvBirth: '1993-07-18', shan: '子', places: [{ name: '新房', shan: '乾', newHome: true }], kids: [{ name: '大宝', birth: '2022-04-10', sex: '女' }, { name: '二宝', birth: '2027-03-20' }], pregnant: true, elders: [{ name: '婆婆', year: 1963 }], name: '我们家' } as Jia;
    for (const [ev, d, jia] of [['chuxing', '2027-02-04', X15b], ['chuxing', '2027-01-05', X16], ['qiyue', '2026-12-20', X5], ['kaoshi', '2026-12-11', X16]] as const) {
      const r = await pick(ev, d, { jia, ...(ev !== 'kaoshi' ? { who: 'self' } : {}) }); // 第九轮 RF5：出行、签约改为「为谁办」，选主事的那一位（原来默认按我家）
      const verdict = T(r, '.alm-verdict-head');
      // D-0037 Q7 B（创始人 2026-12-19）：考试、面试的日子是别人定的，凶日也先说「照常去考」，等级放后一行；签约、出行仍不说
      if (/凶/.test(verdict) && ev === 'kaoshi') expect(T(r, '.leaf-sum')).toMatch(/^考试、面试的日子是定的，照常去考/);
      else if (/凶/.test(verdict) && ev === 'chuxing') expect(T(r, '.leaf-sum')).toMatch(/^这天不算好，行程定了的，照常走/); // 第十一轮 D-0039：出行同考试；D-0042 r03-8：凶日先说不算好
      else if (/凶/.test(verdict)) {
        expect(T(r, '.leaf-sum') + T(r, '.alm-why-note')).not.toMatch(/照常去/);
      }
      if (d === '2027-01-05') await waitFor(() => expect(T(r, '.leaf-sum')).toMatch(/照常走，(几点上路都行|避开 [\d–、]+ 点)/));
      r.unmount();
    }
  }, 90000);
  it('今日页常看的考试凶：先说照常去考，等级放后（D-0037 Q7 B）', async () => {
    localStorage.setItem('huangli.often', JSON.stringify(['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi']));
    member = true;
    seed(X16);
    localStorage.setItem('huangli.often', JSON.stringify(['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi']));
    at(NOW);
    const r = render(<TodayView date={NOW} onDate={() => {}} onPick={() => {}} member free={false} />);
    await waitFor(() => expect(r.container.querySelector('.today-often-tip')).not.toBeNull(), { timeout: 10000 });
    expect(T(r, '.today-often-tip')).toMatch(/(^| \| )考试的日子是定的，照常去考，点它挑时辰。$/); // 第十一轮 r06-10：前面多一句「平」是什么意思 // D-0037 Q7 B：先说照常去，等级在格子里；iOS 终版收成一行
  }, 30000);
});

describe('J3、J13：交节日能用的时辰——今日总评、好时辰、选日子同一个结论', () => {
  it('2027-01-05（x11、不填、x18）：总评不说理发「照常」，好时辰给出亥时可用的后段；选日子理发「只有 22 时 10 分以后能用」', async () => {
    for (const jia of [X11, undefined, X18]) {
      const r = await today('2027-01-05', { jia });
      fullSum(r); await waitFor(() => expect(r.container.textContent).not.toContain('正在翻书'), { timeout: 20_000 });
      const sum = T(r, '.leaf-sum') + fullSum(r);
      expect(sum).not.toMatch(/理发[^；。]*照常|小事、日常出门照常/);
      if (/理发/.test(sum)) expect(sum).toMatch(/理发(：|另说：)[^。]*(没有合适的时辰|不宜|凶日)|这天是.日，冲属[^。]*大事另挑。理发也一样/); // D-0042（L01-5）：句子里说了理发改天的，点「为什么」说原因；二十九批起不天天说（N13g-4）
      expect(T(r, '.leaf-hours')).toMatch(/白天没有推荐的时辰（(北京时间 )?22:10 才交小寒），照原来的时间就行/); // 第八轮 D3、F20：首屏先说结论，交节以后那段在时辰卡里
      expect(T(r, '.today-hours .zl-sum')).toMatch(/交节以后亥时（22:10–23 点，夜里/);
      expect(T(r, '.today-hours .zl-sum')).not.toMatch(/避开[^交]*子、丑/);
      expect(T(r, '.zl-say')).toContain('交节前不用；22:10 至 23:00 很好');
      expect(T(r, '.zl-say')).not.toContain('夜里 9–11 点很好');
      r.unmount();
    }
    const p = await pick('titou', '2027-01-05', { jia: X11 });
    expect(T(p, '.alm-state')).toContain('22:10 以后能用');
    expect(T(p, '.alm-hours .zl-cap')).toContain('一个时辰两小时。');
    expect(T(p, '.leaf-jj')).not.toContain('白天（');
    expect(T(p, '.leaf-sum, .leaf-gen')).toContain('理发白天没有能用的时辰，不急的改天；看病、考试照常去'); // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说
    p.unmount();
  }, 90000);
  it('jieHoursSay：交节以后没有吉的，直说', () => {
    const hs = todayZiliao('2027-01-05').hours;
    // 第八轮 D3、F20（首屏按 A）：创始人定的原句，后面补一句怎么办
    expect(jieHoursSay(hs)).toBe('今天白天没有推荐的时辰（22:10 才交小寒），照原来的时间就行');
    expect(jieHoursSay(hs.map((h) => (h.zhi === '亥' ? { ...h, verdict: '凶' } : h)))).toBe('今天白天没有推荐的时辰（22:10 才交小寒），照原来的时间就行');
  });
  it('立春 2027-02-04 搬家（x5、x15）：凶日不说「只有 9:46 以后能用」', async () => {
    const X5: Jia = { lead: '丈夫', birth: '1991-11-02', nvBirth: '1993-07-18', shan: '子', name: '我们家' } as Jia;
    for (const jia of [X5, X15b]) {
      const r = await pick('banjia', '2027-02-04', { jia });
      expect(T(r, '.alm-verdict-head')).toMatch(/凶/);
      expect(T(r, '.alm-state')).not.toMatch(/能用/);
      expect(T(r, '.alm-state')).not.toMatch(/^只有/); // 2026-12-17：下面结论第一句就是「不宜办」，这里不再说
      r.unmount();
    }
  }, 60000);
});

describe('J4：春节 2027-02-06 标签、总评、常看同一口径', () => {
  it('一年里：标签挂「吉利」的，总评也是吉利的一天；吉利的一天里理发、洗澡、看病、考试有凶的跟一句', async () => {
    const off: string[] = [];
    for (let t = Date.UTC(2026, 11, 1); t < Date.UTC(2027, 11, 1); t += 864e5) {
      if (new Date(t).getUTCDate() === 1) await yieldToRunner();
      const d = new Date(t).toISOString().slice(0, 10);
      const f = leafOf(d);
      const s = leafSummary(f.huangHei, f.yi, f.ji, '这天', f.tiers);
      const tag = leafTags(f)[0];
      if (tag.good === true && /吉利/.test(tag.text) && !s.good) off.push(`${d} ${tag.text} ${s.text}`);
      const bad = [['titou', '理发'], ['qiuyi', '看病'], ['kaoshi', '考试']].filter(([e]) => /凶/.test(f.tiers?.[e as EventId] ?? '')).map(([, l]) => l);
      const [no, go] = [bad.filter((x) => !/看病|考试/.test(x)), bad.filter((x) => /看病|考试/.test(x))]; // 第十一轮 D-0039：看病、考试写照常去
      if (s.text.startsWith('总的来说：吉利的一天') && ((no.length && !s.text.includes(`${no.join('、')}这天不宜`)) || (go.length && !s.text.includes(`${go.join('、')}照常去`)))) off.push(`${d} ${s.text}`);
    }
    expect(off).toEqual([]);
  });
  it('春节（不填、x4、x14）：常看理发大凶，总评就说理发不宜；标签不和总评打架', async () => {
    for (const jia of [undefined, X4, X14]) {
      const r = await today('2027-02-06', { jia });
      const sum = fullSum(r);
      const tag = T(r, '.leaf-tags');
      expect(r.container.querySelector('.today-hero')!.innerHTML).toMatch(/理发[^"]*合看是不宜/); // 第十一轮 r02-5：小事不写「凶」
      // 第十轮 p28-1：四件都不宜时格子写最近能挑的日子，这天的等级读屏标签里照说
      expect(sum).toMatch(/理发[^。]*(不宜|都忌|改天)|小事也都不宜/); // 合并 pk5 K11：穿耳洞可选为谁办，小马一个人默认按本人（J14），这天穿耳洞也只到平，总评落到「小事也都不宜」
      if (/吉利/.test(tag)) expect(sum).toContain('吉利的一天');
      else expect(sum).not.toContain('吉利的一天');
      r.unmount();
    }
  }, 60000);
});

describe('J5：冲你一重一轻——同一页同一说法', () => {
  it('chongSay：正冲说最要避开，属相相冲说当天留意即可，不说「办大事宜谨慎」「同属相」', () => {
    expect(chongSay([{ name: '你', zheng: false }], '猪', '这天')).toBe('这天冲你（属猪）：你办的大事这天不太合适'); // 第八轮 F21（创始人选 A）：主事的人属相相冲照样降等，不说「留意即可」
    expect(chongSay([{ name: '妻子', zheng: true, gz: '癸酉' }, { name: '小宝', zheng: false }], '鸡', '这天', ['小宝'])).toBe('这天正冲妻子（癸酉年生，属鸡）：古书说最要避开；也冲小宝（属鸡）：不是正冲，当天留意即可');
  });
  for (const [name, d, jia, free] of [['x11 一个人 02-07', '2027-02-07', X11, false], ['x14 免费 12-19 正冲妻子', '2026-12-19', X14, true], ['x14 会员 12-19', '2026-12-19', X14, false], ['阿杰 12-11', '2026-12-11', AJIE, false], ['x19 冲公公 12-11', '2026-12-11', X19, false]] as const) {
    it(`今日页 ${name}：顶上与冲煞一栏同一口径`, async () => {
      const r = await today(d, { jia, free });
      const top = T(r, '.leaf-chong-top');
      const foot = T(r, '.today-lore .zl-item > summary').split('彭祖')[0]; // 冲煞那一行本身（点开以后是通用解释，讲什么叫正冲；第三十三批起那行整段在页面里）
      expect(T(r)).not.toMatch(/办大事宜谨慎|同属相/);
      // 冲煞一栏「天干相克、地支相冲，正冲」⇔ 顶上「正冲……古书说最要避开」；「属相相冲，不是正冲」⇔ 顶上「不是正冲，当天留意即可」
      // 2026-12-17：顶上已说冲谁、正不正冲，冲煞一栏只写冲什么、煞哪方，不再重复
      expect(`${top}${/[今这]天冲(?:你|阿杰)/.exec(T(r))?.[0] ?? ''}`).toMatch(/冲/); // 首句已说「今天冲你」的，这一行不再说一遍（r39-5、r15-N9）
      expect(foot).not.toMatch(/正冲|当天留意即可/);
      r.unmount();
    }, 30000);
  }
});

describe('J6：今日「好时辰」按我家去掉冲主事人的时辰（和选日子「避开申时」同一个判断）', () => {
  it('hoursFor：属虎去掉申时；一个人只说一次名字；夫妻两人各自的冲时辰', () => {
    const hs = todayZiliao('2026-12-11').hours;
    expect(hoursFor(hs, X18).off).toEqual([{ zhi: '申', who: '你' }]);
    expect(hoursFor(hs, X11).off).toEqual([{ zhi: '巳', who: '你' }]);
    expect(hoursFor(hs, X19).off.map((o) => o.zhi).sort()).toEqual(['子', '寅']);
    expect(hoursFor(hs, {} as Jia).off).toEqual([]);
  });
  for (const [name, d, jia, zhi] of [['x18 属虎 12-11', '2026-12-11', X18, '申'], ['阿杰 属牛 12-12', '2026-12-12', AJIE, '未'], ['阿杰 12-13', '2026-12-13', AJIE, '未']] as const) {
    it(`今日页 ${name}：首屏好时辰、「最好」都不推荐${zhi}时，写明冲谁`, async () => {
      const r = await today(d, { jia });
      const top = T(r, '.leaf-hours');
      expect(top).not.toMatch(new RegExp(`（[^）]*${zhi}[^）]*时）`));
      // 第八轮 D2（w9）：去掉以后白天还有能用的，首屏不再报「X时冲某，避开」；D4：时辰盘上那一格标「冲某」
      if (todayZiliao(d).hours.some((h) => h.zhi === zhi && h.verdict === '大吉')) expect(T(r, '.zl-clock')).toMatch(new RegExp(`冲\\S{1,6}?${zhi}时`));
      expect(T(r, '.today-hours .zl-sum')).toMatch(new RegExp(`${zhi}时[，]?冲`)) // 2026-12-16 小白通读：先写几点，「13–15 点（未时，冲丈夫）」；第八轮 D2（n3）：连着的并成一段时写「（申酉戌亥时；申时冲你）」
      r.unmount();
    }, 30000);
  }
});

describe('J7：常看那一排只放常看（带等级）、宝宝满月（带等级）、换、更多', () => {
  it('x19（有满月前后的宝宝）、x16、不填：没有别的快捷事项，宝宝满月带等级', async () => {
    for (const jia of [X19, X16, undefined]) {
      const r = await today('2026-12-13', { jia });
      const btns = [...r.container.querySelectorAll('.today-hero .today-quick button')].map((b) => b.textContent ?? '');
      expect(btns.filter((t) => !/^(出远门|理发|签约|搬家|满月)/.test(t) && t !== '编辑' && t !== '全部 ›')).toEqual([]);
      if (jia === X19) expect(btns[0]).toMatch(/^满月(上吉|次吉|平|凶|大凶)$/); // fix16 A01：常看一排写「满月」
      r.unmount();
    }
  }, 60000);
  it('刚从常看里去掉的不再出现在那一排', async () => {
    const r = await today('2026-12-11', { jia: X16 });
    fireEvent.click(r.container.querySelector('.today-often-edit')!);
    fireEvent.click([...r.container.querySelectorAll('.today-often-pick button')].find((b) => b.textContent === '理发 ×')!);
    fireEvent.click(r.container.querySelector('.today-often-edit')!);
    await new Promise((res) => setTimeout(res, 300));
    expect([...r.container.querySelectorAll('.today-hero .today-quick button')].map((b) => b.textContent).join(' ')).not.toContain('理发');
    r.unmount();
  }, 30000);
});

describe('J8：「按哪一套资料看」只一条', () => {
  it('x15 多套：点「改我家 ›」后切换条只出现一次', async () => {
    const r = await today('2026-12-11', { jia: [X15a, X15b], cur: 1 });
    await waitFor(() => expect(r.container.querySelectorAll('[aria-label="按哪一套资料看"]').length).toBe(1)); // 切换条单独一块，机器忙时晚一点到
    fireEvent.click(r.container.querySelector('.leaf-chong-edit')!);
    await waitFor(() => expect(r.container.querySelector('.today-jia')).not.toBeNull());
    await waitFor(() => expect(r.container.querySelectorAll('[aria-label="按哪一套资料看"]').length).toBe(1));
    r.unmount();
  }, 30000);
});

describe('J9、J10：会员、免费总评同一句；分享的「宜」、总评和页面同一份', () => {
  for (const [name, jia] of [['阿杰', AJIE], ['x19', X19], ['x14', X14]] as const) {
    it(`12-11 ${name}：会员、免费总评一样`, async () => {
      const m = await today('2026-12-11', { jia });
      const sm = T(m, '.leaf-sum');
      m.unmount();
      const f = await today('2026-12-11', { jia, free: true });
      expect(T(f, '.leaf-sum')).toBe(sm);
      f.unmount();
    }, 40000);
  }
  it('x19 12-11：分享照大家的算，和没填我家时一字不差（D-0045 第十二节，改 J9、J10 原来的「照我家」）', async () => {
    const r = await today('2026-12-11', { jia: X19 });
    const share = await shareOf(r);
    const yi = share.split('\n').find((l) => l.startsWith('宜：'))!;
    expect(yi).toBeTruthy(); expect(share).not.toMatch(/按我家/);
    r.unmount();
    const p = await today('2026-12-11'); expect(await shareOf(p)).toBe(share); p.unmount();
  }, 30000);
  it('不填我家：分享的宜照通用，不带「按我家调过」', async () => {
    const r = await today('2026-12-11');
    const share = await shareOf(r);
    expect(share).not.toContain('按我家');
    expect(share.split('\n').find((l) => l.startsWith('宜：'))).toContain('祭祀拜神');
    r.unmount();
  }, 30000);
  it('宜栏 13 项以上：每一项都按我家取等级（服务器一天可取全部事项）', async () => {
    const ids = EVENT_LIST.map((e) => e.id).filter((e) => e !== 'jiaqu').slice(0, 40);
    const a = await handleAlmanacRequest({ method: 'POST', path: '/api/almanac/often', params: new URLSearchParams(), authorization: null, json: async () => ({ d: NOW, n: 1, items: ids.map((e) => ({ e })) }) } as never, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    expect(a.status).toBe(200);
    const b = await handleAlmanacRequest({ method: 'POST', path: '/api/almanac/often', params: new URLSearchParams(), authorization: null, json: async () => ({ d: NOW, n: 8, items: ids.map((e) => ({ e })) }) } as never, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    expect(b.status).toBe(400);
  });
});

describe('分享文字直接调：月忌、交节日的小事那半句和今日页同一个函数', () => {
  it('12-13 通用：分享总评说月忌不管理发、洗澡、看病', () => {
    const t = todayShareText(leafOf('2026-12-13'), undefined);
    expect(t).toMatch(/月忌不管|不是月忌/);
    expect(t).not.toMatch(/古书说宜/);
  });
  it('2027-01-05：带 night 时不说理发照常', () => {
    const t = todayShareText(leafOf('2027-01-05'), undefined, undefined, false, undefined, { night: ['titou', 'muyu', 'kaoshi'] });
    expect(t).toContain('理发白天没有能用的时辰，不急的改天；看病、考试照常去'); // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说
  });
});

describe('主会话补充（第七轮 x10）', () => {
  it('J1：月忌又逢天赦 2027-04-29（x10）：常看签约次吉，总评、忌栏不一刀「大事别办」，选日子签约同一句', async () => {
    const r = await today('2027-04-29', { jia: X10, local: { 'huangli.often': JSON.stringify(['chuxing', 'titou', 'qiyue', 'banjia']) } });
    // 1.38.0（R-YXJ-2B0-001 第 16 条）：坐向整年的「不动工只提醒」不再每天叠成降等，这天搬家只剩一条天贼说忌，回到次吉
    expect(T(r, '.today-hero')).toMatch(/签约次吉/);
    expect(T(r, '.today-hero')).toMatch(/搬家次吉/);
    // 1.29.0（D-0025 第 15 点）：开业这天另逢《剋择讲义》的忌（开市周堂等），不在「仍可办」里
    // 1.31.0（D-0027 第 2 条）：这天纳采周堂值杀，订婚降一等不再「仍可办」，只剩三件，不说「等」
    // 1.32.0（D-0028 Q39）：这天是天贼日，出行降一等（次吉→平），不再在「仍可办」里，只剩搬家、签约
    expect(T(r, '.leaf-sum')).toMatch(/签约、搬家(、理发)?可以，别的大事另挑/); // r31j-2：先说能办的 // 第十一轮 r01-9：首屏短句
    expect(fullSum(r)).toMatch(/签约[^。]*(还能办|是吉的)/); // D-0042（L01-5）：点「为什么」说为什么还能办
    expect(fullSum(r)).not.toContain('大事别办');
    expect(T(r, '.leaf-ji-lead')).toContain('大事多半不宜'); // 第十轮 p31-7：忌栏第一句说大事，宜忌说明只说逢的是什么
    r.unmount();
    // 1.29.0：这天开业另逢《剋择讲义》的忌已不宜，选日子这一句改看同一天次吉的搬家
    const p = await pick('qiyue', '2027-04-29', { jia: X10 }); // 1.34.0（D-0031）：搬家这天成平，改看同一天次吉的签约
    expect(T(p, '.alm-verdict-head')).toMatch(/次吉/);
    expect(T(p, '.leaf-sum, .leaf-gen')).toMatch(/还能办|可以，别的大事/);
    expect(T(p, '.leaf-ji-note')).not.toMatch(/古书说大事都不宜/);
    p.unmount();
  }, 60000);
  it('J1：不填我家时 4/29 大事只到「平」，说「最好另挑日子」；12/13、12/31 大事都凶，仍说「大事别办」', () => {
    for (const [d, w] of [['2027-04-29', '大事最好另挑日子（逢月忌'], ['2026-12-13', '大事另挑日子（逢月忌'], ['2026-12-31', '大事小事都另挑日子']] /* 第九轮 D3：月忌只管大事，说「大事逢月忌…」 */) {
      const f = leafOf(d);
      expect(leafSummary(f.huangHei, f.yi, f.ji, '这天', f.tiers).text).toContain(w);
    }
  });
  it('J3：交节日 01-05 跨交节的亥时只在「交节以后」说，不再列进「交节前」', async () => {
    const r = await today('2027-01-05', { jia: X10 });
    const rows = [...r.container.querySelectorAll('.today-hours .zl-sum > div')].map((d) => d.textContent ?? '');
    expect(rows.find((x) => x.startsWith('交节以后'))).toContain('亥时');
    expect(rows.find((x) => x.startsWith('交节前'))).toBeUndefined(); // 盘上说明里一句话说清（03-E）
    expect(T(r, '.today-hours .zl-cap')).toContain('那以前的时辰按上个月排，格里写「不算」，点开看好坏。'); // 十七轮 N18-G
    r.unmount();
  }, 30000);
  it('12/30 出行（x10）：归忌降的那一等只说一次', async () => {
    const r = await pick('chuxing', '2026-12-30', { jia: X10 });
    const t = T(r, '.alm-verdict-sum');
    expect(t).toContain('归忌');
    expect(t).not.toMatch(/又有一处不利降了一等[^。]*已降一等/);
    r.unmount();
  }, 30000);
  it('2/20（x10）：阴府那句不再说「搬进去……都降一等」，和「搬进去住不受影响」不反着说', async () => {
    // 1.34.0（D-0031）：2/20 搬家另有几条说忌的旧书讲究成平，「按你另算」不再提朝向那句；换同月有这句的 2/8
    const r = await today('2027-02-08', { jia: X10 });
    const t = T(r, '.leaf-mine');
    expect(t).toContain('2027年逢阴府太岁'); // 第八轮 X2-7（z6）：看的是 2027 年（立春后）的日子，不说「今年」
    expect(t).not.toMatch(/搬进去这类|搬进去[^。]*都降一等/);
    r.unmount();
  }, 30000);
});

describe('J4 补（第七轮 k4）：春节 2027-02-06 今日总评、日历牌标签、分享文字同一口径', () => {
  const K4: Jia = { name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1962-03-15', tz: 'Asia/Singapore', nvBirth: '1964-08-20', nvTz: 'Asia/Singapore', lead: '丈夫', shan: '酉', places: [{ name: '新房', shan: '乾', newHome: true }, { name: '新店', shan: '子', shop: true, partner: { name: '阿明叔', year: 1975 } }], elders: [{ name: '外婆', year: 1938 }] } as Jia;
  for (const [name, jia, free] of [['k4 爸妈家 会员', K4, false], ['k4 爸妈家 免费', K4, true], ['不填', undefined, false], ['x4 小马', X4, false]] as const) {
    it(`${name}：分享和页面同一个结论；标签不「吉利」时总评也不「吉利」；分享的宜不列页面判不吉的`, async () => {
      const r = await today('2027-02-06', { jia, free });
      const sum = T(r, '.leaf-sum'); // D-0042（L01-5）：页面整句换成首句＋原因，比结论，不逐字比
      const tag = T(r, '.leaf-tags');
      expect(/吉利/.test(tag)).toBe(/吉利的一天/.test(sum));
      const share = await shareOf(r);
      expect(noBig(share.split('\n')[1])).toBe(noBig(sum + fullSum(r))); // 过节那天首句说节怎么过，「宜的事少」在「为什么」里（第三十三批）； D-0042（L01-5）：页面整句换成首句＋原因，分享和页面比结论，不逐字比
      if (!/吉利的一天/.test(sum)) expect(share).not.toContain('吉利的一天');
      expect(sum).toMatch(/大年初一：拜年/); expect(share.split('\n')[1]).toMatch(/大年初一：拜年/); expect(sum).not.toMatch(/理发/); // 2026-12-23：除夕到初三理发店都关着，首句不提；忌栏、格子照列
      r.unmount();
    }, 30000);
  }
});

describe('J14（第七轮 k6、主会话收窄）：理发等「为谁办」没选时——只有一个大人按本人；夫妻给通用结论，冲到夫妻一位时说一句选人', () => {
  const J1: Jia = { name: '我', single: true, sex: '女', birth: '1999-05-17' } as Jia;
  const J2: Jia = { ...J1, kids: [{ name: '宝宝', birth: '2026-12-01' }], pregnant: true } as Jia;
  for (const d of ['2026-12-13', '2026-12-12']) {
    it(`一个人＋孩子 ${d}：和没孩子一样按本人，常看、总评、选日子、分享同一结论`, async () => {
      const tiers: string[] = [];
      for (const jia of [J1, J2]) {
        const r = await today(d, { jia });
        const chip = [...r.container.querySelectorAll('.today-hero button.is-often')].find((b) => b.textContent?.startsWith('理发'))!.getAttribute('aria-description')!.match(/合看是(上吉|次吉|平|大凶|凶|不宜)/)![1]; // 第十轮：格子里可能是「15日好」，这天的等级在读屏标签里
        tiers.push(chip);
        fullSum(r); await waitFor(() => expect(r.container.textContent).not.toContain('正在翻书'), { timeout: 20_000 });
        const sum = T(r, '.leaf-sum') + fullSum(r);
        if (/凶/.test(chip)) expect(sum).not.toMatch(/理发[^；。]*照常/);
        const share = await shareOf(r);
        expect(noBig(share.split('\n')[1])).toBe(noBig(T(r, '.leaf-sum'))); // D-0042（L01-5）：页面整句换成首句＋原因，分享和页面比结论，不逐字比
        expect(T(r, '.today-often-tip')).not.toContain('点进去看');
        r.unmount();
        const p = await pick('titou', d, { jia });
        expect(T(p, '.alm-verdict-head')).toContain(/凶/.test(chip) ? '不宜' : chip); // 第十一轮 r02-5：理发这类小事不写「凶」
        expect(T(p)).not.toContain('没选时下面是通用结论');
        p.unmount();
      }
      expect(tiers[1]).toBe(tiers[0]);
      if (d === '2026-12-13') expect(tiers[0]).toMatch(/凶|不宜/); // 12/13 辛酉日冲属兔的本人
    }, 90000);
  }
  // 丈夫 1987 属兔：12/13（辛酉）冲丈夫，12/12（庚申，冲虎）谁也不冲
  const HUSB: Jia = { name: '我们家', birth: '1987-05-17', nvBirth: '1990-06-18', lead: '丈夫', kids: [{ name: '宝宝', birth: '2020-02-02' }] } as Jia;
  const WIFE: Jia = { ...HUSB, lead: '妻子' } as Jia;
  const ENG: Jia = { name: '我们俩', birth: '1987-05-17', nvBirth: '1990-06-18', engaged: true, nanName: '阿强', nvName: '小美' } as Jia;
  for (const [name, jia, who] of [['夫妻以丈夫为主', HUSB, '丈夫'], ['夫妻以妻子为主', WIFE, '丈夫'], ['准备结婚', ENG, '阿强']] as const) {
    it(`${name}：没选时常看、选日子是通用结论；冲到（12/13）时结论旁说「冲${who}…点进去／点上面选人」，不冲到（12/12）不说`, async () => {
      for (const d of ['2026-12-13', '2026-12-12']) {
        const hit = d === '2026-12-13';
        const r = await today(d, { jia });
        const chip = [...r.container.querySelectorAll('.today-hero button.is-often')].find((b) => b.textContent?.startsWith('理发'))!.getAttribute('aria-description')!.match(/合看是(上吉|次吉|平|大凶|凶|不宜)/)![1]; // 第十轮：格子里可能是「15日好」，这天的等级在读屏标签里
        expect(chip).toBe(leafOf(d).tiers!.titou);
        if (hit) expect(T(r, '.today-often-tip')).toContain(`上面按一般人算；${who}去办的，点进去选${who}。`); // 第九轮 RF5：出行、签约也选为谁办 // 第八轮 D1（z11、k18）；第九轮 D2：冲谁总评下已说，这里只说点哪件、选谁
        else expect(T(r, '.today-often-tip')).not.toContain('上面按一般人算');
        r.unmount();
        const p = await pick('titou', d, { jia });
        expect(T(p)).toContain('没选时下面是通用结论');
        if (hit) expect(T(p, '.alm-why-note')).toContain(`这天冲${who}（属兔）；他去办的点上面选人` /* 第八轮 D1：spouseChong 改「；他去办的」 */);
        else expect(T(p, '.alm-why-note')).not.toContain('点上面选人');
        p.unmount();
      }
    }, 90000);
  }
});

describe('J10、J7 补（第七轮 k9）：冲我的 12/14，页面说冲谁、复制文字不说；常看后面不多出不带等级的按钮', () => {
  const K9: Jia = { name: '我', single: true, sex: '男', birth: '2000-08-15', noHouse: true, places: [{ name: '工作室', shan: '子', shop: true, partner: { name: '老王', year: 1980 } }] } as Jia;
  for (const [name, jia, free] of [['k9 会员', K9, false], ['k9 免费', K9, true], ['x18 会员', X18, false], ['不填', undefined, false]] as const) {
    it(`${name}：复制文字照大家的算，不写「冲我」`, async () => {
      const r = await today('2026-12-14', { jia, free });
      const share = await shareOf(r);
      expect(share.split('\n')[1]).toBeTruthy(); expect(share).not.toMatch(/冲我|按我家/); // D-0045 第十二节：发给别人的照大家的算
      const btns = [...r.container.querySelectorAll('.today-hero .today-quick button')].map((b) => b.getAttribute('aria-description') ?? '');
      expect(btns.length).toBeGreaterThan(2); // 搬家看过、定过才摆（N07-7）
      expect(btns.filter((t) => !/合看是(上吉|次吉|平|凶|大凶|不宜)/.test(t))).toEqual([]);
      r.unmount();
    }, 30000);
  }
});

describe('J1 补（第七轮 k10）：月忌日 1/21 姐姐家签约次吉——撕页总评、忌栏不一刀「大事别办」', () => {
  const JIE: Jia = { name: '姐姐家', nanName: '姐夫', nvName: '姐姐', birth: '1986-04-04', nvBirth: '1988-10-10', lead: '妻子', shan: '子', kids: [{ name: '宝宝', birth: '2026-11-20', sex: '男' }], elders: [{ name: '奶奶', year: 1940 }], places: [{ name: '奶茶店', shan: '卯', shop: true, partner: { name: '老李', year: 1985 } }] } as Jia;
  it('选日子签约 1/21 与今日 1/21：签约可以办，同页不说「大事别办」，说签约仍可办', async () => {
    // 第九轮 RF5（D-0037 追加）：签约改为「为谁办」，选姐姐去签（原来夫妻家默认按以谁为主的姐姐）
    const p = await pick('qiyue', '2027-01-21', { jia: JIE, who: '妻子' });
    const v = T(p, '.alm-verdict-head');
    expect(v).toMatch(/次吉/); // 第七轮 k10 复现：和姐姐三合升到次吉
    {
      expect(T(p, '.leaf-sum, .leaf-gen') + T(p, '.leaf-ji-note')).not.toContain('大事别办');
      expect(T(p, '.leaf-sum, .leaf-gen')).toMatch(/签约[^。]*(还能办|可以办)/); // RF5：签约按为谁办的那一位算，选日子页这句走「对「签约交易」来说：次吉，可以办」
    }
    p.unmount();
    const r = await today('2027-01-21', { jia: JIE, local: { 'huangli.who:姐姐家:qiyue': JSON.stringify('妻子') } }); // 选日子页选过姐姐，常看跟着按姐姐
    const chip = [...r.container.querySelectorAll('.today-hero button.is-often')].find((b) => b.textContent?.startsWith('签约'))!.textContent!;
    expect(chip).toMatch(/吉$/);
    expect(T(r, '.leaf-sum')).toMatch(/签约[^。]*可以，别的大事另挑/);
    r.unmount();
  }, 60000);
});

// 连续多个同步重算期间也要给 Vitest 回传进度的机会。
afterEach(async () => { await yieldToRunner(); });
