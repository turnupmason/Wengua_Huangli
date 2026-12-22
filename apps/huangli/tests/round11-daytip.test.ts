import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import { feedAnswer } from '../server/ical';
import { dayFacts } from '../server/yuxiaji';
import { EVENT_LIST, type AlmanacLeafData, type EventId } from '../src/domain/almanacShared';
import { JISI, XIEJI_SMALL, YAO_SMALL } from '../src/domain/dayTip';
import { mineDays, type DigestDay } from '../src/domain/digest';
import { notices } from '../src/domain/remind';
import { widgetJson } from '../src/services/remind';

vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async () => {} }) }));

/** 第十一轮（r01、r03、r04、r07、r38、r39）：没有大事可办的日子写一件当天做得了的小事，相邻两天不同句。从 2026-12-23 起 400 天逐天看。 */
const FROM = '2026-12-23';
const leaves = new Map<string, AlmanacLeafData>();
const leafFor = (d: string) => leaves.get(d) ?? (leaves.set(d, leafAnswer(d)), leaves.get(d)!);
let xs: DigestDay[];
beforeAll(() => { xs = digestOf(FROM, 400, undefined, leafFor); }, 300_000);

const KIND = new Map([...XIEJI_SMALL, JISI, ...YAO_SMALL.flat()].flatMap((x) => x.t.map((t) => [t, x] as const)));
/** 402 宽、15 号字，一行约 24 个字；数字、标点窄的按半个多算。 */
const wide = (s: string) => [...s].reduce((n, c) => n + (c > '\u2e80' ? 1 : 0.55), 0);
/** 短题、正文里真说出来的小事（宜两件以上的不说小事）。 */
const told = (x: DigestDay) => (x.yi.length > 1 ? undefined : x.p);

describe('当天能做的一件小事', () => {
  it('每句都是书里当天的宜：《协纪》月表这一天、《宿曜经》这一天的星期', () => {
    const read = (f: string) => JSON.parse(readFileSync(`../../docs/sources/data/${f}`, 'utf8'));
    const yue = read('B007-yuebiao.json').months;
    const yao = read('B056-tables.json').qiyao_P12_P14_P27_P30;
    const books = new Set<string>();
    for (const x of xs) {
      const { book, q } = x.p;
      if (!q) { expect(book, x.d).toBeUndefined(); expect(x.p.s, x.d).toMatch(/\d+–\d+ 点之间$|^上班、平常出门照常，属.的慢半拍$/); continue; }
      books.add(book!);
      if (book === '协纪辨方书') expect(yue[dayFacts(x.d).monthNo].日[x.g].宜, `${x.d} ${q}`).toContain(q);
      else {
        const day = '日月火水木金土'[new Date(`${x.d}T00:00:00Z`).getUTCDay()];
        expect(['juanshang_P12_P14', 'juanxia_P27_P30'].some((k) => yao[k][day].yi.some((v: string) => v.includes(q))), `${x.d} ${day} ${q}`).toBe(true);
      }
    }
    expect([...books].sort()).toEqual(['协纪辨方书', '宿曜经']);
  });

  it('不和当天的忌冲突：相干的事合看都不是凶、忌栏没有它；话里也不提忌栏里的事', () => {
    const SAY: Partial<Record<EventId, RegExp>> = { titou: /理发|剪头发|修修刘海/, muyu: /洗头|洗个头|泡澡|洗澡/, qiuyi: /看病|医生|体检|小毛病/, shoucai: /收账|报销|结账|该收的/, caiyi: /补衣|缝缝补补|针线|扣子|裤脚/, yanke: /朋友|亲戚/, zaizhong: /种花|种菜|花盆|栽|新土/, jisi: /上香|上炷香|祖先|神位/, ruxue: /听课|没听的课/, zaojiu: /酒/, diaoyu: /鱼/, nibi: /墙/, zaochuang: /家具/ };
    const LABEL = new Map(EVENT_LIST.map((e) => [e.id, e.label]));
    const off: string[] = [];
    for (const x of xs) {
      const leaf = leafFor(x.d);
      for (const id of KIND.get(x.p.t)?.ids ?? []) if (/凶/.test(leaf.tiers![id] ?? '') || leaf.ji.includes(LABEL.get(id)!)) off.push(`${x.d} ${x.p.t} ${id}`);
      for (const [id, re] of Object.entries(SAY) as [EventId, RegExp][]) if ((leaf.ji.includes(LABEL.get(id)!) || /凶/.test(leaf.tiers![id] ?? '')) && re.test(`${x.p.t}${x.p.s}`)) off.push(`${x.d} 忌${LABEL.get(id)}，却说「${x.p.t}｜${x.p.s}」`);
    }
    expect(off).toEqual([]);
  });

  it('相邻两天短题、正文都不同；任意七天同一件小事最多两次', () => {
    for (let i = 1; i < xs.length; i++) { expect(xs[i].t, xs[i].d).not.toBe(xs[i - 1].t); expect(xs[i].s, xs[i].d).not.toBe(xs[i - 1].s); }
    const kind = xs.map((x) => { const p = told(x); return p && (KIND.get(p.t)?.t[0] ?? p.t); });
    kind.forEach((k, i) => { if (k) expect(kind.slice(Math.max(0, i - 6), i + 1).filter((v) => v === k).length, `${xs[i].d} ${k}`).toBeLessThanOrEqual(2); });
  });

  it('话短：小事 10–22 字，短题两行放得下小组件，每句不超过两行；没有吓人的话、行话', () => {
    for (const x of xs) {
      expect(x.p.s.length, x.p.s).toBeGreaterThanOrEqual(10);
      expect(wide(x.p.s), x.p.s).toBeLessThanOrEqual(22); // 数字按半个字算：钟点和今日页一样全列，可能有两三段
      expect(wide(x.t), x.t).toBeLessThan(15); // 三段钟点 14.25：小组件两行、字可缩到 0.75，放得下
      for (const s of x.s.split('。')) expect(wide(s), s).toBeLessThanOrEqual(48);
      expect(`${x.t}${x.s}`, x.d).not.toMatch(/诸事不宜|大凶|凶|别出门|破日|月破|月忌|杨公|逢|缓一缓|——|运/);
    }
  });

  it('没有大事可办的日子先说小事，大事另挑放后面', () => {
    const none = xs.filter((x) => !x.yi.length);
    expect(none.length).toBeGreaterThan(100);
    for (const x of none) {
      const s = x.s.slice(x.e?.length ?? 0);
      expect(s.startsWith(`${x.p.s}。`), x.s).toBe(true);
      if (x.ji.length) expect(s.indexOf('大事另挑'), x.s).toBeGreaterThan(0);
    }
  });

  it('从哪天算起都是同一句', () => {
    const at = (d: string) => xs.find((x) => x.d === d);
    for (const from of ['2027-01-05', '2027-03-18']) for (const x of digestOf(from, 8, undefined, leafFor)) expect(x).toEqual(at(x.d));
  });
});

describe('小组件、提醒、日历订阅都是这一句', () => {
  it('2026-12-25', () => {
    const x = xs.find((v) => v.d === '2026-12-25')!;
    expect(x.t).toBe('适合打扫归置');
    const w = JSON.parse(widgetJson([x], x.d)).days[0];
    expect([w.t, w.yi]).toEqual([x.t, [x.p.s]]); // 中号小组件只有宜那一行
    expect(notices({ daily: '08:00' }, '2026-12-24T09:00', { days: [x], picked: [], gods: [] })[0].body.startsWith(x.s)).toBe(true);
    // 「办事挑 15–17 点」那种日子，提醒后面不再接一遍好时辰
    const y = xs.find((v) => v.d === '2026-12-28')!;
    expect(notices({ daily: '08:00' }, '2026-12-27T09:00', { days: [y], picked: [], gods: [] })[0].body).toMatch(/^(?!.*好时辰).*点之间/s);
    const ics = feedAnswer('/api/almanac/cal.ics', new URLSearchParams({ k: 'day' }), new Date('2026-12-23T02:00:00Z'), leafFor)!.body.replace(/\r?\n[ \t]/g, '');
    expect(ics).toContain(x.t);
    expect(ics).toContain(x.p.s);
  }, 60_000);
});

describe('填了我家的', () => {
  const day = (d: string) => xs.find((x) => x.d === d)!;
  it('小事按我家是凶的，换成钟点、属相那句；宜的事都不算吉的，改说小事', () => {
    const med = xs.find((x) => !x.yi.length && x.p.k)!;
    const [m] = mineDays([med], (_, l) => (l === med.p.k ? '凶' : undefined));
    expect(m.p.q).toBeUndefined();
    expect(`${m.t}${m.s}`).not.toContain(med.p.s);
    expect(m.t).toBe(m.p.t);
    const good = day('2027-01-08');
    const [n] = mineDays([good], (_, l) => (good.yi.includes(l) ? '平' : undefined));
    expect([n.yi, n.j, n.t]).toEqual([[], undefined, n.p.t]);
    expect(n.s).not.toMatch(/吉利的一天|宜/);
  });
  it('下个吉利的日子跳过按我家不算吉的那天', () => {
    const some = xs.slice(xs.indexOf(day('2027-01-07')), xs.indexOf(day('2027-01-12')));
    const out = mineDays(some, (d) => (d === '2027-01-08' ? '平' : undefined));
    expect(some[0].s).toContain('下个吉利的日子是1月8日');
    expect(out[0].s).toContain('下个吉利的日子是1月11日');
  });
  it('没取到等级的照原样', () => { const some = xs.slice(0, 30); expect(mineDays(some, () => undefined).map((x) => x.t)).toEqual(some.map((x) => x.t)); });
});
