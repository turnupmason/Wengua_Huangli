import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import * as knowledge from '../src/services/knowledge';
import DianjiView from '../src/ui/dianji/DianjiView';
import { Markdown, barName, readingPosition } from '../src/ui/dianji/Markdown';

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

  it('书目返回后，计数排在检索框下方，保留正在输入的词', async () => {
    vi.spyOn(knowledge, 'fetchDianjiIndex').mockResolvedValue({ fields: [], docCount: 0 });
    render(<DianjiView hash="#/dianji" entitlement="member" onRetryEntitlement={vi.fn()} />);
    const input = screen.getByRole<HTMLInputElement>('searchbox');
    fireEvent.change(input, { target: { value: '貴人' } });
    const count = await waitFor(() => { const e = [...document.querySelectorAll('.dj-note')].find((x) => /共 0 部/.test(x.textContent ?? '')); if (!e) throw new Error('还没出书目计数'); return e; }); // 第十一轮 r26-5：这句加长后分成几段防断行，按整句找
    expect(input.compareDocumentPosition(count) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('貴人');
  });

  it('吉日表的检索命中也标出干支，保留查日期的链接', () => {
    const src = '| 用事 | 吉日 | 宜 | 忌 |\n|--|--|--|--|\n| 入宅移居 | 甲子、癸巳 | — | — |';
    const { container } = render(<Markdown src={src} path={path} links={links} terms={['入宅移居', '癸巳']} gz />);
    const grid = container.querySelector('.dj-day-grid');
    expect(grid?.textContent).toBe('甲子、癸巳');
    expect(grid?.querySelectorAll('a')).toHaveLength(2);
    const hit = container.querySelector('.dj-gzday mark');
    expect(hit?.textContent).toBe('癸巳');
    expect(hit?.closest('a')?.hash).toMatch(/^#\/today\?d=/);
    expect(container.querySelectorAll('.dj-gzday mark')).toHaveLength(1);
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
  it('一栏日子多半带着话、点不了的，只有干支的那一格也不画线', () => {
    const { container: c } = render(<Markdown src={'| 吉凶 | 日子 |\n|--|--|\n| 大吉 | 甲子（善财童子）；庚午（青衣童子） |\n| 吉 | 己丑（司命差童子） |\n| 平平 | 壬子、癸丑 |'} path={path} links={links} gz />);
    expect(c.querySelectorAll('.dj-gzday')).toHaveLength(0);
  });
  // 12-26 改：原来到了页底一律写 100%，后面几节还收着也写，等于告诉人读完了。都展开了才写 100%
  it('到了页底，还有没展开的写还剩几节、点了展开下一节；都展开了才是 100%，节名是最后那一节；太长的节名只写冒号前头', async () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockImplementation(function (this: HTMLElement) { return this.classList.contains('dj-md') ? new DOMRect(0, -900, 300, 1200) : new DOMRect(0, this.dataset.line ? 200 : 0, 300, 20); });
    const text = ['一', '二', '三'].map(n => '## 第' + n + '节\n\n' + ('正文' + n + '\n\n').repeat(55)).join('');
    const { container: c } = render(<Markdown src={text} path={path} links={links} toc />);
    const rest = () => c.querySelector<HTMLElement>('.dj-reading .dj-rest');
    for (const [n, head] of [[2, '第二节'], [1, '第三节']] as const) {
      await waitFor(() => expect(rest()?.textContent).toBe(`还有 ${n} 节没展开`));
      expect(c.querySelector('.dj-reading small')).toBeNull();
      fireEvent.click(rest()!);
      expect(document.activeElement?.textContent).toBe(head);
    }
    await waitFor(() => expect(c.querySelector('.dj-reading small')?.textContent).toBe('100%'));
    expect(c.querySelector('.dj-reading > span')?.textContent).toBe('第三节');
    expect([barName('奇门遁甲占事：出行、走失、生育、疾病、命运'), barName('卷一：天象'), barName('雷霆白虎占中宫日；大杀白虎入中宫；红嘴朱雀')]).toEqual(['奇门遁甲占事', '卷一：天象', '雷霆白虎占中宫日']);
  });
  it('不分节的长篇：没显示完的也不写 100%', async () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockImplementation(function (this: HTMLElement) { return this.classList.contains('dj-md') ? new DOMRect(0, -900, 300, 1200) : new DOMRect(0, this.dataset.line ? 200 : 0, 300, 20); });
    const { container: c } = render(<Markdown src={'正文\n\n'.repeat(300)} path={path} links={links} toc />);
    await waitFor(() => expect(c.querySelector('.dj-rest')?.textContent).toBe('还有 50 段没显示'));
    fireEvent.click(c.querySelector('.dj-rest')!);
    await waitFor(() => expect(c.querySelector('.dj-reading small')?.textContent).toBe('100%'));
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
  it('从宽表横滑到末列，切换路由时旧文档不覆盖进度，续读回到末列', async () => {
    // 宽不宽在表画出来那一刻量（真浏览器里尺寸一变还会再量），假尺寸要先摆好
    let full = 800;
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => full); vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(300);
    const view = render(<Markdown src={src} path={path} links={links} toc />);
    const table = document.querySelector<HTMLElement>('.dj-table')!;
    table.scrollLeft = 500;
    fireEvent.scroll(table);
    await waitFor(() => expect(readingPosition()?.x).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: '逐行读' }));
    fireEvent.change(screen.getByLabelText('选择表格行'), { target: { value: '1' } });
    expect(document.querySelector('.dj-row-read dd')?.textContent).toBe('阴贵');
    history.replaceState(null, '', '#/dianji');
    table.scrollLeft = 0;
    fireEvent.scroll(table);
    await new Promise(requestAnimationFrame);
    expect(readingPosition()?.x).toBe(1);
    view.unmount();
    full = 900;
    render(<Markdown src={src} path={path} links={links} line={11} toc />);
    const again = document.querySelector<HTMLElement>('.dj-table')!;
    await waitFor(() => expect(again.scrollLeft).toBe(600));
  });
  it('可用繁体查找长篇目录中的简体表名并跳转', () => {
    const text = Array.from({ length: 12 }, (_, i) => `## 第${i}节\n\n正文\n`).join('') + '## 天乙贵人表\n';
    render(<Markdown src={text} path={path} links={links} toc />);
    fireEvent.click(screen.getByRole('button', { name: '目录' }));
    const sheet = within(screen.getByRole('dialog'));
    fireEvent.change(sheet.getByRole('searchbox'), { target: { value: '貴人' } });
    expect(sheet.queryByText('第5节')).toBeNull();
    fireEvent.click(sheet.getByText('天乙贵人表'));
    expect(document.activeElement?.textContent).toBe('天乙贵人表');
  });
});
