import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Markdown, readingPosition } from '../src/ui/dianji/Markdown';

const src = '### 天乙贵人\n\n昼夜以日出日落为界。\n\n| 日干 | 甲 | 乙 | 丙 | 丁 | 戊 | 己 | 庚 | 辛 | 壬 | 癸 |\n|---|---|---|---|---|---|---|---|---|---|---|\n| 阳贵 | 未 | 申 | 酉 | 亥 | 丑 | 子 | 丑 | 寅 | 卯 | 巳 |\n| 阴贵 | 丑 | 子 | 亥 | 酉 | 未 | 申 | 未 | 午 | 巳 | 卯 |';
const props = { path: 'dianji/B007.md', src, links: { resolve: () => null }, toc: true };
const table = () => document.querySelector<HTMLElement>('.dj-table')!;

describe('大字典籍宽表', () => {
  beforeEach(() => {
    localStorage.clear();
    HTMLElement.prototype.scrollIntoView = vi.fn();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      // 表格在屏幕下半部，进度默认落在上方的解说文字。
      const t = this.matches('[data-line="5"],.dj-table') ? 380 : this.hasAttribute('data-row') ? 425 : 125;
      return new DOMRect(0, t, 320, 240);
    });
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.matches('.dj-table') ? 900 : 320;
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    localStorage.clear();
  });

  it('在下半屏读到癸，续读回到该表末列', async () => {
    const view = render(<Markdown {...props} />);
    await waitFor(() => expect(readingPosition()?.line).toBe(3));
    table().scrollLeft = 580;
    fireEvent.scroll(table());
    await waitFor(() => expect(readingPosition()).toMatchObject({ line: 7, x: 1 }));
    view.unmount();
    render(<Markdown {...props} line={7} />);
    await waitFor(() => expect(table().scrollLeft).toBe(580));
  });

  it('翻表键避开固定首列，保留上一屏的对照内容，到达两端停用相应方向', () => {
    render(<Markdown {...props} />);
    const left = screen.getByRole<HTMLButtonElement>('button', { name: '向左翻表' });
    const right = screen.getByRole<HTMLButtonElement>('button', { name: '向右翻表' });
    const first = table().querySelector('th')!;
    first.style.position = 'sticky';
    Object.defineProperty(first, 'offsetWidth', { value: 72 });
    expect(left.disabled).toBe(true);
    fireEvent.click(right);
    expect(table().scrollLeft).toBeGreaterThan(0);
    expect(table().scrollLeft).toBeLessThan(320 - 72);
    table().scrollLeft = 580;
    fireEvent.scroll(table());
    expect(right.disabled).toBe(true);
    fireEvent.click(left);
    expect(table().scrollLeft).toBeLessThan(580);
  });

  it('离开该表继续滚动会重新记录正文位置', async () => {
    render(<Markdown {...props} />);
    fireEvent.click(screen.getByRole('button', { name: '逐行读' }));
    await waitFor(() => expect(readingPosition()?.readRow).toBe(0));
    fireEvent.scroll(window);
    await waitFor(() => expect(readingPosition()).toEqual({ path: props.path, line: 3, percent: 62 /* 一段里按眼前走到哪算（readPct），不再只按这段的头一行 */ }));
  });

  it('旧进度行号失效时仍可正常阅读，不展开不存在的行', () => {
    const saved = { path: props.path, line: 7, percent: 88 };
    localStorage.setItem('dj-reading-v1', JSON.stringify({ ...saved, readRow: 1, readCol: -1 }));
    expect(readingPosition()).toBeNull();
    localStorage.setItem('dj-reading-v1', JSON.stringify({ ...saved, readRow: -1 }));
    expect(readingPosition()).toBeNull();
    localStorage.setItem('dj-reading-v1', JSON.stringify({ ...saved, readRow: 99 }));
    render(<Markdown {...props} line={7} />);
    expect(screen.queryByLabelText('选择表格行')).toBeNull();
    expect(screen.getByText('阴贵').textContent).toBe('阴贵');
  });

  it.each(['阴贵', '贵'])('从命中行打开逐行读，先读链接指向的阴贵行（搜%s）', async (term) => {
    render(<Markdown {...props} line={8} terms={[term]} />);
    await waitFor(() => expect(table().querySelector('tr.dj-hit mark')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '逐行读' }));
    expect(screen.getByLabelText<HTMLSelectElement>('选择表格行').value).toBe('1');
    expect(document.querySelector('.dj-row-read dd')?.textContent).toBe('阴贵');
  });
  it('逐行读滚到阴贵末项，续读定位到选择器下方的癸而非甲', async () => {
    const view = render(<Markdown {...props} />);
    fireEvent.click(screen.getByRole('button', { name: '逐行读' }));
    const picker = screen.getByLabelText('选择表格行');
    fireEvent.change(picker, { target: { value: '1' } });
    await waitFor(() => expect(readingPosition()?.readRow).toBe(1));
    vi.spyOn(picker, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 110, 320, 50));
    const last = document.querySelector<HTMLElement>('.dj-row-read dt:last-of-type')!;
    vi.spyOn(last, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 170, 100, 45));
    vi.spyOn(table().parentElement!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -550, 320, 1200));
    fireEvent.scroll(window);
    await waitFor(() => expect(readingPosition()).toMatchObject({ line: 8, readRow: 1, readCol: 10 }));
    view.unmount();
    render(<Markdown {...props} line={8} />);
    const target = document.querySelector('.dj-row-read dt:last-of-type');
    expect(target?.textContent).toBe('癸');
    expect(target?.nextElementSibling?.textContent).toBe('卯');
    await waitFor(() => expect(vi.mocked(HTMLElement.prototype.scrollIntoView).mock.contexts).toContain(target));
  });

  it('逐行读可续读阴贵，主动收起后不再恢复；从检索进入不带上次读法', async () => {
    const view = render(<Markdown {...props} />);
    fireEvent.click(screen.getByRole('button', { name: '逐行读' }));
    expect(screen.queryByText('左右滑动')).toBeNull();
    expect(screen.queryAllByRole('button', { name: /翻表/ })).toHaveLength(0);
    fireEvent.change(screen.getByLabelText('选择表格行'), { target: { value: '1' } });
    await waitFor(() => expect(readingPosition()).toMatchObject({ line: 8, readRow: 1 }));
    view.unmount();
    const again = render(<Markdown {...props} line={8} />);
    expect(screen.getByLabelText<HTMLSelectElement>('选择表格行').value).toBe('1');
    expect(screen.queryAllByRole('button', { name: /翻表/ })).toHaveLength(0);
    expect(document.querySelector('.dj-row-read dd:last-child')?.textContent).toBe('卯');
    fireEvent.click(screen.getByRole('button', { name: '收起逐行读' }));
    expect(screen.getAllByRole('button', { name: /翻表/ })).toHaveLength(2);
    await waitFor(() => expect(readingPosition()?.readRow).toBeUndefined());
    again.unmount();
    localStorage.setItem('dj-reading-v1', JSON.stringify({ path: props.path, line: 7, readRow: 1, percent: 87 }));
    render(<Markdown {...props} line={7} terms={['阳贵']} />);
    expect(screen.queryByLabelText('选择表格行')).toBeNull();
  });
});
