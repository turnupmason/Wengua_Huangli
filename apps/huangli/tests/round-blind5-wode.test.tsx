// @vitest-environment jsdom
/** 第五轮盲审「我的」（w38m、w42m、w02m、w10f）：长名字丢了哪几个字、忌日和腊月生的填哪一年、两样属相、按哪种历记的、手术后不排理发。资料全是虚构的。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { occurrences } from '../src/domain/familyDays';
import { twoShu } from '../src/domain/lunarLite';
import { elderBorn, elderYear, familyGz } from '../src/services/jia';
import { drafts } from '../src/ui/dianji/toolKit';
import { FamilyDays } from '../src/ui/FamilyDays';
import { GiftsView } from '../src/ui/GiftsView';
import { JiaCard } from '../src/ui/JiaCard';
import { MineView } from '../src/ui/MineView';

process.env.TZ = 'Asia/Shanghai';
beforeEach(() => { drafts.clear(); localStorage.clear(); sessionStorage.clear(); location.hash = ''; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const plain = (c: Element) => (c.textContent ?? '').replace(/[\u200b\u2060]/g, '').replace(/\u00a0/g, ' ');
const btn = (c: Element, re: RegExp) => [...c.querySelectorAll('button')].find((b) => re.test(plain(b)))!;
const type = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
const form = () => {
  const { container: c } = render(<FamilyDays />);
  const open = btn(c, /记一个日子/); if (open) fireEvent.click(open); /* 没写完的表再打开还在 */
  return { c, say: () => plain(c.querySelector('.home-form')!), name: (v: string) => type(c.querySelector('.home-form input')!, v), md: (m: number, d: number) => { const [a, b] = c.querySelectorAll('.home-md select'); type(a, String(m)); type(b, String(d)); }, year: (v: string) => type(c.querySelector('input[placeholder="如：1950"]')!, v), pick: (re: RegExp) => fireEvent.click(btn(c, re)), on: (re: RegExp) => btn(c, re).getAttribute('aria-pressed') };
};

it('长名字：写明丢的是哪几个字，记日子、人情账一样（w38m-M1）', () => {
  const f = form();
  f.name('阿依古丽·买买提江大姨和小姨');
  expect(f.say()).toContain('最多 12 个字，后面的「小姨」不记');
  cleanup();
  const { container: c } = render(<GiftsView />);
  type(c.querySelector('input')!, '公司市场部全体同事和隔壁王老板一家');
  expect(plain(c)).toContain('最多 12 个字，后面的「王老板一家」不记');
});

it('忌日：填的是农历年，腊月差的一年直接说该填几；周年算对（w38m-M2）', () => {
  const f = form();
  f.pick(/^忌日$/); f.name('爷爷');
  expect(f.say()).toContain('农历哪一年过世'); expect(f.say()).toContain('腊月过世的，农历年多半比公历早一年');
  f.md(12, 20); f.year('2020');
  expect(f.say()).toContain('公历是2021年2月1日。要是公历2020年1月14日过世的，这里填 2019。');
  f.year('2019'); f.pick(/^记下$/);
  expect(plain(f.c)).toMatch(/爷爷的忌日.*七周年.*记好了，1月27日（周三）。每年按农历腊月二十提醒。/);
  // 只知道公历的，算出来一样
  expect(occurrences({ id: '', kind: 'ji', name: '爷爷', m: 12, d: 20, from: '2020-01-14' }, '2026-12-30')[0].n).toBe(7);
});

it('立春和正月初一之间生的：两样属相都说，不叫人改年份（w38m-M3）', () => {
  expect(twoShu('1988-02-10')).toBe('按立春算属龙，平常说属兔，年份没填错'); // 立春后、正月初一前
  expect(twoShu('1993-01-28')).toBe('按立春算属猴，平常说属鸡，年份没填错'); // 正月初一后、立春前
  expect([twoShu('1990-07-21'), twoShu('')]).toEqual(['', '']);
  const f = form();
  f.md(12, 23); f.year('1987');
  expect(f.say()).toContain('按立春算属龙，平常说属兔，年份没填错'); expect(f.say()).not.toContain('年份改一下');
  cleanup();
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, birth: '1988-02-10' }] }));
  expect(plain(render(<JiaCard initialOpen />).container)).toContain('按立春算属龙，平常说属兔，年份没填错');
});

it('老伴先按农历；换成公历的写出来；填过日子、点过的不再跳；存好说按哪种历（w02m-4、5）', () => {
  const f = form();
  f.name('老伴'); expect(f.on(/过农历$/)).toBe('true');
  f.name('王秀英'); expect(f.on(/过公历$/)).toBe('true'); expect(f.say()).toContain('先按公历记。过农历的，点上面「过农历」。');
  f.pick(/过农历$/); f.name('小王'); expect(f.on(/过农历$/)).toBe('true'); expect(f.say()).not.toContain('先按公历记');
  f.md(12, 8); f.pick(/^记下$/);
  expect(plain(f.c)).toContain('记好了，1月15日（周五）。每年按农历腊月初八过生日。');
});

it('「看全部」能收起；宝宝的满月不用点开（w38m-L18）', () => {
  localStorage.setItem('huangli.family.v1', JSON.stringify([...[1, 2, 3, 4].map((m) => ({ id: `a${m}`, kind: 'birth', name: `姑${m}`, m, d: 9 })), { id: 'b', kind: 'birth', name: '豆豆', m: 12, d: 5, solar: true, from: '2026-12-05' }]));
  const { container: c } = render(<FamilyDays />), n = () => c.querySelectorAll('.home-open').length;
  expect(n()).toBe(3);
  fireEvent.click(btn(c, /看全部 5 个/)); expect(n()).toBe(5); expect(plain(c)).toContain('1月3日（周日）满月');
  fireEvent.click(btn(c, /^收起$/)); expect(n()).toBe(3);
});

it('填好的「我家」还在最上面，写着填了谁（w38m-L1）', () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', nanName: '大强', nvName: '小美', birth: '1988-02-10', nvBirth: '1990-07-21', shan: '乾', kids: [{ name: '豆豆', birth: '2026-12-05' }] }] }));
  const { container: c } = render(<MineView user={null} state="member" />), a = [...c.querySelectorAll('a')].filter((x) => /jia=1/.test(x.getAttribute('href')!) && /^我家/.test(plain(x)));
  expect(a.map(plain)).toEqual(['我家 ›，填好的：大强（属龙）、小美（属马）、1 个孩子、房子朝向']);
  expect(a[0].compareDocumentPosition([...c.querySelectorAll('h2')].find((h) => plain(h) === '定好的日子')!) & 4).toBe(4);
});

it('手术后那几天不排理发，说明原因；生日前的周末不宜请客，不说当天宜摆酒（w10f-6、w02m-6）', async () => {
  const { server } = await import('./round13-M-walk');
  server();
  const { addPicked } = await import('../src/services/picked'), { weekOfDays } = await import('../src/services/week');
  addPicked('qiuyi', '2026-12-30', '手术');
  const w = await weekOfDays('2026-12-30', {});
  expect(w.things.find((t) => t.event === 'titou')).toMatchObject({ heal: '手术', days: [] });
  const { homeDays, loadYan } = await import('../src/services/homePlan');
  const x = { id: '', kind: 'birth' as const, name: '婆婆', m: 12, d: 12 }; // 1月19日周二，前头两天都不宜
  await loadYan([x], '2026-12-30');
  expect(homeDays([x], '2026-12-30')[0].early).toBe('前一个周末不宜请客，就当天过；要摆酒的，到「选日子」看哪天合适');
}, 60_000);

const MA = { name: '妈妈', year: 1955, lunar: '1-5' }; // 公历 1955-1-28，立春以前
it('长辈填全了生日：按立春算，和妻子、孩子一处；闰月也选得到（w13m-Z1、D1、w43f-W2）', () => {
  expect([elderBorn(MA), elderYear(MA), elderYear({ name: '', year: 1955 }), elderBorn({ name: '', year: 1952, lunar: '5-8', run: true }), elderBorn({ name: '', year: 1953, lunar: '5-8', run: true })]).toEqual(['1955-01-28', 1954, 1955, '1952-06-29', '1953-06-18']);
  const j = { nvBirth: '1955-01-28', elders: [MA] }, gz = familyGz(j, '2026-12-30');
  expect(gz.map(([, g]) => g)).toEqual(['甲午', '甲午']);
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, birth: '1981-08-12', elders: [MA, { name: '爸爸', year: 1952, lunar: '5-8' }] }] }));
  const { container: c } = render(<JiaCard initialOpen />);
  expect(plain(c)).toContain('农历1955年正月初五，公历是1955年1月28日。按立春算属马，平常说属羊，年份没填错。');
  const m = [...c.querySelectorAll<HTMLSelectElement>('select[aria-label="长辈的农历生日，月"]')];
  expect(m.map((x) => /闰.月/.exec(x.textContent!)![0])).toEqual(['闰三月', '闰五月']);
  type(m[1], '-5'); expect(plain(c)).toContain('农历1952年闰五月初八，公历是1952年6月29日，属龙');
  fireEvent.click(btn(c, /^保存$/));
  expect(JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0].elders).toEqual([MA, { name: '爸爸', year: 1952, lunar: '5-8', run: true }]);
});
it('这一周每天写冲家里谁，正冲的在前（w13m-Z2）', async () => {
  const { server } = await import('./round13-M-walk');
  server();
  const { weekOfDays } = await import('../src/services/week');
  const jia = { self: '男' as const, birth: '1981-08-12', nvBirth: '1984-11-28', kids: [{ name: '大宝', birth: '2009-07-02' }], elders: [{ name: '岳父', year: 1950 }, MA] };
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...jia }] }));
  const w = await weekOfDays('2026-12-30', jia), at = (d: string) => w.rows.find((r) => r.date === d)?.chong;
  expect([at('2027-01-03'), at('2027-01-04'), at('2027-01-05')]).toEqual(['冲妻子', '正冲大宝', '正冲岳父']);
}, 60_000);

it('「顺利吗？」那条提醒隔几天点进来照问；「办过的事」里没答过的写出来，能答（w19m-2）', async () => {
  const { addPicked } = await import('../src/services/picked'), { answerOf, askList, doneDates } = await import('../src/services/homeLine'), { moreNotices } = await import('../src/services/homePlan');
  addPicked('chuxing', '2027-02-05', '出远门');
  vi.setSystemTime(new Date('2027-02-06T08:00:00+08:00'));
  const hash = moreNotices({ picked: true }, '2027-02-06', []).find((x) => /顺利吗/.test(x.title))!.hash;
  expect(hash).toBe('#/today?ask=1&on=2027-02-05');
  vi.setSystemTime(new Date('2027-02-20T10:00:00+08:00'));
  expect(askList('2027-02-20')).toEqual([]);
  const { container: c } = render(<MineView user={null} state="member" />);
  expect(plain(c)).toContain('2月5日（周五），办了吗？');
  fireEvent.click(btn(c, /^改期了$/));
  expect(doneDates('2027-02-20')).toEqual([]); expect(plain(c)).toContain('出远门没算办过。改到哪天，去挑');
  fireEvent.click(btn(c, /^撤回$/)); fireEvent.click(btn(c, /^办了$/));
  expect(answerOf({ name: '出远门', date: '2027-02-05' })).toBe('seen'); expect(plain(c)).not.toContain('办了吗？');
  localStorage.removeItem('huangli.after.v1'); location.hash = hash;
  expect(askList('2027-02-20').map((x) => x.name)).toEqual(['出远门']);
  location.hash = '#/today'; expect(askList('2027-02-20').length).toBe(1); // 地址换了还记得
});
it('过得顺不顺：头一回点「顺」，格子还在上面（w46m-L1）', async () => {
  const { ShunView } = await import('../src/ui/ShunView');
  const { container: c } = render(<ShunView />), heads = () => [...c.querySelectorAll('h2')].map(plain);
  expect(heads()[0]).toBe('最近五周'); fireEvent.click(btn(c, /^顺$/));
  expect(heads().slice(0, 2)).toEqual(['最近五周', '你的规律']);
});
it('「我的」「人情账」「顺不顺」：按钮的读屏名字以屏上那几个字开头（w20m-5）', async () => {
  const { ShunView } = await import('../src/ui/ShunView'), { addPicked } = await import('../src/services/picked'), { addGift } = await import('../src/services/gifts');
  addPicked('banjia', '2027-01-23', '搬家'); addPicked('chuxing', '2026-12-20', '出远门'); addPicked('chuxing', '2026-12-30', '出远门');
  localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'a', kind: 'birth', name: '婆婆', m: 1, d: 9 }]));
  addGift({ who: '二姨', in: true, n: 500, what: '搬家', date: '2026-12-01' } as never);
  for (const ui of [<MineView user={null} state="member" />, <GiftsView />, <ShunView />]) {
    const { container: c } = render(ui);
    const shun = btn(c, /^顺$/); if (shun) fireEvent.click(shun);
    const xs = [...c.querySelectorAll('button[aria-label], a[aria-label]')].filter((b) => !b.closest('.shun-cal') /* 格子里只有几号 */).map((b) => [plain(b).replace(/[ ›✓]/g, ''), b.getAttribute('aria-label')!.replace(/ /g, '')]);
    expect(xs.length).toBeGreaterThan(0);
    for (const [seen, name] of xs) expect(name.startsWith(seen), `${seen}｜${name}`).toBe(true);
    cleanup();
  }
});
it('生日删光以后，不说「按家里人的出生年算」，「平」后面不接「也是」（w22m-5）', async () => {
  const { server } = await import('./round13-M-walk');
  server();
  const { addPicked } = await import('../src/services/picked'), { pickChanges } = await import('../src/services/pickedCheck');
  addPicked('banjia', '2027-03-04', '搬家');
  localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'banjia|2027-03-04': { n: '搬家', t: '次吉', s: '[null,"甲子","丙寅",null,null,null]' } }));
  const say = (await pickChanges()).map((x) => x.say).join();
  expect(say).toMatch(/^搬家 (2027年)?3月4日：生日删掉以后，改按通用的看，从次吉变成平，照用也行。\S*月\d+日是[上次]吉，比定的/);
  expect(say).not.toMatch(/出生年算|也是/);
}, 60_000);
it('腊八撞上忌日：办事的钟点照旧写全，忌日那行写上香的；同一天请客的也说一声（w26m-2、3）', async () => {
  const { server } = await import('./round13-M-walk');
  server();
  const { addFamily } = await import('../src/services/family'), { addPicked } = await import('../src/services/picked'), { homeYear, yearHours } = await import('../src/services/homeYear'), { nowClock } = await import('../src/domain/almanacShared');
  const today = nowClock().day, laba = async () => { const t = await yearHours(today, {}); return homeYear(today, {}, t.hours, t.picks, t.incense).flatMap((m) => m.rows).filter((r) => r.date === '2027-01-15'); };
  const before = (await laba()).find((r) => r.kind === 'fest')!;
  expect(before.hour).toMatch(/点/);
  addFamily([{ kind: 'ji', name: '爷爷', m: 12, d: 8 }]);
  addPicked('yanke', '2027-01-15', '请客');
  const rows = await laba();
  expect(rows.find((r) => r.kind === 'fest')!.hour).toBe(before.hour);
  expect(rows.find((r) => r.kind === 'home')!.hour).toMatch(/上香/);
  expect(rows.find((r) => r.title === '请客')!.says[0]).toBe('这天也是爷爷的忌日'); // 几点上香看紧挨着的忌日那行（w54m-3）
}, 60_000);
it('过年安排：除夕以前没有出门的好日子、除夕当天能走的，补一句再说年后（w24m-1）', async () => {
  const { server } = await import('./round13-M-walk');
  server();
  const { beforeDays } = await import('../src/services/guonian'), { putStore } = await import('../src/services/jia');
  const jia = { birth: '1993-08-12', nvBirth: '1995-03-20', lead: '丈夫', yet: true, where: 'local', name: '我家' } as never;
  putStore({ cur: 0, sets: [jia] });
  const r = await beforeDays('2026-12-30', '2027-02-05', jia);
  expect(r.chuxing).toEqual([]);
  expect(r.eveGo).toMatch(/^是上吉，赶着回家的选这天，5–21 点里只有 5–7 点、19–21 点能用；只是冲你，介意的让开$/);
}, 90_000);
it('限字数的称呼按看得见的字切，不切半个表情；存下的一家人表情不散（w29m-2）', async () => {
  const { cutText } = await import('../src/domain/cutText'), { cleanName } = await import('../src/services/family'), home = '👨‍👩‍👧‍👦';
  expect(cutText(`奶奶👵🏻一家${home}`, 12)).toBe('奶奶👵🏻一家');
  expect(cutText('阿依古丽·买买提江大姨和小姨', 12)).toBe('阿依古丽·买买提江大姨和');
  expect(cutText('奶奶', 12)).toBe('奶奶');
  expect(cleanName(` ${home};\u200b`)).toBe(home);
  const f = form();
  f.name(`奶奶👵🏻一家${home}`);
  expect(f.say()).toContain(`最多 12 个字，一个表情算好几个，后面的「${home}」不记`);
});

it('出远门去掉了，几点走一起清掉；别的那趟照旧（w30f-7）', async () => {
  const { addPicked, dropPicked } = await import('../src/services/picked'), { goAt, putDrive } = await import('../src/services/drive');
  addPicked('chuxing', '2027-01-10'); addPicked('chuxing', '2027-01-20');
  putDrive({ go: { '2027-01-10': '08:00', '2027-01-20': '09:30' } });
  dropPicked('chuxing', '2027-01-10'); addPicked('chuxing', '2027-01-10');
  expect(goAt('2027-01-10')).toBeUndefined(); expect(goAt('2027-01-20')).toBe('09:30');
});

it('按农历填的生日，再打开还是农历（w13m-D4）', async () => {
  const { BirthInput } = await import('../src/ui/BirthInput');
  const { container: c } = render(<><BirthInput label="妻子的生日" value="1984-11-28" bd="农历" onChange={() => {}} /><BirthInput label="丈夫的生日" value="1980-03-15" onChange={() => {}} /></>);
  await vi.waitFor(() => expect(c.querySelectorAll('select')).toHaveLength(2));
  expect(btn(c, /^农历$/).getAttribute('aria-pressed')).toBe('true');
  expect(c.querySelector<HTMLSelectElement>('select')!.value).toBe('-10');
});
