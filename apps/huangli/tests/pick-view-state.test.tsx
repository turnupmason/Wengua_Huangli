// 2026-12-14 交互自查：选日子页折叠不在手指下面自己收起；手选／当前分得清；看法记在这条历史记录上
import { fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { PickView, monthsFrom, type PickRoute } from '../src/ui/PickView';

function setup(event: PickRoute['event'], date: string | null, month = '2026-12') {
  localStorage.setItem('huangli.holiday', '');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-12T14:00:00Z'));
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test');
    const res = await handleAlmanacRequest({
      method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null,
      json: async () => JSON.parse(String(init?.body ?? 'null')),
    }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(res.body), { status: res.status });
  });
  const view = render(<PickView initial={{ event, month, date, bride: '', groom: '' }} entitlement="member" onRetryEntitlement={() => {}} onRoute={() => {}} />);
  return { ...view, node: <T extends HTMLElement = HTMLElement>(s: string) => view.container.querySelector<T>(s) };
}

beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '#/pick'); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });

it('婚嫁：勾上又取消「男方父母已不在」，两层折叠都还开着', () => {
  const { node } = setup('jiaqu', null);
  const more = node<HTMLDetailsElement>('.alm-hun-more')!;
  const elders = node<HTMLDetailsElement>('.alm-elders')!;
  more.open = true;
  elders.open = true;
  const box = elders.querySelector<HTMLInputElement>('input[type=checkbox]')!;
  fireEvent.click(box);
  expect(box.checked).toBe(true);
  fireEvent.click(box);
  expect(box.checked).toBe(false);
  expect(more.open).toBe(true);
  expect(elders.open).toBe(true);
});

it('安葬：选了坐山又改回「不知道」，折叠还开着', () => {
  const { node } = setup('anzang', null);
  const fen = node<HTMLDetailsElement>('.alm-zang-fen')!;
  fen.open = true;
  const sel = fen.querySelector<HTMLSelectElement>('select')!;
  fireEvent.change(sel, { target: { value: '卯' } });
  fireEvent.change(sel, { target: { value: '' } });
  expect(fen.open).toBe(true);
});

it('按日期列表查看记在历史记录上，从链接进来不带着（页头「当前／已选」那行第三十三批收掉：结论卡和撕页各说过一遍）', async () => {
  history.replaceState({ pv: { e: 'banjia', d: '2026-12-17' } }, '', '#/pick?e=banjia&m=2026-12&d=2026-12-17');
  const a = setup('banjia', '2026-12-17');
  await waitFor(() => expect(a.node('.pick-layout')).not.toBeNull(), { timeout: 8000 });
  fireEvent.click(a.node('.pick-layout')!);
  expect(history.state.pv.list).toBe(true);
  a.unmount();
  localStorage.removeItem('huangli.callist'); // 这台设备上换过列表的，下回还是列表（y20m-6，round-blind7-B 守着）；链接本身、历史记录不带
  history.replaceState(null, '', '#/pick?e=banjia&m=2026-12&d=2026-12-17');
  const b = setup('banjia', '2026-12-17');
  await waitFor(() => expect(b.node('.pick-layout')).not.toBeNull(), { timeout: 8000 });
  expect(b.node('.alm-grid.as-list')).toBeNull();
}, 20000);

it('全年列表照实说能查几个月', () => {
  expect(monthsFrom('2026-12')).toBe(12);
  expect(monthsFrom('2099-03')).toBe(10);
  expect(monthsFrom('2099-12')).toBe(1);
});
