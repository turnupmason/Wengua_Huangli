// N40-1：浏览器没有月份、日期选择器时（电脑 Safari 等），框里打到一半的字不报给页面；存坏的单子读出来修好。资料均为虚构。
import { useState } from 'react';
import { fireEvent, render } from '@testing-library/react';
import { DateBox, readTyped } from '../src/ui/DateBox';
import { exportText, importText, loadCommissions, newCommission, previewImport, type Commission } from '../src/domain/pro';
import { ProView } from '../src/ui/ProView';

afterEach(() => vi.restoreAllMocks());

/** 一个字一个字打（from：框里原来的字）。 */
function typeIn(box: HTMLElement, text: string, from = '') {
  for (let i = 1; i <= text.length; i++) fireEvent.change(box, { target: { value: from + text.slice(0, i) } });
}
function mount(type: 'date' | 'month' | 'time', start: string, bare = true) {
  if (bare) vi.spyOn(HTMLInputElement.prototype, 'type', 'get').mockReturnValue('text');
  const got: string[] = [];
  const Page = () => { const [v, set] = useState(start); return <label>格<DateBox type={type} value={v} onChange={(e) => { got.push(e.target.value); set(e.target.value); }} /></label>; };
  const view = render(<Page />);
  return { got, view, box: view.getByLabelText(/^格/) as HTMLInputElement };
}

describe('手打的日期', () => {
  it.each([
    ['month', '2027-03', '2027-03'], ['month', '2027/3', '2027-03'], ['month', '2027年3月', '2027-03'], ['month', '2027年3月5日', '2027-03'], ['month', '２０２７年１２月', '2027-12'], ['month', '202703', '2027-03'],
    ['date', '2027年3月5日', '2027-03-05'], ['date', '2027/3/5', '2027-03-05'], ['date', '20270305', '2027-03-05'], ['date', '2028-2-29', '2028-02-29'],
    ['time', '9:30', '09:30'], ['time', '9点5分', '09:05'], ['time', '９：３０', '09:30'], ['time', '9点', '09:00'],
  ] as const)('%s 认得「%s」', (type, raw, v) => expect(readTyped(type, raw)?.v).toBe(v));
  it.each([['month', '2'], ['month', '2027-'], ['month', '2027-13'], ['month', '0002-03'], ['date', '2027-03'], ['date', '2027-2-30'], ['date', '下周'], ['time', '9:'], ['time', '25:00'], ['time', '9:3']] as const)('%s 不认「%s」', (type, raw) => expect(readTyped(type, raw)).toBeNull());
});

describe('没有选择器的浏览器', () => {
  it('月份一个字一个字打：只报打完整的那一次', () => {
    const { got, box } = mount('month', '2026-12');
    typeIn(box, '2027年3月');
    expect(got).toEqual(['2027-03']);
    expect(box.value).toBe('2027年3月'); // 打字时不替他改写
    fireEvent.blur(box);
    expect(box.value).toBe('2027-03');
  });
  it('「2027-1」后面还可能有字：先不报，打「2027-12」不经过 1 月；停在「2027-1」离开时报 1 月', () => {
    const { got, box } = mount('month', '2026-11');
    typeIn(box, '2027-12');
    expect(got).toEqual(['2027-12']);
    typeIn(box, '2027-1');
    fireEvent.blur(box);
    expect(got).toEqual(['2027-12', '2027-01']);
  });
  it('退三格、乱打：不报，离开时回到原来的，说一句怎么写；再打就收起来', () => {
    const { got, view, box } = mount('month', '2026-12');
    for (const v of ['2026-1', '2026-', '2026']) fireEvent.change(box, { target: { value: v } });
    fireEvent.blur(box);
    expect(got).toEqual([]);
    expect(box.value).toBe('2026-12');
    expect(view.getByRole('alert').textContent).toBe('刚才写的没认出来，已改回2026年12月');
    expect(box.getAttribute('aria-invalid')).not.toBe('true');
    fireEvent.change(box, { target: { value: '2' } });
    expect(view.queryByRole('alert')).toBeNull();
  });
  it('原来空着的：没有可改回的，框标红、说怎么写', () => {
    const { view, box } = mount('month', '');
    fireEvent.change(box, { target: { value: '2026-' } });
    fireEvent.blur(box);
    expect(view.getByRole('alert').textContent).toMatch(/没认出来，照\s*2027年3月\s*这样写/);
    expect(box.getAttribute('aria-invalid')).toBe('true');
  });
  it('日期、时刻同样；按回车也算打完；清空照报', () => {
    const d = mount('date', '');
    typeIn(d.box, '2027-1-1');
    expect(d.got).toEqual([]);
    fireEvent.keyDown(d.box, { key: 'Enter' });
    expect(d.got).toEqual(['2027-01-01']);
    fireEvent.change(d.box, { target: { value: '' } });
    expect(d.got).toEqual(['2027-01-01', '']);
    d.view.unmount();
    const t = mount('time', '');
    typeIn(t.box, '9:30');
    expect(t.got).toEqual(['09:30']);
  });
});

it('有选择器的照旧：选了就报；年份才打到「0002」的不报', () => {
  const { got, box } = mount('month', '2026-12', false);
  expect(box.type).toBe('month');
  for (const v of ['0002-12', '0020-12', '0202-12', '2027-12']) fireEvent.change(box, { target: { value: v } });
  expect(got).toEqual(['2027-12']);
});

describe('已经存坏的单子', () => {
  const broken = () => ({ ...newCommission('marriage', '2027-01'), client: '甲先生、乙女士（虚构）', from: '2', zhuBirth: '19', choices: { jiaqu: { date: '2', custom: true, hour: '巳时', note: '留着' }, nacai: { date: '2027-02-06', from: '2027-' } } }) as unknown as Commission;
  const month = () => new Date().toLocaleDateString('sv').slice(0, 7);
  it('读出来当本月、当没填，别的都在；页面打得开', () => {
    localStorage.setItem('huangli.pro.v1', JSON.stringify([broken()]));
    const c = loadCommissions()[0];
    expect(c.from).toBe(month());
    expect(c.zhuBirth).toBeUndefined();
    expect(c.choices).toEqual({ jiaqu: { hour: '巳时', note: '留着' }, nacai: { date: '2027-02-06' } });
    const view = render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
    expect(view.container.querySelector('.alm-pagehead h2')!.textContent!.replace(/[\u200b\u2060]/g, '')).toBe(c.client); // 第三十三批：标题按标点折行，里头有看不见的折行点
    localStorage.clear();
  });
  it('导入同样救回来，预览里说改了哪几样', () => {
    const plan = previewImport(exportText([broken()]), [])!;
    expect(plan.rows[0].status).toBe('新增');
    expect(plan.rows[0].fixed).toEqual(expect.arrayContaining(['从哪个月起（改成本月）', '生日', '嫁娶（迎亲）定的日子']));
    expect(importText(plan)!.added).toBe(1);
    expect(loadCommissions()[0].from).toBe(month());
    localStorage.clear();
  });
  it('真打不开时先给「导出这一份」', () => {
    const c = { ...broken(), from: '2027-01', couple: { bride: 5, groom: '' } } as unknown as Commission;
    localStorage.setItem('huangli.pro.v1', JSON.stringify([c]));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
    expect(view.getByRole('heading', { name: '这份委托打不开' })).toBeTruthy();
    expect(view.getAllByRole('button').map((b) => b.textContent)).toEqual(['导出这一份', '返回列表', '删除这份委托']);
    localStorage.clear();
  });
});
