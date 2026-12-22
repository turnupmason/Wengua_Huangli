// @vitest-environment jsdom
/** 定好的日子（2026-12-22）：存本机、今日页倒数、加进手机日历。日期、称呼虚构。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PickedDays, PickThis } from '../src/ui/PickedDays';
import { icsText } from '../src/domain/ics';
import { addToCalendar } from '../src/services/calendar';
import { daysTo, setPicked, upcoming } from '../src/services/picked';

beforeEach(() => { localStorage.clear(); setPicked('banjia', null); });
afterEach(cleanup);

describe('定好的日子', () => {
  it('定下、改定、取消，今日页跟着变', () => {
    const { rerender } = render(<PickThis event="banjia" date="2027-04-17" label="搬家入宅" />);
    fireEvent.click(screen.getByText('就定这天'));
    expect(JSON.parse(localStorage.getItem('huangli.picked.v1')!)).toEqual({ banjia: '2027-04-17' });
    rerender(<PickThis event="banjia" date="2027-04-02" label="搬家入宅" />);
    fireEvent.click(screen.getByText('改定这天'));
    expect(JSON.parse(localStorage.getItem('huangli.picked.v1')!)).toEqual({ banjia: '2027-04-02' });
    const t = render(<PickedDays today="2027-04-01" onPick={() => undefined} />);
    expect(t.container.textContent).toContain('明天搬家入宅');
    fireEvent.click(screen.getByText('取消定日'));
    expect(t.container.textContent).toBe('');
  });
  it('过了的不列，近的在前；跨夏令时天数不差一天', () => {
    expect(upcoming({ banjia: '2027-04-17', kaiye: '2027-01-11', jiaqu: '2026-12-01' }, '2026-12-22').map(([e]) => e)).toEqual(['kaiye', 'banjia']);
    expect(daysTo('2027-04-17', '2026-12-22')).toBe(116);
  });
  it('存的内容坏了当没有', () => {
    localStorage.setItem('huangli.picked.v1', '{"banjia":123,"x":');
    expect(render(<PickedDays today="2027-04-01" onPick={() => undefined} />).container.textContent).toBe('');
  });
  it('日历文件：整天、前一天提醒、去掉分隔符、长行折行（按字节不超过 75）', () => {
    const t = icsText([{ uid: 'a', date: '2027-12-31', title: '搬家,入宅', note: '问卦•黄历选的日子 https://example.com/'.repeat(4), remind: true }]);
    expect(t).toContain('DTSTART;VALUE=DATE:20271231\r\n');
    expect(t).toContain('DTEND;VALUE=DATE:20280101\r\n');
    expect(t).toContain('搬家，入宅'); // 半角逗号是分隔符，换成全角
    expect(t).toContain('BEGIN:VALARM');
    expect(t.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
  it('iPhone 的 Safari 直接打开日历内容，微信里的网页、别的浏览器照旧给文件', async () => {
    const at = async (userAgent: string) => {
      const shared: File[] = [], opened: string[] = [];
      vi.stubGlobal('navigator', { userAgent, maxTouchPoints: 5, canShare: () => true, share: async (d: { files: File[] }) => { shared.push(...d.files); } });
      vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }));
      vi.stubGlobal('location', { set href(v: string) { opened.push(v); } });
      const say = await addToCalendar([{ uid: 'a', date: '2027-04-17', title: '搬家入宅' }], 'a.ics');
      vi.unstubAllGlobals();
      return { say, shared: shared.length, opened: opened.length };
    };
    const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
    expect(await at(ios + 'Version/26.0 Mobile/15E148 Safari/604.1')).toEqual({ say: '请在弹出的日历里点「添加」。', shared: 0, opened: 1 });
    expect(await at(ios + 'Mobile/15E148 MicroMessenger/8.0.60')).toMatchObject({ shared: 1, opened: 0 });
    expect(await at(ios + 'CriOS/140.0.0.0 Mobile/15E148 Safari/604.1')).toMatchObject({ shared: 1, opened: 0 });
  });
});
