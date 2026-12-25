// @vitest-environment jsdom
/**
 * 30 天重走第十一批第 14 组：早晚那句、睡前的老黄历小问题（r35h-1、N36h-1、N36h-3、35h-8、N36h-6、N36h-7、35h-6）。
 * 照手机里真排出来的那些条念，不另拼。资料全是虚构的。OUT=文件 把每一晚的原文写出来看。
 */
process.env.TZ = 'Asia/Shanghai';
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { leafAnswer } from '../server/almanac';
import { showLabel } from '../src/domain/almanacShared';
import { nice } from '../src/domain/digest';
import { plus } from '../src/domain/familyDays';
import { bigBad, goodYi, jiLead, jiShown, smallMissing } from '../src/domain/plain';
import type { Talk } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';
import { homeNow } from '../src/services/digest';
import { setLastEvent } from '../src/services/picked';
import { syncRemind } from '../src/services/remind';
import { useMyLeaf } from '../src/ui/common';
import { LeadSay } from '../src/ui/LeadSay';
import { FROM, phone, server } from './round13-M-walk';
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices = o.notifications; } } }));

const ME = '2006-08-17', TA = { 'huangli.ta.v1': { name: '小鹿', birth: '2005-10-10' } };
const GO = { 'huangli.picked.v1': { chuxing: ['2027-01-21'] }, 'huangli.picked.info.v1': { 'chuxing|2027-01-21': { a: '2026-12-23' } } };
const FAM = { 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 12, d: 12 }, { id: 'b', kind: 'ji', name: '外婆', m: 11, d: 28, from: '2019-12-23' }] };
type Who = { birth?: string; ls?: Record<string, unknown> };
const WHO: Record<string, Who> = {
  只有自己: { birth: ME }, 有对象: { birth: ME, ls: TA }, 有定好的事: { birth: ME, ls: GO }, 记着家人: { birth: ME, ls: FAM },
  三十岁上班的: { birth: '1996-08-12' }, 没填生日: {},
};
interface Rung { at: string; title: string; body: string; hash: string; daily: boolean }
/** 走 n 天，隔几天开一次 App，收真响过的那些条。 */
async function rang(who: Who, daily: string, n: number, opens = [0, 1, 2, 4, 6, 9, 13, 15, 19, 20, 25, 28, 34, 41, 48, 55]): Promise<Rung[]> {
  localStorage.clear();
  if (who.birth) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, birth: who.birth }] }));
  for (const [k, v] of Object.entries(who.ls ?? {})) localStorage.setItem(k, JSON.stringify(v));
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily, picked: true, birth: true }));
  phone.notices = [];
  const out: Rung[] = [];
  let was = '';
  for (const o of [...opens.filter((x) => x < n), n]) {
    const now = `${plus(FROM, o)}T22:30`;
    out.push(...phone.notices.map((x) => ({ at: new Date(x.schedule.at.getTime() + 8 * 36e5).toISOString().slice(0, 16), title: x.title, body: x.body, hash: String(x.extra?.hash ?? ''), daily: !!x.extra?.daily })).filter((x) => x.at > was && x.at <= now).sort((a, b) => a.at.localeCompare(b.at)));
    was = now;
    vi.setSystemTime(new Date(now));
    await syncRemind();
  }
  return out;
}
const put = (s: string) => { if (process.env.OUT) appendFileSync(process.env.OUT, `${s}\n`); };
/** 叫他别办的话（r35h-1 数的那几种）。 */
const NO = /另挑|往后放|换一天|不赶(今|明)天|别排|改天|过几天再|不宜/;
/** 叫他可以办的话。 */
const GOOD = /宜|合适|适合|不错|可以|正好|安排上/;

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); server(); location.hash = '#/today'; });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe.runIf(process.env.OUT)('早上那条念一遍', () => {
  it.each(Object.keys(WHO))('%s', async (who) => {
    const all = (await rang(WHO[who], '08:00', 29)).filter((x) => /T0[78]/.test(x.at)).slice(0, 28);
    put(`\n==== 早上 ${who}`);
    for (const x of all) put(`${x.at.slice(5, 10)}｜${x.body.length}｜${NO.test(x.body) ? '别' : '　'}｜${x.title}｜${x.body}`);
  }, 120_000);
});
/** 每天一句里不许再有的后半句：点开同一天首页写着「大事最好另挑日子」，忌栏八件（D-0047 第 119 条，三个人报）。 */
const TAIL = /别的(都)?(不用操心|不受影响|不用管|照常办)|不用多想|过平常的一天就好/;

describe('每晚那条：先说明天合适做什么，三种情况才叫他别办（r35h-1）', () => {
  it.each(Object.keys(WHO))('28 晚：%s', async (who) => {
    const all = (await rang(WHO[who], '21:00', 29)).filter((x) => x.at.endsWith('T21:00')).slice(0, 28);
    const len = all.map((x) => x.body.length), no = all.filter((x) => NO.test(x.body)), far = all.filter((x) => /出远门[^。]*(另挑|往后|换一天|不赶|别排)/.test(x.body));
    put(`\n==== ${who}｜${all.length} 晚｜叫别办 ${no.length}｜说出远门往后放 ${far.length}｜平均 ${Math.round(len.reduce((a, b) => a + b, 0) / len.length)} 字｜最长 ${Math.max(...len)} 字`);
    for (const x of all) put(`${x.at.slice(5, 10)}｜${x.body.length}｜${NO.test(x.body) ? '别' : '　'}｜${x.title}｜${x.body}`);
    expect(all.length).toBeGreaterThan(26);
    // 叫他别办的不超过三成（原来 28 晚里 22 晚）；出远门定好了的、没说要走的，都不劝他往后放
    expect(no.length / all.length, no.map((x) => `${x.at} ${x.body}`).join('\n')).toBeLessThanOrEqual(0.3);
    expect(far).toEqual([]);
    expect(all.map((x) => x.body).join('')).not.toMatch(/开业|签约/); // 没开店、没说要签约的，不天天听（r03h-3）
    expect(all.map((x) => x.body).join('')).not.toMatch(TAIL);
    for (const x of all) {
      expect(x.body.length, `${x.at} ${x.body}`).toBeLessThanOrEqual(45);
      expect(x.body, x.at).not.toMatch(/还有 \d+ 天/); // 晚上不倒数：同一天早上说过了
      if (!/点开看。/.test(x.body)) continue;
      expect(x.body, x.at).toMatch(/明天/); // 说明天的话，字上要有「明天」（D-0047 第 116 条）
      // 有那个问题的晚上只有两句，问题在最后
      expect(x.body, x.at).toMatch(/^[^。？]+。?[^。？]*(，[^。？]+)*？点开看。$/);
      expect((x.body.match(/[。？]/g) ?? []).length, `${x.at} ${x.body}`).toBeLessThanOrEqual(3);
    }
    expect(all.filter((x) => /点开看。$/.test(x.body)).length).toBeGreaterThan(2);
  }, 120_000);

  it('这三天在看签约的，明天忌栏正点着签约，那晚说一声；看过四天了、定好了、瞒着的不说', async () => {
    const hitOf = (re: RegExp) => { const d = Array.from({ length: 90 }, (_, i) => plus(FROM, i + 1)).find((v) => { const j = leafAnswer(v).ji; return j.some((x) => re.test(x)) && !j.some((x) => /大事|诸事|月忌|杨公|破/.test(x)); }); expect(d, String(re)).toBeTruthy(); return d!; };
    const say = async (hit: string, seen: number, e: 'qiyue' | 'qiuyi' = 'qiyue', ls: Record<string, unknown> = {}) => {
      const eve = plus(hit, -1);
      localStorage.clear();
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, birth: '1996-08-12' }] }));
      localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '21:00' }));
      for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v));
      vi.setSystemTime(new Date(`${plus(eve, -seen)}T10:00`));
      setLastEvent(e);
      vi.setSystemTime(new Date(`${eve}T20:00`));
      phone.notices = [];
      await syncRemind();
      return phone.notices.find((x) => x.schedule.at.getTime() === Date.parse(`${eve}T21:00:00+08:00`))?.body ?? '';
    };
    const d = hitOf(/^签约/), OFF = /签约(最好|的，)?(另挑日子|换一天|往后放一放|不赶明天|别排明天|改天|过几天再说)。/;
    expect(await say(d, 0)).toMatch(OFF);
    expect(await say(d, 5)).not.toMatch(/签约/);
    expect(await say(d, 0, 'qiyue', { 'huangli.picked.v1': { qiyue: ['2027-03-29'] } })).not.toMatch(OFF);
    const sick = hitOf(/看病|求医/);
    expect(await say(sick, 0, 'qiuyi')).not.toMatch(/看病|求医|医/);
  }, 60_000);
});

/** 首页那天写什么：头一句整句，和忌栏（大事都不宜的那天是一行大字）。和撕页同一份料、同一个取法。 */
type Mine = NonNullable<ReturnType<typeof useMyLeaf>>;
function Say({ d, on }: { d: string; on: (t: Talk, l: Mine) => void }) { const l = useMyLeaf(d); return l && <LeadSay leaf={{ ...l, tiers: l.all }} tiers={l.tiers} gone={l.gone} onSay={(t) => on(t, l)} />; }
const homeOf = async (d: string) => {
  vi.setSystemTime(new Date(`${d}T07:30`));
  let got: { t: Talk; l: Mine } | undefined;
  const r = render(<Say d={d} on={(t, l) => { got = { t, l }; }} />);
  await waitFor(() => expect(got).toBeTruthy(), { timeout: 25_000, interval: 5 });
  r.unmount();
  const { t, l } = got!;
  return { lead: leadLine(t, l, goodYi(l.yi, l.tiers), l.tiers, '今天', { home: homeNow(d) }), all: bigBad(l.ji) ? jiLead(l.tiers) : '', ji: [...smallMissing(l.ji, l.tiers), ...jiShown(l)].map((x) => showLabel(x)) };
};

describe('60 天：每一条拿首页同一天的忌对一遍（N36h-1，和 N32-20、N34h-1 同一条）', () => {
  it.each(['只有自己', '有对象', '记着家人'])('%s', async (who) => {
    const w = WHO[who];
    let told = 0, named = 0;
    const ring = async (now: string, daily: string) => {
      localStorage.clear();
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, birth: w.birth }] }));
      for (const [k, v] of Object.entries(w.ls ?? {})) localStorage.setItem(k, JSON.stringify(v));
      localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily, picked: true, birth: true }));
      vi.setSystemTime(new Date(now));
      phone.notices = [];
      await syncRemind();
      return new Map(phone.notices.map((x) => [new Date(x.schedule.at.getTime() + 8 * 36e5).toISOString().slice(0, 16), x]));
    };
    let night = new Map<string, (typeof phone.notices)[number]>(), early = night;
    for (let i = 1; i <= 60; i++) {
      const day = plus(FROM, i), eve = plus(day, -1);
      if (i % 12 === 1) { night = await ring(`${eve}T20:30`, '21:00'); early = await ring(`${eve}T20:30`, '08:00'); } // 十二天开一次 App
      const a = early.get(`${day}T08:00`) ?? early.get(`${day}T07:00`), b = night.get(`${eve}T21:00`) ?? night.get(`${eve}T20:00`);
      const { lead, all, ji } = await homeOf(day), names = [...new Set(ji.flatMap((x) => [x, ...nice([x])]))];
      put(`${day}｜首页：${lead}｜忌：${all || ji.join('、')}\n　早：${a?.title}｜${a?.body}\n　前一晚：${b?.title}｜${b?.body}`);
      expect(a, `${who} ${day} 早上没排上`).toBeTruthy(); expect(b, `${who} ${eve} 晚上没排上`).toBeTruthy();
      for (const x of [a!, b!]) {
        const why = `${who} ${day}\n通知：${x.body}\n首页：${lead}\n忌：${all || ji.join('、')}`;
        expect(x.body, why).not.toMatch(TAIL);
        // 说能做的，首页不能写着忌
        for (const v of x.body.split(/[。；]/)) if (GOOD.test(v) && !NO.test(v)) { named++; expect(names.filter((j) => v.includes(j)), `${why}\n这句：${v}`).toEqual([]); }
        // 说大事一件都别办的，首页不能写「还能办」
        if (/(^|[。，；])(要紧的)?大事(最好)?(另挑|换一天|往后|不赶|别排|改天|过几天)/.test(x.body) && !/冲你/.test(x.body)) { told++; expect(lead, why).not.toMatch(/还能办/); }
      }
      // 首页叫他大事另挑的，早上那条是同一个意思，不能只说今天适合做什么；过年四天、家里有事的只说那件事
      if (/大事(最好)?(别专门挑|另挑)/.test(lead) && /^周/.test(a!.title) && !/除夕|正月初[一二三]/.test(a!.title)) expect(a!.body, `${who} ${day}\n通知：${a!.body}\n首页：${lead}`).toMatch(NO);
      // 前一晚叫他别办的，明天首页真是大事都不宜，或者冲他
      if (NO.test(b!.body)) expect(`${all}${lead}`, `${who} ${day}\n前一晚：${b!.body}\n首页：${lead}\n忌：${all || ji.join('、')}`).toMatch(/大事(都|多半)不宜|冲你/);
    }
    expect(told).toBeGreaterThan(15); expect(named).toBeGreaterThan(60);
  }, 300_000);

  it('全库没有那几句了：提醒、订阅的日历、首页都从 talk.ts bigOff 取', () => {
    const src = ['src', 'server'].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`)).map((f) => [f, readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')] as const);
    expect(src.length).toBeGreaterThan(200);
    expect(src.filter(([, t]) => /别的(都)?(不用操心|不受影响|不用管)/.test(t)).map(([f]) => f)).toEqual([]);
  });
});
