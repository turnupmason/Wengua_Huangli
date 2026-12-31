/** @vitest-environment jsdom */
/** 第七轮盲审 y56f（流产过两次、又怀上）：不吓她、不替别人知道她怀孕、不拿这个卖会员。资料全是虚构的。 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LIFE, STARS } from '../src/domain/benming';
import { BIRTH_SAY, aboutBirth, birthHeavy, isLoss } from '../src/domain/nowSay';
import { isLockWord, YUN, yunShown } from '../src/domain/secret';
import { taishenHeed, taishenTop } from '../src/domain/taishen';
import { answerOf } from '../src/services/answers';
import { openDates } from '../src/services/homeLine';
import { addPicked, comingDates, keepDates } from '../src/services/picked';
import { readRemind, saveRemind } from '../src/services/remindStore';
import { Feel } from '../src/ui/Feel';
import { BabyDays } from '../src/ui/NextThing';
import { RemindView } from '../src/ui/RemindView';
import { setup } from './one-voice/kit';

vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => true }));
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T10:05:00+08:00') });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline'))));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); location.hash = ''; });
const text = (el: Element | null = document.body) => el!.textContent!.replace(/[\u2060\u200b\u00a0\s]/g, '');
const btn = (t: string) => [...document.querySelectorAll('button')].find((b) => text(b) === t)!;
const jia = (over = {}) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1986-03-02', nvBirth: '1988-05-12', pregnant: true, kids: [{ name: '宝宝', birth: '2027-08-05' }], ...over }] }));
const jiaNow = () => JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0];
const TODAY = '2026-12-30';

it('锁屏、桌面、手机日历：默认照旧先说胎神、写预产期；打开「锁屏上不写怀孕的事」才一个字不写（第 5 条，D-0042、D-0044）', async () => {
  const real = globalThis.fetch; await setup();
  try {
    const [{ myDigest }, { myTalks, lockTai }, { planned, widgetJson }, { loadStore }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind'), import('../src/services/jia')]);
    const all = async (at: string, yun?: true) => {
      vi.setSystemTime(new Date(`${at}+08:00`));
      const r = { daily: '08:00', picked: true, birth: true, fest: true, week: true, cut: true, yun }; saveRemind(r as never);
      const days = await myDigest(true), talks = await myTalks(days, true), s = loadStore(), j = s.sets[s.cur];
      return JSON.stringify([talks.map((x) => [x.t, x.say]), (await planned(r as never, days, talks)).map((x) => [x.title, x.body]), widgetJson(days, at.slice(0, 10), [], lockTai(j), yunShown() ? '2027-08-05' : undefined, talks)]).replace(/[\u2060\u200b\u00a0]/g, '');
    };
    jia(); addPicked('qiuyi', '2027-01-15', '产检'); addPicked('manyue', '2027-09-04', '满月酒');
    // 打开了
    for (const at of ['2026-12-30T10:05', '2027-01-08T10:05', '2027-01-15T06:00', '2027-07-25T10:05', '2027-08-05T06:00', '2027-08-29T10:05']) expect(/.{0,20}(?:胎神|预产|产检|待产|怀孕|孕妇|宝宝|满月).{0,20}/.exec(await all(at, true))?.[0], at).toBeUndefined();
    expect(await all('2027-01-08T10:05', true)).toContain('你记下的事');
    expect(readRemind().yun).toBe(true); expect(isLockWord('满月酒')).toBe(true);
    // 有意的不同：开关打开时，App 里首页照样先说胎神，只有锁屏、桌面、手机日历不说（默认关着时两边同一句，round14-one-answer「孕妇」管）
    vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')); saveRemind({ daily: '08:00', yun: true }); const ds = await myDigest(true);
    expect((await myTalks(ds))[0].say).toMatch(/^今天胎神在/); expect((await myTalks(ds, true)).map((x) => x.say).join('')).not.toContain('胎神');
    // 默认：胎神在最前，小组件大字也是；预产期照写；产检照 D-0044「看病不写名字」
    const dft = await all('2026-12-30T10:05'); expect(JSON.parse(dft)[0][0][1]).toMatch(/^今天胎神在/); expect(JSON.parse(JSON.parse(dft)[2]).days[0].t).toMatch(/^胎神在/);
    expect(dft).not.toContain('产检'); expect(await all('2027-07-18T10:05')).toContain('预产期');
    // 预产期到了、还没说生了：不先道喜
    expect(await all('2027-08-05T06:00')).not.toContain('宝宝满月，恭喜');
    expect(isLockWord('产检')).toBe(true); expect(isLockWord('剖腹产')).toBe(true); expect(isLockWord('满月酒')).toBe(false); expect(YUN.test('备孕')).toBe(false);
    // 打开了又生了：孩子的满月酒照写；只剩预产期、没勾「家有孕妇」的照样不写
    saveRemind({ ...readRemind(), yun: true }); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00'));
    jia({ pregnant: undefined, kids: [{ name: '小满', birth: '2026-12-20' }] }); expect(isLockWord('满月酒')).toBe(false);
    jia({ pregnant: undefined }); expect(isLockWord('满月酒')).toBe(true);
  } finally { vi.stubGlobal('fetch', real); }
}, 120000);

it('提醒页：家有孕妇的才有这颗开关，默认关；头一次开提醒时旁边提一句，以后不再提（第 5 条）', async () => {
  const label = '锁屏上不写怀孕的事', find = (c: Element) => [...c.querySelectorAll('label')].find((l) => text(l) === label)?.querySelector('input');
  jia(); const r = render(<RemindView />);
  await waitFor(() => expect(find(r.container)).toBeTruthy(), { timeout: 15000 });
  expect(find(r.container)!.checked).toBe(false); expect(text()).toContain('先说胎神在哪'); expect(text()).not.toContain('提醒开了。');
  act(() => saveRemind({ daily: '08:00' })); await waitFor(() => expect(text()).toContain('提醒开了。不想让旁人看出怀孕的，打开这颗。'));
  fireEvent.click(find(r.container)!); expect(readRemind().yun).toBe(true); expect(text()).toContain('旁人看不出来'); expect(text()).not.toContain('提醒开了。');
  fireEvent.click(find(r.container)!); expect(readRemind().yun).toBeUndefined();
  cleanup(); const r2 = render(<RemindView />); expect(find(r2.container)).toBeTruthy(); expect(text()).not.toContain('提醒开了。');
  cleanup(); jia({ pregnant: undefined, kids: undefined }); render(<RemindView />);
  expect(text()).not.toContain('怀孕的事');
}, 30000);

it('「不用再提了」：产检、每月都记的一起停，记的还在；撤回原样回来（第 11、12 条）', async () => {
  jia(); addPicked('qiuyi', '2027-01-15', '产检'); addPicked('banjia', '2027-01-23'); addPicked('manyue', '2027-09-04', '满月酒');
  keepDates('自己', [{ name: '产检', date: '2027-02-10', every: true } as never]);
  const was = { ...localStorage };
  render(<><BabyDays today={TODAY} /><Feel /></>);
  fireEvent.click(btn('不用再提了'));
  expect(jiaNow().pregnant).toBeUndefined(); expect(jiaNow().kids).toBeUndefined();
  expect(openDates(TODAY).map((x) => x.name)).toEqual(['搬家']);
  expect(comingDates(TODAY).map((x) => x.date)).toEqual(expect.arrayContaining(['2027-01-15', '2027-02-10', '2027-09-04']));
  await waitFor(() => expect(text()).toContain('好，都收起来了，产检也不提醒了'));
  fireEvent.click(btn('撤回'));
  expect(jiaNow().kids[0].birth).toBe('2027-08-05');
  expect(openDates(TODAY)).toHaveLength(4);
  expect(localStorage.getItem('huangli.kept.v1')).toBe(was['huangli.kept.v1']);
  expect(answerOf({ name: '产检', date: '2027-01-15' })).toBeUndefined();
  // 家里还有别的小娃：他的满月酒、疫苗不动
  cleanup(); jia({ kids: [{ name: '宝宝', birth: '2027-08-05' }, { name: '大宝', birth: '2026-12-10' }] });
  render(<BabyDays today={TODAY} />); fireEvent.click(btn('不用再提了'));
  expect(openDates(TODAY).map((x) => x.name)).toContain('满月酒');
});

it('本命流年、值年星：不对怀着孩子的人说「更要仔细」（第 3 条）', () => {
  expect(JSON.stringify([LIFE, STARS])).not.toMatch(/身孕|生养|怀孕|产/);
  expect(LIFE.太阴[1].身体).toBeTruthy();
});

it('典籍：搜怀孕、流产，先说没有医学依据；重话不当摘要；没留住的不提会员（第 2、10 条）', () => {
  for (const q of ['怀孕', '胎神', '流产', '小产', '胎停', '难产', '剖腹产', '保胎']) expect(aboutBirth(q), q).toBe(true);
  for (const q of ['剃胎头', '财产', '房产', '搬家', '投产']) expect(aboutBirth(q), q).toBe(false);
  for (const q of ['流产', '小产', '胎停', '宝宝没保住', '梦见流产']) expect(isLoss(q), q).toBe(true);
  for (const q of ['怀孕', '小产权房', '满月']) expect(isLoss(q), q).toBe(false);
  expect(BIRTH_SAY).toMatch(/没有医学依据.*产科/);
  const book = readFileSync('../../docs/dianji/B078.md', 'utf8'), at = book.split('\n').slice(book.split('\n').indexOf('### 胎产')).slice(0, 18);
  expect(at.slice(0, 4).join('')).toMatch(/没有医学依据.*产科/);
  for (const w of ['动了它所占之处就可能伤胎', '所占甚验']) expect(birthHeavy(at.find((l) => l.includes(w))!), w).toBe(true);
  expect(birthHeavy('四季伤胎煞方')).toBe(false); expect(birthHeavy('怀孕七月，手太阴养之')).toBe(false);
});

it('胎神：说清别处照常；安床、搬家说人话（第 4 条、低 13、15）', () => {
  expect(taishenTop('2027-01-02')).toMatch(/床.*那儿别打孔、搬重物，别处照常$/);
  expect(taishenHeed('冬月廿五', '辛巳', 'anchuang')).toBe('这天胎神正在床，老讲究先别动床，安床另挑一天');
  expect(taishenHeed('腊月十六', '壬寅', 'banjia')).toBe('农历腊月、正月胎神在床：搬家时床请别人搬，摆好就别再挪；讲究的另挑一天安床');
});

it('「我们家的一年」打印贴家里：产检、看病那行印成「你记下的事」，屏上照写（低条）；产检不列哪里不利（第 9 条）', async () => {
  const { MineView } = await import('../src/ui/MineView');
  jia(); addPicked('qiuyi', '2027-01-15', '产检'); addPicked('banjia', '2027-01-23', '搬家'); location.hash = '#/wode?nian=1';
  const { container } = render(<MineView user={null} state="member" />);
  await waitFor(() => expect(container.querySelector('.mine-year li')).toBeTruthy(), { timeout: 9000 });
  expect([...container.querySelectorAll('.mine-year li.is-hush b')].map(text)).toEqual(['产检']);
  expect(readFileSync('src/ui/mine.css', 'utf8')).toMatch(/@media print \{[^@]*is-hush b \{ font-size: 0; \}[^@]*你记下的事/);
  expect(readFileSync('src/ui/PickView.tsx', 'utf8')).toContain('const none = tNone && !yunGo');
}, 30000);
