// @vitest-environment jsdom
/** 第三十三批第 5 组第二批（D-0047 第 155、158、159 条）：过世一百天以内、头一年的说法；通知一周最多两回说大事、有能办的事一定带好钟点；「我的」没到日子的给「换一天」；过年安排给年后哪天。资料全是虚构的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { oftenOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { calendarOf } from '../server/ical';
import { mineDays, nice } from '../src/domain/digest';
import { dayGood } from '../src/domain/goodHours';
import { JIE, jieKey } from '../src/domain/jieQuotes';
import { notices } from '../src/domain/remind';
import { noteHint, sameNote, sameSay, type Shuns } from '../src/domain/shun';
import { noBig, talkOf } from '../src/domain/talk';
import { CHONG } from '../src/domain/ganzhi';
import { add, see, setup, settle, store } from './one-voice/kit';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);

const JIA = { name: '我', single: true, birth: '1995-08-14' } as never;
let k = 0;
const now = (at: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(at)); };
const open = (at: string, hash: string, ls: Record<string, unknown> = {}, act?: (c: HTMLElement) => Promise<void> | void) => { now(at); return see(hash, { member: true, tag: `r405c${k++}`, jia: JIA, ls, act }); };
const Z = (s?: string | null) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');

describe('每天那条通知（D-0047 第 155、159 条）', () => {
  it('天天打开、隔天重排都一样：说大事的任七天最多两回，只在冲他的、月忌、杨公忌、诸事不宜那几天；有能办的事一定带好钟点', () => {
    const N = 200, days = mineDays(digestOf('2026-12-26', N + 16), () => undefined, { days: [] });
    for (const who of [[], ['子'], ['子', '卯']] /* 没填生日、一个人、两口子 */) for (const daily of ['08:00', '21:00']) {
      const talks = days.map((x) => { const hit = who.findIndex((z) => CHONG(x.g![1]) === z); return talkOf(x, undefined, { who: hit < 0 ? '' : ['你', '丈夫'][hit] }); });
      const said: string[] = [];
      let good = 0, timed = 0;
      for (let i = 0; i < N; i++) {
        const x = days[i], on = daily === '21:00' ? add(x.d, -1) : x.d;
        // 当天早上六点重排的那一份里，说这天的那条
        const n = notices({ daily }, `${on}T06:00`, { days: days.slice(i, i + 16), picked: [], talks: talks.slice(i, i + 16), past: talks.slice(Math.max(0, i - 8), i) }).find((v) => v.at === `${on}T${daily}`)!;
        const h = dayGood(x, daily === '08:00' ? 8 : undefined).h;
        if (nice(x.yi).length && h && !talks[i].mute && !talks[i].hold) { timed++; expect(n.body, x.d).toContain(h); }
        expect(n.body.length, `${x.d} ${n.body}`).toBeLessThanOrEqual(60);
        if (/吉利|好日子|日子好|平常事好办|平常的事不错|办点小事不错/.test(n.body)) good++;
        if (!/大事|要紧的事往后放/.test(n.body)) continue;
        said.push(x.d);
        expect(x.bad || /冲/.test(n.body), `${x.d} ${n.body}`).toBeTruthy();
      }
      for (let i = 0; i + 2 < said.length; i++) expect(add(said[i], 7) <= said[i + 2], said.slice(i, i + 3).join('、')).toBe(true);
      if (daily === '08:00' || who.length) expect(said.length, daily).toBeGreaterThan(12);
      expect(good).toBeGreaterThan(20);
      expect(timed).toBeGreaterThan(40);
    }
  }, 300_000);
  it('只去掉大事那半句，冲谁那句、别的话都留着', () => {
    expect(noBig('今天宜理发；大事另挑日子。也适合泡壶茶。')).toBe('今天宜理发。也适合泡壶茶。');
    expect(noBig('今天适合泡壶茶。要紧的大事别排今天。平常办事顺。')).toBe('今天适合泡壶茶。平常办事顺。');
    expect(noBig('今天冲你，大事换一天，平常过日子没影响。')).toBe('今天冲你，大事换一天，平常过日子没影响。');
  });
});

describe('元旦早上先说新年好（D-0047 第 179 条）', () => {
  it('「离除夕还有几天」哪一年都不占元旦，让一天；天数照新的那天', async () => {
    const { guonianIcs } = await import('../src/services/guonian'), { guonian } = await import('../src/domain/guonian');
    let hit = 0;
    for (let y = 2026; y < 2076; y++) {
      const today = `${y}-12-20`, g = guonian(today), x = guonianIcs(g, [], {}, today).find((v) => /^离除夕/.test(v.title));
      if (!x) continue; // 除夕早，十二月二十日以前已经说过
      expect(x.date).not.toMatch(/-01-01$/);
      expect(x.title).toBe(`离除夕还有 ${(Date.parse(g.eve) - Date.parse(x.date)) / 864e5} 天`);
      if (add(g.eve, -35).endsWith('-01-01')) { hit++; expect(x.date).toMatch(/-01-02$/); }
    }
    expect(hit).toBeGreaterThan(1);
  });
  it.each([
    ['什么都没填', {}],
    ['那天搬家', { 'huangli.picked.v1': { banjia: ['2027-01-01'] } }],
    ['三天后搬家', { 'huangli.picked.v1': { banjia: ['2027-01-04'] } }],
    ['那天交房租', { 'huangli.kept.v1': { next: [{ name: '房租', date: '2027-01-01', every: true }] } }],
    ['妈妈那天生日', { 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 1, d: 1, solar: true }] }],
    ['妈妈三天后生日', { 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 1, d: 4, solar: true, lead: 3 }] }],
  ] as [string, Record<string, unknown>][])('%s：头一条就有新年好；首页、小组件、订阅的日历同一天也是', async (who, ls) => {
    now('2026-12-30T10:00'); store({ jia: JIA, ls });
    const [{ myDigest }, { myTalks }, { planned }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind')]);
    const days = await myDigest(), xs = await planned({ daily: '08:00', picked: true, birth: true, fest: true, week: true, cut: true }, days, await myTalks(days));
    const first = xs.filter((x) => x.at.startsWith('2027-01-01'))[0];
    expect(first.at < '2027-01-01T12', first.at).toBe(true);
    expect(`${first.title}｜${first.body}`).toMatch(who === '什么都没填' ? /^周五.*｜元旦：新年头一天，跟家人朋友说声新年好。/ : /元旦：新年头一天，跟家人朋友说声新年好。/);
    expect(xs.filter((x) => x.at.startsWith('2027-01-01')).some((x) => /离除夕/.test(x.title + x.body))).toBe(false);
    expect(xs.find((x) => /离除夕/.test(x.title + x.body))!.at.slice(0, 10)).toBe(who === '那天搬家' ? '2027-01-03' /* 1月2日 早上先问搬得怎么样 */ : '2027-01-02');
    const p = await open('2027-01-01T09:00', '#/today', ls);
    await settle(p.el);
    expect(Z(p.el.textContent)).toContain('跟家人朋友说声新年好');
    const ics = calendarOf(new URLSearchParams('k=day'), new Date('2026-12-30T02:00:00Z'))!.replace(/\r?\n /g, '');
    expect(/BEGIN:VEVENT(?:(?!END:VEVENT)[\s\S])*DTSTART;VALUE=DATE:20270101(?:(?!END:VEVENT)[\s\S])*/.exec(ics)?.[0]).toContain('说声新年好');
  }, 120_000);
});

it('订阅的日历：大事那半句任七天最多两回，哪天取都一样，和通知同一处数', () => {
  const big = (at: string) => { const ics = calendarOf(new URLSearchParams('k=day'), new Date(`${at}T02:00:00Z`))!.replace(/\r?\n /g, ''); return new Map([...ics.matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)].map(([, v]) => [/DTSTART[^:]*:(\d{8})/.exec(v)![1], /大事/.test(/DESCRIPTION:(.*)/.exec(v)?.[1] ?? '')])); };
  const a = big('2026-12-26'), b = big('2027-01-06'), said = [...a].filter(([, v]) => v).map(([d]) => d.replace(/(\d{4})(\d\d)/, '$1-$2-')).sort();
  expect(a.size).toBe(35); expect(said.length).toBeGreaterThan(3);
  for (let i = 0; i + 2 < said.length; i++) expect(add(said[i], 7) <= said[i + 2], said.slice(i, i + 3).join('、')).toBe(true);
  for (const [d, v] of b) if (a.has(d)) expect(a.get(d), d).toBe(v);
});

describe('自己定的大事比小事要紧：倒数、好钟点都留，先减小事冒号后面那半句', () => {
  const at = (d: string, n: number) => add(d, -n), CLOCK = /\d+–\d+/;
  it('搬家定在哪天都一样：14 天、7 天、3 天、前一天，通知都说得到；原来有好钟点的，加上倒数还在；一条不过四十五个字', () => {
    const days = mineDays(digestOf('2026-12-26', 100), () => undefined, { days: [] }), bad: string[] = [];
    let n14 = 0;
    for (let i = 20; i < 80; i++) {
      const D = add('2026-12-26', i), start = `${add(D, -16)}T09:00`, on = days.filter((x) => x.d >= add(D, -16) && x.d <= add(D, 5));
      const go = (picked: { name: string; hash: string; date: string }[]) => notices({ daily: '08:00', picked: true }, start, { days: on, picked });
      const got = go([{ name: '搬家', hash: `#/pick?e=banjia&m=${D.slice(0, 7)}&d=${D}`, date: D }]), base = go([]);
      for (const n of [14, 7, 3, 1]) {
        const mine = got.filter((x) => x.at.startsWith(at(D, n))), text = mine.map((x) => `${x.title}。${x.body}`).join('\n');
        // 七天、前一天各有自己那条；三天的说在每天那句后面
        // 「七天前」自己单说的那条碰上周末会挪到别的日子，写的是响那天的数，查总表
        if (n === 7 ? !text.includes('搬家还有 7 天') /* 除夕到初三接在过年那句后面 */ && !got.some((x) => { const m = /搬家还有 (\d+) 天/.exec(x.title); return m && x.at.startsWith(at(D, Number(m[1]))) && Number(m[1]) < 11; }) : !text.includes(n === 1 ? '明天搬家' : `搬家还有 ${n} 天`)) bad.push(`${D} 前 ${n} 天：${text}`);
        const was = base.find((x) => x.daily && x.at.startsWith(at(D, n))), now1 = mine.find((x) => x.daily);
        if (was && now1 && CLOCK.test(was.body) && !CLOCK.test(now1.body)) bad.push(`${D} 前 ${n} 天，好钟点没了：${was.body} → ${now1.body}`);
        if (now1 && now1.body.length > Math.max(45, (was?.body.length ?? 0) + (was && was.body.length > 45 ? 11 : 0)) /* 正月初四那句自己就快占满，只添倒数 */) bad.push(`太长 ${now1.body}`);
        if (n === 14 && now1) n14++;
      }
    }
    expect(bad).toEqual([]);
    expect(n14).toBeGreaterThan(50);
  }, 300_000);
  it.each([14, 7, 3, 1])('首页、通知、小组件说的是同一个数：还有 %i 天', async (n) => {
    const D = '2027-01-12', day = add(D, -n), say = n === 1 ? '明天搬家' : `搬家还有 ${n} 天`, ls = { 'huangli.picked.v1': { banjia: [D] } };
    const p = await open(`${day}T07:00`, '#/today', ls);
    await settle(p.el);
    expect(Z(p.el.textContent)).toContain(Z(say));
    now(`${day}T07:00`); store({ jia: JIA, ls });
    const [{ myDigest }, { myTalks }, { planned, widgetJson }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind')]);
    const days = await myDigest(), all = await planned({ daily: '08:00', picked: true }, days, await myTalks(days));
    expect(all.filter((x) => x.at.startsWith(day)).map((x) => `${x.title}。${x.body}`).join('\n')).toContain(say);
    const w = (JSON.parse(widgetJson(days, day)) as { picks: { d: string; name: string }[] }).picks[0];
    expect([w.name, (Date.parse(w.d) - Date.parse(day)) / 864e5]).toEqual(['搬家', n]);
  }, 120_000);
});

describe('白事的家（D-0047 第 155 条）', () => {
  const SANG = { 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外婆', m: 11, d: 10, from: '2026-12-18' }] };
  const PUSH = /请客|宴客|理发|新衣|打扮|约人|约个|约朋友|聚|出去吃|见面顺|凑个局|机票|年夜饭的菜|春联|红包|拜年|新年好/;
  it('一百天以内：通知不劝请客、理发、买新衣、聚会，不催年夜饭、机票；每天那句照给；没有白事的照旧', async () => {
    const run = async (ls: Record<string, unknown>) => {
      const all: { d: string; s: string; daily: boolean }[] = [];
      for (const at of ['2026-12-24T10:00', '2027-01-20T10:00', '2027-02-18T10:00']) {
        now(at);
        store({ jia: JIA, ls });
        const [{ myDigest }, { myTalks }, { planned }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind')]);
        const days = await myDigest(), talks = await myTalks(days);
        all.push(...(await planned({ daily: '08:00', picked: true, birth: true, fest: true, week: true, cut: true }, days, talks)).filter((x) => x.at < '2027-03-27').map((x) => ({ d: x.at.slice(0, 10), s: `${x.at} ${x.title}｜${x.body}`, daily: !!x.daily })));
      }
      return all;
    };
    const sang = await run(SANG), none = await run({});
    expect(sang.filter((x) => PUSH.test(x.s)).map((x) => x.s)).toEqual([]);
    expect(sang.filter((x) => x.daily).length).toBeGreaterThan(40);
    expect(sang.find((x) => x.daily && x.d === '2027-01-01')!.s).toContain('元旦：新年头一天，放假歇一歇。');
    expect(sang.some((x) => /快过年了|过了腊八就是年/.test(x.s))).toBe(false);
    expect(none.find((x) => x.d === '2027-01-01')!.s).toContain('说声新年好');
    expect(none.find((x) => x.d === '2027-01-02')!.s).toContain('离除夕还有 34 天');
    expect(none.filter((x) => PUSH.test(x.s)).length).toBeGreaterThan(10);
  }, 600_000);
  it('首页跟着：元旦头一句只说放假，和通知同一句', async () => {
    const p = await open('2027-01-01T09:00', '#/today', SANG);
    await settle(p.el);
    const t = Z(p.el.querySelector('.leaf-sum')?.textContent);
    expect(t).toContain('元旦：新年头一天，放假歇一歇');
    expect(Z(p.el.textContent)).not.toContain('新年好');
    expect(t).not.toMatch(PUSH);
  }, 120_000);
});

it('「我的」：没到日子的给「换一天」，点了去换那一天；当天的才是「办完了」；提前办完的在点开的那一页', async () => {
  const words = (c: Element, n: string) => [...[...c.querySelectorAll('.home-rows li')].find((x) => x.textContent!.includes(n))!.querySelectorAll('button')].map((b) => Z(b.textContent));
  let hash = '';
  const p = await open('2026-12-29T10:00', '#/wode', { 'huangli.picked.v1': { kaoshi: ['2027-01-01'], banjia: ['2026-12-29'] }, 'huangli.picked.info.v1': { 'kaoshi|2027-01-01': { n: '高数考试' } } }, async (c) => {
    expect(words(c, '高数考试')).toEqual(['换一天']);
    fireEvent.click([...c.querySelectorAll('button')].find((b) => /去掉哪一件/.test(b.textContent ?? ''))!); // 「去掉」收在里面
    expect(words(c, '高数考试')).toEqual(['换一天', '去掉']);
    expect(words(c, '搬家')).toEqual(['办完了', '去掉']);
    fireEvent.click([...c.querySelectorAll('button')].find((b) => /高数考试.*换一天/.test(b.getAttribute('aria-label') ?? ''))!);
    hash = location.hash;
  });
  expect(hash).toBe('#/pick?e=kaoshi&m=2027-01&huan=2027-01-01');
  await settle(p.el);
  let t = '';
  await open('2026-12-29T10:00', '#/pick?e=kaoshi&m=2027-01&d=2027-01-01', { 'huangli.picked.v1': { kaoshi: ['2027-01-01'] }, 'huangli.picked.info.v1': { 'kaoshi|2027-01-01': { n: '高数考试' } } }, (c) => { t = Z(c.textContent); });
  expect(t).toContain('高数考试：已经办完了');
}, 180_000);

it('过年安排：除夕以前没有好日子的，给年后最近那天，点得到', async () => {
  const p = await open('2027-02-02T10:00', '#/guonian');
  await settle(p.el);
  const li = [...p.el.querySelectorAll('.home-rows li')].find((x) => /^搬家/.test(x.textContent!))!;
  expect(Z(li.textContent)).toMatch(/^搬家除夕以前没有好日子，已定好的照常搬。年后最近的是\d+月\d+日（周.）›$/);
  const d = /d=(\d{4}-\d{2}-\d{2})/.exec(li.querySelector('a')!.getAttribute('href')!)![1];
  expect(d > '2027-02-08').toBe(true); // 除夕到初三不推
  expect(oftenOf(d, 1, [{ e: 'banjia', zhu: { gz: '乙亥', one: '1' } }]).days[0].tiers[0].tier).toMatch(/吉/); // 1995年的是乙亥
}, 120_000);

it('除夕只引「除旧布新」；喜庆的节，头一句原话和白话都没有伤感、丧事的字', () => {
  expect(JIE.除夕[0].slice(2)).toEqual(['除者，除舊布新也', '除夕的「除」，是把旧的收走，换上新的。']);
  for (const n of ['春节', '元宵', '龙抬头', '七夕', '中秋', '重阳', '腊八', '小年', '除夕', '立春', '冬至']) for (const [, , yuan, say] of JIE[jieKey(n)!]) expect(yuan + say, n).not.toMatch(/[傷伤悲哭愁歎叹喪丧死亡鬼]|景促/);
});

describe('「顺不顺」那句话记过差不多的（D-0047 第 172 条）', () => {
  const N = (o: Record<string, [string, number]>) => Object.fromEntries(Object.entries(o).map(([d, [n, v]]) => [d, { n, v }])) as Shuns;
  it.each<[string, string, boolean]>([
    ['昨晚又梦见他', '梦见他', true], ['梦见一只猫', '昨晚梦见猫，追着我跑', true], ['梦到蛇在追我', '梦见被蛇咬了', true], ['又加班了', '加班', true], ['和老板吵架', '跟老板又吵架', true],
    ['梦见他', '和他吃火锅', false], ['今天很好', '今天很累', false], ['和朋友吃饭', '朋友没回消息', false], ['梦见考试', '梦见下雨', false], ['自己', '自己做饭', false],
  ])('%s／%s：%s', (a, b, yes) => { expect(sameNote(N({ '2027-01-05': [b, 1], '2027-01-08': [a, 0] }), '2027-01-08')).toBe(yes ? '2027-01-05' : undefined); });
  it('只说以前的、最近一回；长的引前十二个字，隔年带年份', () => {
    const all = N({ '2026-12-20': ['梦见他', -1], '2027-01-05': ['梦见他', 1], '2027-01-08': ['又梦见他', 0], '2027-01-10': ['梦见他', 0] });
    expect(sameNote(all, '2027-01-08')).toBe('2027-01-05');
    expect(sameSay(all, '2027-01-05', '2027-01-08')).toBe('上回记「梦见他」是1月5日，那天顺');
    expect(sameSay(all, '2026-12-20', '2027-01-08')).toBe('上回记「梦见他」是2026年12月20日，那天不顺');
    expect(sameSay(N({ '2027-01-05': ['梦见外婆在老房子里给我煮面吃', 0] }), '2027-01-05', '2027-01-08')).toBe('上回记「梦见外婆在老房子里给我煮…」是1月5日，那天平常');
  });
  it('存下以后才说上回哪天，点了去那天；没有差不多的不说；梦也能记的提示字只在 App 晚上', async () => {
    let done = 0;
    await open('2027-01-08T20:00', '#/today', { 'huangli.shun.v1': { '2027-01-05': { v: 1, n: '梦见他' }, '2027-01-08': { v: 0 } } }, async (c) => {
      const input = c.querySelector<HTMLInputElement>('.shun-note input')!, same = () => c.querySelector('.shun-same');
      expect(input.placeholder).toBe('写一句，明年今天给你看'); // 网页另有「昨晚做了梦？记一句」
      fireEvent.change(input, { target: { value: '昨晚又梦见他' } });
      expect(same()).toBeNull();
      fireEvent.submit(input.form!); await settle(c);
      expect(Z(same()!.textContent)).toBe('上回记「梦见他」是1月5日，那天顺›');
      expect(same()!.getAttribute('href')).toBe('#/today?d=2027-01-05');
      fireEvent.change(input, { target: { value: '下班看了电影' } });
      fireEvent.submit(input.form!); await settle(c);
      expect(same()).toBeNull();
      done++;
    });
    expect(done).toBe(1);
    expect(noteHint(true)).toBe('昨晚梦见什么，也能记');
  }, 120_000);
});
