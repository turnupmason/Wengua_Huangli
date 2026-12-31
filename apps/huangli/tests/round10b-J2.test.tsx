// @vitest-environment jsdom
/**
 * 第十轮复测，今日页（J 组）：今日页、常看、总评、分享、「明天」一行、提醒与小组件说一件事宜不宜，和选日子按同一份「我家」算出的等级一致。
 * 2027 年 1、2 月逐日 × 几套虚构的「我家」。资料全是虚构的。
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { answerMember, answerOften, handleAlmanacRequest, leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import { todayZiliao } from '../server/today-extra';
import { EVENT_LIST, showLabel, tierOf, type AlmanacEventAnswer, type EventId } from '../src/domain/almanacShared';
import { mineDays } from '../src/domain/digest';
import { leafDay } from '../src/domain/leafDay';
import { hourPlan } from '../src/domain/decisive';
import { bestHours, farAvoid } from '../src/domain/hourSay';
import { bigBad, BIG_LABELS, isQuiet, leafSummary, tagSay } from '../src/domain/plain';
import { todayShare } from '../src/domain/todayShare';
import { zhuWire } from '../src/services/api';
import { placeFrom, type Jia } from '../src/services/jia';
import { pickArgs, pickDefaults } from '../src/services/pickArgs';
import { mineTiers } from '../src/ui/common';
import { TodayView } from '../src/ui/TodayView';
import ChuxingTool from '../src/ui/dianji/tools/ChuxingTool';
import SuyaoTool from '../src/ui/dianji/tools/SuyaoTool';

Element.prototype.scrollIntoView ??= () => {}; // jsdom 没有这个，宿曜页出结果时会滚过去

const DAYS = Array.from({ length: 59 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
const TODAY = '2026-12-22';
const JIAS: Record<string, Jia> = {
  没填: {} as Jia,
  '一个人＋新房朝南（p16-N1）': { name: '我', single: true, sex: '男', birth: '2000-06-18', places: [{ name: '新房', shan: '子', newHome: true }] } as Jia,
  '夫妻＋新房朝东（v5-N6）': { name: '我们家', birth: '1990-03-02', nvBirth: '1992-08-09', shan: '子', places: [{ name: '新房', shan: '酉', newHome: true }] } as Jia,
  '以妻子为主、有孕': { name: '我们家', birth: '1990-03-02', nvBirth: '1997-08-09', lead: '妻子', pregnant: true, shan: '子' } as Jia,
  只填宝宝: { name: '我们家', kids: [{ name: '小宝', birth: '2026-12-10' }] } as Jia,
};
const EV: EventId[] = ['banjia', 'kaiye', 'anchuang', 'qiyue', 'chuxing', 'titou', 'muyu', 'qiuyi', 'kaoshi', 'zhuangxiu', 'maifang', 'dongtu', 'shangren', 'yanke', 'qifu', 'jisi', 'dinghun'].filter((e) => EVENT_LIST.some((x) => x.id === e)) as EventId[];
const idOf = new Map(EVENT_LIST.flatMap((e) => [[e.label, e.id], [showLabel(e.label), e.id]] as [string, EventId][]));
const good = (t?: string) => /吉/.test(t ?? '');

/** 选日子页：这份我家、这件事、这个月每天的等级。 */
const month = new Map<string, Map<string, string>>();
const pickTier = (e: EventId, d: string, j: Jia, name: string) => {
  const k = `${name}|${e}|${d.slice(0, 7)}`;
  if (!month.has(k)) {
    const a = pickArgs({ event: e, jia: j, today: TODAY, bride: '', groom: '', whoSel: null, placeShan: j.places?.find((p) => p.name === placeFrom(null, j, e))?.shan });
    const r = answerMember({ kind: 'event', month: d.slice(0, 7), event: e, ...(a.zhu ? { zhu: zhuWire(a.zhu) } : {}) });
    month.set(k, new Map((r.body as AlmanacEventAnswer).days.map((x) => [x.date, tierOf(x)])));
  }
  return month.get(k)!.get(d);
};
/** 今日页、提醒：一天里若干件事按我家算的等级。 */
const often = (d: string, ids: EventId[], j: Jia) => {
  const items = ids.map((e) => { const a = pickDefaults(e, j, TODAY); return { e, ...(a.couple ? { couple: a.couple } : {}), ...(zhuWire(a.zhu) ? { zhu: zhuWire(a.zhu) } : {}) }; });
  const r = answerOften(JSON.parse(JSON.stringify({ d, n: 1, items })));
  return new Map((r.body as { days: { tiers: { tier: string }[] }[] }).days[0].tiers.map((t, i) => [ids[i], t.tier]));
};

beforeEach(() => localStorage.clear());

describe('今日页说宜不宜 = 选日子按我家的等级（2027 年 1、2 月逐日）', () => {
  for (const [name, j] of Object.entries(JIAS)) {
    it(name, () => {
      const off: string[] = [];
      const dig = digestOf(DAYS[0], DAYS.length);
      const tiersOf = new Map<string, Map<EventId, string>>();
      for (const d of DAYS) {
        const leaf = leafAnswer(d);
        const ids = [...new Set([...EV, ...leaf.yi.map((l) => idOf.get(l)!)])].filter((e) => e && e !== 'jiaqu');
        const ts = often(d, ids, j);
        tiersOf.set(d, ts);
        for (const e of EV) if (ts.get(e) !== pickTier(e, d, j, name)) off.push(`${d} ${e} 今日${ts.get(e)} 选日子${pickTier(e, d, j, name)}`);
        const f = { ...leaf, tiers: mineTiers(leaf, (l) => { const t = ts.get(idOf.get(l)!); return t ? { tier: t } : undefined; }) };
        const say = (where: string, text: string, xs: string[]) => { for (const x of xs) { const e = idOf.get(x.replace(/等$/, '')); if (e && e !== 'jiaqu' && !good(ts.get(e))) off.push(`${d} ${where}「${text}」：${x} 按我家是${ts.get(e)}`); } };
        const yiIn = (s: string) => [...s.matchAll(/宜([^；。，]+)/g)].filter((m) => !/[不忌]$/.test(s.slice(0, m.index))).flatMap((m) => m[1].split('、'));
        const s = leafSummary(f.huangHei, f.yi, f.ji, '这天', f.tiers).text;
        say('总评', s, yiIn(s));
        const sh = todayShare(f, todayZiliao(d).hours);
        say('分享', sh.summary, [...yiIn(sh.summary), ...sh.yi]);
        const t = mineDays([leafDay(leaf)], (_d, l) => ts.get(idOf.get(l)!))[0].t;
        say('明天一行', t, yiIn(t));
      }
      // 提醒、小组件：每天一句按我家筛过
      const mine = mineDays(dig, (d, l) => tiersOf.get(d)!.get(idOf.get(l)!));
      mine.forEach((x, i) => { if (i && (x.t === mine[i - 1].t || x.s === mine[i - 1].s)) off.push(`${x.d} 和前一天同一句「${x.t}｜${x.s}」`); }); // 第十一轮：按我家筛过也不许和昨天一样
      for (const x of mine) {
        for (const l of [...x.yi, ...[...`${x.t}。${x.s.replace(/下个吉利的日子.*$/, '')}`.matchAll(/宜([^；。，]+)/g)].flatMap((m) => m[1].split('、'))]) {
          const t = tiersOf.get(x.d)!.get(idOf.get(l)!);
          if (t && !good(t)) off.push(`${x.d} 提醒「${x.t}｜${x.s}」：${l} 按我家是${t}`);
        }
        const nx = /下个吉利的日子是(\d+)月(\d+)日[^，]*，宜([^。]+)/.exec(x.s);
        if (nx) { const d = `2027-${nx[1].padStart(2, '0')}-${nx[2].padStart(2, '0')}`; for (const l of nx[3].split('、')) { const t = tiersOf.get(d)?.get(idOf.get(l)!); if (t && !good(t)) off.push(`${x.d} 提醒里的下个好日子 ${d}：${l} ${t}`); } }
      }
      expect(off).toEqual([]);
    }, 300_000);
  }
});

describe('坏日子的写法（p28-1、p27-3、p03-5）', () => {
  const all = DAYS.map((d) => leafAnswer(d));
  it('大事都不宜的日子：总评先说能做的，再说不宜；不把坏日子说成好日子', () => {
    const bad = all.filter((f) => bigBad(f.ji) && !f.yi.length);
    expect(bad.length).toBeGreaterThan(5);
    for (const f of bad) {
      const s = leafSummary(f.huangHei, f.yi, f.ji, '今天', f.tiers);
      expect(s.text).toMatch(/^总的来说：今天(适合[^；]+；)?上班、平常出门照常[；。（]/);
      expect(s.text).toMatch(/大事|大事小事/);
      expect(s.text).not.toMatch(/吉利的一天/);
      expect(s.good).toBe(false);
    }
  });
  it('总评说「适合」的都是这天算吉的小事', () => {
    const NAME: Record<string, EventId> = { 理发: 'titou', 洗澡: 'muyu', 看病: 'qiuyi', 考试: 'kaoshi', 做衣服: 'caiyi', 拍照: 'xiezhen', 钓鱼: 'diaoyu', 除虫: 'chuchong' };
    let n = 0;
    for (const f of all) for (const x of /适合([^；]+)；/.exec(leafSummary(f.huangHei, f.yi, f.ji, '今天', f.tiers).text)?.[1].split('、') ?? []) { n++; expect(good(f.tiers?.[NAME[x]]), `${f.date} ${x}`).toBe(true); }
    expect(n).toBeGreaterThan(0);
  });
  it('宜几件的平常日子也带「上班、出门照常」', () => {
    for (const f of all) { const s = leafSummary(f.huangHei, f.yi, f.ji, '今天', f.tiers).text; if (/别的大事另挑日子/.test(s)) expect(s).toMatch(/上班、平常出门照常/); }
  });
  it('分享：前面说了大事都不宜的，「另忌」不再列搬家、签约', () => {
    for (const f of all) { const t = todayShare(f, undefined); if (bigBad(f.ji)) for (const x of [...BIG_LABELS]) expect(t.ji, `${f.date} ${x}`).not.toContain(showLabel(x)); }
  });
  it('标签点开的话：十二个都有，不说内部话', () => {
    for (const c of '建除满平定执破危成收开闭') { const s = tagSay('黄道', c); expect(s).toMatch(new RegExp(`${c}日：.{8,}`)); expect(s).not.toMatch(/规则|卷|版本|undefined/); }
    expect(tagSay('黑道', '危')).toMatch(/乘船、行船避开/);
  });
  it('p05-7：祭灶、安碓磨这类老事先收着，搬家、祭祀不收', () => {
    for (const x of ['祭灶', '安碓磨', '造船修船']) expect(isQuiet(x)).toBe(true);
    for (const x of ['搬家入宅', '祭祀拜神', '理发剃头']) expect(isQuiet(x)).toBe(false);
  });
});

// —— 页面 ——
let member = true;
const slow: { often: boolean } = { often: false };
async function page(d: string, o: { jia?: Jia; often?: string[]; free?: boolean; hour?: number; now?: string; onDate?: (d: string) => void } = {}) {
  member = !o.free;
  if (o.jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [o.jia] }));
  if (o.often) localStorage.setItem('huangli.often', JSON.stringify(o.often));
  const [y, m, dd] = (o.now ?? d).split('-').map(Number);
  vi.setSystemTime(new Date(y, m - 1, dd, o.hour ?? 10, 0));
  const r = render(<TodayView date={d} onDate={o.onDate ?? (() => {})} onPick={() => {}} member={!o.free} free={!!o.free} />);
  await waitFor(() => expect(r.container.querySelector('.leaf-sum')).not.toBeNull(), { timeout: 8000 });
  return r;
}
const T = (r: { container: HTMLElement }, sel: string) => [...r.container.querySelectorAll(sel)].map((e) => e.textContent ?? '').join('|');

describe('今日页（组件）', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    slow.often = false;
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      if (slow.often && url.pathname.endsWith('/often')) await new Promise(() => {});
      const a = await handleAlmanacRequest(
        { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
        { supabaseUrl: '', supabaseAnonKey: '', member: async () => member },
      );
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('p39-N1、p39-1、p20-N3：明天一行在宜忌正下面，带「十五」，点了换日、回顶、焦点到日期', async () => {
    const onDate = vi.fn();
    const r = await page('2026-12-22', { onDate });
    await waitFor(() => expect(T(r, '.leaf-ahead')).toMatch(/^明天周三，十五。.{2,}/), { timeout: 8000 });
    fireEvent.click(r.container.querySelector('.leaf-ahead button')!);
    expect(onDate).toHaveBeenCalledWith('2026-12-23');
    await waitFor(() => expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' }));
    expect(document.activeElement?.tagName).toBe('H1');
  }, 30000);

  it('p15-N1、p28-N1、p01-N2：四件都不合适——满月写日期，其余给最近的一天，考试单独一行「照常考」（第十一轮 r01-12），都不画「大凶」', async () => {
    const r = await page('2026-12-22', { free: true, jia: JIAS.只填宝宝, often: ['chuxing', 'titou', 'qiyue', 'kaoshi'] });
    await waitFor(() => { expect(r.container.querySelectorAll('.today-quick .is-often b').length).toBe(5); /* 四件＋满月；考试另起一行 */ expect(T(r, '.today-quick .is-often b')).not.toMatch(/…/); }, { timeout: 8000 });
    const chips = [...r.container.querySelectorAll('.today-quick .is-often')].map((b) => b.textContent!);
    expect(chips[0]).toBe('满月1月8日起') // 盲审四：那天才满月，不是那天去办;
    expect(chips.join('|')).not.toMatch(/大凶|未满月|看别天/);
    expect(chips.at(-1)).toMatch(/^考试.*照常考$/); // 那一格自己写了，下面不再另说一句
    expect(chips.filter((c) => /\d日 ?(上吉|次吉|平)$|半年内没有$/.test(c)).length, chips.join('|')).toBeGreaterThanOrEqual(3);
    expect(T(r, '.today-page')).not.toMatch(/点它挑时辰/);
  }, 30000);

  it('p30-N3、v5-N6：1/23 夫妻搬家，首屏写明「平常办事」，搬家的钟点和选日子点开搬家同一个', async () => {
    const j = JIAS['夫妻＋新房朝东（v5-N6）'];
    const r = await page('2027-01-23', { jia: j, now: '2026-12-22' });
    await waitFor(() => expect(T(r, '.leaf-hours')).toMatch(/搬家挑\S+时/), { timeout: 8000 });
    expect(T(r, '.leaf-hours')).toMatch(/^平常办事挑/);
    const zhis = /搬家挑(\S+?)时/.exec(T(r, '.leaf-hours'))![1];
    const a = pickDefaults('banjia', j, '2026-12-22');
    const off = -new Date('2027-01-23T12:00:00').getTimezoneOffset() - 480;
    const b = (await (await fetch('http://x/api/almanac', { method: 'POST', body: JSON.stringify({ kind: 'basis', date: '2027-01-23', event: 'banjia', ...(a.zhu ? { zhu: zhuWire(a.zhu) } : {}), ...(off ? { off } : {}) }) })).json()) as { hours: Parameters<typeof bestHours>[0]; judged?: { cautions?: string[] } };
    const { ban, win } = hourPlan('banjia', b.judged?.cautions as never, b.hours as never);
    expect([...zhis].sort()).toEqual(bestHours(b.hours, ban, win).hours.map((h) => h.zhi).sort());
    expect(T(r, '.today-hours')).toMatch(/平常办事看这个盘；搬家、结婚、开业、理发另有钟点/);
  }, 30000);

  it('免费：那天宜搬家的，首屏只说「搬家的钟点另看」，不给钟点', async () => {
    const r = await page('2027-01-23', { free: true, jia: JIAS['夫妻＋新房朝东（v5-N6）'], now: '2026-12-22' });
    await waitFor(() => expect(T(r, '.leaf-hours')).toMatch(/搬家的钟点另看/), { timeout: 8000 });
    expect(T(r, '.leaf-hours')).not.toMatch(/搬家挑/);
  }, 30000);

  it('p01-3、p11-N5：今天对你在冲不冲后面、宜忌前面；两人的点一下换另一位，链接带日期', async () => { // 第十一轮 D-0040：「给你的一句」换成「今天对你」
    const r = await page('2026-12-22', { jia: { ...JIAS['夫妻＋新房朝东（v5-N6）'], self: '男' } }); // 没说是哪一位的先问一句（第十五轮甲补2）
    const open = async () => { await waitFor(() => expect(r.container.querySelector('.leaf-foryou .fm-four button')).not.toBeNull(), { timeout: 8000 }); fireEvent.click(r.container.querySelector('.leaf-foryou .fm-four button')!); };
    await open();
    const at = (sel: string) => [...r.container.querySelectorAll('*')].indexOf(r.container.querySelector(sel)!);
    expect(at('.leaf-chong-top')).toBeLessThan(at('.leaf-foryou'));
    expect(at('.leaf-foryou')).toBeLessThan(at('.leaf-yiji'));
    const href = () => r.container.querySelector('.leaf-foryou .fm-why a')!.getAttribute('href');
    expect(href()).toBe('#/tuisuan/suyao?d=2026-12-22');
    expect(T(r, '.leaf-foryou')).toMatch(/^今天对你/);
    fireEvent.click(r.container.querySelector('.leaf-foryou .fm-head button')!);
    await waitFor(() => expect(T(r, '.leaf-foryou')).toMatch(/^今天对妻子/), { timeout: 8000 });
    await open();
    expect(href()).toBe('#/tuisuan/suyao?d=2026-12-22&p=nv');
  }, 30000);

  it('p07-6：盘上标吉、出远门要避开的，格里只留等级、读屏念得到，看得见的写在「出远门」那行（003-4）；p28-N2：交节当天只圈跨交节的那一格', async () => {
    const zhis = farAvoid(todayZiliao('2027-01-23').hours); // 第十一轮 r27-2、r30-8：盘上和文字同一份名单，夜里的、「平」的也标
    const r = await page('2027-01-23', { now: '2026-12-22' });
    await waitFor(() => expect(r.container.querySelector('.zl-clock')).not.toBeNull(), { timeout: 8000 });
    expect(r.container.querySelectorAll('.zl-now.is-far').length).toBe(0);
    expect([...r.container.querySelectorAll('.zl-clock li .sr')].filter((x) => x.textContent === '（跑长途避开）').length).toBe(zhis.length);
    cleanup();
    const q = await page('2027-01-05', { now: '2026-12-22' });
    await waitFor(() => expect(q.container.querySelector('.zl-clock')).not.toBeNull(), { timeout: 8000 });
    expect(q.container.querySelectorAll('.zl-now.is-pre:not(.is-old)').length).toBeLessThanOrEqual(1);
    for (const li of q.container.querySelectorAll('.zl-clock li.is-off')) if (/交节前/.test(li.textContent!)) expect(li.querySelector('em')!.textContent).toBe('不算'); // 格里只写「不算」，按上月是什么等级点开看（004-2）；第八轮 F20（选 B）：灰着、不进推荐
  }, 30000);

  it('p14-1、p14-N1：家有孕妇、胎神在灶的日子，总评不拿安灶、安床举例，宜栏只提一句、点开看为什么', async () => {
    const r = await page('2026-12-27', { jia: JIAS['以妻子为主、有孕'], now: '2026-12-22' });
    await waitFor(() => expect(T(r, '.leaf-yi-tip')).toMatch(/家有孕妇，先别动[床灶]为什么/), { timeout: 8000 });
    expect(T(r, '.leaf-sum')).not.toMatch(/宜[^；。]*安[床灶]/);
    fireEvent.click([...r.container.querySelectorAll('.leaf-yi-tip button')].find((b) => b.textContent === '为什么')!);
    expect(T(r, '.leaf-preg-why').length).toBeGreaterThan(8);
  }, 30000);

  it('p28-10：「破日」点得开', async () => {
    const r = await page('2026-12-10'); // 12-22 又逢月忌，标签只写「逢月忌：大事另挑」（盲审六）
    fireEvent.click([...r.container.querySelectorAll('.leaf-tags button')].find((b) => /破日/.test(b.textContent!))!);
    expect(T(r, '.leaf-gz-say')).toMatch(/这天和这个月相冲/);
  }, 30000);

  it('p02-5、y3-T1、p16-9：下午 4 点看，已过的辰时不再排第一，写今天还能用哪个、非办不可的才挑', async () => {
    const r = await page('2027-01-23', { hour: 16 });
    await waitFor(() => expect(r.container.querySelector('.today-hours .zl-sum')).not.toBeNull(), { timeout: 8000 });
    expect(T(r, '.today-hours .zl-sum')).toMatch(/还能用|好钟点过了/);
    expect(T(r, '.today-hours .zl-sum')).not.toMatch(/最好平常办事挑辰时|，已过）/);
    cleanup();
    const b = await page('2026-12-22', { hour: 16 });
    await waitFor(() => expect(T(b, '.leaf-hours')).toMatch(/要办事就挑：?[申酉]+时/), { timeout: 8000 });
  }, 30000);

  it('p16-N3：宿曜页说黄历宜不宜，按我家算，和选日子同一个等级', async () => {
    const name = '一个人＋新房朝南（p16-N1）', j = JIAS[name], d = '2027-01-23';
    expect(pickTier('banjia', d, j, name)).toBe('平');
    location.hash = `#/tuisuan/suyao?d=${d}`;
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [j] }));
    const r = render(<SuyaoTool />);
    await waitFor(() => expect(r.container.textContent).toMatch(/办事以黄历为准：/), { timeout: 8000 });
    expect(/办事以黄历为准：[^。]*。/.exec(r.container.textContent!)![0]).not.toMatch(/宜[^，。；]*搬家/);
  }, 30000);

  it('v5-N11：出行推算看今天，过了的时辰不再推；看别的日子照列', async () => {
    vi.setSystemTime(new Date(2027, 0, 23, 16, 0));
    const go = async (d: string) => {
      cleanup();
      const r = render(<ChuxingTool />);
      const box = r.container.querySelector('input[type=date]') as HTMLInputElement;
      fireEvent.change(box, { target: { value: d } });
      fireEvent.click(await waitFor(() => { const b = [...r.container.querySelectorAll('button')].find((x) => /看这天|推算|查看|出行/.test(x.textContent ?? '') && x.type === 'submit') ?? r.container.querySelector('button[type=submit], .dj-go'); expect(b).toBeTruthy(); return b as HTMLButtonElement; }));
      await waitFor(() => expect(r.container.textContent).toMatch(/几点出发好(?!正在取)/), { timeout: 8000 });
      return /几点出发好(.*?)可以这样用/.exec(r.container.textContent!)!;
    };
    const today = await go('2027-01-23');
    // 第十一轮 p04-N5：剩下的钟点没有好的，直说过了，不说成「全天没有好时辰」、不叫人挑已经过去的
    expect(today[0]).toMatch(/今天的好时辰已经过了/);
    const later = await go('2027-01-25');
    expect(later[0]).not.toContain('已经过了');
  }, 30000);

  it('p39-N2：晚上 9 点，写明今晚 23 点起算明天的子时', async () => {
    const r = await page('2026-12-22', { hour: 21 });
    await waitFor(() => expect(T(r, '.today-hours')).toMatch(/今晚 23 点起算明天的子时/), { timeout: 8000 });
  }, 30000);
});

describe('p31-N3：产品名统一「问卦•黄历」（U+2022，前后不空格）', () => {
  it('源码、网页、日历订阅里没有别的写法', () => {
    const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = `${d}/${n}`; return statSync(p).isDirectory() ? (/node_modules|dist|fixtures/.test(p) ? [] : files(p)) : /\.(ts|tsx|html|json|css|swift|plist|strings)$/.test(n) ? [p] : []; });
    const off: string[] = [];
    for (const p of ['src', 'server', 'worker', 'public', '../../site', 'ios/App/App', 'ios/App/HuangliWidget'].filter((d) => { try { return statSync(d).isDirectory(); } catch { return false; } }).flatMap(files).concat('index.html')) {
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        // 分享图的文件名用短横，不算产品名
        for (const m of line.matchAll(/问[卦掛]\s*[·・‧.\-—|｜]?\s*[黄黃][历曆]|问[卦掛]\s+•\s*[黄黃][历曆]|问[卦掛]•\s+[黄黃][历曆]/g)) if (!/^\s*(\/\/|\*|\/\*)/.test(line) && !/问卦黄历-/.test(line)) off.push(`${p}:${i + 1} ${m[0]}`);
      });
    }
    expect(off).toEqual([]);
  });
});
