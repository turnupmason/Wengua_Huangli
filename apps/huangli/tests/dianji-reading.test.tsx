import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Markdown, readingPosition } from '../src/ui/dianji/Markdown';

const links = { resolve: () => null };
const path = 'dianji/example.md';
const src = '# 卷一\n\n## 前篇\n\n前文\n\n## 后篇\n\n| 日干 | 甲 |\n|--|--|\n| 阳贵 | 未 |\n| 阴贵 | 丑 |';

describe('典籍阅读', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 300, 400));
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  });

  it('定位到表里命中的那一行，检索入口保留筛选和页码', async () => {
    const back = '#/dianji/search?q=贵人&b=B007&o=20';
    render(<Markdown src={src} path={path} links={links} line={12} terms={['阴贵']} toc back={back} />);
    expect(document.activeElement?.getAttribute('data-row')).toBe('12');
    expect(document.activeElement?.textContent).toBe('阴贵丑');
    expect(screen.getByRole('link', { name: '回到检索结果' }).getAttribute('href')).toBe(back);
    await waitFor(() => expect(readingPosition()).toEqual({ path, line: 11, percent: 92 }));
    expect(localStorage.getItem('dj-reading-v1')).not.toContain('阴贵');
  });
  it('跳到折叠章节并把读屏焦点带过去，目录再次打开时标出所在章节', async () => {
    const text = ['一', '二', '三'].map(n => '## 第' + n + '节\n\n' + ('正文' + n + '\n\n').repeat(55)).join('');
    render(<Markdown src={text} path={path} links={links} toc />);
    const menu = screen.getByRole('button', { name: '目录' });
    fireEvent.click(menu);
    fireEvent.click(within(screen.getByRole('dialog')).getByText('第三节'));
    expect(document.activeElement?.textContent).toBe('第三节');
    expect(screen.getAllByText('正文三')).toHaveLength(55);
    await waitFor(() => expect(screen.getByRole('navigation', { name: '阅读导航' }).textContent).toContain('第三节'));
    fireEvent.click(menu);
    expect(within(screen.getByRole('dialog')).getByText('第三节').getAttribute('aria-current')).toBe('location');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.activeElement).toBe(menu);
  });
  it('损坏的本机记录不影响打开书目', () => {
    for (const value of ['{', '{}', JSON.stringify({ path, line: -1, percent: 34 })]) {
      localStorage.setItem('dj-reading-v1', value);
      expect(readingPosition()).toBeNull();
    }
  });
});
