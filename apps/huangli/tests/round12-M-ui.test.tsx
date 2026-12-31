// @vitest-environment jsdom
/** D-0042 分给 M 组的界面：已定这天、办完了、顺手记一个（X-1）、家里的日子、「我的」、提醒页、我家。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { nextLunar } from '../src/domain/lunarNext';
import { addFamily, readFamily } from '../src/services/family';
import { answerOf, lineItems, setAnswer } from '../src/services/homeLine';
import { addPicked, readPicked } from '../src/services/picked';
import { FamilyDays } from '../src/ui/FamilyDays';
import { JiaCard } from '../src/ui/JiaCard';
import { MineView } from '../src/ui/MineView';
import { Born, LineMore, QuickFamily, quickOk } from '../src/ui/NextThing';
import { PickThis } from '../src/ui/PickedDays';
import { RemindView } from '../src/ui/RemindView';
import { AskBack, PregCheck } from '../src/ui/TodayExtras';

const TODAY = '2026-12-22', IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
let app = false;
vi.mock('../src/domain/almanacShared', async (o) => { const m = await o<typeof import('../src/domain/almanacShared')>(); return { ...m, nowClock: () => ({ ...m.nowClock(), day: '2026-12-22' }) }; });
vi.mock('../src/services/digest', async (o) => ({ ...(await o<object>()), digest: async () => [], myDigest: async () => { throw new Error('断网'); } })); // 只换这两个：整个换掉的话 homeNow 没了，排提醒那段会悄悄少排一块
vi.mock('../src/services/api', async (o) => ({ ...(await o<object>()), fetchHour: async () => '钟点挑巳时（9–11 点）' }));
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => app }));
const perm = vi.fn(async (_ask?: boolean) => 'granted' as const);
vi.mock('../src/services/remind', async (o) => { const m = await o<typeof import('../src/services/remind')>(); return { ...m, permission: (a?: boolean) => perm(a), turnOn: async (p: object) => { m.saveRemind({ ...m.readRemind(), ...p }); return (await perm(true)) === 'granted'; } }; });
beforeEach(() => { app = false; localStorage.clear(); sessionStorage.clear(); location.hash = '#/wode'; perm.mockClear(); vi.stubGlobal('fetch', vi.fn(async () => new Response('{"hours":{}}'))); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
// tidy() 会夹进看不见的连字符，按去掉以后的字找
const bare = (s: string) => s.replace(/[\s\u2060]/g, '');
const find = (n: string | RegExp) => screen.queryAllByRole('button').find((b) => { const t = bare(b.getAttribute('aria-label') ?? b.textContent!); return typeof n === 'string' ? t === bare(n) : n.test(t); });
const btn = (n: string | RegExp) => { const b = find(n); if (!b) throw new Error(`没有按钮 ${n}：${text()}`); return b; };
const has = (n: string | RegExp) => !!find(n);
const text = () => bare(document.body.textContent!);
const store = () => JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0];
const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const ios = () => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);

describe('X-1 顺手记一个', () => {
  const Q = (p: Partial<Parameters<typeof QuickFamily>[0]> = {}) => <QuickFamily name="搬家" date="2027-01-23" today={TODAY} {...p} />;
  const ask = /顺手记一个：爸妈的农历生日/;
  it('记下以后写出是公历几号、周几，和历法算的一样；存进家里的日子；再不出第二次', () => {
    render(Q());
    fireEvent.click(btn(ask));
    fireEvent.click(btn('记下'));
    expect(screen.getByRole('alert').textContent).toMatch(/是谁/);
    fireEvent.change(screen.getByLabelText('谁的生日'), { target: { value: '妈妈' } });
    fireEvent.change(screen.getByLabelText('农历几月'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('农历初几'), { target: { value: '20' } });
    fireEvent.click(btn('记下'));
    expect(nextLunar(12, 20, TODAY).date).toBe('2027-01-27');
    expect(text()).toMatch(/记好了。妈妈的农历生日，明年是公历1月27日（周三）。/);
    expect(readFamily()).toMatchObject([{ kind: 'birth', name: '妈妈', m: 12, d: 20 }]);
    expect(has(/加到日历，往后5年/)).toBe(true);
    cleanup();
    localStorage.removeItem('huangli.family.v1');
    render(Q({ name: '开业' }));
    expect(has(ask)).toBe(false);
  });
  it('没理它：当天那件事下面还在，换一件、换一天不再出；点「不用了」就没了', () => {
    render(Q()); expect(has(ask)).toBe(true); cleanup();
    render(Q()); expect(has(ask)).toBe(true); cleanup();
    render(Q({ name: '签约' })); expect(has(ask)).toBe(false); cleanup();
    render(Q({ today: '2026-12-23' })); expect(has(ask)).toBe(false); cleanup();
    localStorage.clear();
    render(Q()); fireEvent.click(btn('不用了')); expect(has(ask)).toBe(false); cleanup();
    render(Q()); expect(has(ask)).toBe(false);
  });
  it('已经记过家里日子的、看病手术、丧事不出', () => {
    expect(quickOk('搬家', '2027-01-23', TODAY)).toBe(true);
    expect(quickOk('近视手术', '2027-01-23', TODAY, 'qiuyi')).toBe(false);
    expect(quickOk('复查', '2027-01-23', TODAY)).toBe(false);
    expect(quickOk('安葬', '2027-01-23', TODAY, 'anzang', true)).toBe(false);
    addFamily([{ kind: 'ji', name: '爷爷', m: 11, d: 24 }]);
    expect(quickOk('搬家', '2027-01-23', TODAY)).toBe(false);
    localStorage.clear();
    jia({ elders: [{ name: '奶奶', year: 0, lunar: '5-20' }] });
    expect(quickOk('搬家', '2027-01-23', TODAY)).toBe(false);
  });
  it('iPhone 网页：日历和「会被清掉」合成一处说，只有一处；定下日子那一屏也只有一处', async () => {
    ios();
    addPicked('banjia', '2027-01-23');
    render(<PickThis event="banjia" date="2027-01-23" label="搬家" />);
    await waitFor(() => expect(has(ask)).toBe(true), { timeout: 8000 });
    expect(document.querySelectorAll('.keep-note')).toHaveLength(1);
    fireEvent.click(btn(ask));
    fireEvent.change(screen.getByLabelText('谁的生日'), { target: { value: '妈妈' } });
    fireEvent.change(screen.getByLabelText('农历几月'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('农历初几'), { target: { value: '20' } });
    fireEvent.click(btn('记下'));
    expect(document.querySelectorAll('.keep-note')).toHaveLength(1);
    expect(document.querySelector('.next-quick .keep-note')!.textContent).toMatch(/一周没来，Safari 会清掉这些/);
  }, 15_000);
  it('办完一件、答了顺利以后也给一次', () => {
    addPicked('banjia', '2026-12-21');
    render(<LineMore items={lineItems(TODAY)} today={TODAY} />);
    expect(has(ask)).toBe(false);
    fireEvent.click(btn('顺利'));
    expect(has(ask)).toBe(true);
  });
});

describe('已定这天（PickThis）', () => {
  const show = async (e: Parameters<typeof PickThis>[0]['event'], date: string, label: string) => { render(<PickThis event={e} date={date} label={label} />); await waitFor(() => expect(document.querySelector('.next-thing')).not.toBeNull(), { timeout: 8000 }); };
  it('先说已定、还有几天、几点好、准备单、三样小字；换一天去当月', async () => {
    addPicked('banjia', '2027-01-23');
    await show('banjia', '2027-01-23', '搬家');
    await waitFor(() => expect(text()).toMatch(/9–11点/));
    expect(text()).toMatch(/^搬家已定这天还有32天/);
    expect(text()).toMatch(/尽快办.*约搬家公司/);
    expect(screen.getByRole('link', { name: '换一天' }).getAttribute('href')).toBe('#/pick?e=banjia&m=2027-01');
    expect([has(/已经办完了$/), has('取消定日')]).toEqual([true, true]);
    expect(text()).not.toMatch(/凶|不宜/);
  }, 15_000);
  it('r16-8、r19-6：App 里点了就开，不跳走；开着的写「到时会提醒你」', async () => {
    app = true;
    addPicked('qiyue', '2027-01-09');
    await show('qiyue', '2027-01-09', '签约');
    await act(async () => { fireEvent.click(btn('到时提醒我')); });
    expect(JSON.parse(localStorage.getItem('huangli.remind.v1')!)).toEqual({ picked: true });
    expect(perm).toHaveBeenCalledWith(true);
    expect(text()).toMatch(/到时会提醒你/);
    expect(has('到时提醒我')).toBe(false);
    expect(document.querySelector('.keep-note')).toBeNull();
  }, 15_000);
  it('r16-1：已经办完了，选哪天，照样恭喜、给接下来几件；看病只说一句收尾', async () => {
    addPicked('jiaqu', '2027-01-08', '领证');
    await show('jiaqu', '2027-01-08', '领证');
    const into = vi.fn(); Element.prototype.scrollIntoView = into; // 第三十批：卡片从两屏长收成一行，问「哪天办的」那一句要跟着回到屏上（原来留在上方八百多像素外）
    fireEvent.click(btn(/已经办完了$/));
    await waitFor(() => expect(screen.getByLabelText(/领证，哪天办的/)).toBeTruthy());
    expect(into.mock.contexts.some((el) => (el as Element).matches?.('.home-form'))).toBe(true);
    fireEvent.change(screen.getByLabelText(/领证，哪天办的/), { target: { value: '2026-12-20' } });
    fireEvent.click(btn('记下'));
    expect(readPicked().jiaqu).toEqual(['2026-12-20']);
    fireEvent.click(btn('顺利'));
    expect(text()).toMatch(/领完证了，恭喜。.*领证一周年.*婚礼/);
    expect(answerOf({ name: '领证', date: '2026-12-20' })).toBe('ok');
    cleanup();
    addPicked('qiuyi', '2027-01-08', '近视手术');
    await show('qiuyi', '2027-01-08', '近视手术');
    fireEvent.click(btn(/已经办完了$/));
    await waitFor(() => expect(has('记下')).toBe(true));
    fireEvent.click(btn('记下'));
    expect(text()).toMatch(/辛苦了，好好歇着/);
    expect(text()).not.toMatch(/恭喜|顺利|接下来/);
  }, 20_000);
  it('换日子不动办过的', async () => {
    addPicked('titou', '2026-12-01'); addPicked('titou', '2027-01-03');
    render(<PickThis event="titou" date="2027-01-06" label="理发" />);
    fireEvent.click(btn(/^换成\d/));
    expect(readPicked().titou).toEqual(['2026-12-01', '2027-01-06']);
  });
});

describe('「我的」', () => {
  it('办过的事一直列着，写哪天、顺不顺利；这个月有内容；丧事不是绿的', () => {
    addPicked('titou', '2026-11-08'); addPicked('banjia', '2026-12-10'); addPicked('libei', '2027-02-23');
    setAnswer({ name: '搬家', date: '2026-12-10' }, 'ok');
    render(<MineView user={null} state="free" />);
    expect(text()).toMatch(/办过的事搬家▾12月10日（周四），顺利去掉理发▾11月8日（周日）去掉/ /* 点开是那件事的单子，多了 ▾ */);
    expect(text()).not.toContain('办过的12月10日'); // 只在「办过的事」列一遍（盲审六 x11m-L8）
    expect(screen.getByRole('link', { name: /^立碑/ }).closest('li')!.className).toBe('is-sang');
    cleanup(); localStorage.clear();
    render(<MineView user={null} state="free" />);
    expect(text()).toMatch(/最近初一十五12月23日（周三）十五、1月8日（周五）初一/);
  });
  it('L06-8：问的什么、掐到什么，当场能答准不准', () => {
    localStorage.setItem('huangli.asks', JSON.stringify([{ q: '店面谈得成吗', date: '2026-12-20', time: '09:00', gong: '大安', head: '安稳，事事顺' }]));
    render(<MineView user={null} state="free" />);
    expect(text()).toMatch(/店面谈得成吗12月20日（周日），掐到大安：安稳，事事顺/);
    fireEvent.click(btn('准'));
    expect(JSON.parse(localStorage.getItem('huangli.asks')!)[0].hit).toBe(true);
    expect(text()).toMatch(/事事顺。你记的：准/); // N06-8
  });
});

describe('家里的日子', () => {
  it('提醒点进来直接摊开那一天；生日能改成过农历', () => {
    addFamily([{ kind: 'ji', name: '爷爷', m: 11, d: 24, from: '2024-01-05' }]);
    jia({ single: true, birth: '1996-05-03' });
    location.hash = '#/wode?d=2027-01-01';
    render(<FamilyDays />);
    expect(btn(/^爷爷的忌日/).getAttribute('aria-expanded')).toBe('true');
    expect(text()).toMatch(/老习俗：备好香、水果、清茶/);
    fireEvent.click(btn(/^你的生日/));
    fireEvent.click(btn('改成过农历，你的生日'));
    expect(store().bd).toBe('农历');
    expect(text()).toMatch(/你的农历生日/);
  });
  it('没填过年份的长辈照称呼记农历，改称呼自动换；公历的能记', () => {
    render(<FamilyDays />);
    fireEvent.click(btn('＋ 记一个日子'));
    fireEvent.change(screen.getByLabelText('谁的'), { target: { value: '小周' } });
    expect(btn('过公历').getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByLabelText('谁的'), { target: { value: '外婆' } });
    expect(btn('过农历').getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByLabelText('谁的'), { target: { value: '小周' } });
    fireEvent.change(document.querySelector('.home-form input[type=date]')!, { target: { value: '1996-05-03' } });
    fireEvent.click(btn('记下'));
    expect(readFamily()).toMatchObject([{ name: '小周', m: 5, d: 3, solar: true }]);
    expect(text()).toMatch(/小周的生日.*记好了，2027年5月3日（周一）。/ /* 不是今年的带上年份 */);
  });
});

describe('怀孕、生产', () => {
  it('L05-7：预产期那里直接「已经生了」，换成真实生日、去掉怀孕勾', () => {
    jia({ pregnant: true, kids: [{ name: '', birth: '2027-01-05' }] });
    const done = vi.fn();
    render(<Born due="2027-01-05" today={TODAY} done={done} />);
    fireEvent.click(btn('已经生了'));
    fireEvent.change(screen.getByLabelText(/宝宝哪天生的/), { target: { value: '2026-12-21' } });
    fireEvent.click(btn('记下'));
    expect(store().kids).toEqual([{ name: '', birth: '2026-12-21' }]);
    expect(store().pregnant).toBeUndefined();
    expect(done.mock.calls[0][0]).toMatch(/恭喜！12月21日出生.*满月是1月19日（周二）/);
  });
  it('L05-1：「我家」里预产期填成以前的日子，存下就是孩子的生日；填错的不丢原来的', () => {
    jia({ single: true, birth: '1996-05-03', pregnant: true, kids: [{ name: '宝宝', birth: '2099-01-05' }] });
    render(<JiaCard />);
    const day = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
    fireEvent.change(screen.getByLabelText('预产期'), { target: { value: '1990-01-01' } });
    expect(text()).toMatch(/这天看着不对/);
    fireEvent.change(screen.getByLabelText('预产期'), { target: { value: day } });
    expect(text()).toMatch(/存下后记成孩子的生日/);
    fireEvent.click(btn('保存'));
    expect(store().kids).toEqual([{ name: '宝宝', birth: day }]);
    expect(store().pregnant).toBeUndefined();
  });
  it('L05-8：胎神那行一下就勾，不用填别的', () => {
    render(<PregCheck onJia={() => {}} />);
    fireEvent.click(btn('家里有孕妇，每天看'));
    expect(store().pregnant).toBe(true);
    expect(text()).toMatch(/记下了，每天先说胎神在哪/);
  });
  it('L04-10：「你是哪一方」不选也能存；「以谁为主」照 D-0035 F24 仍要选', () => {
    jia({ birth: '1990-05-06', nvBirth: '1992-03-15' });
    render(<JiaCard />);
    fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1990-05-07' } });
    expect((btn('保存') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(btn('以丈夫为主'));
    fireEvent.click(btn('保存'));
    expect(store().birth).toBe('1990-05-07');
  });
});

it('提醒页：周几响、早晚两颗、没取到会自己再试；宝宝的不另开', async () => {
  app = true;
  jia({ kids: [{ name: '小满', birth: '2026-12-01' }] });
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ daily: '08:00' }));
  render(<RemindView />);
  await act(async () => {});
  expect(text()).toMatch(/家里的日子生日、忌日、纪念日、宝宝满月这些：提前几天/);
  expect(screen.getAllByRole('switch').map((x) => x.closest('label')!.textContent)).not.toContain('宝宝满月、百日、周岁');
  expect(text()).toMatch(/没取到往后的日子，过一会儿自动再试/);
  await act(async () => { fireEvent.click(btn('晚上说明天')); });
  await act(async () => { fireEvent.click(btn('周六')); });
  expect(JSON.parse(localStorage.getItem('huangli.remind.v1')!)).toEqual({ daily: '21:00', wd: '123457' });
  await act(async () => { fireEvent.click(btn('周六')); });
  expect(JSON.parse(localStorage.getItem('huangli.remind.v1')!)).toEqual({ daily: '21:00' });
});

it('L01-1：今日页那一问能答「还不知道，过几天再问」', async () => {
  localStorage.setItem('huangli.asks', JSON.stringify([{ q: '他会不会来', date: '2026-12-21', time: '09:00', gong: '大安', at: '2026-12-21' }]));
  render(<AskBack today={TODAY} />);
  await waitFor(() => expect(has(/还不知道/)).toBe(true));
  fireEvent.click(btn(/还不知道/));
  expect(text()).toMatch(/好，过几天再问你/);
  expect(JSON.parse(localStorage.getItem('huangli.asks')!)[0]).toMatchObject({ next: '2026-12-27' });
});
