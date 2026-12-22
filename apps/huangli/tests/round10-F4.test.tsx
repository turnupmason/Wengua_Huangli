/** 第十轮试用 F4 组（推算各工具）：新加的几段逻辑各一条。资料全是虚构的。 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import { canMarryFrom, lichunYear } from '../src/domain/hehun';
import { jieCaishen } from '../src/domain/shendan';
import { fangSay } from '../src/ui/dianji/answer';
import { lastShan } from '../src/ui/dianji/toolKit';
import { zaoDay } from '../src/ui/dianji/tools/AnzaoTool';
import { nextOk } from '../src/ui/dianji/tools/XiufangTool';
import { okDays } from '../src/ui/dianji/tools/WenchangTool';
import { addAsk, readAsks } from '../src/ui/dianji/tools/XiaoliurenTool';

const leaf: Record<string, unknown> = {
  '2027-03-01': { ji: ['诸事不宜'], tiers: { kaoshi: '上吉', ruxue: '上吉' } },
  '2027-03-02': { ji: [], tiers: { kaoshi: '凶', ruxue: '大凶' } },
  '2027-03-03': { ji: [], tiers: { kaoshi: '凶', ruxue: '次吉' } },
  '2027-03-04': { ji: [], tiers: { kaoshi: '上吉', ruxue: '平' } },
};
vi.mock('../src/services/api', async (orig) => ({
  ...(await orig<typeof import('../src/services/api')>()),
  fetchLeaf: async (d: string) => { if (!leaf[d]) throw new Error('断网'); return { date: d, ...(leaf[d] as object) }; },
  fetchZiliao: async () => ({ hours: [{ zhi: '巳', verdict: '凶' }, { zhi: '午', verdict: '吉' }] }),
}));
vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

it('p05-2 合婚：两人都到能登记的年龄才列婚期；立春前算上一年', () => {
  expect(canMarryFrom('2006-10-05', '2007-03-01')).toBe('2028-10-05');
  expect(canMarryFrom('1998-09-09', '2008-02-03')).toBe('2028-02-03');
  expect(lichunYear('2027-02-03')).toBe(2026);
  expect(lichunYear('2027-02-05')).toBe(2027);
});
it('p20-6 财神：正月初五，过了就给下一年', () => {
  expect(jieCaishen('2026-12-21')).toBe('2027-02-10');
  expect(jieCaishen('2027-02-10')).toBe('2027-02-10');
  expect(jieCaishen('2027-02-11') > '2028-01-01').toBe(true);
});
it('p17-9 问哪一边只答一边：整块一样只说一句，不一样先说多数', () => {
  expect(fangSay('南', () => ({ tone: 'ji', tag: '好' }))).toMatchObject({ tone: 'ji', tag: '好', say: '南边整块都一样。' });
  expect(fangSay('南', (c) => ({ tone: c === '午' ? 'ji' : 'xiong', tag: c === '午' ? '好' : '避开' }))).toMatchObject({ tone: 'xiong', tag: '多半避开' });
});
it('p17-10 记住上次的朝向，存坏了当没选', () => {
  localStorage.setItem('huangli.lastShan', '子');
  expect(lastShan()).toBe('子');
  localStorage.setItem('huangli.lastShan', 'x');
  expect(lastShan()).toBe('');
});
it('p17-3 安灶按日课单里定的日子；过去的不算，存坏了不报错', () => {
  localStorage.setItem('huangli.pro.v1', JSON.stringify([{ choices: { anzao: { date: '2026-01-01' } } }, {}, { choices: { anzao: { date: '2027-04-08' } } }]));
  expect(zaoDay('2026-12-21')).toBe('2027-04-08');
  localStorage.setItem('huangli.pro.v1', '{"a":1}');
  expect(zaoDay('2026-12-21')).toBe('');
});
it('p17-4 修房：下一个能动的月份在所选月份之后；到 2098 年底停', () => {
  const f = { fang: '离', shan: '', where: '' as const };
  expect(nextOk(2026, 12, f)!.a > '2027-02-01').toBe(true);
  expect(nextOk(2098, 12, f)).toBeUndefined();
});
  if (r) expect(JSON.stringify(r)).toMatch(/202[678]/);
  expect(nextOk(2098, 12, { fang: '南', shan: '', where: '' as never })).toBeUndefined();
});
it('p27-1 p35-1 文昌日：诸事不宜、两样都凶的去掉；只有一样不凶的写明；凶时不叫人挑；断网给 null', async () => {
  const days = ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04'];
  expect(await okDays(days, '午')).toEqual({ days: [{ date: '2027-03-03', use: '入学拜师' }, { date: '2027-03-04', use: '' }], hour: true });
  expect((await okDays(days, '巳'))!.hour).toBe(false);
  expect(await okDays(['2027-05-01'], '午')).toBeNull();
});
it('p25-2 我的占问：同一问不重记，最多 50 条；存坏了当没有', () => {
  const a = (q: string) => ({ q, date: '2026-12-22', time: '10:00', gong: '小吉' });
  expect(addAsk([a('甲')], a('甲'))).toHaveLength(1);
  const l = Array.from({ length: 50 }, (_, i) => a(String(i)));
  expect(addAsk(l, a('新'))).toHaveLength(50);
  expect(addAsk(l, a('新'))[0].q).toBe('新');
  localStorage.setItem('huangli.asks', '{');
  expect(readAsks()).toEqual([]);
});
it('p09-9 本命没选性别：先提醒一次，不出结果、不算用掉；再点一次照算', async () => {
  render(<Tools id="benming" trial />);
  fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '1995-06-12' } });
  fireEvent.click(screen.getByRole('button', { name: '看本命' }));
  await screen.findByText(/还没选性别/);
  expect(document.querySelector('.dj-ans')).toBeNull();
  expect(screen.queryByText('开通会员继续测算')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '看本命' }));
  await waitFor(() => expect(document.querySelector('.dj-ans')).toBeTruthy(), { timeout: 10000 });
}, 15000);
it('p23-1 p23-5 p15-2 起名：没选男女先提醒；点进一个名字，返回还在名单', async () => {
  render(<Tools id="qiming" />);
  fireEvent.change(screen.getByLabelText('姓'), { target: { value: '林' } });
  fireEvent.click(screen.getByRole('button', { name: '测算' }));
  await screen.findByText(/先选男孩还是女孩/);
  fireEvent.change(screen.getByLabelText(/男孩还是女孩/), { target: { value: '女' } });
  fireEvent.click(screen.getByRole('button', { name: '测算' }));
  const see = await screen.findAllByRole('button', { name: '看这个名字' }, { timeout: 15000 });
  const ming = see[2].closest('li')!.dataset.ming!;
  fireEvent.click(see[2]);
  await screen.findByRole('button', { name: /回到 \d+ 个名字/ }, { timeout: 15000 });
  act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
  await waitFor(() => expect(document.querySelector(`[data-ming="${ming}"]`)).toBeTruthy(), { timeout: 15000 });
}, 40000);
