// @vitest-environment jsdom
/** 第十一轮 M 组（D-0040 第二节第 3、4 条，第六节）：家里的日子、接下一件、应景、提醒占位。资料全是虚构的。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { asks, askSay, chainOf } from '../src/domain/after';
import { cnNum, lunarMd, lunarToSolar, occurrences, plus, tellOn, weekendBefore, weekOf, zuoqiAhead, type FamilyDay } from '../src/domain/familyDays';
import { CHONG, dayGz } from '../src/domain/ganzhi';
import { icsCalendar } from '../src/domain/ics';
import { prepOf, stepsAhead, stepsOf } from '../src/domain/nextThing';
import { MAX_NOTICES, notices, type RemindSet } from '../src/domain/remind';
import { seasons, seasonSay } from '../src/domain/season';
import { nextLunar } from '../src/domain/lunarNext';
import { zuoqi } from '../src/domain/zuoqi';
import { addFamily, dropFamily, encodeDays, familyLink, parseDays, readFamily, sharedDays, zhiOf } from '../src/services/family';
import { lineItems, lineOf, setAnswer, setTicked } from '../src/services/homeLine';
import { chongSay, familyAll, familyIcs, homeDays, moreNotices, nextSang, pickedPlan, soonDays } from '../src/services/homePlan';
import { bornKids, bornOn, kidDays, kidMarks } from '../src/services/jia';
import { addPicked } from '../src/services/picked';
import { oftenOf, basisOf, leafAnswer } from '../server/almanac';
import { digestOf } from '../server/digest';
import { hourUse } from '../src/domain/decisive';
import { folkFixedOf, type AlmanacLeafData } from '../src/domain/almanacShared';
import { jiesuOf } from '../server/today-extra';

vi.mock('../src/services/digest', () => ({ digest: async () => [], myDigest: async () => [], homeNow: () => ({}) }));
vi.mock('../src/services/api', async (o) => ({ ...(await o<object>()), fetchHour: async () => '钟点挑巳时（9–11 点）' }));
const TODAY = '2026-12-22';
const day = (x: Partial<FamilyDay> & Pick<FamilyDay, 'kind' | 'm' | 'd'>): FamilyDay => ({ id: 'x', name: '奶奶', ...x });
const jia = (j: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [j] }));
beforeEach(() => localStorage.clear());

describe('家里的日子：每年是公历哪天', () => {
  it('农历生日往后五年，和 lunarNext 逐年一致；没有三十的写明', () => {
    const xs = occurrences(day({ kind: 'birth', m: 12, d: 30 }), TODAY, 5);
    let from = TODAY;
    for (const x of xs) { const n = nextLunar(12, 30, from); expect(x.date).toBe(n.date); expect(!!x.note).toBe(!n.lunar.endsWith('三十')); from = plus(n.date, 1); }
    expect(xs[0]).toMatchObject({ date: '2027-02-05', lunar: '腊月廿九', note: '这回腊月没有三十，按廿九过' });
    expect(new Set(xs.map((x) => x.date.slice(0, 4))).size).toBe(5);
  });
  it('闰月生的按平月过，写明；换算农历年月日到公历', () => {
    expect(occurrences(day({ kind: 'birth', m: 6, d: 5, from: '2025-07-29' }), TODAY)[0].note).toBe('闰六月的，按六月过');
    expect(lunarToSolar(2027, 1, 1)).toBe('2027-02-06');
  });
  it('忌日的周年、三周年和做七排期同一天；不到百日的先列做七', () => {
    for (const death of ['2024-01-05', '2023-04-01', '2025-07-29', '2026-12-10', '2024-02-09']) {
      const z = zuoqi(death);
      const l = new Map(occurrences(day({ kind: 'ji', ...(({ m, d }) => ({ m, d }))(md(death)), from: death }), plus(death, 1), 3).map((x) => [x.n, x]));
      expect(l.get(1)!.date, death).toBe(z.find((x) => x.label === '周年')!.date);
      expect(l.get(3)!.date, death).toBe(z.find((x) => x.label === '三周年')!.date);
      expect(l.get(3)!.note).toMatch(/^三周年/);
    }
    const seven = zuoqiAhead(day({ kind: 'ji', m: 11, d: 2, from: '2026-12-10', name: '爷爷' }), TODAY);
    expect(seven[0]).toMatchObject({ title: '爷爷二七', date: '2026-12-23' });
    expect(seven.at(-1)!.title).toBe('爷爷百日');
    expect(zuoqiAhead(day({ kind: 'ji', m: 11, d: 24, from: '2024-01-05' }), TODAY)).toEqual([]);
  });
  it('周年按公历；2 月 29 日平年算 28 日；当天不算第零年', () => {
    expect(occurrences(day({ kind: 'cert', name: '', m: 1, d: 8, from: '2027-01-08' }), '2027-01-08', 2).map((x) => [x.date, x.title])).toEqual([['2028-01-08', '领证一周年'], ['2029-01-08', '领证两周年']]);
    expect(occurrences(day({ kind: 'wed', name: '爸妈', m: 2, d: 29, from: '1996-02-29' }), TODAY)[0]).toMatchObject({ date: '2027-02-28', title: '爸妈结婚三十一周年', note: '这回没有2月29日，按28日算' });
    expect(occurrences(day({ kind: 'wed', name: '爸妈', m: 5, d: 1 }), TODAY)[0].title).toBe('爸妈结婚纪念日');
    expect([1, 2, 10, 12, 20, 23].map(cnNum)).toEqual(['一', '两', '十', '十二', '二十', '二十三']);
  });
  it('生日在周中：只往前挑周末，冲寿星就换一天，过去了不提；提前到周四说', () => {
    const ok = () => false; // 那天宴客不凶
    for (let i = 0; i < 400; i++) {
      const d = plus(TODAY, i + 10);
      const zhi = '子丑寅卯辰巳午未申酉戌亥'[i % 12];
      const e = weekendBefore(d, TODAY, zhi, ok);
      if (/[六日]/.test(weekOf(d))) { expect(e).toBeUndefined(); continue; }
      if (!e) continue;
      expect(e.date < d && /[六日]/.test(weekOf(e.date)) && CHONG(dayGz(e.date)[1]) !== zhi).toBe(true);
      expect(tellOn(d, e) <= plus(d, -3) && tellOn(d, e) < e.date).toBe(true);
      if (weekOf(e.date) === '周日') expect(e.say).toMatch(/周六那天冲寿星/);
    }
    expect(weekendBefore('2026-12-23', TODAY, '', ok)).toBeUndefined(); // 上周末已经过了
    expect(weekendBefore('2027-01-27', TODAY, '', ok)).toEqual({ date: '2027-01-23', say: '想周末提前过，选1月23日（周六）' });
  });
});
const md = lunarMd;

describe('存在本机、发给家人', () => {
  it('不重复记；补得上年份；去得掉；坏了的存档不出错', () => {
    expect(addFamily([{ kind: 'birth', name: '奶奶', m: 12, d: 20 }, { kind: 'ji', name: '爷爷', m: 11, d: 24 }])).toBe(true);
    addFamily([{ kind: 'birth', name: '奶奶', m: 12, d: 20, from: '1950-02-06' }]);
    expect(readFamily().map((x) => [x.name, x.from])).toEqual([['奶奶', '1950-02-06'], ['爷爷', undefined]]);
    dropFamily(readFamily()[0].id);
    expect(readFamily()).toHaveLength(1);
    for (const bad of ['{', '{}', '[1,null,{"id":"a","kind":"constructor","name":"a","m":1,"d":1},{"id":"a","kind":"birth","name":"a","m":13,"d":1}]']) { localStorage.setItem('huangli.family.v1', bad); expect(readFamily()).toEqual([]); }
  });
  it('链接资料在 # 后面，不带出生年份，发过去还是原来那几个', () => {
    const xs = [{ kind: 'birth' as const, name: '奶奶', m: 12, d: 20, from: '1950-02-06' }, { kind: 'wed' as const, name: '', m: 10, d: 1, from: '2020-10-01' }];
    const url = familyLink(xs);
    expect(new URL(url).search).toBe('');
    expect(decodeURIComponent(url)).not.toMatch(/1950|2020/);
    expect(sharedDays(new URL(url).hash)).toEqual(xs.map(({ from: _, ...x }) => x));
    expect(sharedDays('#/tixing')).toBeNull();
  });
  it('别人发来的当不可信：超长不认、最多 30 个、坏的丢掉、称呼只当文字', () => {
    expect(parseDays('b,1,1,a;'.repeat(2000))).toEqual([]);
    expect(parseDays(Array.from({ length: 60 }, (_, i) => `b,1,1,a${i}`).join(';'))).toHaveLength(30);
    expect(parseDays('b,13,1,a;b,1,31,a;z,1,1,a;b,1,1,;b,1;;w,2,30,a;constructor,1,1,a')).toEqual([]);
    const [x] = parseDays(`b,1,1,<img src=x>\u202E\u0000\n${'长'.repeat(50)}`);
    expect(x.name).not.toMatch(/[<>\u202E\u0000\n]/);
    expect([...x.name].length).toBeLessThanOrEqual(12);
    expect(encodeDays([{ kind: 'birth', name: 'a;b,1', m: 1, d: 1 }])).toBe('b,1,1,ab1');
    expect(sharedDays('#/tixing?f=乱写')).toEqual([]);
  });
  it('日历五年，每条带回 App 的链接，提前几天、前一晚各响一次；自己那条写「我」；忌日不提周末', async () => {
    jia({ single: true, birth: '1995-05-03' });
    addFamily([{ kind: 'ji', name: '爷爷', m: 11, d: 24, from: '2024-01-05' }]);
    const xs = await familyIcs(familyAll(TODAY), TODAY);
    expect(xs).toHaveLength(10);
    expect(xs.every((x) => x.url?.includes(`#/today?d=${x.date}&n=`) && Number(x.ahead ?? 0) >= 3)).toBe(true);
    expect(new Set(xs.map((x) => x.title))).toEqual(new Set(['我的生日', '爷爷的忌日']) /* D-0042 r14-3：自己的默认过公历 */);
    expect(xs.filter((x) => /忌日/.test(x.title)).every((x) => !/周末|周六/.test(x.note!) && x.ahead === 3)).toBe(true);
    const t = icsCalendar(xs);
    expect(t.match(/BEGIN:VALARM/g)).toHaveLength(20);
    expect(t).toMatch(/TRIGGER:-PT62H/);
    expect(new Set([...t.matchAll(/UID:(\S+)/g)].map((m) => m[1])).size).toBe(10);
  });
  it('「我家」里的人自动算上；同一个人不列两遍；长辈的出生年拿来看冲', () => {
    jia({ single: true, birth: '1995-05-03', elders: [{ name: '奶奶', year: 1950 }] });
    addFamily([{ kind: 'birth', name: '奶奶', m: 12, d: 20 }]);
    expect(familyAll(TODAY).map((x) => [x.name, !!x.mine])).toEqual([['奶奶', false], ['你', true]]);
    expect(zhiOf({ kind: 'birth', name: '奶奶' })).toBe('寅');
    const d = Array.from({ length: 12 }, (_, i) => plus(TODAY, i)).find((x) => dayGz(x)[1] === '申')!;
    expect(chongSay(d, TODAY)).toBe('这天冲属虎的奶奶，不用换日子，讲究的办事那会儿避一避');
    expect(chongSay(plus(d, 1), TODAY)).toBe('');
    // 冲到办事的自己、寿星，不说「不用换日子」（盲审五 w18m-1、2）
    const near = Array.from({ length: 12 }, (_, i) => plus('2027-01-16', i)).find((x) => dayGz(x)[1] === '申')!; // 生日（腊月二十，1月27日）前后一个月里请客，才当是给奶奶办的
    expect(chongSay(near, TODAY, false, false, 'yanke')).toBe('这天冲寿星（属虎的奶奶），改得了的另挑一天更好');
    jia({ single: true, birth: '1998-05-03', elders: [{ name: '奶奶', year: 1950 }] });
    expect(chongSay(d, TODAY, false, false, 'kaiye')).toMatch(/你.*改得了的另挑一天/);
  });
});

describe('提醒最多 60 条：家里的日子、定好的日子先占位', () => {
  const memo = new Map<string, AlmanacLeafData>();
  const digest = (from: string, n: number) => digestOf(from, n, undefined, (d) => memo.get(d) ?? (memo.set(d, leafAnswer(d)), memo.get(d)!));
  const all: RemindSet = { daily: '08:00', picked: true, moon: true, birth: true, fest: true, gods: ['观音菩萨', '财神'] };
  it('开着每天一句、存 12 个家里的日子、一年不打开，12 个当天一个都不少', () => {
    addFamily(Array.from({ length: 12 }, (_, i) => ({ kind: i % 3 ? 'birth' as const : 'ji' as const, name: `家人${i}`, m: i + 1, d: 28 - i })));
    const home = homeDays(familyAll(TODAY, {}), TODAY);
    expect(home).toHaveLength(12);
    const days = digest(TODAY, 35);
    const long = [...days, ...Array.from({ length: 300 }, (_, i) => ({ ...days[i % 35], d: plus(TODAY, 35 + i) }))]; // 每天一句再多也挤不掉
    const xs = notices(all, `${TODAY}T09:00`, { days: long, picked: [{ name: '搬家', date: '2027-06-08', hash: '#/x' }], home, more: moreNotices(all, TODAY, days) });
    expect(xs).toHaveLength(MAX_NOTICES);
    for (const h of home) expect(xs.filter((x) => x.at === `${h.date}T08:00`).map((x) => x.title), h.title).toContain(`今天是${h.title}`);
    for (const h of home) expect(xs.some((x) => x.at.startsWith(h.tell) && `${x.title}${x.body}`.includes(`${h.title}还有`)), h.title).toBe(true); // D-0042 第八节 8：和每天一句、别的事同一个早上的并成一条
    expect(xs.map((x) => x.title)).toEqual(expect.arrayContaining(['搬家还有 7 天', '明天搬家', '今天搬家']));
    expect([...xs].sort((a, b) => a.at.localeCompare(b.at))).toEqual(xs);
    expect(xs.every((x) => !('rank' in x))).toBe(true);
  });
  it('位子不够时先保前一晚和当天，再给提前几天的（前一晚要备东西，N26g-1）；近的先占，远的下回打开再排', () => {
    const home = Array.from({ length: 45 }, (_, i) => ({ title: `家人${i}的农历生日`, date: plus('2027-01-10', i * 7), tell: plus('2027-01-07', i * 7), birth: true }));
    const xs = notices({ birth: true, daily: '08:00' }, `${TODAY}T09:00`, { days: [], picked: [], home });
    expect(xs).toHaveLength(MAX_NOTICES);
    const of = (re: RegExp) => xs.filter((x) => re.test(x.title)).map((x) => x.title.replace(/^(今天|明天)是|还有.*$/g, ''));
    expect(of(/^今天是/)).toEqual(home.slice(0, of(/^今天是/).length).map((h) => h.title));
    expect(of(/^明天是/).length - of(/^今天是/).length).toBeLessThan(2);
    expect(of(/还有/)).toEqual(home.slice(0, of(/还有/).length).map((h) => h.title));
    expect(of(/还有/).length).toBeLessThan(6);
  });
  it('忌日说得稳重；定好的日子前一晚带钟点、冲谁、没打勾的准备', async () => {
    addFamily([{ kind: 'ji', name: '爷爷', m: 11, d: 24, from: '2024-01-05' }, { kind: 'birth', name: '奶奶', m: 12, d: 20, from: '1950-02-06' }]);
    const xs = notices(all, `${TODAY}T09:00`, { days: [], picked: [], home: homeDays(familyAll(TODAY, {}), TODAY) });
    const ji = xs.filter((x) => /爷爷/.test(x.title)).map((x) => x.title + x.body).join();
    expect(ji).toMatch(/三周年/);
    expect(ji).not.toMatch(/顺利|周末|快乐|吉/);
    const d = Array.from({ length: 12 }, (_, i) => plus('2027-01-08', i)).find((x) => dayGz(x)[1] === '申')!;
    addPicked('banjia', d);
    setTicked({ name: '搬家', date: d }, ['证件、钥匙、贵重东西单独一包，自己带']);
    const eve = notices({ picked: true }, `${TODAY}T09:00`, { days: [], picked: await pickedPlan(TODAY) }).find((x) => x.title === '明天搬家')!;
    // 领证不挑钟点，当天那条不叫人点开看几点
    addPicked('jiaqu', '2027-02-01', '领证');
    const cert = notices({ picked: true }, `${TODAY}T09:00`, { days: [], picked: await pickedPlan(TODAY) }).find((x) => x.title === '今天领证')!;
    expect(cert.body).toBe('证件、照片带好，不用赶。') /* 第 14 组：每件事说自己那几样 */;
    expect(eve.at).toBe(`${plus(d, -1)}T20:00`);
    expect(eve.body).toBe('钟点挑巳时（9–11 点）。这天冲属虎的奶奶，不用换日子，讲究的办事那会儿避一避。第二天要用的装一箱：洗漱、充电器、换洗衣服。');
  });
  it('钟点只给最好的一段，和详情同一个算法；十二个时辰不跟着给', () => {
    const d = '2027-01-08';
    const t = oftenOf(d, 1, [{ e: 'banjia' }], undefined, true).days[0].tiers[0];
    const b = basisOf(d, 'banjia');
    expect(t.hour).toBe(hourUse('banjia', b.judged, b.hours!).say);
    expect(t.j).toHaveProperty('hours', []);
    expect(oftenOf(d, 1, [{ e: 'banjia' }]).days[0].tiers[0]).not.toHaveProperty('hour');
  });
});

describe('办完一件，接下一件', () => {
  it('认得出是哪一串', () => {
    expect(['领证', '婚礼', '搬家', '入宅', '开业', '提车', '签约', '买房', '安葬', '出殡'].map((n) => chainOf(n))).toEqual(['cert', 'wed', 'move', 'move', 'open', 'car', 'deal', 'house', 'sang', 'sang']);
    expect(['考试', '头七', '满月酒', '看病'].map((n) => chainOf(n))).toEqual([undefined, undefined, undefined, undefined]);
    expect([asks('满月酒'), asks('考试'), asks('头七')]).toEqual([true, false, false]);
  });
  it('领证：婚礼、安床另挑，回门是婚礼第三天，一周年算出来', () => {
    const xs = stepsOf('cert', '2027-01-08', TODAY);
    expect(xs.map((x) => x.name)).toEqual(['领证一周年', '婚礼']); // 只领证的不催新床、回门（r15-N1）
    expect(xs[1].hash).toMatch(/e=jiaqu&m=2027-01/);
    expect(xs[0].date).toBe('2028-01-08');
    expect(stepsOf('cert', '2027-01-08', TODAY, { noWed: true }).map((x) => x.name)).toEqual(['领证一周年']);
    expect(stepsOf('cert', '2027-01-08', TODAY, { wedding: '2027-05-01' })[3].date).toBe('2027-05-03');
  });
  it('宝宝：满月、百日、周岁和「我家」同一天；没出生的写明按预产期估', () => {
    const xs = stepsOf('baby', '2027-03-10', TODAY);
    const by = new Map(xs.map((x) => [x.name, x]));
    for (const [n, d] of kidMarks('2027-03-10')) expect(by.get(n)!.date).toBe(d);
    expect(by.get('满月')!.note).toMatch(/按预产期估/);
    expect(stepsOf('baby', '2026-12-01', TODAY).map((x) => x.name)).toContain('起名'); // L05-C：生了以后留到满月
    expect(stepsOf('baby', '2026-11-01', TODAY).map((x) => x.name)).not.toContain('起名');
  });
  it('丧事：做七到三周年和排期一致，之后是每年的忌日；没填哪天只给立碑', () => {
    const xs = stepsOf('sang', '2024-01-08', TODAY, { death: '2024-01-05' });
    for (const z of zuoqi('2024-01-05')) expect(xs.find((x) => x.name === z.label)!.date).toBe(z.date);
    expect(stepsAhead(xs, TODAY).map((x) => x.name)).toEqual(['三周年', '立碑', '以后每年的忌日']);
    expect(xs.at(-1)!.date! > xs.find((x) => x.name === '三周年')!.date!).toBe(true);
    expect(stepsOf('sang', '2027-01-08', TODAY).map((x) => x.name)).toEqual(['立碑']);
  });
  it('准备的事：先做的七样都有，都是实用的，不写忌讳', () => {
    for (const n of ['搬家', '领证', '婚礼', '开业', '满月酒', '出远门', '安葬']) {
      const p = prepOf(n)!;
      for (const xs of [p.week, p.eve]) { expect(xs.length, n).toBeGreaterThanOrEqual(2); expect(xs.length, n).toBeLessThanOrEqual(3); }
      if (p.far) { expect(p.far.length, n).toBeGreaterThanOrEqual(3); expect(p.far.length, n).toBeLessThanOrEqual(4); }
      expect([...p.week, ...p.eve].join()).not.toMatch(/忌|凶|不能|不许|千万/);
    }
  });
  it('第二天问一句；丧事不问顺不顺利', () => {
    expect(askSay('搬家', '昨天')).toBe('昨天搬家，顺利吗？');
    expect(askSay('婚礼', '昨天')).toBe('昨天的婚礼，顺利吗？');
    expect(askSay('安葬', '昨天', true)).not.toMatch(/顺利/);
  });
});

describe('应景的日子', () => {
  it('和今日页节俗栏、历法对得上；南北小年都有；提前三天说', () => {
    const xs = seasons(TODAY);
    expect(xs.map((x) => x.key)).toEqual(expect.arrayContaining(['laba', 'xiaonian', 'xiaonian2', 'chuxi', 'chuyi', 'chuwu', 'kaigong', 'yuanxiao', 'longtaitou', 'qingming', 'duanwu', 'qixi', 'zhongyuan', 'zhongqiu', 'chongyang', 'dongzhi']));
    const by = Object.fromEntries(xs.map((x) => [x.key, x.date]));
    expect(by).toMatchObject({ laba: '2027-01-15', chuxi: '2027-02-05', chuyi: '2027-02-06', chuwu: '2027-02-10', kaigong: '2027-02-13', yuanxiao: '2027-02-20', dongzhi: '2026-12-22', qingming: '2027-04-05', zhongqiu: '2027-09-15' });
    expect(folkFixedOf('jizao', 12, 23) + jiesuOf(by.xiaonian).join()).toMatch(/北方小年/);
    expect(plus(by.xiaonian, 1)).toBe(by.xiaonian2);
    for (const k of ['xiaonian', 'xiaonian2', 'laba', 'duanwu', 'qixi', 'zhongyuan', 'zhongqiu', 'chongyang', 'yuanxiao', 'longtaitou', 'qingming', 'dongzhi', 'chuxi']) expect(jiesuOf(by[k]), k).toBeTruthy();
    const s = seasonSay(xs.find((x) => x.key === 'chuwu')!, '2027-02-07', '9–11 点');
    expect(s.lead).toBe('正月初五还有 3 天');
    expect(s.what).toMatch(/迎财神.*挑 9–11 点。$/);
    expect(seasonSay(xs.find((x) => x.key === 'xiaonian')!, by.xiaonian, '9–11 点').what).not.toMatch(/9–11/);
  });
});

describe('首页倒数那一行', () => {
  it('同一天合成一句，其余「另有几件」；今天明天的在前，等着答的其次', async () => {
    addPicked('banjia', '2027-01-23');
    addPicked('anchuang', '2027-01-23');
    addPicked('chuxing', '2027-02-01');
    let l = lineOf(lineItems(TODAY), TODAY)!;
    expect([l.say, l.more]).toEqual(['搬家、安床还有 32 天', 1]);
    const next = '2027-01-24';
    expect(lineOf(lineItems(next), next)!.say).toBe('昨天搬家，顺利吗？');
    setAnswer({ name: '搬家', date: '2027-01-23' }, 'ok');
    l = lineOf(lineItems(next), next)!;
    expect(l.say).toBe('出远门还有 8 天');
    addFamily([{ kind: 'birth', name: '奶奶', m: 12, d: 20 }]);
    const items = lineItems(next, await soonDays(next));
    expect(lineOf(items, next)!.say).toBe('奶奶的农历生日还有 3 天');
    expect(items[0].note).toMatch(/^农历腊月二十。(想周末提前过，今天就行。)?老习俗：煮碗长寿面/); // 今天是那个周日，断网没查到宜不宜请客就不写（N05-2）；D-0042 L04-2：点开写做什么
    expect(lineOf([], TODAY)).toBeNull();
  });
  it('过了预产期还没改生日的问一声；丧事第二天轻轻一句，给下一个要记的日子', () => {
    jia({ pregnant: true, kids: [{ name: '宝宝', birth: '2027-03-10' }] });
    expect(lineItems('2027-03-09').some((x) => x.ask)).toBe(false);
    expect(lineItems('2027-03-12')[0].name).toBe('宝宝出生了吗？');
    setAnswer({ name: '宝宝出生', date: '2027-03-10' }, 'seen');
    expect(lineItems('2027-03-12').some((x) => x.ask)).toBe(false);
    // 盲审 s12：答了「还没生」，不当宝宝已出生（不数第几天、不报满月）；点了「生了」才算
    const j0 = { pregnant: true, kids: [{ name: '宝宝', birth: '2027-03-10' }] };
    expect([bornKids(j0, '2027-03-12').length, kidDays(j0, '2027-03-12').length]).toEqual([0, 0]);
    expect(kidDays(bornOn(j0, '2027-03-10', '2027-03-12'), '2027-03-13').length).toBeGreaterThan(0);
    addPicked('anzang', '2027-05-10');
    localStorage.setItem('huangli.zuoqi', '"2027-05-07"');
    const x = lineItems('2027-05-11').find((v) => v.ask === 'after')!;
    expect([x.sang, x.name]).toEqual([true, '这几天辛苦了，好好歇一歇']);
    expect(nextSang('2027-05-11')).toEqual({ name: '头七', date: '2027-05-13' });
    const n = moreNotices({ picked: true }, '2027-05-09', []).find((v) => v.at === '2027-05-11T10:00')!;
    expect(n.body).toBe('下一个要记的是头七，5月13日（周四）。');
  });
});
