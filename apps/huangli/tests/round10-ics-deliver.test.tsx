import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { hasNativeBridge } from '../src/services/platform';
import { AddToCalendar, CalendarButton, deliverIcs } from '../src/ui/AddToCalendar';

const D = [{ title: '搬家入宅（上吉）', date: '2027-04-17' }];
const as = (ua: string, touch: number) => {
  vi.stubGlobal('navigator', { userAgent: ua, maxTouchPoints: touch, language: 'zh-CN', languages: ['zh-CN'], canShare: () => true, share });
  URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
};
const share = vi.fn(async () => {});
const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
afterEach(() => { vi.unstubAllGlobals(); share.mockClear(); click.mockClear(); });
const IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';

it('iPhone Safari 直接弹系统「添加到日历」；Chrome、微信走分享；电脑下载', async () => {
  as(IP + 'Version/26.0 Mobile/15E148 Safari/604.1', 5);
  expect(await deliverIcs(D, '搬家')).toContain('添加到日历');
  expect([click.mock.calls.length, share.mock.calls.length]).toEqual([1, 0]);
  as(IP + 'CriOS/140.0 Mobile/15E148 Safari/604.1', 5);
  expect(await deliverIcs(D, '搬家')).toContain('在弹出的单子里');
  as(IP + 'Mobile/15E148 MicroMessenger/8.0', 5);
  await deliverIcs(D, '搬家');
  expect(share).toHaveBeenCalledTimes(2);
  as('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36', 0);
  expect(await deliverIcs(D, '搬家')).toContain('已下载');
  expect([click.mock.calls.length, share.mock.calls.length]).toEqual([2, 2]);
});

it('App 里一次加几天：直接写进系统日历；没给权限的说去哪开', async () => {
  const addMany = vi.fn(async (_: { days: unknown[] }) => {});
  vi.doMock('@capacitor/core', () => ({ registerPlugin: () => ({ addMany }) }));
  vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
  as(IP + 'Mobile/15E148', 5);
  const two = [...D, { title: '头七', date: '2027-04-24' }];
  expect(await deliverIcs(two, '做七')).toContain('2 个日子都加到日历了');
  expect(addMany.mock.calls[0][0].days).toEqual([{ title: '搬家入宅（上吉）', date: '2027-04-17', notes: '' }, { title: '头七', date: '2027-04-24', notes: '' }]);
  addMany.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'denied' }));
  expect(await deliverIcs(two, '做七')).toContain('手机没允许加日历');
  expect(share).not.toHaveBeenCalled();
  vi.doMock('@capacitor/core', () => ({ registerPlugin: () => ({ add: async () => ({ saved: false }) }) }));
  expect(await deliverIcs(D, '搬家')).toBe('没加到日历。要加的，再点一下。'); // 没点「添加」就关了，也说一声（盲审七 y21m-1）
  vi.doUnmock('@capacitor/core');
});

it('批量准备期间重复点击只生成一份，失败后能重试', async () => {
  as('Chrome', 0);
  let fail!: () => void;
  const days = vi.fn(async () => D).mockImplementationOnce(() => new Promise<typeof D>((_, reject) => { fail = reject; }));
  const ui = render(<CalendarButton name="初一十五" days={days} />);
  const button = ui.getByRole('button') as HTMLButtonElement;
  fireEvent.click(button);
  expect(button.disabled).toBe(true);
  fireEvent.click(button);
  expect(days).toHaveBeenCalledTimes(1);
  fail();
  expect((await ui.findByRole('status')).textContent).toContain('请稍后重试');
  expect(button.disabled).toBe(false);
  fireEvent.click(button);
  await ui.findByText(/已下载/);
  expect(click).toHaveBeenCalledTimes(1);
  ui.unmount();
});

it('换日清除上一张日签的下载回执', async () => {
  as('Chrome', 0);
  const ui = render(<AddToCalendar {...D[0]} />);
  fireEvent.click(ui.getByRole('button'));
  await ui.findByRole('status');
  ui.rerender(<AddToCalendar {...D[0]} date="2027-04-18" />);
  expect(ui.queryByRole('status')).toBeNull();
  ui.unmount();
});

it('网页无桥接时可直接使用，iOS 注入桥接后可识别', () => {
  vi.stubGlobal('Capacitor', undefined);
  expect(hasNativeBridge()).toBe(false);
  vi.stubGlobal('Capacitor', { isNativePlatform: () => false });
  expect(hasNativeBridge()).toBe(false);
  vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
  expect(hasNativeBridge()).toBe(true);
});
