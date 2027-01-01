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
import { dayFacts } from '../server/yuxiaji';
import { showLabel } from '../src/domain/almanacShared';
import { jianTips, XIEJI_SMALL, YAO_SMALL } from '../src/domain/dayTip';
import { nice } from '../src/domain/digest';
import { plus } from '../src/domain/familyDays';
import { forMe, isYoung, YOUNG_SAY } from '../src/domain/forMe';
import { bigBad, goodYi, jiLead, jiShown, smallMissing } from '../src/domain/plain';
import { DAY_TIP, YOUNG_TIP, type Talk } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';
import { whyAsk } from '../src/domain/whyAsk';
import { homeNow } from '../src/services/digest';
import { setLastEvent } from '../src/services/picked';
import { syncRemind } from '../src/services/remind';
import { useMyLeaf } from '../src/ui/common';
import { LeadSay } from '../src/ui/LeadSay';
import { see, setup, tap, tick } from './one-voice/kit';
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
    let told = 0, named = 0; const off: number[] = [];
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
      // 首页叫他大事另挑的，早上那条七天里最多说两回，冲他的照说（D-0047 第 155 条；原来天天都得说）。不说的那几天，上面那道照样管：说能做的，首页不能写着忌
      if (NO.test(a!.body) && /^周/.test(a!.title)) { off.push(i); expect(lead, `${who} ${day}\n通知：${a!.body}\n首页：${lead}`).toMatch(new RegExp(`${NO.source}|别(专门|特意)挑`)); if (!/冲你/.test(a!.body)) expect(off.filter((v) => i - v < 7).length, `${who} ${day}\n${a!.body}`).toBeLessThanOrEqual(2); }
      // 前一晚叫他别办的，明天首页真是大事都不宜，或者冲他
      if (NO.test(b!.body)) expect(`${all}${lead}`, `${who} ${day}\n前一晚：${b!.body}\n首页：${lead}\n忌：${all || ji.join('、')}`).toMatch(/大事(都|多半)不宜|冲你/);
    }
    expect(told).toBeGreaterThan(4); expect(off.length).toBeGreaterThan(6); expect(named).toBeGreaterThan(60);
  }, 300_000);

  it('全库没有那几句了：提醒、订阅的日历、首页都从 talk.ts bigOff 取', () => {
    const src = ['src', 'server'].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`)).map((f) => [f, readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')] as const);
    expect(src.length).toBeGreaterThan(200);
    expect(src.filter(([, t]) => /别的(都)?(不用操心|不受影响|不用管)/.test(t)).map(([f]) => f)).toEqual([]);
  });
});

describe('冒号前后不说同一遍（N36h-7）', () => {
  /** 去掉「适合」、叠字和虚的几个字，剩下的挨着两个字一对。 */
  const core = (s: string) => s.replace(/^适合/, '').replace(/[，、。；「」]/g, ' ').replace(/(.)\1/g, '$1').replace(/[个点一你的了着下把过]/g, '');
  const twice = (t: string, s: string) => { const a = core(t), b = core(s); return Array.from({ length: a.length - 1 }, (_, i) => a.slice(i, i + 2)).filter((g) => !g.includes(' ') && b.includes(g)); };
  it('认得出报上来的那两句', () => {
    expect(twice('适合看看长辈', '去看看长辈，陪着吃顿饭')).toContain('长辈');
    expect(twice('适合定个小目标', '定个小目标，这周就能做到的')).toContain('目标');
  });
  it('每天那件小事，短题里的词后半句不再说一遍；晚上说明天也通', () => {
    const all = [...XIEJI_SMALL, ...YAO_SMALL].flatMap((x) => x.t.map((t, i) => [t, x.s[i]])).concat([...'建除满平定执破危成收开闭'].flatMap((j) => jianTips(j).map((x) => [x.t, x.s])), [...DAY_TIP, ...YOUNG_TIP].map((x) => [x.t, x.s]));
    expect(all.length).toBeGreaterThan(110);
    for (const [t, s] of all) {
      expect(twice(t, s), `${t}：${s}`).toEqual([]);
      expect(s.length, `${t}：${s}`).toBeGreaterThanOrEqual(9); expect(s.length, `${t}：${s}`).toBeLessThanOrEqual(17);
      expect(s, t).not.toMatch(/去年今天|昨天/); // 前一晚把「今天」换成「明天」，「去年明天在做什么」就错了
    }
  });
});

describe('不满二十五岁的：不叫约师傅、打理花草、做家里的小活（35h-6）', () => {
  const OLD = /师傅|花草|绿植|浇浇花|阳台|院子|家具|桌椅|修修(补补|坏)|堵漏|储物|家用|菜市场|买菜|领导|上级|客户|汇报|报销|看房|车和房|家里的小/;
  const days = Array.from({ length: 366 }, (_, i) => plus(FROM, i)), memo = new Map<string, ReturnType<typeof leafAnswer>['tiers']>();
  const tiers = (d: string) => { if (!memo.has(d)) memo.set(d, leafAnswer(d).tiers); return memo.get(d) ?? {}; };
  it('四格一年里一句都没有，备的那句也没有；同一句隔二十天以上；三十岁的一句没动', () => {
    for (const birth of ['2006-08-17', '2003-02-09']) {
      const last = new Map<string, number>();
      let own = 0;
      days.forEach((d, n) => {
        if (!isYoung(birth, d)) return;
        const f = forMe(birth, d, tiers(d))!;
        for (const x of f.items) {
          expect(`${x.say.startsWith('两') ? '' : x.say}｜${x.alt ?? ''}`, `${d} ${x.name}`).not.toMatch(OLD);
          if (!YOUNG_SAY[x.kind].includes(x.say)) continue;
          own++;
          expect(n - (last.get(x.say) ?? -99), `${d} ${x.say}`).toBeGreaterThanOrEqual(20);
          last.set(x.say, n);
        }
      });
      expect(own).toBeGreaterThan(100);
    }
    const young = new Set(Object.values(YOUNG_SAY).flat());
    for (const d of days) for (const x of forMe('1996-08-12', d, tiers(d))!.items) expect(young.has(x.say), `${d} ${x.say}`).toBe(false);
    for (const [k, xs] of Object.entries(YOUNG_SAY)) { expect(new Set(xs).size, k).toBeGreaterThanOrEqual(21); for (const s of xs) expect(s.length, s).toBeLessThanOrEqual(11); }
    expect([isYoung('2002-01-05', '2027-01-05'), isYoung('2002-01-06', '2027-01-05')]).toEqual([false, true]);
  }, 120_000);
  it('早晚那句 60 天：没有那几样，隔三差五是约饭、拍照、抢票，不默认在念书；三十岁的还是原来那些', async () => {
    const YOUNG = /收个尾|外语|新剧|日程|抢票|约个饭|约顿饭|图书馆|视频|打球|球|奶茶|同学|拍|题|歌|课|简历|骑|书包|社团|咖啡|公园|夜市/;
    for (const daily of ['08:00', '21:00']) {
      const all = (await rang(WHO.只有自己, daily, 60)).filter((x) => /农历/.test(x.title));
      expect(all.length).toBeGreaterThan(50);
      if (process.env.OUT) for (const x of all) put(`二十岁 ${x.at}｜${x.body}`);
      for (const x of all) expect(x.body, x.at).not.toMatch(OLD);
      expect([...YOUNG_TIP.map((x) => x.t + x.s), ...Object.values(YOUNG_SAY).flat()].filter((s) => /作业|单词|课|题|约同学|学长|学生|教材|论文/.test(s))).toEqual([]); // 38i-7
      expect(all.filter((x) => YOUNG.test(x.body)).length, daily).toBeGreaterThan(12);
      const tips = new Set(YOUNG_TIP.map((x) => x.t));
      for (const x of (await rang(WHO.三十岁上班的, daily, 60))) expect([...tips].filter((t) => x.body.includes(t)), x.at).toEqual([]);
    }
  }, 240_000);
});

describe('老黄历小问题：写明哪本书、分段、接着能看老书（N36h-3、35h-8、N36h-6）', () => {
  it('一年多里每一问的答案都有书名；交节那天补一句为什么一早就是新的月，和页面上写的同一个月', () => {
    const seen = new Set<string>();
    for (let d = '2026-12-24'; d < '2028-02-10'; d = plus(d, 1)) {
      const l = leafAnswer(d), x = whyAsk(l.lunarLabel, l.jieqi, dayFacts(plus(d, 1)).jieqi, l.jianchu, { y: l.yearGanzhi, m: l.monthGanzhi });
      if (!x) continue;
      seen.add(x.q.replace(/交../, '交').replace(/是..前一天/, '前一天'));
      expect(x.a, `${d} ${x.q}`).toMatch(/《(协纪辨方书|星历考原)》/);
      for (const s of [x.a, x.more ?? '']) { expect(s, d).not.toMatch(/。$/); expect(s.length, `${d} ${s}`).toBeLessThanOrEqual(90); }
      if (/^今天交/.test(x.q)) expect(x.more, d).toBe(l.jieqi === '立春' ? `老黄历交节那天，整天都写新的年、新的月，所以上面写的是${l.yearGanzhi}年、${l.monthGanzhi}月；只有挑时辰才分交节前、交节后` : `老黄历交节那天，整天都写新的月，所以上面写的是${l.monthGanzhi}月；只有挑时辰才分交节前、交节后`);
      if (process.env.OUT) put(`问 ${d}｜${x.q}｜${x.a}｜${x.more ?? ''}`);
    }
    expect(seen.size).toBeGreaterThanOrEqual(21);
  });
  it('页面上：一段一行分开；末尾那一行通到那一天的「古书论日」，进去就是那天的几本书', async () => {
    await setup();
    vi.setSystemTime(new Date('2027-01-05T08:20'));
    const bare = (el: Element | null) => (el?.textContent ?? '').replace(/[\s\u00a0\u2060\u200b]/g, ''), jia = { single: true, birth: '1996-08-14' } as never;
    const { el } = await see('#/today?d=2027-01-05&why=1', { jia, tag: 'why' }), ps = [...el.querySelectorAll('.leaf-sum small')].map(bare);
    expect(ps[0]).toBe('今天交小寒，二十四节气，为什么只有一半能换月？');
    expect(ps[1]).toMatch(/^《协纪辨方书》/);
    expect(ps[2]).toBe('老黄历交节那天，整天都写新的月，所以上面写的是辛丑月；只有挑时辰才分交节前、交节后。');
    expect(ps.at(-1)).toBe('几本老书各自怎么说这天›');
    expect(bare(el)).toContain('丙午年辛丑月');
    // 前一晚从锁屏点进来，看的是第二天：过去还是第二天的，不用再点「看结果」。工具页是按需加载的，先取好
    await Promise.all([import('../src/ui/dianji/DianjiView'), import('../src/ui/dianji/Tools')]);
    vi.setSystemTime(new Date('2027-01-04T21:20'));
    let hash = '';
    const tool = await see('#/today?d=2027-01-05&why=1', { jia, tag: 'riqi', act: async (c) => { await tap(/几本老书各自怎么说这天/)(c); await tick(20); hash = location.hash; } });
    expect(hash).toBe('#/tuisuan/riqi?d=2027-01-05');
    expect(tool.el.querySelector<HTMLInputElement>('input[type=date]')?.getAttribute('value'), tool.txt.slice(0, 600)).toBe('2027-01-05');
    expect(bare(tool.el)).toMatch(/《董公选择日要览》/);
  }, 120_000);
});
