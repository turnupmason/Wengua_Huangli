/** 第七轮 R9（m3）：「家有孕妇」旁边直接填预产期（资料虚构）。 */
import { fireEvent, render, screen } from '@testing-library/react';
import { JiaCard } from '../src/ui/JiaCard';

// 2026-12-14：预产期最晚一年后，失焦才记（日期框逐位输入时会先变成合法的半截日期）
const soon = (() => { const d = new Date(Date.now() + 100 * 864e5); return { v: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, say: `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日` }; })();
describe('R9：家有孕妇旁边能填预产期', () => {
  it('填了预产期：记成上面「孩子」里一个还没出生的孩子，勾上家有孕妇；之后只说填在哪儿', () => {
    localStorage.clear();
    render(<JiaCard />);
    const due = screen.getByLabelText('预产期') as HTMLInputElement;
    fireEvent.change(due, { target: { value: soon.v } });
    expect(screen.getByLabelText('预产期')).toBeTruthy(); // 还在输入，不记
    fireEvent.blur(due, { target: { value: soon.v } });
    expect(screen.getByText((_, el) => el?.tagName === 'P' && (el.textContent ?? '').includes(`预产期：${soon.say}（在上面「孩子」里改`))).toBeTruthy();
    expect(screen.queryByLabelText('预产期')).toBeNull();
    expect((screen.getByRole('checkbox', { name: /^家有孕妇/ }) as HTMLInputElement).checked).toBe(true);
    expect([...document.querySelectorAll('input[type=date]')].some((x) => (x as HTMLInputElement).value === soon.v)).toBe(true);
  });
  it('预产期早于今天：不记，说清去「孩子」里填生日', () => {
    localStorage.clear();
    render(<JiaCard />);
    fireEvent.change(screen.getByLabelText('预产期'), { target: { value: '2000-01-01' } });
    expect(document.body.textContent).toMatch(/预产期要在今天到一年后之间/);
    expect(screen.getByLabelText('预产期')).toBeTruthy();
  });
});
