// @vitest-environment jsdom
/** 乙组（第十五轮）：只响开了的、办完有下文、记一下的不当考试说、常跑车说到做到、约 TA 一处算。资料全是虚构的。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { asks, memoOf } from '../src/domain/after';
import { ringAt } from '../src/domain/drive';
import { duoAhead } from '../src/domain/duo';
import { careOf, lunarMd, plus } from '../src/domain/familyDays';
import { icsCalendar } from '../src/domain/ics';
import { prepOf, stepsOf } from '../src/domain/nextThing';
import { cleanDrive, goAt, putDrive } from '../src/services/drive';
import { addFamily } from '../src/services/family';
import { forMeDays } from '../src/services/forMe';
import { fixDay, lineItems, putAsk } from '../src/services/homeLine';
import { familyAll, homeDays } from '../src/services/homePlan';
import { loadStore } from '../src/services/jia';
import { exportAll, readKeepFile, takeBack } from '../src/services/keep';
import { meetOf } from '../src/services/meet';
import { memoIcs, nextDays } from '../src/services/nextAsk';
import { comingDates, keepDates, monthly } from '../src/services/picked';
import { syncRemind } from '../src/services/remind';
import { weekOfDays } from '../src/services/week';
import { DAYS, FROM, phone, server } from './round13-M-walk';

vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
vi.mock('../src/services/holidayRegion', async (o) => ({ ...(await o<object>()), holidayDefault: () => 'cn' }));
vi.mock('@capacitor/core', async (o) => ({ ...(await o<object>()), registerPlugin: () => ({ set: async (x: { json: string }) => { phone.widget = x.json; } }) }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), addListener: async () => ({}), getPending: async () => ({ notifications: phone.notices }), cancel: async () => { phone.notices = []; }, schedule: async (o: { notifications: typeof phone.notices }) => { phone.notices.push(...o.notifications); } } }));
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${FROM}T08:30`)); server(); localStorage.clear(); phone.notices = []; });

const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
const jia = (x: object) => set('huangli.jia.v2', { cur: 0, sets: [{ name: '我家', ...x }] });
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
interface Rang { d: string; h: number; title: string; body: string; hash: string }
/** 每天早上打开一次，走 60 天，记下手机响过的每一条、每天的小组件。 */
async function walk(days = DAYS): Promise<{ rang: Rang[]; widgets: string[] }> {
  const rang: Rang[] = [], widgets: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = plus(FROM, i), now = new Date(`${d}T08:30`);
    for (const x of phone.notices) { const at = new Date(x.schedule.at); if (at <= now) rang.push({ d: ymd(at), h: at.getHours(), title: x.title, body: x.body, hash: (x as unknown as { extra: { hash: string } }).extra.hash }); }
    vi.setSystemTime(now);
    phone.notices = phone.notices.filter((x) => new Date(x.schedule.at) > now);
    await syncRemind();
    widgets.push(phone.widget);
  }
  return { rang, widgets };
}
const all = (xs: Rang[]) => xs.map((x) => `${x.d} ${x.h}点 ${x.title}｜${x.body}`).join('\n');
const plan = () => phone.notices.map((x) => { const at = new Date(x.schedule.at); return `${ymd(at)} ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')} ${x.title}｜${x.body}`; });

describe('只响他开了的', () => {
  it('只开一样，过年安排不来；开了「过节」的才来（C4）', async () => {
    for (const r of [{ birth: true }, { moon: true }, { picked: true }]) { set('huangli.remind.v1', r); phone.notices = []; await syncRemind(); expect(plan().join('\n'), JSON.stringify(r)).not.toMatch(/腊八|快过年/); }
    set('huangli.remind.v1', { fest: true }); await syncRemind(); expect(plan().join('\n')).toMatch(/腊八就是年[\s\S]*快过年了/);
  });
  it('前一天那条说明天的事，不接今天跑长途避开几点（N18-D）', async () => {
    jia({ single: true, birth: '1992-05-09' }); set('huangli.remind.v1', { daily: '08:00', picked: true }); fixDay('chuxing', '2026-12-29');
    await syncRemind();
    const x = plan().find((v) => /^2026-12-28 08:00/.test(v))!; expect(x).toMatch(/明天出远门/); expect(x).not.toMatch(/避开/);
  });
  it('忌日当天给当天的话，问长辈只在提前那几天说；没有好钟点的照直说（N28-1）', async () => {
    const x = { kind: 'ji' as const, title: '爸爸的忌日', note: '农历冬月廿八，一周年', sang: true };
    expect(careOf(x, '9–11 点').join()).toMatch(/先问家里长辈/);
    expect(careOf(x, '9–11 点', true).join()).toMatch(/上香、上坟挑 9–11 点/); expect(careOf(x, '9–11 点', true).join()).not.toMatch(/长辈/);
    expect(careOf(x, '', true).join()).toMatch(/上香照家里平常的时间$/); expect(careOf(x, undefined, true).join()).not.toMatch(/钟点/);
    set('huangli.remind.v1', { birth: true }); addFamily([{ kind: 'ji', name: '爸爸', m: 11, d: 28, from: '2024-12-28' }]);
    await syncRemind();
    expect(plan().find((v) => /今天是爸爸的忌日/.test(v))).toMatch(/上香/);
    expect(plan().find((v) => /爸爸的忌日还有 3 天/.test(v))).not.toMatch(/上香照家里/);
  });
});

describe('记一下的日子', () => {
  it('只在 memoOf 认：不当考试、面试说，没有要备的清单（H2）', async () => {
    for (const n of ['考试出成绩', '面试出结果', '考试成绩', '发工资', '付款', '交房', '交厂', '合同到期', '试用期到期', '还房贷', '交房租']) { expect(memoOf({ name: n }), n).toBeTruthy(); expect(prepOf(n), n).toBeUndefined(); }
    for (const n of ['考试', '面试', '辞职', '打疫苗', '入职', '搬家']) expect(memoOf({ name: n }), n).toBeUndefined();
    expect(memoOf({ name: '付款', event: 'qiyue' })).toBeUndefined();
    jia({ single: true, birth: '1996-05-09' }); set('huangli.remind.v1', { daily: '08:00', picked: true });
    keepDates('next', [{ name: '面试出结果', date: '2026-12-29' }, { name: '发工资', date: '2027-01-15', every: true }, { name: '合同到期', date: '2027-02-10' }]);
    const { rang } = await walk(), s = all(rang);
    expect(s).toMatch(/2026-12-28 20点 明天面试出结果｜12月29日。手机别静音/); expect(s).toMatch(/2026-12-29 8点 今天面试出结果/);
    expect(s).not.toMatch(/证件、笔|早点到，慢慢说|顺顺利利|东西备好|发工资还有/);
    for (const d of ['2027-01-15', '2027-02-15']) expect(s).toContain(`${d} 8点 今天发工资｜到账看一眼`);
    expect(s).toMatch(/合同到期还有 7 天[\s\S]*2027-02-10 8点 今天合同到期｜续的把字签好，退的把东西点清/);
  }, 120_000);
  it('每月：没有 31 号的落月底，过了自己翻到下个月；日历文件也每月都有（H3）', () => {
    expect(monthly('2027-01-31', '2027-02-01')).toBe('2027-02-28'); expect(monthly('2027-01-31', '2027-03-01')).toBe('2027-03-31');
    expect(monthly('2027-01-15', '2027-01-15')).toBe('2027-01-15'); expect(monthly('2026-12-15', '2027-01-16')).toBe('2027-02-15');
    keepDates('next', [{ name: '交房租', date: '2026-12-05', every: true }]);
    expect(comingDates(FROM).map((x) => [x.name, x.date])).toEqual([['交房租', '2027-01-05']]);
    expect(lineItems(FROM).find((x) => x.name === '交房租')).toMatchObject({ date: '2027-01-05' }); expect(lineItems(FROM).find((x) => x.name === '交房租')).not.toHaveProperty('note'); // 还早，不天天念
    expect(lineItems('2027-01-03').find((x) => x.name === '交房租')).toMatchObject({ note: '看一眼账号、金额和转账限额' });
    const ics = memoIcs({ name: '发工资', date: '2027-01-31', every: true });
    expect(ics.url).toMatch(/#\/today\?d=2027-01-31&from=cal&n=%E5%8F%91/);
    expect(icsCalendar([ics])).toMatch(/RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1/);
    expect(icsCalendar([memoIcs({ name: '付款', date: '2027-01-15' })])).not.toMatch(/RRULE/);
  });
  it('存一份带得走，日课单顺手记的不带；拿回来不冲掉这台的（keep）', () => {
    keepDates('next', [{ name: '付款', date: '2027-01-15' }]); keepDates('pro:1', [{ name: '嫁娶', date: '2027-01-20' }]);
    const file = exportAll(); expect(file).toContain('付款'); expect(file).not.toContain('嫁娶');
    localStorage.clear(); keepDates('pro:2', [{ name: '入宅', date: '2027-01-22' }]);
    expect(takeBack(readKeepFile(file)!).ok).toBe(true);
    expect(comingDates(FROM).map((x) => x.name)).toEqual(['付款', '入宅']);
  });
});

describe('办完总有下一步', () => {
  it('考完当晚起问成绩，当天白天不问；记了、点了不用就收；第二天手机说一声（C5）', async () => {
    jia({ single: true, birth: '2008-05-09' }); set('huangli.remind.v1', { picked: true }); fixDay('kaoshi', '2026-12-24');
    const ask = () => lineItems(ymd(new Date())).find((x) => x.ask === 'next')?.name;
    vi.setSystemTime(new Date('2026-12-24T12:00')); expect(ask()).toBeUndefined();
    vi.setSystemTime(new Date('2026-12-24T20:30')); expect(ask()).toBe('考完了，成绩哪天出？');
    expect(lineItems('2026-12-24').some((x) => /今天考试/.test(x.name) || (x.event === 'kaoshi' && !x.ask))).toBe(false);
    await syncRemind(); expect(plan().join('\n')).toMatch(/2026-12-25 10:00 考完了，成绩哪天出？/);
    vi.setSystemTime(new Date('2026-12-25T09:00')); expect(ask()).toBe('考完了，成绩哪天出？');
    keepDates('next', [{ name: '考试出成绩', date: '2027-01-08' }]); expect(ask()).toBeUndefined();
    keepDates('next', []); expect(ask()).toBeTruthy(); // 去掉了又能重记
    putAsk('考试|2026-12-24', 'x'); expect(ask()).toBeUndefined();
  });
  it('签完约问付款、交厂、到期；买房不问到期；买车不问（E3）', () => {
    const q = (n: string) => nextDays(n, 'qiyue', FROM).map((x) => x.what);
    expect(q('签合同')).toEqual(['付款', '交接', '合同到期']) /* 只问「哪天交接」，不提房和车（r27b-C5、N30f-2） */; expect(q('签厂房合同')).toEqual(['付款', '交厂', '合同到期']);
    for (const n of ['签合同', '签厂房合同', '租铺签约']) expect(asks(n), n).toBe(true); // 第二天会问「顺利吗」
    expect(q('签约')).toEqual(['付款', '交接', '合同到期']); expect(q('买房')).toEqual(['付款', '交房']); expect(q('提新车')).toEqual([]);
    keepDates('next', [{ name: '付款', date: '2027-01-15' }]); expect(q('签合同')).toEqual(['交接', '合同到期']);
  });
  it('入职有自己的清单（乙补4）', () => { const p = prepOf('入职', 'shangren')!; expect(p.week.join()).toMatch(/身份证/); expect(p.eve.join()).toMatch(/早点睡/); });
  it('宝宝：清单里有百日宴；定了百日宴，百日当天自己也响（乙补2）', async () => {
    jia({ kids: [{ name: '小石头', birth: '2026-12-05' }] }); set('huangli.remind.v1', { picked: true });
    expect(stepsOf('baby', '2026-12-05', FROM).map((x) => x.name)).toContain('百日宴');
    fixDay('bairi', '2027-03-20', '百日宴'); await syncRemind();
    expect(plan().join('\n')).toMatch(/2027-03-14 08:00 今天宝宝百日/);
  });
  it('做七排完记下的那一条，头七到七七、百日都倒数（乙补1）', () => {
    addFamily([{ kind: 'ji', name: '外婆', ...lunarMd('2026-12-21'), from: '2026-12-21' }]);
    const xs = homeDays(familyAll(FROM), FROM); expect(xs[0]).toMatchObject({ date: '2026-12-27' });
    expect(homeDays(familyAll('2027-03-20'), '2027-03-20').some((x) => /百日/.test(x.title) && x.date === '2027-03-30')).toBe(true);
  });
});

describe('常跑车说到做到', () => {
  it('平常几点走自己填，不拿哪一趟的顶（r03h-2：回老家那趟 5 点半，成了一周六天 4 点半响）；单独填的那天照那天', () => {
    putDrive({ go: { '2026-12-25': '06:00' } }); expect(goAt('2026-12-29')).toBeUndefined();
    putDrive({ on: true, wd: '25' }); expect(goAt('2026-12-29')).toBeUndefined(); putDrive({ t: '06:00' }); expect(goAt('2026-12-29')).toBe('06:00');
    putDrive({ go: { '2026-12-29': '07:30' } }); expect(goAt('2026-12-29')).toBe('07:30'); expect(goAt('2027-01-01')).toBe('06:00');
    putDrive({ t: undefined }); expect(goAt('2027-01-01')).toBeUndefined();
    expect(cleanDrive({ on: true, t: '25:00' })).toEqual({ on: true });
  });
  it('设几点就几点响，赶不上走的才提前一小时', () => {
    expect([ringAt('06:00', '05:30'), ringAt('06:00', '08:00'), ringAt('06:00'), ringAt('10:00'), ringAt('10:00', '09:00')]).toEqual(['05:30', '05:00', '05:00', '08:00', '09:00']);
  });
  it('每趟早上都按设的钟点响，说避开几点、他那个钟点怎样（N12-C、D，r03h-2）', async () => {
    jia({ single: true, birth: '1988-11-05' }); set('huangli.remind.v1', { daily: '05:30', picked: true }); putDrive({ on: true, wd: '25', t: '06:00' });
    for (let i = 0; i < 40; i += 5) {
      vi.setSystemTime(new Date(`${plus(FROM, i)}T12:00`)); phone.notices = []; await syncRemind();
      const cars = plan().filter((x) => /今天出车/.test(x)); expect(cars.length).toBeGreaterThan(1);
      for (const x of cars) { expect(x).toMatch(/ 05:30 /); expect(/你 6 点走/.test(x), x).toBe(/跑长途避开|你 6 点走，这段钟点书上算凶/.test(x)); /* 没有要避的，不再接一句「照常走就行」；他走的那段标凶才说（盲审六 x25f-4） */ expect(x).toMatch(x.slice(0, 10) < plus(FROM, i + 28) ? /跑长途(避开|没有)/ : /跑长途(避开|没有)|路上顺利/ /* 手机里至少存着 28 天的钟点，再远的下回打开补上 */); expect(x).not.toMatch(/不算好走|不宜/); }
    }
  }, 120_000);
});

describe('约 TA 哪天，一处算（乙补3）', () => {
  it('三十天里天天打开：同一天合不合适、是不是更好，首页、这一周、提醒说的都一样', async () => {
    jia({ single: true, birth: '1998-08-14' }); set('huangli.ta.v1', { name: '小雅', birth: '1999-03-02' }); set('huangli.remind.v1', { ta: true });
    const known = new Map<string, string>(), j = loadStore().sets[0];
    const same = (d: string, s: string, who: string) => { expect(known.get(d) ?? s, `${d} ${who}`).toBe(s); known.set(d, s); };
    for (let i = 0; i < 30; i++) {
      const day = plus(FROM, i); vi.setSystemTime(new Date(`${day}T08:30`));
      const m = await meetOf(await forMeDays('1998-08-14', day, 8, j)); expect(m.name).toBe('约小雅');
      for (let k = 0; k < 8; k++) { const d = plus(day, k); same(d, m.best.includes(d) ? '更好' : m.days.includes(d) ? '行' : '不', '首页'); }
      const w = await weekOfDays(day, j);
      for (const x of w.things.find((t) => t.event === 'yanke')?.days ?? []) expect(m.days, `${day} 这一周`).toContain(x.date);
      await syncRemind();
      for (const x of phone.notices.filter((v) => /^明天.*小雅.*见/.test(v.title))) { const d = plus(ymd(new Date(x.schedule.at)), 1); if (known.has(d)) { expect(known.get(d), `${d} ${x.title}`).not.toBe('不'); expect(/都合适/.test(x.title), x.title).toBe(known.get(d) === '更好'); } }
    }
  }, 240_000);
  it('明天也行、后面更好的一起说；TA 想静一静那天，四格不叫人约 TA（N17-A、B）', async () => {
    const w = (d: string) => ({ a: '明天', b: '周五', c: '周六' })[d]!;
    expect(duoAhead([{ d: 'a', best: false }, { d: 'b', best: true }], w)).toBe('往后几天约，周五最好，明天也行' /* 好的在前（r14h） */);
    expect(duoAhead([{ d: 'a', best: false }, { d: 'b', best: false }], w)).toBe('往后几天约，明天、周五都行');
    expect(duoAhead([{ d: 'b', best: true }], w)).toBe('往后几天约，挑周五'); expect(duoAhead([], w)).toBe('');
    jia({ single: true, birth: '1998-08-14' });
    const ren = async (b: string, j: object) => (await forMeDays(b, FROM, 30, j)).map((f) => f.items.find((x) => x.kind === 'ren')!);
    const me = await ren('1998-08-14', loadStore().sets[0]); let n = 0;
    for (const birth of ['1999-03-02', '2000-03-14', '1997-11-21', '1996-06-30']) {
      const ta = await ren(birth, {}); set('huangli.ta.v1', { name: '小雅', birth });
      (await ren('1998-08-14', loadStore().sets[0])).forEach((x, i) => { expect(x.word).toBe(me[i].word); if (x.word === '顺' && ta[i].word === '缓一缓') { n++; expect(x.say).toMatch(/小雅(改天再约|歇歇|过两天再约)$|先不约小雅$/); } else expect(x.say).toBe(me[i].say); });
      localStorage.removeItem('huangli.ta.v1');
    }
    expect(n).toBeGreaterThan(0);
  });
});
