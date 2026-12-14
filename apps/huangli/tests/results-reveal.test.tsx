import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));

describe('推算结果定位', () => {
  const original = Element.prototype.scrollIntoView;
  beforeEach(() => {
    window.dispatchEvent(new Event('huangli:auth-changed'));
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
    vi.unstubAllGlobals();
  });
  it.each(['qiming', 'riqi'])('%s 在结果与上方说明更新后定位，避开折行的顶栏', async (id) => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<><header className="app-head" /><Tools id={id} trial /></>);
    const header = document.querySelector('header')!;
    const result = document.querySelector<HTMLElement>('.dj-result')!;
    header.getBoundingClientRect = () => new DOMRect(0, 0, 390, 106);
    if (id === 'qiming') {
      fireEvent.change(screen.getByLabelText('姓'), { target: { value: '林' } });
      fireEvent.change(screen.getByLabelText(/名（可空）/), { target: { value: '昕' } });
    }
    const observations: string[] = [];
    result.scrollIntoView = vi.fn(() => observations.push(screen.queryByText('开通会员继续测算') ? '已更新' : '未更新'));
    fireEvent.click(screen.getByRole('button', { name: '测算' }));
    await waitFor(() => expect(observations.length).toBe(1), { timeout: 10000 });
    expect(observations).toEqual(['已更新']);
    expect(parseFloat(result.style.scrollMarginTop)).toBeGreaterThan(106);
    expect(document.activeElement).toBe(result);
    expect(result.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' });
    expect(result.textContent).toContain(id === 'qiming' ? '林昕' : '本古书');
  }, 15000);
  it.each([
    ['zuoxiang', '测算', '先选房子大门朝向'],
    ['qiming', '测算', '姓请填'],
    ['jiemeng', '解梦', '先写下梦里有什么'],
  ])('%s 提交空表单后将焦点移至错误提示，不消耗试用', async (id, label, message) => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ symbols: [] })));
    render(<Tools id={id} trial />);
    fireEvent.click(screen.getByRole('button', { name: label }));
    const result = document.querySelector<HTMLElement>('.dj-result')!;
    await waitFor(() => expect(document.activeElement).toBe(result));
    expect(result.querySelector('[role=alert]')?.textContent).toContain(message);
    expect(result.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' });
    expect(localStorage.getItem('huangli.toolTrial.last')).toBeNull();
  });
  it('普通动效下从错误日期改为有效日期，直接定位到做七结果起点', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { container } = render(<Tools id="zuoqi" trial />);
    const submit = screen.getByRole('button', { name: '排日期' });
    fireEvent.click(submit);
    const result = container.querySelector<HTMLElement>('.dj-result')!;
    await waitFor(() => expect(document.activeElement).toBe(result));
    result.scrollIntoView = vi.fn();
    fireEvent.change(container.querySelector('input[type=date]')!, { target: { value: '2024-02-29' } });
    fireEvent.click(submit);
    await waitFor(() => expect(result.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' }));
    expect(result.textContent).toContain('2024年2月29日');
  });
  it('做七在日期表前说明点日期可以看什么，链接保留祭祀日期与场次', () => {
    render(<Tools id="zuoqi" />);
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2024-12-30' } });
    fireEvent.click(screen.getByRole('button', { name: '排日期' }));
    const table = document.querySelector('.dj-zuoqi')!;
    expect(table.previousElementSibling!.textContent).toContain('祭祀拜神');
    expect(table.querySelector('a')!.getAttribute('href')).toBe('#/pick?e=jisi&m=2025-01&d=2025-01-05&zq=' + encodeURIComponent('头七'));
  });
});
