/** 第七轮 R9（m3）：「家有孕妇」旁边直接填预产期（资料虚构）。 */
import { fireEvent, render, screen } from '@testing-library/react';
import { JiaCard } from '../src/ui/JiaCard';

describe('R9：家有孕妇旁边能填预产期', () => {
  it('填了预产期：记成上面「孩子」里一个还没出生的孩子，勾上家有孕妇；之后只说填在哪儿', () => {
    localStorage.clear();
    render(<JiaCard />);
    const due = screen.getByLabelText('预产期') as HTMLInputElement;
    fireEvent.change(due, { target: { value: '2099-03-01' } });
    expect(screen.getByText(/预产期：2099年3月1日（在上面「孩子」里改/)).toBeTruthy();
    expect(screen.queryByLabelText('预产期')).toBeNull();
    expect((screen.getByRole('checkbox', { name: /^家有孕妇/ }) as HTMLInputElement).checked).toBe(true);
    expect([...document.querySelectorAll('input[type=date]')].some((x) => (x as HTMLInputElement).value === '2099-03-01')).toBe(true);
  });
  it('预产期早于今天：不记，说清去「孩子」里填生日', () => {
    localStorage.clear();
    render(<JiaCard />);
    fireEvent.change(screen.getByLabelText('预产期'), { target: { value: '2000-01-01' } });
    expect(screen.getByText(/预产期要晚于今天/)).toBeTruthy();
    expect(screen.getByLabelText('预产期')).toBeTruthy();
  });
});
