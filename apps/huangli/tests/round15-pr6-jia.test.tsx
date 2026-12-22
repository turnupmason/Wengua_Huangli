/** 第七轮 R9（m3）：「家有孕妇」旁边直接填预产期（资料虚构）。 */
import { fireEvent, render, screen } from '@testing-library/react';
import { JiaCard } from '../src/ui/JiaCard';

// 2026-12-14：预产期最晚一年后，失焦才记（日期框逐位输入时会先变成合法的半截日期）
const soon = (() => { const d = new Date(Date.now() + 100 * 864e5); return { v: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, say: `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日` }; })();
describe('R9：家有孕妇旁边能填预产期', () => {
  it('填了预产期：记成一个还没出生的孩子，框就地留着、不挪位置（第十一轮 r40-1）', () => {
    localStorage.clear();
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^家有孕妇/ }));
    const due = screen.getByLabelText('预产期') as HTMLInputElement;
    fireEvent.change(due, { target: { value: soon.v } });
    // 没失焦直接点「保存」也要存上；填之前、之后版面一样（原来失焦才记、又多出一段，按钮挪开，第一下点空）
    expect(screen.getByLabelText('预产期')).toBe(due);
    expect(screen.queryByLabelText(/^宝宝的生日/)).toBeNull();
    expect((screen.getByRole('checkbox', { name: /^家有孕妇/ }) as HTMLInputElement).checked).toBe(true);
    expect([...document.querySelectorAll('input[type=date]')].some((x) => (x as HTMLInputElement).value === soon.v)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0]).toMatchObject({ pregnant: true, kids: [{ name: '宝宝', birth: soon.v }] });
  });
  it('预产期早于今天：不记，说清去「孩子」里填生日', () => {
    localStorage.clear();
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^家有孕妇/ }));
    fireEvent.change(screen.getByLabelText('预产期'), { target: { value: '2000-01-01' } });
    expect(document.body.textContent).toMatch(/预产期要在明天到一年后之间/);
    expect(screen.getByLabelText('预产期')).toBeTruthy();
  });
});

it('闰日填写预产期：明天开始，下一年二月底截止，原生选择器与表单校验一致', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date(2028, 1, 29, 12));
    localStorage.clear();
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('checkbox', { name: /^家有孕妇/ }));
    const due = screen.getByLabelText('预产期') as HTMLInputElement;
    expect([due.min, due.max]).toEqual(['2028-03-01', '2029-02-28']);
    fireEvent.change(due, { target: { value: '2029-03-01' } });
    expect(due.validity.rangeOverflow).toBe(true);
    fireEvent.blur(due);
    expect(screen.getByLabelText('预产期')).toBe(due);
    expect(document.body.textContent).toMatch(/预产期要在明天到一年后之间/);
    fireEvent.change(due, { target: { value: '2029-02-28' } });
    expect(document.body.textContent).not.toMatch(/预产期要在明天到一年后之间/);
  } finally { vi.useRealTimers(); }
});
