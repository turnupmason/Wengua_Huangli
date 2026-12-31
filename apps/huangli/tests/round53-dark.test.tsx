/** 2026-12-26 深色、大屏实拍：等级牌全站一套、冲你的时辰不淡、考试只给上班日、「Safari 会清掉」一页一次。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { sealOf } from '../src/domain/shareImage';
import { stays } from '../src/services/stays';
import { dimBar } from '../src/ui/AccountFrame';
import { Tag } from '../src/ui/dianji/answer';
import { examDay, okDays } from '../src/ui/dianji/tools/WenchangTool';
import { HourClock } from '../src/ui/HourViews';
import { tidy } from '../src/ui/tidy';

const css = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('等级牌五样', () => {
  it('推算、日历、选日子、日课单同一组规则；大凶深浅同一个变量，时辰盘也用它', () => {
    const s = css('redesign.css');
    for (const lv of ['平', '次吉', '凶', '大凶']) expect(s).toContain(`.app :is(.seal, .seal-key, .seal-inline, .dj-t2)[data-lv='${lv}']`);
    expect(s).toMatch(/\.dj-t2\):is\(\[data-lv='上吉'\], \[data-lv='大吉'\]\) \{[^}]*background: var\(--ji\)/);
    expect(s).toMatch(/\.zl-clock li\[data-lv='大凶'\] \{ background: [^;]*var\(--dx\)/);
    const { container } = render(<><Tag tone="ji">上吉</Tag><Tag tone="ji">次吉</Tag></>);
    expect([...container.querySelectorAll('.dj-t2')].map((x) => x.getAttribute('data-lv'))).toEqual(['上吉', '次吉']);
  });
  it('分享图的章：上吉实底，次吉空心', () => expect(['上吉', '次吉'].map((t) => !!sealOf(t).hollow)).toEqual([false, true]));
});

it('冲你的时辰照等级画、红框，不当「不算」的灰格；吉的也不着绿', () => {
  const h = (zhi: string, verdict: string) => ({ zhi, range: '1–3', dao: '', huang: false, verdict, yiBy: [], jiBy: [], yi: '', good: [], bad: [], notes: [], ref: [], other: [] }) as ZiliaoHour;
  const { container } = render(<HourClock hours={[h('午', '大凶'), h('未', '大吉'), h('申', '大凶')]} caption="" chong={new Map([['午', '你'], ['未', '你']])} />);
  const [wu, wei, shen] = [...container.querySelectorAll('li')];
  expect([wu, wei, shen].map((x) => [x.classList.contains('is-off'), x.classList.contains('is-chong'), x.getAttribute('data-lv')])).toEqual([[false, true, '大凶'], [false, true, '凶'], [false, false, '大凶']]);
});

it('文昌「约考试、面试」只给上班日', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-24T10:05:00+08:00'));
  vi.stubGlobal('fetch', vi.fn(async (u: string, o?: RequestInit) => { const url = new URL(String(u), 'http://x'); const a = await handleAlmanacRequest({ method: o?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => (o?.body ? JSON.parse(String(o.body)) : null) } as never, {} as never); return new Response(JSON.stringify(a.body), { status: a.status }); }));
  const wk = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0;
  const got = await okDays(['2027-01-05', '2027-01-17', '2027-01-23'], '申');
  expect(got!.days.filter((d) => d.use !== '入学拜师' && wk(d.date))).toEqual([]);
  expect(await examDay(['2027-01-16', '2027-01-17'])).toBe('');
});

it('表单底下只说存在哪；会被清掉只在存下的那一行旁边说，带「加到主屏幕」', () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1');
  expect(stays('home', '生日')).toBe('生日只存在这台设备上');
  expect(css('ui/KeepLine.tsx').match(/加到主屏幕就不会/g)!.length).toBeGreaterThanOrEqual(3);
});

it('弹层开着：上下各贴一条，状态栏跟着变色；叠两层、都关了，原样还回去', () => {
  document.head.insertAdjacentHTML('beforeend', '<meta name="theme-color" content="#f8f5ec">');
  const bar = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content, n = () => document.querySelectorAll('body > .edge-dim').length;
  const a = dimBar(), b = dimBar(); expect(bar()).toBe('#7c7a74'); expect(n()).toBe(4);
  b(); expect(bar()).toBe('#7c7a74'); expect(n()).toBe(2);
  a(); expect(bar()).toBe('#f8f5ec'); expect(n()).toBe(0);
  // 设置面板底下只压暗三成：只贴顶上一条，底栏照常
  const c = dimBar(true); expect(bar()).toBe('#b7b4ac'); expect(document.querySelectorAll('body > .edge-dim.is-soft:not(.is-foot)').length).toBe(1); expect(n()).toBe(1);
  c(); expect(bar()).toBe('#f8f5ec'); expect(n()).toBe(0);
});

it('这几个词各自不拆行：丈夫、前一晚、不知道、防官非口舌、甲日不宜…', () => {
  const nw = (s: string) => [...render(<p>{tidy(s)}</p>).container.querySelectorAll('.alm-nw')].map((e) => e.textContent!.replace(/[\u200b\u2060]/g, ''));
  for (const [s, w] of [['那天冲主祭（丈夫，属狗），这回没有列进来，换人就行', '丈夫'], ['自己先记一个日子，前一晚提醒你备香烛，照着办就好', '前一晚'], ['点开这里把它填上，不知道的可以先跳过去再说', '不知道'], ['书上叫口舌星：防官非口舌、眼疾，平日多留心些', '防官非口舌'], ['甲日不宜开仓取用钱粮，申日不宜安床', '申日不宜安床']] as const)
    expect(nw(s).some((x) => x.includes(w)), `${s} → ${nw(s).join('｜')}`).toBe(true);
});
