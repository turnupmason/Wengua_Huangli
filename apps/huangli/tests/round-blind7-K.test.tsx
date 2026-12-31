/** 盲审第七轮：丧事、修坟、立碑、扫墓、做七（y11m）。资料都是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, render, waitFor } from '@testing-library/react';
import { answerOften, eventMonth, leafAnswer } from '../server/almanac';
import { feedAnswer } from '../server/ical';
import { withClock } from '../src/domain/shareImage';
import { minorWay, previewShareText, shareClock, whoseClock, workClock } from '../src/domain/calendarShare';
import { bookOffs } from '../src/domain/booksSay';
import { tierOf, tipSay, type EventId } from '../src/domain/almanacShared';
import { folkLead, folkName } from '../src/domain/fewDays';
import { prepOf } from '../src/domain/nextThing';
import { askWhere, bothClocks, thereOnly } from '../src/domain/placeClock';
import { overNote } from '../src/domain/pickCard';
import { jiaMove, plainXz, stackedNotes } from '../src/domain/plain';
import { XzBlock } from '../src/ui/DayDetail';
import { lunarToSolar } from '../src/domain/lunarLite';
import { folkOn, sameSang, xiangSay } from '../src/domain/familyDays';
import { noonSay } from '../src/domain/hourSay';
import { hoursLine } from '../src/domain/share';
import { pickedIcs } from '../src/services/pickedIcs';
import { comingDates, folkPick, graveless } from '../src/services/picked';
import { badLines, badPicks, pickChanges, redKeys } from '../src/services/pickedCheck';
import { chongSay, hourSay, pickedPlan } from '../src/services/homePlan';
import { homeYear, yearHours } from '../src/services/homeYear';
import { loadStore } from '../src/services/jia';
import { weekOfDays } from '../src/services/week';
import { homeNow } from '../src/services/digest';
import { AlmanacLeaf } from '../src/ui/AlmanacLeaf';
import { MineView } from '../src/ui/MineView';

const memo = new Map<string, ReturnType<typeof leafAnswer>>(), leafFor = (d: string) => memo.get(d) ?? (memo.set(d, leafAnswer(d)), memo.get(d)!);
const month = (ev: EventId, m: string, zhu?: { wang: string }) => eventMonth(m, ev, undefined, zhu).days;
const pick = (ev: EventId, ...ds: string[]) => ds.map((d) => month(ev, d.slice(0, 7)).find((x) => x.date === d)!);

describe('圈的几天里有清明（y11m-1）', () => {
  it('立碑：先说清明照办，再说想错开的选哪天，不写「其余的都不宜」', () => {
    const ds = pick('libei', '2027-04-12', '2027-04-04', '2027-04-18', '2027-04-05', '2027-04-03');
    expect(ds.map((d) => folkName('libei', d))).toEqual(['', '', '', '清明', '']);
    expect(folkLead('libei', ds)).toBe('4月5日是清明，照习俗立碑、修坟就好，不用另挑。想错开的，选4月12日，不好不坏，能用。');
  });
  it('扫墓：清明前后的也照样能去；迁坟另说；没有这样的日子不出这句', () => {
    const days = ['2027-04-05', '2027-04-04', '2027-04-12'];
    expect(folkLead('saomu', pick('saomu', ...days))).toBe('4月5日是清明，照习俗扫墓就好，不用另挑。4月4日、4月12日也在清明前后，照样能去。');
    expect(folkLead('gaizang', pick('gaizang', ...days))).toBe('4月5日是清明，照习俗修坟、添土就好，不用另挑。要迁坟的，这几天都不算好。');
    expect(folkLead('libei', pick('libei', '2027-04-12', '2027-04-18'))).toBe('');
  });
});

describe('填了过世的人，几条老讲究叠着降等（y11m-2）', () => {
  const j = month('libei', '2027-06', { wang: '戊寅' }).find((d) => d.date === '2027-06-10')!;
  it('等级照旧；页面认得是哪几条降的，月历标 ↓，不写「只提醒」', () => {
    expect(tierOf(j)).toBe('凶'); expect(jiaMove(j)).toBe(-1);
    const ns = stackedNotes(j.zonghe); expect(ns).toHaveLength(2);
    expect(ns.map(tipSay).join('')).not.toContain('只提醒');
  });
  it('下面列着「冲过世的人」，就不写「没有相冲、相克的地方」；字用「克」', () => {
    const { container } = render(<XzBlock xz={j.zonghe!.xz!} owners={{ 事主: '过世的人' }} j={j as never} zhu={{ wang: '戊寅', who: ['过世的人', ''] } as never} ev="libei" />);
    const t = container.textContent!.replace(/[\u200b\u2060]/g, '');
    expect(t).toMatch(/冲过世的人/); expect(t).not.toMatch(/没有相冲|只提醒|相剋/); expect(t).toContain('叠在一起，所以差一些');
    expect(plainXz('纳音又相剋，《剋择讲义》说勿用')).toBe('纳音又相克，《剋择讲义》说勿用');
  });
});

it('立碑、扫墓没有入殓下葬，不叫人回避那一刻（y11m-3）；安葬照旧', () => {
  for (const e of ['libei', 'saomu']) expect(minorWay(e)).toBe('');
  expect(minorWay('anzang')).toBe('入殓、封棺、下葬时回避一下'); expect(minorWay('gaizang')).not.toMatch(/入殓/);
});

it('「最近的好日子」前头因老讲究让开的几天一起说（y11m-4）', () => {
  const o = (date: string, sj: string) => ({ date, tier: '次吉', sj });
  expect(overNote([o('2027-06-06', '辰日（老口诀说这天不宜哭丧）'), o('2027-07-10', '寅日'), o('2027-08-03', '寅日')], { date: '2027-08-10', tier: '次吉' }, '2027-03-25'))
    .toBe('更早的6月6日（周日）也是次吉，逢辰日，不讲究的也能用；7月10日、8月3日也逢老讲究，不讲究的照用');
});

it('有书说这天不可用、只是没点名的，「不利」里照实列（y11m-6）；已有书说忌的不重复', () => {
  const rows = [{ name: '《甲》', says: 'yes', what: '' }, { name: '《乙》', says: 'mute', what: '', day: '不可用' }, { name: '《丙》', says: 'mute', what: '', day: '中吉' }] as never[];
  expect(bookOffs(rows)).toEqual(['《乙》说这天「不可用」，没点名这件事']);
  expect(bookOffs([...rows, { name: '《丁》', says: 'no', what: '' } as never])).toEqual([]);
});

it('周年、做七的单子问在家还是去坟上；拜神照旧问庙里（y11m-7）', () => {
  for (const n of ['三周年', '头七', '百日', '父亲忌日']) expect(prepOf(n, 'jisi')!.week![0]).toBe('在家里拜还是去坟上，先定下来');
  expect(prepOf('祭祀拜神', 'jisi')!.week![0]).toContain('庙里');
});

describe('照习俗定的日子，定下以后哪儿都不说「凶、换一天」（y18m-1、y11m-1）', () => {
  const EV = ['saomu', 'jisi', 'gaizang', 'libei'] as const;
  const back = (d: string, n: number) => new Date(Date.parse(d) - n * 864e5).toISOString().slice(0, 10);
  const DAYS: [string, string][] = [['清明', '2027-04-05'], ['冬至', '2027-12-22'], ['中元', lunarToSolar(2027, 7, 15)], ['寒衣节', lunarToSolar(2027, 10, 1)], ['除夕', back(lunarToSolar(2028, 1, 1), 1)]];
  const put = (evs: readonly string[], d: string, t: string, n?: string, home?: unknown) => {
    localStorage.clear(); if (home) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [home] }));
    localStorage.setItem('huangli.picked.v1', JSON.stringify(Object.fromEntries(evs.map((e) => [e, d]))));
    localStorage.setItem('huangli.picked.info.v1', JSON.stringify(Object.fromEntries(evs.map((e) => [`${e}|${d}`, { t, a: '2027-01-02', ...(n ? { n } : {}) }]))));
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${back(d, 2)}T10:00:00+08:00`) });
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => { if (String(u).includes('/digest')) { const x = new URL(String(u), 'http://a/'); return new Response(feedAnswer('/api/almanac/digest', x.searchParams, new Date(), leafFor)!.body); } const lf = /\/almanac\/day\?d=([\d-]+)/.exec(String(u)); if (lf) return new Response(JSON.stringify(leafFor(lf[1]!))); if (!String(u).includes('often')) throw new TypeError('没有网'); const r = answerOften(JSON.parse(String(init!.body))); return new Response(JSON.stringify(r.body), { status: r.status }); }));
  };
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });
  const all = async (d: string) => {
    const today = back(d, 2), list = comingDates(today), jia = loadStore().sets[0] ?? {};
    const { container } = render(<MineView user={null} state="member" />);
    const plan = await pickedPlan(today);
    return { 改了: await pickChanges(), 我的: [...await badLines()], 提醒: [...await badPicks(list)], 常看: await redKeys(list.map((x) => `${x.event}|${x.date}`)), 提醒单: plan, 一年: (await yearHours(today, jia)).picks, 这一周: await weekOfDays(today, jia), 日历: await pickedIcs(list, jia), 页: container.textContent };
  };
  it.each(DAYS)('%s %s：扫墓、祭祀、修坟、立碑，每个出处都不出', async (_n, d) => {
    for (const t of ['上吉', '大凶']) {
      put(EV, d, t);
      const x = await all(d);
      expect(x.提醒单.filter((v) => EV.some((e) => v.hash.includes(`e=${e}`)))).toHaveLength(4);
      expect([x.改了, x.我的, x.提醒, x.常看]).toEqual([[], [], [], []]);
      expect(JSON.stringify(x)).not.toMatch(/[算是大]凶|换一天|huan=/);
    }
  }, 60000);
  it('冲到家里人照说：清明冲属猴的妻子、孩子，各出处都在，不接「换一天」（y11m 拿不准那条）', async () => {
    const d = '2027-04-05', me = { birth: '1966-05-20', self: '男', nvBirth: '1968-08-15', lead: '丈夫', noHouse: true, kids: [{ name: '孩子', birth: '1992-09-09' }] };
    for (const e of EV) {
      put([e], d, '大凶', undefined, me);
      const x = await all(d), said = chongSay(d, back(d, 2), e === 'libei' || e === 'gaizang', false, e);
      expect(said, e).toMatch(e === 'gaizang' ? /^这天冲属猴的妻子、孩子，要迁坟的，起坟、落葬时回避一下$/ : /^这天冲属猴的妻子、孩子，当天留意就行$/);
      expect(x.提醒单.find((v) => v.hash.includes(`e=${e}`))!.chong, e).toBe(said);
      expect(JSON.stringify(x.这一周), e).toContain('正冲妻子，冲孩子');
      expect(JSON.stringify(homeYear(back(d, 2), loadStore().sets[0]!)), e).toContain(said);
      cleanup();
      const r = render(<AlmanacLeaf date={d} brief home={homeNow(back(d, 2))} />);
      await waitFor(() => expect(r.container.querySelector('.leaf-chong-top')?.textContent?.replace(/[\u200b\u2060]/g, ''), e).toMatch(/^(这天|后天)冲属猴的妻子、孩子，.*(当天留意就行|回避一下)。$/), { timeout: 20000 });
      expect(JSON.stringify(x)).not.toMatch(/[算是大]凶|换一天|huan=/);
    }
    // 自己也冲到的，一样不劝改
    put(['saomu'], d, '大凶', undefined, { ...me, birth: '1968-05-20' });
    expect(chongSay(d, back(d, 2), false, false, 'saomu')).toMatch(/当天留意就行$/); expect(chongSay('2027-04-17', back(d, 2), false, false, 'banjia')).toMatch(/改得了的另挑一天/);
  }, 60000);
  it('别的事、迁坟照旧说：没有一概不提', async () => {
    put(['banjia'], month('banjia', '2027-04').find((x) => /凶/.test(tierOf(x)))!.date, '大凶');
    expect([...(await badLines()).values()].join()).toMatch(/这天算/);
    put(['gaizang'], '2027-04-05', '上吉', '迁坟');
    expect((await pickChanges()).map((x) => x.event)).toEqual(['gaizang']);
    expect(folkPick({ event: 'jisi', name: '三周年', date: '2027-05-13' })).toBe(true); expect(folkPick({ event: 'jisi', name: '祭祀拜神', date: '2027-05-12' })).toBe(false);
  });
  it('光凭日期认的，和判定那边写的「照习俗」逐日一样；立碑、修坟只在冬至、中元、寒衣、除夕多认', () => {
    const diff: string[] = [];
    for (const e of ['saomu', 'jisi', 'qifu', 'yanke', 'jizao', 'shezhai', 'libei', 'gaizang'] as const) for (const m of ['2027-01', '2027-02', '2027-04', '2027-06', '2027-08', '2027-10', '2027-12', '2028-01']) for (const x of month(e, m)) {
      const s = x.cautions.some((c) => /^这天是\S+：按节令/.test(c)) || x.cautions.some((c) => c.includes('一家人聚餐')) || (e === 'saomu' && x.date >= '2027-03-26' && x.date <= '2027-04-15');
      if (s !== folkOn(e, x.date)) diff.push(`${e} ${x.date}`);
    }
    const four = ['2027-02-05' /* 上一个除夕 */, ...DAYS.slice(1).map(([, d]) => d)];
    expect(diff.sort()).toEqual(['gaizang', 'libei'].flatMap((e) => four.filter((d) => /-(02|08|10|12|01)-/.test(d)).map((d) => `${e} ${d}`)).sort());
  });
});

describe('温哥华托人扫墓（y18m-2、-3、-4、-8）', () => {
  const at = (cn: boolean) => { process.env.TZ = 'America/Vancouver'; localStorage.clear(); if (cn) localStorage.setItem('huangli.where.event.v1', JSON.stringify({ saomu: 'cn' })); };
  afterEach(() => { process.env.TZ = 'Asia/Shanghai'; localStorage.clear(); });
  it('没说在哪边办：先问；发出去的写明是按哪边算的；接亲照旧写「办事当地」', () => {
    at(false);
    for (const e of ['saomu', 'gaizang', 'libei']) expect(askWhere(e)).toBe(true);
    expect(workClock('2027-04-05', 'saomu')).toBe('时辰是按温哥华时间算的，在国内办要另算');
    expect(workClock('2027-04-05', 'jiaqu')).toBe('时辰按办事当地的钟点');
    expect(bothClocks('钟点挑早上 7–9 点、下午 13–15 点', 'saomu', '2027-04-05')).toBe('钟点挑早上 7–9 点、下午 13–15 点（温哥华时间）');
  });
  it('按北京时间的：两边钟点都写，发给别人的只留那边', () => {
    at(true);
    const s = bothClocks('钟点挑下午 13–15 点；上午去的，8:18–9 点也能用', 'saomu', '2027-04-05');
    expect(s).toMatch(/^钟点挑下午 13–15 点（北京时间，这边 4月4日 2[12]–(23|0) 点）；上午去的，8:18–9 点也能用$/);
    expect(thereOnly(s)).toBe('钟点挑下午 13–15 点（北京时间）；上午去的，8:18–9 点也能用');
    expect(workClock('2027-04-05', 'saomu')).toBe(''); // 页面上那句旁边已写两边钟点
    expect(whoseClock('2027-04-05', 'saomu')).toBe('时辰按北京时间'); // 发出去的写明（y18m-2、y58m-2）
  });
  it('发出去的写哪边的时间：只有一个函数，国内的也写，没写钟点的不写', () => {
    for (const e of ['saomu', 'jiaqu', 'kaiye', '']) expect(whoseClock('2027-04-05', e), e).toBe('时辰按北京时间');
    expect([shareClock('2027-04-05', '挑午时（11–13 点，中午）', ''), shareClock('2027-04-05', '听医院安排', ''), shareClock('2027-04-05')]).toEqual(['时辰按北京时间', '', '']);
    at(false);
    expect(whoseClock('2027-04-05', '')).toBe('时辰按温哥华时间');
    expect(whoseClock('2027-04-05', 'jiaqu')).toBe('时辰按办事当地的钟点');
  });
  it('已定的扫墓、立碑：文字末行、图上那句都带，只写一次', () => {
    const t = previewShareText({ date: '2027-04-05', eventLabel: '立碑', ev: 'libei', fixed: '立碑', notes: ['挑下午 13–15 点；上午去的，8:18–9 点也能用'] } as never);
    expect(t).toContain('（问卦•黄历；时辰按北京时间；传统民俗参考）'); expect(t.match(/北京时间/g)).toHaveLength(1);
    const xs = withClock(['挑下午 13–15 点；上午去的，8:18–9 点也能用', '挑午时（11–13 点，中午）'], '时辰按北京时间');
    expect(xs.join('').match(/北京时间/g)).toHaveLength(1);
  });
  it('清明 8:18 交节：上午还有半截好的说一声；没交节的日子不出', () => {
    const hour = (d: string) => (answerOften({ d, why: true, items: [{ e: 'saomu' }] } as never).body as { days: { tiers: { hour?: string }[] }[] }).days[0].tiers[0].hour;
    expect(hour('2027-04-05')).toMatch(/^钟点挑.*13–15 点；上午去的，8:18–9 点也能用$/);
    expect(hour('2027-04-06') ?? '').not.toContain('上午去的');
  });
});

describe('父亲刚走（y51m-4、-5、-6、-8）', () => {
  const RANGE = (i: number) => `${(2 * i + 23) % 24}–${2 * i + 1} 点`;
  const hs = (good: Record<string, string>) => [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi, i) => ({ zhi, range: RANGE(i), verdict: good[zhi] ?? '凶', bad: [], notes: [] })) as never[];
  it('出殡上午没有、中午傍晚有：照实列，不说「时段外、另挑一天」；15–17 点不叫中午', () => {
    const line = hoursLine(hs({ 寅: '大吉', 午: '大吉', 酉: '次吉' }), undefined, '卯辰巳', 'chubin')!;
    expect(line).toBe('5–11 点没有好时辰；中午以后能用的有午时（11–13 点，中午，大吉）、酉时（17–19 点，傍晚，次吉）');
    expect(hoursLine(hs({ 寅: '大吉' }), undefined, '卯辰巳', 'chubin')).toContain('能用的只在时段外：寅时');
    expect(noonSay(hs({ 午: '大吉', 申: '吉' }), undefined, '卯辰巳')).toBe('上午 7–11 点没有吉时，中午有 11–13 点，下午有 15–17 点');
    expect(noonSay(hs({ 未: '大吉' }), undefined, '卯辰巳')).toBe('上午 7–11 点没有吉时，午后有 13–15 点');
  });
  const lay = () => { localStorage.clear(); localStorage.setItem('huangli.picked.v1', '{"chubin":"2027-10-09"}'); localStorage.setItem('huangli.kept.v1', JSON.stringify({ 'pro:1': [{ name: '出殡', date: '2027-10-09', hour: '午时（11–13 点，中午）', sang: true }, { name: '安葬', date: '2027-10-09', hour: '午时（11–13 点，中午）', sang: true }], zuoqi: [{ name: '头七', date: '2027-10-07', sang: true }] })); };
  afterEach(() => localStorage.clear());
  it('选日子、日课单都定了出殡：只列一条，钟点照单子', async () => {
    lay(); const xs = comingDates('2027-10-02');
    expect(xs.map((x) => x.name)).toEqual(['头七', '出殡（移柩）', '安葬']);
    expect(await hourSay(xs[1])).toBe('时辰定在午时（11–13 点，中午）');
    expect([sameSang('爸爸头七', '头七'), sameSang('爸爸的忌日', '周年'), sameSang('爸爸的忌日', '头七')]).toEqual([true, true, false]);
    xs[1].drop(); expect(comingDates('2027-10-02').map((x) => x.name)).toEqual(['头七', '安葬']);
  });
  it('还没下葬的头七只说上香；下葬以后照旧', () => {
    lay();
    expect(graveless('2027-10-07')(xiangSay('9–11 点', ''))).toBe('上香挑 9–11 点');
    expect(graveless('2027-10-14')(xiangSay('9–11 点', ''))).toBe('上香、上坟挑 9–11 点');
  });
});
