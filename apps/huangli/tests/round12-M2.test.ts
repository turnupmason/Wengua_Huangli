// @vitest-environment jsdom
/** D-0042 第八节分给 M 组的（第二次 30 天验收）：提醒的字、办完以后、问一次、宿曜、小六壬、宝宝、小组件。资料全是虚构的。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { askToReview, type Ask } from '../src/domain/asks';
import { digestOf } from '../server/digest';
import { leafAnswer } from '../server/almanac';
import { dayTip } from '../src/domain/dayTip';
import { plus } from '../src/domain/familyDays';
import { cutSlow } from '../src/domain/forMe';
import type { DigestDay } from '../src/domain/digest';
import { homeTip } from '../src/domain/homeSay';
import { prepOf, stepsOf } from '../src/domain/nextThing';
import { monthRows } from '../src/domain/recap';
import { notices, type HomeDay, type PickedDay } from '../src/domain/remind';
import { talksOf, type Cell } from '../src/domain/talk';
import { festLead, folkLead, goodYi } from '../src/domain/plain';
import { todayLead } from '../src/domain/todayLead';
import { seasonHour, seasons } from '../src/domain/season';
import { dayFor, NO_CUT, personOf, XING, XING_TIP, XIU27 } from '../src/domain/suyao';
import { addFamily } from '../src/services/family';
import { setAnswer } from '../src/services/homeLine';
import { moreNotices, noCutFrom, pickedPlan } from '../src/services/homePlan';
import { jiaNames, realNames, sanitizeJia, swapSides } from '../src/services/jia';
import { addPicked } from '../src/services/picked';
import { asked, birthOn, readRemind, saveRemind, setAsked, turnOn, widgetJson, workDay } from '../src/services/remind';
import { huangliSay } from '../src/ui/dianji/tools/SuyaoTool';

const TODAY = '2026-12-22', NOW = `${TODAY}T07:00`;
let app = true;
vi.mock('../src/domain/almanacShared', async (o) => { const m = await o<typeof import('../src/domain/almanacShared')>(); return { ...m, nowClock: () => ({ ...m.nowClock(), day: '2026-12-22' }) }; });
vi.mock('../src/services/api', async (o) => ({ ...(await o<object>()), fetchHour: async () => '钟点挑卯时（5–7 点，清早）' }));
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => app }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
let perm = 'granted';
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: perm }), requestPermissions: async () => ({ display: perm }), getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => {} } }));
beforeEach(() => { app = true; perm = 'granted'; localStorage.clear(); vi.stubGlobal('fetch', vi.fn(async () => new Response('{"hours":{}}'))); });
const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const say = (d: string, x: Partial<DigestDay> = {}): DigestDay => ({ d, w: '周二', l: '冬月十四', t: '适合收拾屋子', s: '收拾屋子。', p: { t: '适合收拾屋子', s: '收拾屋子' }, yi: [], ji: [], c: '甲子', g: '甲子', ...x }) as DigestDay;
const pick = (x: Partial<PickedDay> = {}): PickedDay => ({ name: '搬家', date: '2027-01-23', hash: '#/x', ...x });

describe('一个早上一条', () => {
  it('L03-C、L05-D：满月、搬家倒数、每天一句同一个早上并成一条，按最早的钟点响；晚上也一样', () => {
    const home: HomeDay[] = [{ title: '宝宝满月', date: '2027-01-16', tell: '2027-01-13', kid: '剃头、摆满月酒' }];
    const days = Array.from({ length: 40 }, (_, i) => say(plus(TODAY, i)));
    const xs = notices({ daily: '08:00', picked: true, birth: true, moon: true }, NOW, { days, picked: [pick()], home, moons: [{ name: '十五', date: '2027-01-23', lunar: '腊月十五' }] });
    const slots = xs.map((x) => x.at.slice(0, 10) + (x.at.slice(11) >= '18:00' ? '晚' : '早'));
    expect(new Set(slots).size).toBe(slots.length);
    const one = xs.filter((x) => x.at.startsWith('2027-01-16'));
    expect(one).toHaveLength(1);
    expect([one[0].at.slice(11), one[0].title]).toEqual(['08:00', '今天是宝宝满月']);
    expect(one[0].body).toMatch(/搬家还有 7 天。/);
    expect(xs.find((x) => x.at === '2027-01-22T20:00')!.body).toMatch(/明天是腊月十五。/);
  });
  it('N14-4：定下当天不催；N03-10：理发这类小事不提前 7 天说；放假那天的倒数挪到放假前（r14-A）', async () => {
    const xs = notices({ picked: true }, NOW, { days: [], picked: [pick({ date: plus(TODAY, 7), set: TODAY })] });
    expect(xs.map((x) => x.title)).toEqual(['明天搬家', '今天搬家']);
    addPicked('titou', plus(TODAY, 8));
    addPicked('yanke', plus(TODAY, 9), '约饭');
    const plan = await pickedPlan(TODAY);
    expect(plan.map((p) => [p.small, p.still])).toEqual([[true, true], [true, true]]);
    expect(notices({ picked: true }, NOW, { days: [], picked: plan }).some((x) => /还有/.test(x.title))).toBe(false);
    const work = await workDay();
    const wed = notices({ picked: true }, NOW, { days: [], picked: [pick({ name: '领证', date: '2027-02-14' })], work }).find((x) => /还有/.test(x.title))!;
    expect(wed.at).toBe('2027-02-04T10:00'); // 二月七日是大年初二，民政局不上班
    expect(wed.title).toBe('领证还有 10 天');
    expect(work('2027-01-23')).toBe('2027-01-23'); // 平常周末不挪
  });
  it('03-H：钟点是 5–7 点的，前一晚说定闹钟，当天 6 点响，不说「挑」一个快过了的钟点；下午的照早上 8 点', () => {
    const at = (hour: string) => notices({ picked: true }, NOW, { days: [], picked: [pick({ still: true, hour })] });
    const [eve, day] = at('钟点挑卯时（5–7 点，清早）');
    expect(eve.body).toMatch(/要赶早的今晚先定好闹钟/);
    expect([day.at, day.body]).toEqual(['2027-01-23T06:00', '顺顺利利。挑好的 5–7 点，这会儿正当时。']);
    expect(at('钟点挑辰时（7–9 点，早上）')[1].at).toBe('2027-01-23T06:00');
    expect(at('钟点挑未时（13–15 点，下午）')[1].at).toBe('2027-01-23T08:00');
  });
});

describe('每天那条按本人说', () => {
  const cell = (k: Cell['k'], word: Cell['word'], text: string): Cell => ({ k, word, name: { ren: '见面', shi: '办事', qian: '花钱', men: '出门' }[k], say: text });
  const four = (qian: Cell['word'] = '顺'): Cell[] => [cell('ren', '照常', '照常见'), cell('shi', '照常', '照常办'), cell('qian', qian, '想买的今天买'), cell('men', '缓一缓', '不赶远路')];
  it('N08-3、N14-3：先说自己那格，点开停在「今天对你」；冲自己、家里有事的不叠；吉利又要缓的合成一句', () => {
    const go = (x: Partial<DigestDay>, f: Cell[] | undefined, who = '') => { const days = [say(TODAY, x)]; return notices({ daily: '08:00' }, NOW, { days, picked: [], talks: talksOf(days, [], () => f, () => ({ who })) })[0]; };
    expect(go({}, four()).body).toMatch(/^今天花钱顺：想买的今天买。.*长途改天/); // 出门缓的放末尾，先说近处照常
    expect(go({}, four()).hash).toBe('#/today?me=1');
    expect(go({}, undefined).hash).toBe('#/today');
    expect(go({ own: true, s: '冬至，和家里人吃饭。' }, four()).body).not.toMatch(/花钱/);
    expect(go({}, four(), '你').body).toMatch(/^今天冲你/);
    expect(go({ j: true, yi: ['搬家入宅'], s: '吉利的一天，宜搬家。' }, four('缓一缓')).body).toMatch(/^今天日子吉利，宜搬家。只是花钱缓一缓：想买的今天买。/);
  });
  it('03-B：常出远门的带上跑长途避开的钟点，相连的并成一段；不跑的不带', () => {
    const days = digestOf(TODAY, 35);
    const x = days.find((d) => d.v)!;
    expect(days.filter((d) => d.v).length).toBeGreaterThan(20);
    for (const d of days) if (d.v) { const b = d.v.replace(' 点', '').split('、').map((s) => s.split('–')); b.slice(1).forEach((s, i) => expect(s[0], d.v).not.toBe(b[i][1])); }
    const on = (far: boolean) => notices({ daily: '08:00' }, NOW, { days: [x], picked: [], far })[0].body;
    expect(on(true)).toContain(`跑长途避开 ${x.v}。`);
    expect(on(false)).not.toMatch(/跑长途/);
  });
});

describe('办完以后', () => {
  it('16 号：搬完家一周、一个月、一周年；手术后一周、一个月、三个月；理发过四周（N03-4）', () => {
    addPicked('banjia', '2026-12-20');
    addPicked('qiuyi', '2026-12-19', '近视手术');
    addPicked('titou', '2026-12-18');
    const at = (r: object) => Object.fromEntries(moreNotices(r, TODAY, []).map((x) => [x.title, x.at.slice(0, 10)]));
    expect(at({ picked: true })).toMatchObject({ 搬家一周了: '2026-12-27', 搬家一个月了: '2027-01-19', 今天是搬家一周年: '2027-12-20', 近视手术后一周: '2026-12-26', 近视手术后一个月: '2027-01-18', 近视手术后三个月: '2027-03-19' });
    expect(at({ picked: true })).not.toHaveProperty('该理发了');
    expect(at({ cut: true })).toEqual({ 该理发了: '2027-01-15' });
    setAnswer({ name: '搬家', date: '2026-12-20' }, 'moved'); // 改期了，没搬成
    expect(at({ picked: true })).not.toHaveProperty('搬家一周了');
  });
  it('16-D：签约前一晚说带什么、合同再看一遍', () => {
    expect(prepOf('签约')!.eve.join()).toMatch(/身份证/);
    expect(prepOf('签约')!.eve.join()).toMatch(/合同/);
  });
  it('L05-C：起名生了以后还留着，到满月为止', () => {
    const has = (born: string) => stepsOf('baby', born, TODAY).some((x) => x.name === '起名');
    expect([has('2026-12-20'), has('2026-12-01'), has('2026-11-01')]).toEqual([true, true, false]);
  });
});

describe('只问一次，不替人打开', () => {
  it('N14-1：允许过通知、又记了家人生日的，默认提醒；关掉以后不再替他开；没允许的不动', async () => {
    await birthOn(); expect(readRemind().birth).toBeUndefined(); // 没记家人
    addFamily([{ kind: 'birth', name: '妈妈', m: 12, d: 12 }]);
    perm = 'denied'; await birthOn(); expect(readRemind().birth).toBeUndefined();
    perm = 'granted'; await birthOn(); expect([readRemind().birth, asked().birth]).toEqual([true, 'on']);
    setAsked('birth', 'off'); saveRemind({ ...readRemind(), birth: undefined });
    await birthOn(); expect(readRemind().birth).toBeUndefined();
    await turnOn({ daily: '21:00' }); expect(readRemind()).toEqual({ daily: '21:00' });
    localStorage.removeItem('huangli.askremind.v1'); // 先记的家人，后来才允许通知
    await turnOn({ daily: '21:00' }); expect(readRemind()).toEqual({ daily: '21:00', birth: true });
  });
  it('L05-E：怀着的，小组件先倒数预产期，家里别的日子排它后面', () => {
    const w = JSON.parse(widgetJson([], TODAY, [{ title: '奶奶的生日', date: '2027-01-27' }, { title: '爷爷的忌日', date: '2027-04-01' }], () => '', '2027-03-10'));
    expect(w.picks.map((p: { name: string }) => p.name)).toEqual(['预产期', '爷爷的忌日']);
  });
});

describe('过年的钟点', () => {
  it('L04-C：傍晚 5 点以后的钟点不写进贴春联、拜年、上坟', () => {
    for (const s of seasons(TODAY)) {
      expect(seasonHour(s, '19–21 点'), s.name).not.toMatch(/19/);
      if (s.hour) expect(seasonHour(s, '9–11、17–19 点'), s.name).toMatch(/挑 9–11 点$/);
    }
    const chuyi = seasons(TODAY).find((s) => /初一|春节/.test(s.name))!;
    expect(seasonHour(chuyi, '17–19 点')).toMatch(/上午/);
  });
});

describe('我家、我的', () => {
  it('L04-A：没说哪一方的叫「你」，日课单照旧叫丈夫；说了哪一方就没有这一项；以谁为主跟着人走', () => {
    expect(jiaNames({ yet: true, birth: '1996-06-18' })).toEqual(['你', '另一半']);
    expect(realNames({ yet: true, birth: '1996-06-18' })).toEqual(['丈夫', '妻子']);
    expect(sanitizeJia({ yet: true, birth: '1996-06-18' })!.yet).toBe(true);
    expect(sanitizeJia({ yet: true, self: '女', nvBirth: '1996-06-18' })!.yet).toBeUndefined();
    expect(swapSides({ birth: '1996-06-18', lead: '丈夫' })).toMatchObject({ nvBirth: '1996-06-18', lead: '妻子' });
  });
  it('L04-D：这个月过了的忌日、生日也列一行', () => {
    const m = { done: [], coming: [], moons: [], good: [], asks: [], dreams: [] };
    expect(monthRows('2027-01-30', { ...m, gone: [{ name: '爷爷的忌日', date: '2027-01-02' }, { name: '奶奶的生日', date: '2027-01-27' }, { name: '妈妈的生日', date: '2027-01-31' }] })).toEqual([['过了的', '1月2日爷爷的忌日、1月27日奶奶的生日']]);
  });
  it('L01-F：定了考试日的，过了那天才问准不准；和考试不相干的照旧第二天问', () => {
    const a = (q: string, x: Partial<Ask> = {}): Ask => ({ q, date: '2026-12-20', at: '2026-12-20', time: '10:00', gong: '大安', ...x });
    const on = (d: string, x: Ask) => !!askToReview(d, [x], ['2027-01-06']);
    expect([on('2026-12-28', a('高数能不能过')), on('2027-01-06', a('高数能不能过')), on('2027-01-07', a('高数能不能过'))]).toEqual([false, false, true]);
    expect(on('2026-12-28', a('高数能不能过', { next: '2026-12-26' }))).toBe(false); // 点过「还不知道」的也等考完
    expect(on('2026-12-21', a('丢的伞找不找得到'))).toBe(true);
  });
});

describe('宿曜', () => {
  const BIRTH = '1994-07-09';
  it('N11-2：黄历说适合剪指甲、理发那天，撞上本人宿曜不宜的换一件；首页和宿曜页同一句', () => {
    jia({ single: true, birth: BIRTH });
    const no = noCutFrom(TODAY), xiu = personOf(BIRTH).xiu;
    expect(no.length).toBeGreaterThan(5);
    const h = { days: [], noCut: (d: string) => no.includes(d) };
    let hit = 0;
    for (let i = 0; i < 40; i++) {
      const d = plus(TODAY, i), f = leafAnswer(d), t = homeTip(h, d, f.jianchu, dayTip(f));
      const bad = cutSlow(BIRTH, d);
      if (NO_CUT.includes(dayFor(xiu, d).pos.name)) expect(bad).toBe(true); // 加了冲他属相的那天
      expect(no.includes(d)).toBe(bad);
      if (bad) { if (/指甲|理发|剪/.test(dayTip(f).t)) hit++; expect(t.t + t.s, d).not.toMatch(/指甲|理发|剪头发|新衣|新买的衣服/); expect(huangliSay(f, '今天', { home: h })).not.toMatch(/指甲/); }
    }
    expect(hit).toBeGreaterThan(0); // 真有撞上的，不是空跑
  });
  it('理发不宜的日子不说剪指甲：宿曜页那一栏把两样写在一起', () => {
    for (let i = 0; i < 200; i++) { const f = leafAnswer(plus(TODAY, i)); if (/凶/.test(f.tiers?.titou ?? '')) expect(dayTip(f).t, f.date).not.toMatch(/指甲/); }
  });
  it('N11-3：当天的小事照没按我家算的那份挑，和首页同一件；节日先说节俗', () => {
    const d = Array.from({ length: 60 }, (_, i) => leafAnswer(plus(TODAY, i)));
    const fest = d.find((f) => festLead([f.festival, f.jieqi], f.ji))!;
    expect(huangliSay(fest, '今天')).toContain(`办事以黄历为准：${festLead([fest.festival, fest.jieqi], fest.ji)}`);
    // 我家把补墙那件降成凶：首页（通用那份挑、我家不宜才换）和宿曜页（等级已换成我家的）仍是同一句
    let n = 0;
    for (let i = 0; i < 200; i++) {
      const f = leafAnswer(plus(TODAY, i));
      const tiers = { ...f.tiers, zhuqiang: '凶', chuchong: '凶' } as typeof f.tiers;
      const home = todayLead(f, goodYi(f.yi, tiers), '今天', tiers);
      if (!home || f.festival || f.jieqi || folkLead(f.lunarLabel) || /诸事不宜/.test(f.ji.join())) continue;
      n++;
      expect(huangliSay({ ...f, tiers, all: f.tiers }, '今天'), f.date).toBe(`办事以黄历为准：${home}`);
    }
    expect(n).toBeGreaterThan(50);
  });
  it('N11-4：性情不写伤人的话，那半句说成一句提醒', () => {
    for (const x of XIU27) expect(XING[x], x).not.toMatch(/生气|处不长|发火|得罪|动气|嫉妒|难得|有头没尾|时有时无|倔|不太爱/);
    expect(XING_TIP['危']).toBe('脾气来得快，话慢半拍说');
  });
});
