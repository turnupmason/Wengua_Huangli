/** 第三十一批乙组：以前留着没改的，照原步骤复现后改掉的几条（选日子的答案卡、钟点、装修线、家里的日子、分享的字）。 */
process.env.TZ = 'Asia/Shanghai';
import { answerTeaser, oftenOf } from '../server/almanac';
import { cardBase, cardRows, rowSay, warnSay, type CardOpts } from '../src/domain/pickCard';
import { bigAvoid } from '../src/domain/familyDays';
import { openDays } from '../src/domain/forMe';
import { MINNAN_ONLY, plainCaution } from '../src/domain/plain';
import { bestIn, onlyBest, sujiLead } from '../src/domain/rank';
import { jiBody } from '../src/domain/todayShare';
import { aheadDay } from '../src/services/ahead';
import type { Teaser, TeaserDay } from '../src/services/api';
import { forMeDays } from '../src/services/forMe';
import { clockAt, nextCut } from '../src/services/goodDays';
import type { Jia } from '../src/services/jia';
import { render, waitFor } from '@testing-library/react';
import { cn, see, setup } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); });
const HOME = { birth: '1992-05-20', self: '男', nvBirth: '1994-09-03', lead: '丈夫', shan: '子', where: 'local', name: '我家' } as Jia;
const teaser = (e: string, m: string, from: string, scope = 'now') => answerTeaser((k) => ({ m, e, from, scope } as Record<string, string>)[k] ?? null, new Date(`${from}T04:00:00Z`)).body as Teaser;
const weekend = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0;

describe('钟点一个说法（N09f-5、N37g-3）', () => {
  it('整段和最好的一段一起说：「只有 15–19 点能用，15–17 点最好」；就那一段、不在里面的不加', () => {
    expect(onlyBest('只有 15–19 点能用', '15–17 点')).toBe('只有 15–19 点能用，15–17 点最好');
    expect(onlyBest('只有 7–9 点、17–19 点能用', '17–19 点')).toBe('只有 7–9 点、17–19 点能用，17–19 点最好');
    expect(onlyBest('只有 7–9 点能用', '7–9 点')).toBe('只有 7–9 点能用');
    expect(bestIn('只有 7–9 点能用', '15–17 点')).toBeUndefined();
    expect(bestIn('巳时（9:10–11 点）以后才能用', '9–11 点')).toBeUndefined();
  });
  it('1月21日理发：常看那份、预告那份都带最好的一段；卡上连着说，不另写「挑 15–17 点」；下回哪天剪说的也是这一段', async () => {
    expect(oftenOf('2027-01-21', 1, [{ e: 'titou' }]).days[0].tiers[0]).toMatchObject({ only: '只有 15–19 点能用', best: '15–17 点' });
    const t = teaser('titou', '2027-01', '2027-01-18'), d = [t.lead, t.best, t.near].find((x) => x?.date === '2027-01-21')!;
    expect(d).toMatchObject({ late: '只有 15–19 点能用', hour: '15–17 点' });
    const say = rowSay({ day: d, tags: ['最近的好日子'] }, { month: '2027-01', today: '2027-01-18', weekend }, warnSay(d, { ev: 'titou' }));
    expect(say).toBe('最近的好日子，还有\u00a03 天，但白天只有 15–19 点能用，15–17 点最好');
    at('2027-01-18T10:00');
    expect(await clockAt('titou', '2027-01-21')).toBe('15–17 点');
    const cut = (await nextCut('2027-01-18'))!.say, [, mm, dd, h] = /^(\d+)月(\d+)日（周.） (.+)$/.exec(cut)!;
    expect(h, cut).toBe(await clockAt('titou', `2027-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`));
  });
  it('「但只有几点能用」紧跟头一句，不接在「调休上班」后面（N02g-3）', () => {
    expect(warnSay({ date: '2027-02-14', tier: '上吉', late: '只有 7–9 点能用' } as TeaserDay, { ev: 'chuxing', work: true })).toEqual(['但白天只有 7–9 点能用', '这天调休上班']);
  });
});

describe('答案卡', () => {
  it('排在头一行的不叫「更好的一天」：上面没有可比的（16g-C）', () => {
    let seen = 0;
    for (const e of ['yanke', 'banjia', 'qiyue', 'zhuangxiu', 'jiaqu'] as const) for (const from of ['2026-12-23', '2027-01-05', '2027-02-10', '2027-03-20', '2027-05-02']) {
      const m = from.slice(0, 7), t = { ...teaser(e, m, from), year: teaser(e, m, from, 'year').year };
      const o: CardOpts = { month: m, today: from, weekend, ...cardBase(e, from) };
      const head = cardRows(t, o)[0];
      if (head) { seen++; expect(head.tags.length > 1 && head.tags[0] === '更好的一天', `${e} ${from} ${head.tags.join()}`).toBe(false); }
    }
    expect(seen).toBeGreaterThan(15);
  });
  it('首页「接着看装修」和选日子那张卡同一天，都不拿逢杨公忌的那天打头（N24g-4）', async () => {
    at('2026-12-25T13:20');
    expect(bigAvoid('2026-12-29')).toMatch(/杨公忌/);
    const a = (await aheadDay('2026-12-25', 'zhuangxiu', HOME))!;
    expect(a.d).not.toBe('2026-12-29');
    const page = (await see('#/pick?e=zhuangxiu', { jia: HOME, tag: 'zx' })).face.join('\n');
    for (const d of [a.d, a.best?.d]) if (d) expect(page).toContain(cn(d));
    expect(cardBase('titou', '2026-12-25').avoid).toBeUndefined(); // 理发这类小事不避
  }, 90000);
  it('只有闽台通书才避的俗忌，页顶那句说「别处照用」；处处都讲究的照原话（14g-D）', () => {
    expect(sujiLead('5月3日、5月24日逢披麻日（闽台通书列为嫁娶忌）')).toBe('这个月能办的日子：5月3日、5月24日逢披麻日。只有闽南、台湾一带讲究避开，别处照用。');
    expect(sujiLead('5月3日、5月24日逢披麻日（闽台通书列为嫁娶忌）；5月24日：按闽台通书，属蛇的新娘这天不太好')).toBe('这个月能办的日子：5月3日、5月24日逢披麻日；5月24日属蛇的新娘不太好。只有闽南、台湾一带讲究避开，别处照用。');
    expect(sujiLead('8月3日逢农历七月（鬼月）')).toBe('这个月能办的日子都碰上俗忌：8月3日逢农历七月（鬼月）。');
  });
  it('「勾绞日」「当梁日」头一回出现带一句白话，照算法说', () => {
    expect(plainCaution('女命勾绞日（属虎忌亥日）')).toBe('按女方生肖（属虎），这天（亥日）是「勾绞日」（从女方属相起数建除十二位，数到「收」的那一位），古书说不宜嫁娶');
    expect(plainCaution('女命当梁日（属虎忌巳日）')).toContain('数到「平」的那一位');
  });
});

describe('装修那条线、约人、分享的字', () => {
  it('装门赶不上的，「换一天」点进去直接列好日子（带原来那天 huan=）', async () => {
    at('2027-01-06T12:20');
    const ls = { 'huangli.picked.v1': { zhuangxiu: '2026-12-25', anmen: '2027-02-17', banjia: '2027-04-02' }, 'huangli.after.v1': { '装修|2026-12-25': 'ok' }, 'huangli.picked.info.v1': { 'anmen|2027-02-17': { n: '装门', a: '2026-12-29', t: '次吉', j: '我家' } }, 'huangli.follow.v1': { '水电验收|2026-12-25': '2027-01-13' } };
    const a = (await see('#/wode?d=2027-02-17' /* 装修那条线收在「看全部」里 */, { jia: HOME, ls, tag: 'reno' })).el.querySelector('a[aria-label="换一天装门"]');
    expect(a?.getAttribute('href')).toMatch(/e=anmen.*&huan=2027-02-17$/);
  }, 90000);
  it('黄历说宜请客、自己那格又不是「缓一缓」的周六，约人算得上（N37-7）', async () => {
    at('2026-12-25T20:30');
    const days = await forMeDays('1991-08-16', '2026-12-26', 5);
    expect(days[0].tiers.yanke).toBe('上吉');
    expect(days[0].items.find((x) => x.kind === 'ren')!.word).not.toBe('缓一缓');
    expect(openDays(days, 'ren')).toContain('2026-12-26');
  });
  it('平常日子图上写「大事另挑日子」，复制的字也是这一句', () => {
    const t = { ji: [], jiMore: false, jiNote: '逢月忌日' };
    expect(jiBody({ ...t, yi: [] })).toBe('大事另挑日子（逢月忌日）');
    expect(jiBody({ ...t, yi: ['祭祀'] })).toBe('大事都不宜（逢月忌日）');
    expect(jiBody(t)).toBe('大事都不宜（逢月忌日）');
  });
});

// ---------------------------------------------------------------- 第二轮（D-0047 第 65–67 条，和第一轮没做完的几条）
describe('第二轮', () => {
  const lsOf = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
  it('做七那天进祭祀页（刷新、地址里没有 zq）：只说照常办，不摆「就定这天」、不推别的日子（N26f-4）', async () => {
    at('2026-12-23T20:30');
    const t = (await see('#/pick?e=jisi&m=2026-12&d=2026-12-25', { jia: { name: '我', birth: '1990-03-03', single: true, where: 'local' } as Jia, ls: { 'huangli.zuoqi': '"2026-12-19"' }, tag: 'qi' })).txt;
    expect(t).toMatch(/头七\n更换事项\n12月25日（周五）\n过世当天算第一天，这是第 7 天，还有 2 天\n日子按过世那天数，是定的，照常办，不用另挑。\n老习俗：备好香、水果、清茶/);
    expect(t).not.toMatch(/就定这天|最近的好日子|最好的一天/);
  }, 90000);
  it('家里记的忌日那天点进祭祀、扫墓页：同样只说照常办；没点、默认停到那天的，定日子那块说一句、不摆「就定这天」', async () => {
    at('2027-01-10T10:00');
    const ls = { 'huangli.family.v1': [{ id: 'f0', kind: 'ji', name: '外婆', m: 12, d: 10 }] }, jia = { name: '我', birth: '1990-03-03', single: true, where: 'local' } as Jia; // 腊月初十，2027 年是 1月17日
    const wait = async (c: HTMLElement) => { for (let i = 0; i < 1500 && !/忌日的日子是定的/.test(c.textContent ?? ''); i++) await new Promise((ok) => setTimeout(ok, 10)); };
    for (const e of ['jisi', 'saomu']) {
      const t = (await see(`#/pick?e=${e}&m=2027-01&d=2027-01-17`, { jia, ls, tag: 'ji', act: wait })).txt;
      expect(t).toMatch(/外婆的忌日\n更换事项\n1月17日（周日）\n农历腊月初十，还有 7 天\n忌日的日子是定的，照常办，不用另挑。\n老习俗：备好香、水果、清茶/);
      expect(t).not.toMatch(/就定这天|先放着|最近的好日子|不宜|另挑日子/);
    }
    const { homeOn } = await import('../src/services/homePlan');
    localStorage.setItem('huangli.family.v1', JSON.stringify(ls['huangli.family.v1']));
    const say = homeOn('jisi', '2027-01-17', '祭祀拜神', false);
    expect(say).toBe('这天是外婆的忌日，日子是定的，照常办，不用另挑。');
    const { PickThis } = await import('../src/ui/PickedDays');
    const r = render(<PickThis event="jisi" date="2027-01-17" label="祭祀拜神" />);
    await waitFor(() => expect(r.container.textContent).toContain(say));
    expect(r.container.textContent).not.toMatch(/就定这天|先放着/);
    r.unmount();
  }, 120000);
  it('出远门只有清早、晚上两段能用的：「5–7 点最好」后面说晚上也能走，不说「天亮再走」（r03h-5：二月七点才亮）', () => {
    const d = { date: '2027-02-05', tier: '上吉', late: '只有 5–7 点、19–21 点能用', hour: '5–7 点' } as TeaserDay, o: CardOpts = { month: '2027-02', today: '2027-01-14', weekend, ...cardBase('chuxing', '2027-01-14') };
    expect(rowSay({ day: d, tags: ['2月最好的一天'] }, o, warnSay(d, { ev: 'chuxing' }))).toBe('2月最好的一天，还有\u00a022 天，好钟点只有 5–7 点（最好）和 19–21 点，嫌早的晚上走'); // 一句五个钟点读不过来（盲审七 y02f-10）
    expect(rowSay({ day: d, tags: ['2月最好的一天'] }, { ...o, must: false }, warnSay(d, { ev: 'banjia' }))).not.toMatch(/天没亮|天亮/);
  });
  it('会员：卡片那句、日详情等级旁那句都接上「15–17 点最好」（N09f-5）', async () => {
    at('2027-01-18T10:00');
    const r = await see('#/pick?e=titou&m=2027-01&d=2027-01-21', { member: true, jia: { name: '我', birth: '1991-08-16', single: true, where: 'local' } as Jia, tag: 'hui' });
    expect(r.txt.match(/只有 15–19 点能用，15–17 点最好/g)?.length ?? 0).toBeGreaterThan(0);
    expect(r.txt).not.toMatch(/只有 15–19 点能用(?!，15–17 点最好)/);
  }, 90000);
  it('只有闽台通书才避的俗忌，会员日详情和免费卡、页顶同一句（D-0047 第 65 条）', () => {
    expect(MINNAN_ONLY).toBe('只有闽南、台湾一带讲究避开，别处照用');
    expect(plainCaution('披麻日：《剋择讲义》列为嫁娶忌（官修不忌）')).toContain(MINNAN_ONLY);
    expect(sujiLead('5月3日逢披麻日（闽台通书列为嫁娶忌）')).toContain(`。${MINNAN_ONLY}。`);
  });
  it('装修工期进「存一份」：只带工期这一项，拿回来添进原来那一袋；这台已有的不动；旧文件没有的照默认两个月（D-0047 第 66 条）', async () => {
    const { exportAll, readKeepFile, takeBack, hasMine } = await import('../src/services/keep');
    const { workDays } = await import('../src/services/reno');
    localStorage.setItem('huangli.nextask.v1', JSON.stringify({ 工期: '90', '面试|2026-12-25': 'x' }));
    expect(hasMine()).toBe(false); // 光有工期不催人存
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ zhuangxiu: '2026-12-25' }));
    const text = exportAll();
    expect(JSON.parse(text).more['huangli.nextask.v1']).toEqual({ 工期: '90' });
    // 换手机：那台问过别的、没设过工期
    localStorage.clear(); localStorage.setItem('huangli.nextask.v1', JSON.stringify({ '入职|2027-01-05': 'x' }));
    const f = readKeepFile(text)!;
    expect(f.lines).toContain('装修工期');
    expect(takeBack(f).ok).toBe(true);
    expect(lsOf('huangli.nextask.v1')).toEqual({ '入职|2027-01-05': 'x', 工期: '90' });
    expect(workDays()).toBe(90);
    // 这台自己设过的不动
    localStorage.setItem('huangli.nextask.v1', JSON.stringify({ 工期: '120' })); takeBack(readKeepFile(text)!);
    expect(workDays()).toBe(120);
    // 旧文件没有这一项；乱写的不收
    localStorage.clear();
    const old = JSON.parse(text); delete old.more['huangli.nextask.v1'];
    takeBack(readKeepFile(JSON.stringify(old))!);
    expect(workDays()).toBe(60);
    localStorage.clear();
    takeBack(readKeepFile(JSON.stringify({ ...old, more: { ...old.more, 'huangli.nextask.v1': { 工期: '45', 别的: 'x' } } }))!);
    expect(lsOf('huangli.nextask.v1')).toBeNull();
  });
  it('每月都记的发工资：提醒页「定好的日子」和「我的」加到日历的是同一条，放过了两处都认（N01g-2 ②）', async () => {
    at('2027-01-21T21:20');
    const { icsCalendar } = await import('../src/domain/ics');
    const { openDates } = await import('../src/services/homeLine');
    const { calIn, memoIcs } = await import('../src/services/nextAsk');
    const { pickedIcs } = await import('../src/services/pickedIcs');
    localStorage.setItem('huangli.kept.v1', JSON.stringify({ next: [{ name: '发工资', date: '2027-01-20', hash: '#/today?d=2027-01-20', every: true }] }));
    const x = openDates('2027-01-21').find((p) => p.name === '发工资')!;
    expect(x.date).toBe('2027-02-20');
    const [a] = await pickedIcs([x], {});
    expect(a).toEqual(memoIcs(x));
    const ics = icsCalendar([a]);
    expect(ics).toMatch(/RRULE:FREQ=MONTHLY;BYMONTHDAY=20/);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toMatch(/TRIGGER:PT10H/); // 当天上午 10 点
    expect(calIn(x)).toBe(false);
    localStorage.setItem('huangli.nextask.v1', JSON.stringify({ '历|发工资|2027-01-20': '2027-01-06' })); // 上个月在「我的」放过
    expect(calIn(x)).toBe(true);
  });
});

// ---------------------------------------------------------------- 第三轮（D-0047 第 89 条：专页留出口、不先闪普通页）
describe('第三轮', () => {
  const jia = { name: '我', birth: '1990-03-03', single: true, where: 'local' } as Jia;
  const until = (re: RegExp) => async (c: HTMLElement) => { for (let i = 0; i < 1500 && !re.test(c.textContent ?? ''); i++) await new Promise((ok) => setTimeout(ok, 10)); };
  it('做七、忌日的专页最底下留一条出口：去今日页的那一天，一行一条、箭头靠右；忌日的专页不另给「加到日历」（家里的日子里已经能放）', async () => {
    at('2027-01-10T10:00');
    let href = '', tied = false;
    const t = (await see('#/pick?e=jisi&m=2027-01&d=2027-01-17', { jia, ls: { 'huangli.family.v1': [{ id: 'f0', kind: 'ji', name: '外婆', m: 12, d: 10 }] }, tag: 'out', act: async (c) => { await until(/忌日的日子是定的/)(c); const a = [...c.querySelectorAll('a')].find((x) => /这天另外拜神/.test(x.textContent ?? '')); href = a?.getAttribute('href') ?? ''; tied = !!a?.closest('.go-rows') && !!a.querySelector(':scope > .go'); } })).txt;
    expect(t).toMatch(/家里的日子 ?›\n?这天另外拜神、祈福的，看这天的宜忌 ?›/);
    expect([href, tied]).toEqual(['#/today?d=2027-01-17', true]);
    expect(t).not.toContain('加到日历');
    at('2026-12-23T20:30');
    expect((await see('#/pick?e=jisi&m=2026-12&d=2026-12-25', { jia, ls: { 'huangli.zuoqi': '"2026-12-19"' }, tag: 'out', act: until(/日子按过世那天数/) })).txt).toMatch(/回做七排期 ?›\n?这天另外拜神、祈福的，看这天的宜忌 ?›/);
  }, 120000);
  it('从月历点到忌日那天：当场就是专页，屏上不先出一遍普通页（那天的结论卡、「就定这天」不闪）', async () => {
    at('2027-01-10T10:00');
    // 点下去以后每一次变动都看一眼：出过普通页那天的结论卡（「1月17日（周日）：凶」）就记下
    const tap = async (ls: Record<string, unknown>, tag: string) => {
      const normal: string[] = [];
      const t = (await see('#/pick?e=jisi&m=2027-01', { jia, member: true, ls, tag, act: async (c) => {
        await new Promise((ok) => setTimeout(ok, 300)); // 整月的忌日是翻到这个月时读的，等它读完
        const look = () => { const x = c.textContent ?? ''; if (/就定这天/.test(x) && /1月17日（周日），/.test(x)) normal.push(x.slice(0, 30)); };
        const mo = new MutationObserver(look);
        mo.observe(c, { subtree: true, childList: true, characterData: true });
        (c.querySelector('[data-date="2027-01-17"]') as HTMLElement).click();
        await until(/忌日的日子是定的|1月17日（周日），/)(c);
        await new Promise((ok) => setTimeout(ok, 200));
        look(); mo.disconnect();
      } })).txt;
      return { t, normal };
    };
    const ji = await tap({ 'huangli.family.v1': [{ id: 'f0', kind: 'ji', name: '外婆', m: 12, d: 10 }] }, 'tap');
    expect(ji.t).toMatch(/外婆的忌日\n更换事项\n1月17日（周日）\n/);
    expect(ji.t).not.toMatch(/就定这天/);
    expect(ji.normal).toEqual([]);
    // 对照：没记忌日的，同样点一下，出的就是普通页那张结论卡——上面那个「没出过」不是盯错了字
    expect((await tap({}, 'tap0')).normal.length).toBeGreaterThan(0);
  }, 120000);
  it('名字里带空格的忌日也认得出，照样是专页', async () => {
    at('2027-01-10T10:00');
    const t = (await see('#/pick?e=saomu&m=2027-01&d=2027-01-17', { jia, ls: { 'huangli.family.v1': [{ id: 'f0', kind: 'ji', name: '阿 公', m: 12, d: 10 }] }, tag: 'sp', act: until(/忌日的日子是定的/) })).txt;
    expect(t).toMatch(/阿 ?公的忌日\n更换事项\n1月17日（周日）\n农历腊月初十，还有 7 天\n忌日的日子是定的，照常办，不用另挑。/);
    expect(t).not.toMatch(/就定这天|最近的好日子/);
  }, 120000);
});

describe('第三轮：免费口没有多给', () => {
  it('预告里只有点了名的几天带钟点，没有逐日结论上的那一项，也没有十二个时辰；常看那天「最好的一段」就是本来免费给的那句钟点里的同一段', () => {
    const t = teaser('chuxing', '2027-02', '2026-12-24'), s = JSON.stringify(t);
    expect(t.best).toMatchObject({ late: '只有 5–7 点、17–19 点能用', hour: '17–19 点' });
    expect(s).not.toMatch(/"best":"|"hours":\[\{/);
    const x = oftenOf('2027-01-21', 1, [{ e: 'titou' }], undefined, true).days[0].tiers[0];
    expect((x.j as { hours?: unknown[] } | undefined)?.hours).toEqual([]);
    expect(x.hour).toContain(x.best!);
  });
});
