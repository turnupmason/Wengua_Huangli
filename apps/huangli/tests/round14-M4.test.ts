// @vitest-environment jsdom
/** 乙组（第十四轮续）：存下 TA、拜的神、常跑车、办完有下文、锁屏不露的事。几种人各走 60 天，手机响过的每一条都拿来对。资料全是虚构的。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HEAL, VAX, doneSay, isCare } from '../src/domain/after';
import { amLocal } from '../src/domain/decisive';
import { goSay, leftOf, tripSay, tripSays } from '../src/domain/drive';
import { plus } from '../src/domain/familyDays';
import { guonian, guonianNext } from '../src/domain/guonian';
import { idOf, homeOnly } from '../src/domain/keepList';
import { nextLunar, shenDays } from '../src/domain/lunarNext';
import { prepOf } from '../src/domain/nextThing';
import { hush, isSecret } from '../src/domain/secret';
import { findShen } from '../src/domain/shendan';
import { cellCode, shunSays, shunTitle, type Shuns } from '../src/domain/shun';
import { fetchOften } from '../src/services/api';
import { baiNext } from '../src/services/bai';
import { digest } from '../src/services/digest';
import { askDrive, cleanDrive, driveDays, putDrive } from '../src/services/drive';
import { putFollow } from '../src/services/follow';
import { forMeDays } from '../src/services/forMe';
import { eventState, fixDay, healing, lineItems, lineOf, setAnswer } from '../src/services/homeLine';
import { followRows, homeDays, myFests, familyAll, pickedPlan, soonDays } from '../src/services/homePlan';
import { homeYear } from '../src/services/homeYear';
import { loadStore, meBirth } from '../src/services/jia';
import { STORE_KEYS } from '../src/services/keep';
import { pickDefaults } from '../src/services/pickArgs';
import { pickOn, readRemind, syncRemind } from '../src/services/remind';
import { fewOf } from '../src/ui/NextFew';
import { afterCare } from '../src/ui/TodayView';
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

describe('乙 1：存下 TA', () => {
  it('每个整周至少说到两回，说的那天和四格对得上，不天天说', async () => {
    jia({ single: true, birth: '1999-05-20' }); set('huangli.ta.v1', { name: '小雅', birth: '2000-03-14' }); set('huangli.remind.v1', { daily: '08:00' });
    const { rang } = await walk(), mine = rang.filter((x) => /小雅/.test(x.title + x.body));
    const two = async (d: string) => [(await forMeDays('1999-05-20', d, 1, loadStore().sets[0]))[0], (await forMeDays('2000-03-14', d, 1, {}))[0]].map((f) => f.items.find((x) => x.kind === 'ren')!.word);
    for (const x of mine) if (/明天[^。]*小雅[^。]*见/.test(`${x.title}。${x.body}`)) { const w = await two(plus(x.d, 1)); expect(w.join(), `${x.d} ${x.title}`).toMatch(/顺/); expect(w.join()).not.toMatch(/缓/); }
    const weeks = new Map<number, number>();
    for (const x of mine) { const w = Math.floor((Date.parse(x.d) - Date.parse('2026-12-28')) / 6048e5); weeks.set(w, (weeks.get(w) ?? 0) + 1); }
    for (let w = 0; w < 7; w++) { expect(weeks.get(w) ?? 0, `第 ${w} 周\n${all(mine)}`).toBeGreaterThanOrEqual(mine.some((x) => Math.floor((Date.parse(x.d) - Date.parse('2026-12-28')) / 6048e5) === w && /照常见/.test(x.title)) ? 1 : 2) /* 一周里一天合适的都没有，周四说一声照常见就够 */; expect(weeks.get(w)!).toBeLessThanOrEqual(4); }
  }, 120_000);
  it('关掉了的不说；TA 的生日进家里的日子', async () => {
    jia({ single: true, birth: '1999-05-20' }); set('huangli.ta.v1', { name: '小雅', birth: '2000-01-14' }); set('huangli.remind.v1', { daily: '08:00', ta: 'off' });
    await syncRemind();
    expect(phone.notices.filter((x) => /见面|见个面/.test(x.title) && /小雅/.test(x.title))).toEqual([]);
    expect(homeDays(familyAll(FROM), FROM).find((x) => /小雅/.test(x.title))).toMatchObject({ date: '2027-01-14' });
  });
});

describe('乙 2：拜的神、初一十五、送灶', () => {
  it('自己记的神：前一晚说香烛果品，不说长寿面、周末提前过；只留在本机', async () => {
    const n = nextLunar(12, 20, FROM);
    set('huangli.family.v1', [{ id: 'g|三山国王|12-20', kind: 'god', name: '三山国王', m: 12, d: 20 }]); set('huangli.remind.v1', { birth: true });
    const { rang } = await walk();
    expect(rang.find((x) => /三山国王/.test(x.title))).toMatchObject({ d: plus(n.date, -1), h: 20, title: '明天是三山国王圣诞', body: '农历腊月二十。香烛果品今晚先备好。' });
    expect(all(rang)).not.toMatch(/长寿面|周末|提前过/);
    expect(homeOnly(idOf('family', 'god', '三山国王'))).toBe(true);
    expect(JSON.stringify(homeYear(FROM, {}))).toContain('三山国王圣诞');
  }, 120_000);
  it('常见叫法都认得；「老爷」不硬对', () => {
    for (const q of ['天公', '天公生', '玉皇', '土地公', '伯公', '大伯公', '妈祖', '天后', '观音妈', '观音娘娘']) expect(findShen(q, 2027).length, q).toBeGreaterThan(0);
    expect(findShen('老爷', 2027)).toEqual([]);
  });
  it('勾了神的，我们家的一年有；首页说还有几天；刚设好当晚响一次，说下次哪天', async () => {
    set('huangli.remind.v1', { moon: true, gods: ['观音菩萨'] }); set('huangli.askremind.v1', { set: `${FROM}T20:00` });
    expect(shenDays(['观音菩萨'], FROM).length).toBeGreaterThan(0);
    expect(JSON.stringify(homeYear(FROM, {}))).toContain('观音菩萨神诞');
    expect(baiNext(FROM)!.say).toMatch(/^(初一|十五).*还有 \d+ 天$|^明天是/);
    await syncRemind();
    expect(phone.notices[0]).toMatchObject({ title: '初一十五的提醒设好了', body: expect.stringMatching(/^下次 \d+月\d+日晚上 8 点说：明天是.+。$/) });
  });
  it('选了廿四：哪一处都不再有廿三那天；没选的两天都写清哪边', async () => {
    const d23 = nextLunar(12, 23, FROM).date, d24 = plus(d23, 1);
    const say = async (zao?: '23' | '24') => {
      set('huangli.remind.v1', { fest: true, ...(zao ? { zao } : {}) }); phone.notices = []; vi.setSystemTime(new Date(`${FROM}T08:30`));
      const soon = await soonDays(plus(d23, -5)), { rang } = await walk();
      return { fests: myFests(FROM, true), year: homeYear(FROM, {}).flatMap((m) => m.rows), nian: guonian(plus(d23, -5), zao).rows, soon, rang };
    };
    const a = await say('24');
    for (const xs of [a.fests, a.year, a.nian, a.soon] as { date: string }[][]) { expect(xs.some((x) => x.date === d23)).toBe(false); expect(xs.filter((x) => x.date === d24)).toHaveLength(1); }
    expect(a.rang.filter((x) => /小年/.test(x.title)).map((x) => x.d)).toEqual([plus(d24, -3), plus(d24, -1)]);
    expect(all(a.rang)).not.toMatch(/廿三|北方小年|南方小年/);
    expect(guonianNext(plus(d24, -1), '24')).toBe('明天是小年，送灶，除夕还有 6 天') /* 除夕倒数一直在（N34f-1） */;
    const b = await say();
    for (const xs of [b.fests, b.year, b.nian]) expect(JSON.stringify(xs)).toMatch(/北方小年.*廿四.*南方小年.*廿三/);
    expect(all(b.rang)).toMatch(/除夕还有 3 天[\s\S]*明天是除夕/);
    expect(all(b.rang)).not.toContain('尾牙'); // 不做生意的不提（r37-6）
  }, 240_000);
});

describe('乙 3：常跑车', () => {
  it('两趟以上才问；答过不再问', () => {
    fixDay('chuxing', '2026-12-25'); expect(askDrive()).toBe(false);
    fixDay('chuxing', '2026-12-29'); expect(askDrive()).toBe(true);
    putDrive({ on: false }); expect(askDrive()).toBe(false);
    expect(cleanDrive({ on: 1, wd: '91', go: { x: '1' } })).toEqual({});
    for (const k of ['huangli.drive.v1', 'huangli.follow.v1']) expect(STORE_KEYS[k]).toBe('mine');
  });
  it('出车那天早上先说行不行（和选日子同一个等级），再说避开几点；不宜的七天里只说一回', async () => {
    jia({ single: true, birth: '1990-05-08' }); set('huangli.remind.v1', { daily: '06:00', picked: true }); putDrive({ on: true, wd: '135' });
    const { rang } = await walk(), cars = rang.filter((x) => x.title === '今天出车' || /今天出车。/.test(x.body));
    expect(cars.length).toBeGreaterThan(20);
    let bad = '';
    for (const x of cars) {
      vi.setSystemTime(new Date(`${x.d}T05:00`));
      expect('135').toContain(String(new Date(`${x.d}T00:00:00Z`).getUTCDay()));
      const a = pickDefaults('chuxing', loadStore().sets[0], x.d), tier = (await fetchOften(x.d, 1, [{ e: 'chuxing', couple: a.couple, zhu: a.zhu }])).days[0].tiers[0]!.tier, t = `${x.d} ${tier} ${x.body}`;
      if (/难得|日子好|出远门合适/.test(x.body)) expect(tier, t).toMatch(/吉/);
      if (/老黄历说今天不宜/.test(x.body)) { expect(tier, t).toMatch(/凶/); if (bad) expect(Date.parse(x.d) - Date.parse(bad), t).toBeGreaterThanOrEqual(7 * 864e5); bad = x.d; }
      const v = leftOf((await digest()).find((y) => y.d === x.d)?.v ?? '', 6); // 六点响，半夜那段已经过了，不写
      if (v) expect(x.body, t).toContain(`${/凶/.test(tier) ? '非走不可的，' : '跑长途'}避开 ${v}`); // 十七轮 N18-A：凶的那天不能只给钟点
    }
    expect(all(rang)).not.toMatch(/出车，顺利吗|备好，早点休息/);
    vi.setSystemTime(new Date(`${FROM}T08:30`));
    for (const f of await forMeDays(meBirth(loadStore().sets[0])!, FROM, 14, loadStore().sets[0])) expect(f.items.find((x) => x.kind === 'men')!.say).toMatch(/^(避开 .+ 点上路|几点上路都行|非走不可的避开 .+ 点$|定了的照走，慢一点$)/);
    // 首句已说出远门行不行，这格不另给一个答案；十七轮 N18-A：只有出远门是凶的那天写缓一缓
    const men = pickDefaults('chuxing', loadStore().sets[0], FROM), tiers = (await fetchOften(FROM, 8, [{ e: 'chuxing', couple: men.couple, zhu: men.zhu }])).days;
    for (const [i, f] of (await forMeDays(meBirth(loadStore().sets[0])!, FROM, 8, loadStore().sets[0])).entries()) expect(f.items.find((x) => x.kind === 'men')!.word === '缓一缓', f.date).toBe(/凶/.test(tiers[i].tiers[0]!.tier));
  }, 120_000);
  it('我几点走：赶上避开的、好钟点、都不是，三种都说得出', () => {
    expect(goSay('06:00', '5–7、15–19 点')).toBe('你 6 点走，正赶上要避开的 5–7 点：有票的照原来的点走，头一段慢一点；自己开车不赶的，过了 7 点再走');
    expect(goSay('09:30', '5–7 点', '钟点挑巳时（9–11 点，上午）')).toBe('你 9 点半走，正在好钟点里');
    expect(goSay('12:00', '15–19 点')).toContain('15–19 点找地方歇一歇');
    expect(tripSays(['2026-12-24', '2026-12-26', '2027-01-02'], () => '凶')['2026-12-26']).not.toMatch(/不宜/);
    expect(tripSay(undefined, FROM)).toBe('');
  });
  it('填了几点走，提前一小时响，说的是那个钟点', async () => {
    set('huangli.remind.v1', { picked: true }); fixDay('chuxing', '2026-12-29'); putDrive({ go: { '2026-12-29': '06:00' } });
    await syncRemind();
    const x = phone.notices.find((v) => ymd(new Date(v.schedule.at)) === '2026-12-29')!;
    expect(new Date(x.schedule.at).getHours()).toBe(5); expect(x.body).toMatch(/你 6 点走/);
    expect(driveDays(FROM)).toEqual([]);
  });
});

describe('乙 4：办完有下文', () => {
  it('答完给往后七天的两三件，不推刚办完的那件', async () => {
    jia({ single: true, birth: '1995-06-06' });
    fixDay('chuxing', '2026-12-20'); setAnswer({ name: '出远门', date: '2026-12-20' }, 'ok');
    const xs = await fewOf(FROM, loadStore().sets[0], 'chuxing');
    expect(xs.length, JSON.stringify(xs)).toBeGreaterThanOrEqual(2); expect(xs.length).toBeLessThanOrEqual(3);
    for (const x of xs) { expect(x.date > FROM && x.date <= plus(FROM, 14), JSON.stringify(x)).toBe(true); expect(x.hash).not.toContain('e=chuxing'); }
    fixDay('chuxing', '2026-12-21');
    expect((await fewOf(FROM, loadStore().sets[0], 'chuxing')).length).toBeGreaterThanOrEqual(2);
  });
  it('车险续保：看得到、能改哪天、能去掉，我们家的一年和提醒跟着变', async () => {
    fixDay('qiyue', '2026-12-10', '提新车'); set('huangli.remind.v1', { picked: true });
    const [x] = followRows(FROM); expect(x).toMatchObject({ name: '车险续保' });
    putFollow(x.key, '2027-01-20');
    expect(followRows(FROM)[0].date).toBe('2027-01-20');
    expect(homeYear(FROM, {}).flatMap((m) => m.rows).find((r) => r.title === '车险续保')!.date).toBe('2027-01-20');
    await syncRemind(); expect(phone.notices.some((v) => /车险续保/.test(v.title) && ymd(new Date(v.schedule.at)) === '2027-01-06')).toBe(true);
    putFollow(x.key, 'x'); expect(followRows(FROM)).toEqual([]);
  });
  it('过了腊八说头一次过年安排；接亲只有下午钟点的带那半句', async () => {
    set('huangli.remind.v1', { fest: true });
    const { rang } = await walk(30);
    expect(rang.some((x) => x.d === nextLunar(12, 9, FROM).date && /腊八就是年/.test(x.title + x.body)), all(rang)).toBe(true);
    expect(amLocal('jiaqu', '婚礼', '钟点挑申时（15–17 点，下午）')).toBe('上午接亲的，照当地习惯定时间');
    for (const [e, n, h] of [['jiaqu', '领证', '15–17 点'], ['jiaqu', '婚礼', '9–11 点'], ['banjia', '搬家', '15–17 点'], ['jiaqu', '婚礼', '']]) expect(amLocal(e, n, h)).toBe('');
  }, 120_000);
});

describe('乙 5：顺不顺', () => {
  const make = (n: number, f: (i: number) => { v: 1 | 0 | -1; f?: string; j?: boolean }): Shuns => Object.fromEntries(Array.from({ length: n }, (_, i) => [plus('2026-12-01', i), f(i)]));
  it('满 7 天就拿四格对一句，标题跟着走；都写照常的照实说对不出', () => {
    const xs = make(7, (i) => ({ v: i < 2 ? 1 : 0, f: i < 3 ? '2111' : '1111', j: false }));
    expect(shunSays(xs).join('')).toContain('说见面顺的 3 天，你顺了 2 天；别的日子 4 天，你顺了 0 天。');
    expect(shunTitle(xs)).toBe('黄历说见面顺的那几天，你过得怎样');
    const flat = make(7, () => ({ v: 1, f: cellCode([{ word: '照常' }, { word: '照常' }, { word: '照常' }, { word: '照常' }]), j: false }));
    expect(shunSays(flat).join('')).toMatch(/对不出准不准/); expect(shunSays(flat).join('')).not.toMatch(/再记/); expect(shunTitle(flat)).toBe('看你的规律');
    // 半路才填生日：有三天带四格就用四格
    expect(shunSays(make(8, (i) => ({ v: 1, ...(i > 4 ? { f: i > 6 ? '1210' : '1110' } : {}), j: false }))).join('')).toMatch(/说.+的 \d 天/);
  });
});

describe('乙 6、乙 11：不想让人看见的', () => {
  it('名单：辞职、看病、求子、备孕、分手要藏；搬家、理发、孩子打疫苗、入职照写', () => {
    for (const [n, e] of [['辞职', 'shangren'], ['看病', 'qiuyi'], ['近视手术', 'qiuyi'], ['产检', 'qiuyi'], ['求子', 'qiusi'], ['备孕检查', 'qiuyi'], ['分手', 'jiechu'], ['离婚', 'jiechu']]) expect(isSecret(n, e), n).toBe(true);
    for (const [n, e] of [['搬家', 'banjia'], ['理发', 'titou'], ['打疫苗', 'qiuyi'], ['入职', 'shangren'], ['面试', 'kaoshi']]) expect(isSecret(n, e), n).toBe(false);
    expect(hush('周二是辞职', ['辞职'])).toBe('周二是你记下的事');
  });
  it('60 天里通知和小组件都不写事名，到日子照样响；疫苗照写', async () => {
    jia({ single: true, birth: '1996-04-12' }); set('huangli.remind.v1', { daily: '08:00', picked: true, week: true });
    fixDay('shangren', '2026-12-29', '辞职'); fixDay('qiusi', '2027-01-06', '求子'); fixDay('qiuyi', '2027-01-20', '近视手术'); fixDay('qiuyi', '2027-02-02', '打疫苗');
    set('huangli.hold.v1', { 'jiechu|2027-01-28': { n: '分手', at: '2027-01-21' } });
    const { rang, widgets } = await walk();
    expect(all(rang)).not.toMatch(/辞职|求子|手术|分手/);
    for (const w of widgets) expect((JSON.parse(w) as { picks: { name: string }[] }).picks.map((p) => p.name).join()).not.toMatch(/辞职|求子|手术|分手/);
    for (const [d, t] of [['2026-12-28', '明天有件你记下的事'], ['2026-12-29', '今天有件你记下的事'], ['2027-01-05', '明天有件你记下的事'], ['2027-01-19', '明天有件你记下的事'], ['2027-02-01', '明天打疫苗']]) expect(rang.some((x) => x.d === d && (x.title + x.body).includes(t)), `${d}\n${all(rang)}`).toBe(true);
  }, 120_000);
});

describe('乙 7：同一件事不说两遍', () => {
  const left = (d: string) => (Date.parse(d) - Date.parse(FROM)) / 864e5;
  it('周岁在家里、又定了请客：并成一句', () => {
    jia({ kids: [{ name: '小石头', birth: '2026-01-02' }] }); fixDay('yanke', '2026-12-26', '周岁');
    expect(lineOf(lineItems(FROM), FROM)!.say).toBe(`周岁还有 ${left('2027-01-02')} 天，${left('2026-12-26')} 天后请客`);
  });
  it('妈妈生日和生日请客并成一条', () => {
    fixDay('yanke', '2026-12-27', '生日请客');
    const xs = lineItems(FROM, [{ name: '妈妈的生日', date: '2026-12-29', show: '2026-12-15', hash: '#/wode?d=2026-12-29', is: true }]);
    expect(xs).toHaveLength(1); expect(xs[0].say).toMatch(/^妈妈的生日还有 \d 天，\d 天后请客$/);
  });
  it('提醒里叫「周岁请客」', async () => {
    jia({ kids: [{ name: '小石头', birth: '2026-01-02' }] }); fixDay('yanke', '2026-12-26', '周岁');
    expect((await pickedPlan(FROM))[0].show).toBe('周岁请客');
  });
});

describe('乙 8 到乙 13', () => {
  it('尾牙进过年安排、我们家的一年；自己定了尾牙的，节里那天不重说', () => {
    const d = nextLunar(12, 16, FROM).date;
    expect(guonian(FROM).rows.find((x) => x.name === '尾牙')!.date).toBe(d);
    expect(homeYear(FROM, {}).flatMap((m) => m.rows).some((r) => r.title === '尾牙' && r.date === d)).toBe(true);
    fixDay('yanke', plus(d, -2), '尾牙');
    expect(homeYear(FROM, {}).flatMap((m) => m.rows).filter((r) => r.title === '尾牙').map((r) => r.date)).toEqual([plus(d, -2)]);
  });
  it('养着只认手术、拔牙、住院；疫苗有自己的清单，办完说打完了', () => {
    for (const n of ['打疫苗', '体检', '复查', '产检', '洗牙', '看病']) {
      localStorage.clear(); expect(HEAL.test(n), n).toBe(false);
      fixDay('qiuyi', '2026-12-20', n); setAnswer({ name: n, date: '2026-12-20' }, 'seen');
      expect(healing(FROM), n).toBeUndefined(); expect(eventState('titou', FROM)).toMatchObject({ rest: false });
    }
    const p = prepOf('打疫苗', 'qiuyi')!, t = [...p.week, ...p.eve].join(); expect(t).toMatch(/接种本.*发烧.*半小时/); expect(t).not.toMatch(/麻药|空腹/);
    expect(VAX.test('打疫苗') && doneSay('打疫苗', false, 'qiuyi')).toBe('打完了'); expect(isCare('打疫苗', 'qiuyi')).toBe(true);
  });
  it('做过手术、拔牙、住院的，半个月不推理发、首页那句仍在；第十五天起照常', () => {
    for (const n of ['近视手术', '拔牙', '拔智齿', '住院', '全飞秒']) {
      localStorage.clear(); fixDay('qiuyi', '2026-12-20', n); setAnswer({ name: n, date: '2026-12-20' }, 'seen');
      for (const k of [1, 7, 14]) { const d = plus('2026-12-20', k); expect(healing(d), `${n} ${k}`).toBe(n); for (const e of ['titou', 'muyu'] as const) expect(eventState(e, d)).toMatchObject({ rest: true, nurse: true }); }
      expect(healing('2027-01-04')).toBeUndefined(); expect(eventState('titou', '2027-01-04').rest).toBe(false);
      expect(afterCare(plus('2026-12-20', 3)), n).not.toBe('');
      if (/术$/.test(n)) expect(afterCare(plus('2026-12-20', 14))).toMatch(/^(?!.*手术).*问医院/); // 首页不写名字（二十九批）
    }
  });
  it('允许过通知的，定了就排上；自己关掉过的不替他开', async () => {
    fixDay('kaoshi', '2027-01-14', '期末考'); await pickOn();
    expect(readRemind().picked).toBe(true);
    localStorage.clear(); set('huangli.askremind.v1', { picked: 'off' }); fixDay('kaoshi', '2027-01-14', '期末考');
    await pickOn(); expect(readRemind().picked).toBeUndefined();
  });
  it('初二定了回娘家：节日那行不再说另一个钟点', () => {
    const d = nextLunar(1, 2, FROM).date, h = { [d]: '7–9、11–15 点' };
    const fest = () => homeYear(FROM, {}, h).flatMap((m) => m.rows).find((r) => r.kind === 'fest' && r.date === d)!.hour;
    expect(fest()).toMatch(/7–9/); fixDay('chuxing', d, '回娘家'); expect(fest()).toBeUndefined();
  });
});
