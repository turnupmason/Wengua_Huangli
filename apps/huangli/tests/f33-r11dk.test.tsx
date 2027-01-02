/** 第三十三轮第二十三批：iPhone 三种模式（免费、深色、超大字）实拍走查里典籍、推算、我的这几页改的，不小的各留一条。 */
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import Tools from '../src/ui/dianji/Tools';
import { Markdown } from '../src/ui/dianji/Markdown';
import { MlTop } from '../src/ui/dianji/tools/MenglinPart';
import { drafts } from '../src/ui/dianji/toolKit';
import type { MenglinEntry } from '../src/domain/menglin';
import { GuonianView } from '../src/ui/GuonianView';

const YEAR: { date: string; level: string; zonghe: { tier: string }; cautions: string[]; few?: string }[] = [];
vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));
vi.mock('../src/services/api', async (orig) => ({ ...(await orig<typeof import('../src/services/api')>()), fetchYear: async () => ({ days: YEAR }) }));

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const bare = (s: string | null | undefined) => (s ?? '').replace(/[\s\u200b\u2060\ufeff]/g, '');
const result = () => bare(document.querySelector('.dj-result')?.textContent);
const open = (id: string, props = {}) => render(<Tools id={id as Parameters<typeof Tools>[0]['id']} {...props} />);
const press = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
const until = (s: string | RegExp) => waitFor(() => expect(result()).toMatch(s), { timeout: 20000 });
const input = (t: 'date' | 'time', i = 0) => document.querySelectorAll<HTMLInputElement>(`input[type=${t}]`)[i];
const set = (el: Element, value: string) => fireEvent.change(el, { target: { value } });

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); drafts.clear(); YEAR.length = 0;
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-24T10:05:00+08:00'));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return json(a.body, a.status);
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); location.hash = ''; });

it('典籍「还有几节没展开」：开着的那一节不算在里头', async () => {
  // 每一节里还有收着的小节：头一节开着、里面没全开，原来也数进去
  const text = ['一', '二', '三'].map((n) => `## 第${n}节\n\n${[...'甲乙丙丁戊己'].map((k) => `### ${n}${k}\n\n${`正文${n}${k}\n\n`.repeat(30)}`).join('')}`).join('');
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) { return this.classList.contains('dj-md') ? new DOMRect(0, -900, 300, 1200) : new DOMRect(0, this.dataset.line ? 200 : 0, 300, 20); };
  const { container: c } = render(<Markdown src={text} path="dianji/x.md" links={{ resolve: () => null }} toc />);
  const rest = () => bare(c.querySelector('.dj-reading .dj-rest')?.textContent);
  await waitFor(() => expect(rest()).toBe('还有2节没展开'));
  fireEvent.click(c.querySelector('.dj-rest')!);
  await waitFor(() => expect(rest()).toBe('还有1节没展开'));
  Reflect.deleteProperty(HTMLElement.prototype, 'getBoundingClientRect');
});

it('合婚：只有天亮前能办的那天放在最后，头一句说清为什么', async () => {
  const day = (date: string, tier: string, few?: string) => ({ date, level: tier, zonghe: { tier }, cautions: [], few });
  YEAR.push(day('2027-01-23', '上吉', '＃9–11 点的好时辰都和新人相刑，实在要办，可退一步用寅时（5–7 点）'), day('2027-06-16', '次吉'), day('2027-08-11', '次吉'), day('2027-10-10', '上吉'));
  open('hehun', { entitlement: 'member' });
  await waitFor(() => screen.getByLabelText('男方出生日期'), { timeout: 15000 });
  set(screen.getByLabelText('男方出生日期'), '1990-07-01'); set(screen.getByLabelText('女方出生日期'), '1996-10-10');
  await press('准备结婚'); await press('看结果');
  await waitFor(() => expect(bare(document.querySelector('.dj-plan')?.textContent)).toContain('2027年6月16日'), { timeout: 15000 });
  const rows = [...document.querySelectorAll('.dj-plan .dj-tt li')].map((x) => bare(x.textContent));
  expect(rows.map((x) => /(\d+)年(\d+)月/.exec(x)![0])).toEqual(['2027年6月', '2027年8月', '2027年10月', '2027年1月']);
  expect(rows.at(-1)).toMatch(/）白天的好时辰都和新人相刑，只有天亮前5–7点能办，所以放在最后；/);
  expect(rows[0]).not.toContain('天亮前');
}, 40000);

it('房子朝向配日子：整年的一条和当天的分开说，三处同一个说法', async () => {
  open('zuoxiang');
  await waitFor(() => screen.getByRole('button', { name: '东北' }), { timeout: 15000 });
  await press('东北'); set(screen.getByLabelText('要办的事'), 'anmen'); set([...document.querySelectorAll('input[type=date]')].at(-1)!, '2027-03-15'); // 1.43.0 换例：3月6日本身不再差一等，说不到「有一点不合」
  await press('看结果');
  await until(/2027年3月可选的日子/);
  expect(result()).toContain('2027年整年和房子朝向有一点不合（这天本身相合）');
  expect(result()).toContain('2027年整年有一点不合，这天本身相合');
  expect(result()).toContain('上面说的2027年那一条，下面几天都一样');
}, 40000);

it('解梦：上面「老书怎么说」写过的话，《梦林玄解》卡里不原样再说；没写过的照写', () => {
  const e = { id: 1, t: '蛇', jx: '吉', bh: '梦见蛇是好兆头。', y: [], li: [], k: [] } as unknown as MenglinEntry;
  const p = (said?: string) => { cleanup(); render(<MlTop hits={[e]} q="梦见蛇" said={said} />); return bare(document.querySelector('.dj-cards li')!.textContent); };
  const alone = p(), soft = bare(document.querySelector('.dj-cards li > p')!.textContent);
  expect(soft.length).toBeGreaterThan(4); expect(alone).toContain(soft);
  p(`老书都说好。${document.querySelector('.dj-cards li > p')!.textContent!.replace(/[\u200b\u2060\ufeff]/g, '')}`);
  expect(document.querySelector('.dj-cards li > p')).toBeNull();
  expect(document.querySelector('.dj-cards li details')).not.toBeNull();
});

it('关煞「说的是」只列具体的，叫人平常多照看的只说几个', async () => {
  open('guansha');
  await waitFor(() => input('date'), { timeout: 15000 });
  set(input('date'), '2026-02-04'); set(input('time'), '03:00');
  await press('查关煞');
  await until(/说的是/);
  expect(result()).toContain('说的是烫着另外3个只是叫人平常多照看');
});

it('App 首版不收《梦林玄解》：九宫格的出处不列，正文也不提；网页版照列', async () => {
  const get = async () => { vi.resetModules(); const [{ TOOLS }, w] = await Promise.all([import('../src/ui/dianji/toolList'), import('../src/domain/wojia')]); return JSON.stringify([TOOLS.find((t) => t.id === 'wojia'), [1, 4, 8, 12].map((m) => w.wojia({ shan: '子' }, { y: 2026, m }))]); };
  expect(await get()).toContain('梦林玄解');
  vi.stubEnv('VITE_CALENDAR_ONLY', '1');
  expect(await get()).not.toContain('梦林玄解');
});

it('过年安排：南方小年不重说送灶、谢灶', async () => {
  vi.setSystemTime(new Date('2027-01-20T10:05:00+08:00'));
  render(<GuonianView />);
  const t = bare(document.body.textContent);
  expect(t).toContain('南方多在这天（廿四），做法和前一天一样。');
  expect(t.match(/谢灶/g)).toHaveLength(1);
});

it('大图小图的字：起名字卡超大字、320 宽都一字一行，不看有没有字义', () => {
  const css = readFileSync(resolve(__dirname, '../src/ui/dianji/tools/Qiming.css'), 'utf8');
  expect(css).not.toContain(':has(.qm-yi)');
});
