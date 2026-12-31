// @vitest-environment jsdom
/** 盲审第五轮，发出去的图和字（w58f）：几点能用、按谁算的每种样子都带，和页面说一样的话。资料全是虚构的。 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { eventMonth, leafAnswer } from '../server/almanac';
import { abroadYear } from '../src/domain/abroadYear';
import { drawDayShort, tailHalf, type ShareImageContent } from '../src/domain/shareImage';
import { drawDayWord, verse } from '../src/domain/shareLooks';
import { hourUse } from '../src/domain/decisive';
import { currentLang, setLang } from '../src/domain/lang';
import { shareText } from '../src/domain/share';
import { toldOf } from '../src/domain/told';
import { todayShareText } from '../src/domain/todayShare';
import { AbroadYear } from '../src/ui/AbroadYear';
import { DayDetail } from '../src/ui/DayDetail';
import { MyDays } from '../src/ui/MyDays';
import { squeezed } from '../src/ui/dianji/toolShare';
import { YearImage } from '../src/ui/YearImage';

const cards: ShareImageContent[] = [], tools: { sub?: string }[] = [], copied: string[] = [];
vi.mock('../src/domain/shareImage', async (orig) => ({ ...(await orig<object>()), dayImageFile: async (x: ShareImageContent) => (cards.push(x), null) }));
vi.mock('../src/services/api', async (orig) => ({ ...(await orig<object>()), fetchLeaf: async (d: string) => leafAnswer(d), fetchHour: async () => '白天的好钟点都和新人相刑，要用这天可以退一步用卯时（5–7 点，清早）', fetchTeaser: async () => ({ top: 0 }) }));
vi.mock('../src/ui/dianji/toolShare', async (orig) => ({ ...(await orig<object>()), shareCard: async (x: { sub?: string }) => void tools.push(x), copyWords: async (t: string) => (copied.push(t), '复制好了') }));
afterEach(() => { cleanup(); localStorage.clear(); });

/** 假画布：只记画了哪些字、最低画到哪。 */
const drawn = (draw: (c: HTMLCanvasElement, x: ShareImageContent) => void, x: Partial<ShareImageContent>) => {
  const said: string[] = [], px = () => Number(/(\d+)px/.exec(ctx.font as string)![1]);
  const ctx: Record<string, unknown> = { font: '10px x', measureText: (s: string) => ({ width: [...s].reduce((n, c) => n + (c < '\u2e80' ? 0.6 : 1), 0) * px() }), fillText: (t: string) => said.push(t) };
  draw({ getContext: () => new Proxy(ctx, { get: (o, k) => (k in o ? o[k as string] : () => {}), set: (o, k, v) => ((o[k as string] = v), true) }) } as unknown as HTMLCanvasElement,
    { event: '搬家入宅', tier: '上吉', date: '2027年1月23日', week: '周六', lunar: '农历腊月十六 · 壬寅日', clock: '', url: '', lines: [], ...x } as ShareImageContent);
  return said.join('');
};
const BOOKS = '3 部书说可以，没有一部说不宜，只有几条小提醒；其余没提到这件事';

it('w58f-1、2：撕页、大字都写几点能用、按哪两个生肖算', () => {
  for (const draw of [drawDayShort, drawDayWord]) {
    expect(drawn(draw, { lines: ['白天只有 11–13 点能用', '还没按家里人的生肖算，定之前先核对一遍', BOOKS, '你看这天行不行？'] })).toContain('白天只有 11–13 点能用');
    expect(drawn(draw, { tier: '平', lines: ['白天只有 15–19 点能用', '更好的一天是1月23日（周六），上吉', '还没按家里人的生肖算，定之前先核对一遍', BOOKS] })).toContain('白天只有 15–19 点能用');
    const wed = drawn(draw, { event: '婚嫁', lines: ['好钟点都和新人不太合，非用这天的退一步挑清早 5–7 点', '备选：2027年2月26日（周五），上吉', '按新郎属猪、新娘属鼠算的', BOOKS] });
    expect(wed).toContain('好钟点都和新人不太合'); expect(wed).toContain('按新郎属猪、新娘属鼠算的');
  }
});
it('w58f-7：不宜出远门的那天，总评不写「出门照常」一句带过', () => {
  const f = leafAnswer('2026-12-30'); expect(f.tiers?.chuxing).toMatch(/凶/);
  expect(todayShareText(f)).toMatch(/上班、平常出门照常，出远门(和|另挑日子，)别的大事/);
  expect(todayShareText({ ...f, tiers: { ...f.tiers, chuxing: '平' } } as typeof f)).toMatch(/上班、平常出门照常，别的大事/);
});
it('w58f-11：好钟点都和新人不合的，图上和页面同一句', async () => {
  render(<DayDetail date="2027-01-23" event="jiaqu" couple={{ groom: '亥', bride: '子' }} member={false} judged={null as never} checking={false} owners={{} as never} previewTier="上吉" />);
  const btn = await screen.findByRole('button', { name: '分享图片' }); await waitFor(() => expect((btn as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(btn);
  await waitFor(() => expect(cards.length).toBe(1));
  expect(cards[0].lines).toContain('好钟点都和新人不太合，非用这天的退一步挑清早 5–7 点'); expect(cards[0].lines.join()).not.toContain('相刑'); expect(cards[0].lines).toContain('按新郎属猪、新娘属鼠算的');
});
it('w58f-10：全年一览写明按没按家里人的生肖算', async () => {
  for (const say of ['还没按家里人的生肖算', '已按新郎属猴、新娘属虎算']) { // 本页怎么写出这句、日子对不对：round-blind7-B
    tools.length = 0; render(<YearImage event="banjia" name="搬家入宅" today="2026-12-30" ask={async () => ({ top: 0, flat: 0, part: null })} whose={say} />);
    fireEvent.click(screen.getByRole('button')); await waitFor(() => expect(tools.length).toBe(1)); expect(tools[0].sub).toContain(`每个月最好的一天，${say}`); cleanup();
  }
});
it('w58f-14：「发给一起过年的人」不叫「一个人过年」', async () => {
  const y = abroadYear('2026-12-30');
  for (const [solo, head] of [[true, '不回家过年，一周做一件'], [false, '在国外过年，一周做一件']] as const) {
    copied.length = 0; render(<AbroadYear x={{ y, at: 0, solo, done: () => false } as never} today="2026-12-30" redo={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: solo ? '发给家人' : '发给一起过年的人' })); await waitFor(() => expect(copied.length).toBe(1)); expect(copied[0].split('\n')[0]).toBe(head); cleanup();
  }
});

it('w48m-11、17：短图上自己加的那行跟着标题；大字的大标题不重复年份，不宜的用灰底', () => {
  const s = drawn(drawDayShort, { note: '陈家乔迁之喜', lines: ['白天只有 11–13 点能用'] });
  expect(s).toMatch(/^2027年1月.*搬家入宅.*陈家乔迁之喜.*23.*白天只有/);
  expect(drawn(drawDayWord, {})).toContain('搬家入宅，1月23日，好日子。');
});
it('w48m-9：发出去的字没有「上面的黄道黑道」', () => {
  let n = 0;
  for (const m of ['2027-01', '2027-02', '2027-03']) for (const d of eventMonth(m, 'jiaqu', { groom: '辰', bride: '亥' } as never).days) {
    const t = shareText({ date: d.date, eventLabel: '婚嫁', ev: 'jiaqu', judged: d, owners: {} } as never); if (/建除口诀/.test(t)) n++;
    expect(t).not.toMatch(/上面的黄道/);
  }
  expect(n).toBeGreaterThan(0);
});
it('w48m-13：接亲挑午时的，定好的卡、对方那张卡都带「宜取 11–12 点」', () => {
  const h = [{ zhi: '午', range: '11–13 点', verdict: '大吉', notes: [], bad: [] }] as never;
  expect(hourUse('jiaqu', null, h).say).toBe('钟点挑午时（11–13 点，中午，宜取 11–12 点）'); expect(hourUse('banjia', null, h).say).not.toContain('宜取');
  expect(toldOf('e=jiaqu&v=次吉&hs=午')!.hour).toBe('钟点挑午时（11–13 点，中午，宜取 11–12 点）'); expect(toldOf('e=banjia&v=次吉&hs=午')!.hour).toBe('钟点挑午时（11–13 点，中午）');
});
it('w48m-14：圈好的几天复制出去，链接点开是排头那天', async () => {
  const days = eventMonth('2027-01', 'banjia').days.filter((d) => ['2027-01-15', '2027-01-23'].includes(d.date)), got: string[] = [];
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText: async (t: string) => void got.push(t) } }));
  render(<MyDays days={['2027-01-15', '2027-01-23']} pick={() => {}} loadKey="t" judge={async () => days} load={async (d) => ({ judged: days.find((x) => x.date === d) }) as never} hour={() => ({ t: '', say: '' }) as never} opts={{} as never} doWhat="搬家" retryText={() => ''} share={{ opts: {} as never, url: 'https://x.test/#/pick?e=banjia' }} />);
  fireEvent.click(await screen.findByRole('button', { name: '复制文字' })); await waitFor(() => expect(got.length).toBe(1));
  expect(got[0]).toMatch(/#\/pick\?e=banjia&m=2027-01&d=2027-01-23$/); vi.unstubAllGlobals();
});
it('w47m-7、w48m-16：繁体的标点在格子正中，不收半格；大字行尾的标点算半格宽', () => {
  const m = (s: string) => [...s].length * 100, ctx = { measureText: (s: string) => ({ width: m(s) }) } as never, was = currentLang();
  expect(verse(m, '搬家入宅，', 420, 1)).toEqual([]); expect(verse(m, '搬家入宅，', 450, 1)).toEqual(['搬家入宅，']);
  expect(tailHalf(ctx, '好，')).toBe(50); expect(squeezed('「好」，').length).toBe(2);
  setLang('fan'); expect(tailHalf(ctx, '好，')).toBe(0); expect(squeezed('「好」，').length).toBe(1); expect(verse(m, '搬家入宅，', 450, 1)).toEqual([]); setLang(was);
});
