/**
 * fix16 F 组（第七轮修复后回归「显示坏了」，创始人授权本会话只修坏掉的、不改样子）。
 * 真浏览器里的量数（WebKit iPhone 17／17 Pro／17 Pro Max、Chromium 360／390／1280 × 四档字号）在 scratchpad/fix16/F-evidence；
 * 这里守住改法不被改回：文字结构（改我家放段末、「›」不单独折行、读屏停顿、句号不落行首）、假日短名、分享图折行与 CSS。
 */
import { fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { handleAlmanacRequest } from '../server/almanac';
import type { EventId } from '../src/domain/almanacShared';
import { holidayOf, holidayShort, type HolidayRegion } from '../src/domain/holidays';
import type { Jia } from '../src/services/jia';
import { setWhereCn } from '../src/services/api';
import { wrapRows } from '../src/ui/dianji/toolShare';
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
    it(`${what} ${d}：「改我家 ›」在整段最后，不夹在两句中间；好时辰的「›」与前一个字不断开`, async () => {
      const r = await today(d, [...sets]);
      const p = r.container.querySelector('.leaf-chong-top')!;
      expect(p.lastElementChild?.className, p.textContent ?? '').toBe('leaf-chong-edit');
      expect(p.textContent).toMatch(/改我家 ›$/);
      expect(r.container.querySelector('.leaf-hours button')!.textContent).toMatch(/[^\s] ›$/);
    });
  }
  it('宜栏「按我家不太合适」「按这件事合看：凶」前面有读屏、复制用的停顿，不连成一句', async () => {
    // 合并 A01：12/11 不到次吉的有 4 项以上，宜栏改成一句合说（A 组 tagMany），逐项标记不出；换 12/14（逐项标记、等级按钮都有）
    // 2026-12-16：按我家是凶的已不列进宜，逐项标记少了；找一天还有标记、等级按钮的
    let seen = 0;
    for (const d of ['2026-12-14', '2026-12-10', '2026-12-12', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-21', '2026-12-23']) {
      const r = await today(d, [HEAVY]);
      const marks = [...r.container.querySelectorAll('.leaf-yiji li em.leaf-yi-mark')];
      const btns = [...r.container.querySelectorAll('.leaf-yiji li > button.leaf-yi-tier')];
      for (const m of marks) expect(m.previousElementSibling?.className === 'sr' && m.previousElementSibling.textContent).toBe('：');
      for (const b of btns) expect(b.previousElementSibling?.className === 'sr' && b.previousElementSibling.textContent).toBe('；');
      seen += marks.length + btns.length;
      r.unmount();
      if (marks.length && btns.length) break;
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('F-13 宜忌旧名「（入宅、移徙）」按「、」分成不断开的两段，括号跟着字', async () => {
    const r = await today('2026-12-16', [HEAVY]);
    const s = [...r.container.querySelectorAll('.leaf-yiji li small')].find((x) => x.textContent === '（入宅、移徙）')!;
    expect([...s.querySelectorAll('span.alm-nw')].map((x) => x.textContent)).toEqual(['（入宅、', '移徙）']);
  });
});

describe('今日「填生日，看冲不冲你」（F-07、F-08）', () => {
  it('保存以后回到「今天冲不冲你」那一句', async () => {
    const seen: string[] = [];
    const orig = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) { seen.push(this.className); } as typeof orig;
    try {
      const r = await today('2026-12-11', [], true);
      fireEvent.click([...r.container.querySelectorAll('button')].find((b) => b.textContent === '填生日，看冲不冲你 ›')!);
      await waitFor(() => expect(r.container.querySelector('.today-jia input[name=birth]')).not.toBeNull());
      fireEvent.change(r.container.querySelector('.today-jia input[name=birth]')!, { target: { value: '2001-03-15' } });
      seen.length = 0;
      fireEvent.click(r.container.querySelector('.today-jia .alm-jia-ok')!);
      await waitFor(() => expect(seen).toContain('leaf-chong-top'), { timeout: 3000 });
      await waitFor(() => expect(r.container.querySelector('.leaf-chong-top')!.textContent).toMatch(/今天不冲你（属蛇）/));
    } finally {
      Element.prototype.scrollIntoView = orig;
    }
  });
  it('打开小表单时把「保存」一起滚到底栏以上（只在整张表单放得下一屏时）', () => {
    const t = src('src/ui/TodayView.tsx');
    expect(t).toMatch(/s\.bottom - b\.top \+ 40 < lim - 84/);
    expect(t).toMatch(/<JiaCard lite onSaved=\{savedJia\} \/>/);
  });
});

describe('选日子（F-09、F-10）', () => {
  it('安葬整月没日子：「丧事不能久等……」另起一段，句号在句尾、不落在下一行开头', async () => {
    member = true;
    seed([]);
    localStorage.setItem('huangli.fen', JSON.stringify('子'));
    const route: PickRoute = { event: 'anzang' as EventId, month: '2026-12', date: null, bride: '', groom: '' };
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.textContent ?? '').toMatch(/丧事不能久等/), { timeout: 20000 });
    const s = r.container.querySelector('.alm-teaser-sang')!;
    expect(s.textContent).toMatch(/^丧事不能久等：.*请和师傅商量。$/);
    expect(r.container.textContent).not.toMatch(/。丧事不能久等/);
  });
  it('分享落地页：等级框和后面头一小句不拆开；免费预告里等级字是行内，「。」不落行首', () => {
    expect(src('src/ui/PickView.tsx')).toMatch(/<span className="alm-nw"><em className=\{`seal \$\{snap\.tier === '上吉' \? 'is-top' : ''\}`\} data-lv=\{snap\.tier\}>\{snap\.tier\}<\/em>\{' '\}\{h\}<\/span>/);
    expect(src('src/redesign.css')).toMatch(/\.app \.alm-teaser \.seal \{ display: inline; \}/);
  });
});

describe('假日短名（F-12，与 U-8 同类）', () => {
  it('台湾：行宪、开国、和平、光复，春节不剩一个「春」', () => {
    const tw = (d: string) => holidayShort(holidayOf(d, 'tw')!);
    expect(tw('2026-12-25')).toBe('行宪');
    expect(tw('2027-01-01')).toBe('开国');
    expect(tw('2027-02-27')).toBe('和平');
    expect(tw('2027-02-07')).toBe('春节');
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
  it('选日子分享图：等级小字太长时字号收小，不顶到边框', () => {
    expect(src('src/domain/shareImage.ts')).toMatch(/Math\.min\(36, Math\.floor\(\(36 \* \(W - 240\)\) \/ ctx\.measureText\(seal\.sub\)\.width\)\)/);
  });
});

describe('其余显示（CSS 与文字，守住不被改回）', () => {
  const css = src('src/redesign.css');
  it.each([
    ['F-01 好时辰两行一样长', /\.app \.leaf-hours > button \{ text-wrap: balance; \}/],
    ['F-02 好时辰折行按字高撑开', /\.app \.today-page \.leaf-hours > button \{ padding-block: 6px; \}/],
    ['F-02、F-03 冲框与好时辰隔开（合并时按主会话 6px→4px）', /\.app \.today-page \.leaf-chong-top \+ \.leaf-hours \{ margin-top: 4px; \}/],
    ['F-03 改我家点按区往上让（间距 4px 时再让 2px）', /\.app \.leaf-chong-top button\.leaf-chong-edit \{ padding-top: 10px; margin: -12px 0 -2px 6px; \}/],
    ['F-04 顶栏圆点固定用 Noto Serif SC', /\.app \.app-brand \.nm-dot \{ font-family: 'Noto Serif SC', var\(--hd\); \}/],
    ['F-11 我家卡收起时上下留白一样', /\.app \.alm-jia:not\(\[open\]\) \{ padding-bottom: 4px; \}/],
    ['F-14 节气名不从中间拆开', /\.app \.leaf-week-fest \{ word-break: keep-all; overflow-wrap: anywhere; \}/],
    ['F-15 前一天 23–01 居中', /\.app \.zl-clock li > span \{ text-align: center; \}/],
    ['F-16 最近的好日子按 44px 行距', /\.app \.today-next:has\(button \+ button\) \{ line-height: 3; \}/],
    ['F-16 先看这几句与第一行链接隔开', /\.app \.alm-notes\[open\] > summary \{ margin-bottom: 10px; \}/],
    ['F-17 箭头在格子左上角里面', /\.app \.alm-cell \.alm-mv \{ top: 4px; left: 7px; right: auto;/],
    ['F-19 上香一句与两栏对齐', /\.app \.leaf-yiji > \.leaf-xiang \{ padding-inline: 18px; \}/],
    ['F-20 日课单页不横向溢出', /\.app \.print-wrap \{ grid-template-columns: minmax\(0, 1fr\); \}/],
    ['F-12 特大、超大三个字的假日名不出格', /html:is\(\[data-fs='2'\], \[data-fs='3'\]\) \.app \.alm-cell small\.is-fest \{ font-size: 13px; \}/],
  ])('%s', (_, re) => expect(css).toMatch(re));
  it('F-24 典籍折起的小节标题按标点分成不折行的小段', () => {
    expect(src('src/ui/dianji/Markdown.tsx')).toMatch(/b\.text\.split\(\/\(\?<=\[：、，；。）」\]\)\|\(\?<=——\)\/\)\.map\(\(s, k\) => \(s\.length <= 12 \? <span key=\{k\} className="alm-nw">/);
  });
  it('F-16 典籍首页两句各带链接的分两行；F-18 「发微信」不拆开；F-19 「33 项」不拆开', () => {
    expect(src('src/ui/dianji/DianjiView.tsx')).toMatch(/<span className="dj-intro-2">选日子理由里说的《历学会通》/);
    expect(src('src/ui/ProView.tsx')).toMatch(/<span className="alm-nw">发微信<\/span>、WhatsApp）/);
    expect(src('src/ui/common.tsx')).toMatch(/<span className="alm-nw">\{first === 0 \? '看书上列的' : '展开全部'\}<\/span> \{items\.length\}\{'\\u00a0'\}项/);
  });
  it('保留两栏，手机上收紧日子与干支的间距', () => {
    expect(src('src/app.css')).toMatch(/\.today-page \.leaf-body \{ --lb-g: 36px; display: grid; grid-template-columns: auto minmax\(0, 1fr\); column-gap: var\(--lb-g\); \}/);
    expect(css).toContain('.app .today-page .leaf-body { --lb-g: 22px; }');
    expect(css).not.toContain('30vw, 9.25rem');
  });
});
