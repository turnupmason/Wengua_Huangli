// @vitest-environment jsdom
// 手感与反馈（2026-12-23）：撤回、再点一下回顶、App 里的轻震、「告诉我们」带什么不带什么
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FankuiView, whereSay } from '../src/ui/FankuiView';
import { Feel } from '../src/ui/Feel';
import { haptic } from '../src/services/haptic';
import { tidy } from '../src/ui/tidy';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('点了以后的回应', () => {
  it('去掉一样东西，底下说一声，点「撤回」原样回来', async () => {
    const was = '{"titou":["2026-12-27"]}', heard = vi.fn();
    localStorage.setItem('huangli.picked.v1', was); addEventListener('huangli:picked', heard);
    render(<><button aria-label="去掉：理发 12月27日" onClick={() => localStorage.removeItem('huangli.picked.v1')}>去掉</button><Feel /></>);
    fireEvent.click(screen.getByLabelText('去掉：理发 12月27日'));
    const back = await screen.findByText('撤回');
    expect(back.closest('p')!.textContent).toContain('已去掉：理发 12月27日');
    fireEvent.click(back);
    expect(localStorage.getItem('huangli.picked.v1')).toBe(was);
    expect(heard).toHaveBeenCalled();
    expect(screen.queryByText('撤回')).toBeNull();
  });
  it('「取消定日」也一样能撤回（2026-12-24：原来点了就没，没有一句话）', async () => {
    const was = '{"banjia":["2027-03-06"]}';
    localStorage.setItem('huangli.picked.v1', was);
    render(<><button onClick={() => localStorage.removeItem('huangli.picked.v1')}>取消定日</button><Feel /></>);
    fireEvent.click(screen.getByText('取消定日'));
    const back = await screen.findByText('撤回');
    expect(back.closest('p')!.textContent).toContain('已取消定日');
    fireEvent.click(back);
    expect(localStorage.getItem('huangli.picked.v1')).toBe(was);
  });
  it('没动资料的「去掉」不冒那一句', async () => {
    render(<><button aria-label="去掉">去掉</button><Feel /></>);
    fireEvent.click(screen.getByText('去掉'));
    await new Promise((f) => setTimeout(f, 60));
    expect(screen.queryByText('撤回')).toBeNull();
  });
  it('已经在这一页，再点底栏那一格：回到最上面', () => {
    const go = vi.fn(); vi.stubGlobal('scrollTo', go); location.hash = '#/today';
    render(<><nav className="app-tabbar"><a href="#/today">今日</a><a href="#/pick">选日子</a></nav><Feel /></>);
    fireEvent.click(screen.getByText('选日子')); expect(go).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('今日')); expect(go).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
  it('同一下点出两种轻震只震重的；网页上什么也不做', async () => {
    haptic('ok');
    const play = vi.fn(() => Promise.resolve()); vi.stubGlobal('Capacitor', { nativePromise: play });
    haptic('tick'); haptic('ok'); haptic('off');
    await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    expect(play).toHaveBeenCalledWith('Haptic', 'play', { kind: 'ok' });
  });
});

describe('哪里不好，告诉我们', () => {
  it('只写哪一页、哪件事、哪一天；地址里两家人的生肖、家里的日子不带', () => {
    expect(whereSay('#/pick?e=jiaqu&m=2027-03&d=2027-03-06&hs=未戌&b=午&n=小雅')).toBe('选日子，婚嫁，2027年3月6日');
    expect(whereSay('/tixing?f=eyJuIjoi')).toBe('提醒');
    expect(whereSay('/today?d=乱写')).toBe('今日');
    expect(whereSay('')).toBe('');
  });
  it('没写字不寄；写了的复制得到，带得上是从哪来的', async () => {
    const put = vi.fn((_: string) => Promise.resolve()); Object.defineProperty(navigator, 'clipboard', { value: { writeText: put }, configurable: true });
    location.hash = '#/fankui?t=0';
    render(<FankuiView from="/pick?e=titou&d=2026-12-26&b=午" />);
    expect(screen.getByText('结论和别处不一样').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByText('复制这段话'));
    await screen.findByText(/先写一句/); expect(put).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '家里的黄历写着不宜' } });
    fireEvent.click(screen.getByText('复制这段话'));
    await waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect(put.mock.calls[0][0]).toMatch(/^家里的黄历写着不宜\n\n——\n结论和别处不一样\n刚才在：选日子，理发，2026年12月26日\n/);
    expect(put.mock.calls[0][0]).not.toContain('午');
    cleanup(); render(<FankuiView from="" />); // 去翻一眼黄历再回来，写的还在
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('家里的黄历写着不宜');
  });
});

describe('断行', () => {
  it('「还有 17 天」不从中间断开', () => {
    const { container } = render(<p>{tidy('大年初一是2月6日（周六），还有 17 天。')}</p>);
    expect([...container.querySelectorAll('.alm-nw')].some((x) => x.textContent!.replace(/\u00a0/g, ' ').includes('还有 17 天'))).toBe(true);
  });
});
