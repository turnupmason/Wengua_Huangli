/** 逐条核漏（丙）查出来的。 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import { tidy } from '../src/ui/tidy';
import { see, settle, setup } from './one-voice/kit';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);

const Z = (s?: string | null) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');
let k = 0;
const open = (at: string, hash: string, ls: Record<string, unknown>, act?: (c: HTMLElement) => Promise<void>, birth = '1995-08-14') => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(at)); return see(hash, { member: false, tag: `bing${k++}`, jia: { name: '我', single: true, birth } as never, ls, act }); };
const press = async (c: HTMLElement, re: RegExp) => { const b = [...c.querySelectorAll<HTMLElement>('button, a')].find((x) => re.test(Z(x.textContent))); expect(b, String(re)).toBeTruthy(); fireEvent.click(b!); await settle(c); };

beforeEach(() => { window.dispatchEvent(new Event('huangli:auth-changed')); localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(cleanup);

describe('免费的一出结果，填好的日子还在，结果不收起来（首页点「初一，拜神、吃斋的日子」进来的，r05h-1 复查）', () => {
  const okNow = async (day: string) => {
    await waitFor(() => expect(document.querySelector('.dj-result')).toBeTruthy(), { timeout: 60000 });
    expect(document.querySelector('.dj-result')!.hasAttribute('hidden')).toBe(false);
    expect(document.body.textContent).not.toContain('输入已改动');
    expect([...document.querySelectorAll('input')].some((x) => x.value === day), day).toBe(true);
  };
  it('神诞：带着日子来的、自己点「查一查」的', async () => {
    location.hash = '#/tuisuan/shendan?d=2027-01-08';
    render(<Tools id="shendan" trial />);
    await okNow('2027-01-08');
    expect(document.body.textContent).toContain('初一');
    cleanup(); window.dispatchEvent(new Event('huangli:auth-changed')); localStorage.clear();
    location.hash = '#/tuisuan/shendan';
    render(<Tools id="shendan" trial />);
    const today = [...document.querySelectorAll('input')].map((x) => x.value).find((x) => /^\d{4}-/.test(x))!;
    fireEvent.click(screen.getByRole('button', { name: '查一查' }));
    await okNow(today);
  }, 30000);
  it('论日：默认的今天出了结果不空', async () => {
    location.hash = '#/tuisuan/riqi';
    render(<Tools id="riqi" trial />);
    const today = document.querySelector<HTMLInputElement>('input')!.value;
    expect(today).toMatch(/^\d{4}-/);
    fireEvent.click(document.querySelector('.dj-tool button[type=submit]')!);
    await okNow(today);
  }, 120000);
});

describe('别的几条', () => {
  it('32d-1：「面试能自己挑哪天的」说的那天点得动，再点一下就定下来', async () => {
    let t = '';
    await open('2026-12-23T12:20', '#/pick?e=kaoshi&n=面试', {}, async (c) => {
      await press(c, /^面试能自己挑哪天的/); await settle(c);
      await press(c, /^就挑\d+月\d+日/); await press(c, /^就定这天$/);
      t = Z(c.textContent);
    });
    expect(t).toMatch(/面试已定(\d{4}年)?\d+月\d+日/);
  }, 60_000);
  it('32h-6：面完的当晚，首页不说考试两边的钟点，也不再叫他照时间去', async () => {
    const ls = { 'huangli.picked.v1': { kaoshi: ['2027-01-05'] }, 'huangli.picked.info.v1': { 'kaoshi|2027-01-05': { n: '面试' } } };
    const p = await open('2027-01-05T19:00', '#/today', ls); await settle(p.el);
    expect(Z(p.el.textContent)).toContain('这会儿不用看时辰。');
    expect(Z(p.el.textContent)).not.toMatch(/面试照定好的时间去|考试：[^。]*钟点算/);
  }, 60_000);
  it('34h-1：年后开工点「换一天」，先说还定在哪天，按钮写「换成这天」；换完只剩新的一天', async () => {
    const say: string[] = [];
    await open('2027-01-12T10:30', '#/pick?e=kaiye&n=年后开工', {}, async (c) => {
      await press(c, /看这天$/); await press(c, /^就定这天$/); say.push(Z(c.textContent));
      await press(c, /^换一天$/); say.push(Z(c.textContent));
      const all = [...c.querySelectorAll('button')].filter((b) => b.textContent!.endsWith('看这天')); fireEvent.click(all.at(-1)!); await settle(c);
      await press(c, /^换成\d/); say.push(Z(c.textContent));
    });
    const was = /年后开工已定(\d+月\d+日)/.exec(say[0])![1], now = /年后开工已定(\d+月\d+日)/.exec(say[2])![1];
    expect(say[1]).toContain(`年后开工还定在${was}`);
    expect(now).not.toBe(was);
    expect(say[2]).not.toContain('还定在');
  }, 60_000);
  it('r35e-2：出远门那晚不再问几点出家门；当天早上照问', async () => {
    const ls = { 'huangli.picked.v1': { chuxing: ['2027-01-21'] } }, H = '#/pick?e=chuxing&m=2027-01&d=2027-01-21';
    for (const [at, ask] of [['2027-01-21T07:00', true], ['2027-01-21T21:40', false]] as const) { const p = await open(at, H, ls); expect(Z(p.txt).includes('我几点出家门'), at).toBe(ask); }
  }, 60_000);
  it('N36h-P3：宜栏的「（按你算）」跟在事项名后面，不另起一行，也不和老叫法排成两截', async () => {
    const p = await open('2027-01-11T08:20', '#/today', {}, undefined, '1995-08-15'); // 1.43.0 换例：1月9日宜栏没有按生日多出来的了
    await settle(p.el);
    const own = [...p.el.querySelectorAll('.is-yi li')].filter((x) => /（按你算）/.test(x.textContent ?? ''));
    expect(own.length).toBeGreaterThan(0);
    for (const x of own) { expect(x.querySelector('.leaf-yi-tip')).toBeNull(); expect(x.querySelectorAll('small')).toHaveLength(1); }
    // 「告诉我们」只有一个箭头
    expect(Z(p.el.textContent)).not.toContain('››');
  }, 60_000);
  it('34h-10：「初五2月10日（周三）」不从中间折行', () => {
    const c = render(<p>{tidy('照习俗的日子办就好：初四2月9日（周二）、初五2月10日（周三）、初六2月11日（周四）。')}</p>).container;
    for (const w of ['初四2月9日（周二）', '初五2月10日（周三）', '初六2月11日（周四）']) expect([...c.querySelectorAll('.alm-nw')].some((x) => Z(x.textContent).includes(w)), w).toBe(true);
  });
});

// r03h-P3：320 宽、超大字，「每晚 9 点提醒我」和两颗钮放不下时，钮成组折到第二行，不压字（文字块不许缩到比字还窄）
it('每天说一声那格：两颗钮包成一组，字那块不缩', async () => {
  const css = (await import('node:fs')).readFileSync('src/ui/ForMe.css', 'utf8'), tsx = (await import('node:fs')).readFileSync('src/ui/TodayExtras.tsx', 'utf8');
  expect(css).toMatch(/\.fm-remind\.is-ask > p \{[^}]*min-width: min-content/);
  expect(/\.fm-remind\.is-ask \{[^}]*\}/.exec(css)![0]).not.toContain('nowrap');
  expect(tsx).toMatch(/className="fm-yn"><button[^\n]*>好<\/button><button[^\n]*>不用<\/button><\/span>/);
});

// N36-C：首句那件小事不是照书排的，点开直说；照书排的照旧说哪本书
it('「换个壁纸」点开说是平常小事，不是书上排的', async () => {
  const { whyDay } = await import('../src/domain/whyDay');
  const f = { lunarLabel: '冬月廿一', ganzhi: '丁丑', jianchu: '除', huangHei: '黄道', ji: [], chong: '羊' } as unknown as Parameters<typeof whyDay>[0], lead = '今天适合换个壁纸：挑张喜欢的图。';
  expect(whyDay(f, '今天', {}, { lead, small: '换个壁纸' })).toContain('「换个壁纸」是平常小事，不是书上排的，哪天做都行');
  expect(whyDay(f, '今天', {}, { lead: '今天冲你，大事换一天。', small: '换个壁纸' })).not.toContain('壁纸'); // 首句没说的不提
});
