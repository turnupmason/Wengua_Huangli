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
      fireEvent.change(screen.getByLabelText(/名（选填）/), { target: { value: '昕' } });
    }
    const observations: string[] = [];
    const card = document.querySelector<HTMLElement>('.pro-card')!; // 起名出结果后填的收成一行，从那一行对起
    result.scrollIntoView = card.scrollIntoView = vi.fn(() => observations.push(screen.queryByText('免费试 7 天，继续看结果') || id === 'riqi' /* 第十轮复测 p02-N3：论日当天随便换，说明不再变 */ || /今天随便改/.test(document.body.textContent!) /* D-0038 第 3 条：起名当天不锁，说明换成「今天随便改」 */ ? '已更新' : '未更新'));
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(observations.length).toBe(1), { timeout: 10000 });
    expect(observations).toEqual(['已更新']);
    expect(parseFloat(result.style.scrollMarginTop)).toBeGreaterThan(106);
    expect(document.activeElement).toBe(result);
    expect(result.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' });
    expect(result.textContent).toContain(id === 'qiming' ? '林昕' : '各部古书怎么说');
  }, 15000);
  it('触屏上填错的是下拉框：只翻过去标红，不聚焦（iPhone 上聚焦会直接弹出选择轮，盖住错话）', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<Tools id="zuoxiang" trial />);
    fireEvent.click(screen.getByRole('button', { name: '南' })); // 第十轮 p17-10：朝向改成按钮，头一个下拉框是「要办的事」
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    const field = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[aria-invalid=true]');
      expect(el).toBeTruthy();
      return el!;
    });
    expect(field.tagName).toBe('SELECT');
    expect(document.activeElement).not.toBe(field);
    expect(field.scrollIntoView).toHaveBeenCalled();
  });
  it.each([
    ['zuoxiang', '看结果', '先选房子大门朝向'],
    ['qiming', '看结果', '姓请填'],
    ['jiemeng', '解梦', '先写下梦里有什么'],
  ])('%s 提交空表单后错话写在那一栏下面、焦点移到那一栏，不滚到结果区，不消耗试用', async (id, label, message) => {
    // 2026-12-14 交互自查（第 4 条）：原来焦点移到下面的结果区、页面从输入框滚走（这里按鼠标设备；触屏见下一条）
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: !/coarse/.test(q) }));
    // f30-5：这里只看表单，资料让它一直在路上。原来给每个请求都回 { symbols: [] }，《梦林玄解》的目录拿到这个算取坏了，
    // 「解梦资料没取到……重试」什么时候落进结果区看机器快慢——落得早，下面「结果区是空的」就挂（机器忙时挂过两次）。
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    render(<Tools id={id} trial />);
    fireEvent.click(screen.getByRole('button', { name: label }));
    const result = document.querySelector<HTMLElement>('.dj-result')!;
    const field = await waitFor(() => {
      const el = document.querySelector<HTMLElement>('[aria-invalid=true]');
      expect(el).toBeTruthy();
      return el!;
    });
    expect(document.activeElement).toBe(field);
    const tip = document.getElementById(field.getAttribute('aria-describedby')!.split(' ').pop()!)!;
    expect(tip.getAttribute('role')).toBe('alert');
    expect(tip.textContent).toContain(message);
    expect(result.textContent).toBe('');
    expect(vi.mocked(result.scrollIntoView).mock.contexts).not.toContain(result);
    expect(vi.mocked(field.scrollIntoView).mock.contexts).toContain(field);
    expect(localStorage.getItem('huangli.toolTrial.last')).toBeNull();
  });
  it('普通动效下从错误日期改为有效日期，直接定位到做七结果起点', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { container } = render(<Tools id="zuoqi" trial />);
    const submit = screen.getByRole('button', { name: '排日期' });
    fireEvent.click(submit);
    // 错的日期：焦点在日期框上（2026-12-14 第 4 条），改对后再排，定位到结果
    await waitFor(() => expect(document.activeElement).toBe(container.querySelector('input[type=date]')));
    const card = container.querySelector<HTMLElement>('.pro-card')!; // 填的收成一行，从那一行对起
    card.scrollIntoView = vi.fn();
    fireEvent.change(container.querySelector('input[type=date]')!, { target: { value: '2024-02-29' } });
    fireEvent.click(submit);
    await waitFor(() => expect(card.scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' }));
    expect(card.textContent).toContain('2024年2月29日');
  });
  it('做七在日期表上面说明点日期可以看什么，链接保留祭祀日期与场次', () => {
    render(<Tools id="zuoqi" />);
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2024-12-30' } });
    fireEvent.click(screen.getByRole('button', { name: '排日期' }));
    const table = document.querySelector('.dj-zuoqi')!;
    expect(document.querySelector('.dj-result .dj-todo')!.textContent).toContain('点日期，看那天几点祭拜合适');
    expect(table.querySelector('a')!.getAttribute('href')).toBe('#/pick?e=jisi&m=2025-01&d=2025-01-05&zq=' + encodeURIComponent('头七'));
  });
});
