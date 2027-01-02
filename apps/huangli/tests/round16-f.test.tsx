/**
 * fix16 F 组（第七轮修复后回归「显示坏了」，创始人授权本会话只修坏掉的、不改样子）。
 * 真浏览器里的量数（WebKit iPhone 17／17 Pro／17 Pro Max、Chromium 360／390／1280 × 四档字号）在 scratchpad/fix16/F-evidence；
 * 这里守住改法不被改回：文字结构（改我家放段末、「›」不单独折行、读屏停顿、句号不落行首）、假日短名、分享图折行与 CSS。
 */
import { pickSource } from './pickSource';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { handleAlmanacRequest } from '../server/almanac';
import type { EventId } from '../src/domain/almanacShared';
import { holidayOf, holidayShort, type HolidayRegion } from '../src/domain/holidays';
import { putStore, type Jia } from '../src/services/jia';
import { setWhereCn } from '../src/services/api';
import { wrapRows } from '../src/ui/dianji/toolShare';
import { Markdown } from '../src/ui/dianji/Markdown';
import { PickView, type PickRoute } from '../src/ui/PickView';
import { TodayView } from '../src/ui/TodayView';

const src = (f: string) => readFileSync(resolve(f), 'utf8');
let member = true;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 11, 10, 0));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));

// 虚构资料：夫妻＋孩子＋孕妇（丈夫 1987 属兔、妻子 1996 属鼠、孩子 2014 属马：2026 本命年、冲太岁、破太岁都有）
const HEAVY: Jia = { name: '我们家', birth: '1987-06-12', nvBirth: '1996-08-09', pregnant: true, shan: '子', kids: [{ name: '小宝', birth: '2014-07-01' }] } as Jia;
// r6·w8 爸妈家（虚构）：犯太岁、胎神都没有，「改我家 ›」本来就在段末
const PARENTS: Jia = { name: '爸妈家', nanName: '爸爸', nvName: '妈妈', birth: '1962-08-20', nvBirth: '1964-11-03', lead: '丈夫', shan: '午', places: [{ name: '新房', shan: '子', newHome: true }], elders: [{ name: '外婆', year: 1938 }] } as Jia;
const seed = (sets: Jia[]) => (localStorage.clear(), setWhereCn(true), sets.length && localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets })));
async function today(d: string, sets: Jia[], free = false) {
  member = !free;
  seed(sets);
  const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member={!free} free={free} />);
  await waitFor(() => expect(r.container.querySelector('.leaf-chong-top')).not.toBeNull(), { timeout: 15000 });
  await waitFor(() => expect(r.container.querySelector('.leaf-hours button')).not.toBeNull(), { timeout: 15000 });
  await new Promise((res) => setTimeout(res, 500));
  return r;
}

describe('今日首屏：冲不冲一行与好时辰（F-01、F-05、F-06）', () => {
  for (const [d, sets, what] of [['2026-12-11', [HEAVY], '不冲（本命年、胎神两句在后）'], ['2026-12-13', [HEAVY], '冲丈夫'], ['2026-12-11', [PARENTS], '爸妈家']] as const) {
    it(`${what} ${d}：「改我家 ›」紧跟说冲不冲的那一句，后面只有另起行的小字（第十一轮首屏版面）；好时辰的「›」与前一个字不断开`, async () => {
      const r = await today(d, [...sets]);
      const p = r.container.querySelector('.leaf-chong-top')!;
      const edit = p.querySelector('.leaf-chong-edit')!;
      for (let x = edit.nextElementSibling; x; x = x.nextElementSibling) expect(x.tagName, p.textContent ?? '').toBe('SMALL');
      const go = r.container.querySelector('.leaf-hours button')!.lastElementChild!; // 「›」固定在这一行最右，不会自己掉一行
      expect([go.className, go.textContent!.replace('看明天', ''), /\s$/.test(go.previousSibling?.textContent ?? '')]).toEqual(['go', ' ›', false]); // 好钟点过了的，右边写「看明天 ›」（第三十三批）
      expect(readFileSync('src/ui/feel.css', 'utf8')).toMatch(/\.leaf-hours > button \.go \{ position: absolute; right:/);
    });
  }
  it('宜栏「按我家不太合适」前面有读屏、复制用的停顿；宜栏不挂等级按钮（2026-12-16 起只列吉的）', async () => {
    for (const d of ['2026-12-14', '2026-12-11']) {
      const r = await today(d, [HEAVY]);
      for (const m of r.container.querySelectorAll('.leaf-yiji li em.leaf-yi-mark')) expect(m.previousElementSibling?.className === 'sr' && m.previousElementSibling.textContent).toBe('：');
      expect(r.container.querySelectorAll('.leaf-yiji li > button.leaf-yi-tier')).toHaveLength(0);
      r.unmount();
    }
  });
  it('F-13 宜忌旧名「（入宅、移徙）」按「、」分成不断开的两段，括号跟着字', async () => {
    const r = await today('2026-12-16', [HEAVY]);
    const s = [...r.container.querySelectorAll('.leaf-yiji li small')].find((x) => x.textContent === '（入宅、移徙）')!;
    expect([...s.querySelectorAll('span.alm-nw')].map((x) => x.textContent)).toEqual(['（入宅、', '移徙）']);
  });
});

describe('今日「填生日，看冲不冲你」（F-07、F-08）', () => {
  it('就地问生日，保存以后「今天冲不冲你」那一句当场变（D-0042：L01-4，不再跳到下面的我家）', async () => {
    const r = await today('2026-12-11', [], true);
    fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent === '填生日，看今天对你怎样 ›' /* 第十一轮 r04-1、D-0040 */)!);
    await waitFor(() => expect(r.container.querySelector('.fm-ask input[type=date]')).not.toBeNull());
    expect(r.container.querySelector('.today-jia')).toBeNull();
    fireEvent.change(r.container.querySelector('.fm-ask input[type=date]')!, { target: { value: '2001-03-15' } });
    fireEvent.submit(r.container.querySelector('.fm-ask')!);
    await waitFor(() => expect(r.container.querySelector('.leaf-chong-top')!.textContent).toMatch(/今天不冲你（属蛇）/));
  });
  it('只填了大门朝向就存：不说「按出生年重算」；填了生日的照旧说', async () => {
    const r = await today('2026-12-11', [], true);
    act(() => void putStore({ cur: 0, sets: [{ shan: '子' } as Jia] }));
    await waitFor(() => expect(r.container.textContent).toContain('大门朝向记下了'));
    expect(r.container.textContent).not.toContain('出生年重算');
    act(() => void putStore({ cur: 0, sets: [{ shan: '子', birth: '1996-06-15' } as Jia] }));
    await waitFor(() => expect(r.container.textContent).toContain('出生年重算'));
  });
  it('带着 jia=1 进来直接停在「我家」卡上：「保存」条贴着底栏，不用再往下滚去凑它；内容一变会再停一次，慢慢滚会来回晃', () => {
    const t = src('src/ui/TodayView.tsx');
    expect(t).toContain("land(() => openJia(/yun=1/.test(location.hash) ? 'pregnant' : undefined, 'instant'))");
    expect(t).not.toMatch(/scrollTo\?\.\(\{ top: Math\.max/);
    expect(src('src/ui/review-jia.css')).toMatch(/\.alm-jia\[open\] \.alm-jia-bar \{ position: sticky;/);
    expect(t).toMatch(/<JiaCard lite onSaved=\{savedJia\} \/>/);
    expect(t).toMatch(/if \(!el\) window\.dispatchEvent\(new CustomEvent\('huangli:said', \{ detail: '存好了' \}\)\);[^\n]*\n\s*window\.scrollTo\(/); // 只填朝向存的也回到最上面、说一声
  });
});

describe('选日子（F-09、F-10）', () => {
  it('安葬整月没日子：「丧事不能久等……」另起一段，句号在句尾、不落在下一行开头', async () => {
    member = true;
    seed([]);
    localStorage.setItem('huangli.fen', JSON.stringify('子'));
    const originalFetch = globalThis.fetch;
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    let bad = 2; // 头一次 503 会自动再取（round68-blip），连坏两次才算失败
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (bad && init?.body && JSON.parse(String(init.body)).kind === 'year') {
        bad--;
        await gate;
        return new Response(null, { status: 503 });
      }
      return originalFetch(url, init);
    });
    const route: PickRoute = { event: 'anzang' as EventId, month: '2026-12', date: null, bride: '', groom: '' };
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.textContent).toContain('正在查后续日期'), { timeout: 20000 });
    expect(r.container.textContent).not.toMatch(/往后 12 个月也没有|丧事不能久等|最早要到/);
    release();
    const retry = await r.findByText('后续日期查询失败。', { exact: false }, { timeout: 5000 });
    expect(r.container.textContent).not.toMatch(/往后 12 个月也没有|丧事不能久等|最早要到/);
    fireEvent.click(retry.querySelector('button')!);
    await waitFor(() => expect(r.container.textContent ?? '').toMatch(/丧事不能久等/), { timeout: 20000 });
    expect(r.container.textContent).toMatch(/最早要到20(27|28|29)年/) /* 第十轮 v10-N3：12 个月里没有的接着往后找，写出最早那天、能点 */;
    const s = r.container.querySelector('.alm-teaser-sang')!;
    expect(s.textContent).toContain('到那时前后');
    expect(s.textContent).toMatch(/^丧事不能久等：.*和家里人商量。$/); // 第十轮 v10-N5：家属页不叫人找师傅
    expect(r.container.textContent).not.toMatch(/。丧事不能久等/);
  });
  it('分享落地页：等级框和后面头一小句不拆开；免费预告里等级字是行内，「。」不落行首', () => {
    // 2026-12-17 改版：等级章挪到大号日子右边；结论两小句各自不拆开
    expect(pickSource).toContain(`, '，').map((x, k) => <span key={k} className="alm-nw">{x}</span>)`); // 2026-12-24：断句改用 cutAfter，老 iPhone 也认
    expect(src('src/redesign.css')).toMatch(/\.app \.alm-teaser \.seal \{ display: inline; \}/);
  });
});

describe('假日短名（F-12，与 U-8 同类）', () => {
  it('台湾：行宪、开国、和平、光复，春节不剩一个「春」', () => {
    const tw = (d: string) => holidayShort(holidayOf(d, 'tw')!);
    expect(tw('2026-12-25')).toBe('行宪');
    expect(tw('2027-01-01')).toBe('开国');
    expect(tw('2027-02-28')).toBe('和平');
    expect(tw('2027-02-27')).toBe('连假'); // 第八轮 D13：连假里的周六不挂纪念日名
    expect(tw('2027-02-07')).toBe('假期'); // 初一才叫春节，后面几天写「春节假期」（10-N）
  });
  it('各地：不截成读不通的半截（农历新、耶稣受、香港特、马丁·），最多三个字', () => {
    const bad = /^(农历新|耶稣受|香港特|台湾光|行宪纪|开国纪|和平纪|马丁·|阵亡将|退伍军|马来西|斋月开|回历元|一月一|佛诞翌|春)$/;
    for (const r of ['cn', 'hk', 'tw', 'sg', 'my', 'us'] as HolidayRegion[]) for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
      const d = new Date(t).toISOString().slice(0, 10);
      const h = holidayOf(d, r);
      if (!h || h.work) continue;
      const s = holidayShort(h);
      expect([...s].length, `${r} ${d} ${h.name}`).toBeLessThanOrEqual(3);
      expect(s, `${r} ${d} ${h.name}`).not.toMatch(bad);
    }
    expect(holidayShort(holidayOf('2027-02-24', 'my')!)).toBe('可兰经');
  });
});

describe('分享图（F-22、F-23）', () => {
  const m = (s: string) => s.length * 10;
  it('做七图：括号里的「（农历冬月初六）」不从中间断开', () => {
    const rows = wrapRows(m, '·头七：2026年12月14日 星期一（农历冬月初六）', 220, 10);
    expect(rows).toEqual(['·头七：2026年12月14日 星期一', '（农历冬月初六）']);
    const r3 = wrapRows(m, '·三周年：2029年12月4日 星期二（农历十月廿九），按农历过世那天算', 220, 10);
    expect(r3.some((x) => x.startsWith('（农历十月廿九）'))).toBe(true);
  });
  it('选日子分享图：等级小字太长时折两行，不缩字、不顶到边框（第 33 批第 11 组：原来字号收小，手机上看不清）', () => {
    expect(src('src/domain/shareImage.ts')).toContain('halves(ctx, seal.sub, W - 240)');
  });
});

describe('其余显示（CSS 与文字，守住不被改回）', () => {
  const css = src('src/redesign.css') + src('src/ui/pro.css') + src('src/ui/feel.css');
  it.each([
    ['F-01 好时辰两行一样长', /\.app \.leaf-hours > button \{[^}]*text-wrap: balance;/], // 第三十三批：散在三个样式文件里的几条并成 feel.css 一条
    ['F-02 好时辰折行按字高撑开', /\.app \.leaf-hours > button \{[^}]*min-height: 44px;[^}]*padding: 6px 18px 11px 4px;/],
    ['F-02、F-03 冲框与好时辰隔开（合并时按主会话 6px→4px）', /\.app \.today-page \.leaf-chong-top \+ \.leaf-hours \{ margin-top: 4px; \}/],
    ['F-04 顶栏圆点固定用 Noto Serif SC', /\.app \.app-brand \.nm-dot \{ font-family: 'Wengua UI Serif', 'Noto Serif SC', var\(--hd\); \}/],
    ['F-11 我家卡收起时上下留白一样', /\.app \.alm-jia:not\(\[open\]\) \{ padding-bottom: 4px; \}/],
    ['F-14 节气名不从中间拆开', /\.app \.leaf-week-fest \{ display: inline-block; max-width: 100%; \}/],
    ['F-15 前一天 23–01 居中', /\.app \.zl-clock li > span \{ text-align: center; \}/],
    ['F-16 先看这几句与第一行链接隔开', /\.app \.alm-notes\[open\] > summary \{ margin-bottom: 10px; \}/],
    ['F-17 箭头在格子左上角里面', /\.app \.alm-cell \.alm-mv \{ top: 8px; left: 9px;/],
    ['F-19 上香一句与两栏对齐', /\.app \.leaf-yiji > \.leaf-xiang \{ padding-inline: 16px; \}/],
    ['F-20 日课单页不横向溢出', /\.app \.print-wrap \{ grid-template-columns: minmax\(0, 1fr\); \}/],
    ['F-12 特大、超大三个字的假日名不出格', /html:is\(\[data-fs='2'\], \[data-fs='3'\]\) \.app \.alm-cell small\.is-fest\[data-three\] \{ font-size: min\(13px, 4cqi\); \}/],
  ])('%s', (_, re) => expect(css).toMatch(re));
  it('F-24 典籍折起的小节标题按标点分成不折行的小段', () => {
    // 照折起后画出来的标题看，不照代码的写法看：每一段到标点为止，段里不折行，「（」打头的另起一段
    const big = ['## 上朔、反支：四离四绝（月忌同看）', ...Array.from({ length: 160 }, (_, i) => `第${i}段`), '## 乙', '话', '## 丙', '话'].join('\n\n');
    const h = render(<Markdown src={big} path="dianji/x.md" links={{ resolve: () => null }} />).container.querySelector('details.dj-sec > summary h3')!;
    expect([...h.querySelectorAll('.alm-nw')].map((e) => e.textContent!.replace(/\u2060/g, ''))).toEqual(['上朔、', '反支：', '四离四绝', '（月忌同看）']);
  });
  it('F-16 典籍首页两句各带链接的分两行；F-18 「发微信」不拆开；F-19 「33 项」不拆开', () => {
    expect(src('src/ui/dianji/DianjiView.tsx')).toMatch(/<p className="pro-intro dj-intro-2">\{tidy\(\['《历学会通》收在《选择》卷五，'/); // 第三十批：自己一段（行首书名号才顶得到左边线），仍是分开的第二行
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/'看全部'[^\n]*<\/span> \{items\.length\}\{'\\u00a0'\}项/);
  });
  it('保留两栏，手机上收紧日子与干支的间距', () => {
    expect(src('src/app.css')).toMatch(/\.today-page \.leaf-body \{ --lb-g: 36px; display: grid; grid-template-columns: auto minmax\(0, 1fr\); column-gap: var\(--lb-g\); \}/);
    // 2026-12-24：大数字往左收 6 像素站到左边线上，间距跟着加 6，右边那两行的位置和 22px 时一样
    expect(css).toContain('.app .today-page .leaf-body { --lb-g: 28px; }');
    expect(css).toMatch(/\.app \.today-page \.leaf-body > \.leaf-day \{[^}]*margin-left: -3px; \}/);
    expect(css).not.toContain('30vw, 9.25rem');
  });
});
