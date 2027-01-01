/**
 * 「我家」卡片（D-0020 B-11、B-12、B-09）：旧资料迁成第一套、加一套后可切换，只看人的事把大门朝向收起来。
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { JiaCard } from '../src/ui/JiaCard';
import { whole } from './whole';
import { byText } from './textMatch';

describe('我家卡片', () => {
  it('旧版资料成为「我们家」；再加一套后能切换，切回来资料还在', () => {
    localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1990-06-15', nvBirth: '1980-09-10', shan: '卯' }));
    render(<JiaCard />);
    // 第五轮 B-55：旧资料没选以谁为主，摘要说先按谁算
    expect(screen.getByText(whole(/^丈夫属马，妻子属猴（还没选以谁为主）；大门朝西（坐卯山）$/))).toBeTruthy(); // 第八轮 F24（创始人选 A）：不让存，不再说「暂按丈夫算」 // 通读 B101：不再接「（点开修改）」
    // 第五轮 B-15、B-16、B-54：「我家」卡外面就有「再加一套」；新一套保存了才加进去、才成当前
    fireEvent.click(screen.getAllByRole('button', { name: '＋ 再加一套' })[0]);
    expect(screen.getByText(whole(/我家·新的一套（还没保存）/))).toBeTruthy();
    expect(screen.getByText('还没填：填好点「保存」，才会加上这一套')).toBeTruthy();
    expect(screen.queryByText('已保存')).toBeNull();
    expect(localStorage.getItem('huangli.jia.v2')).toBeNull();
    fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1960-03-03' } });
    // 第九轮 D7（x17-B2）：人在海外新加一套要选在国内还是这边办事
    const here = screen.queryByRole('button', { name: '在我这边（当地钟点）' });
    if (here) fireEvent.click(here);
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    const sets = screen.getByRole('group', { name: '按哪一套资料看' });
    // 第八轮二 today#12（y3-RB5）：没起名的一个人那套按出生年叫（原断言 toBe('第2套')）
    expect(sets.querySelector('[aria-pressed="true"]')?.textContent).toBe('1960年生的那位');
    fireEvent.click(screen.getByRole('button', { name: '我家' }));
    expect(screen.getByText(whole(/丈夫属马，妻子属猴/))).toBeTruthy();
    // 旧版那份没动
    expect(JSON.parse(localStorage.getItem('huangli.jia.v1')!).birth).toBe('1990-06-15');
  });
  it('以妻子为主：保存后摘要先写妻子', () => {
    render(<JiaCard />);
    fireEvent.click(screen.getByRole('button', { name: '以妻子为主' }));
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(screen.getByText(byText(/妻子属猴，丈夫属马（以妻子为主）/))).toBeTruthy();
  });
  it('只看人的事（need=birth）：大门朝向收在「用不上」里，不算必填', () => {
    render(<JiaCard need="birth" />);
    expect(screen.getByText(whole(/这件事用不上，以后再填也行/))).toBeTruthy();
    expect(screen.queryByText(/大门朝向（必填）|还差：大门朝向/)).toBeNull();
  });
});

it('家庭资料写入失败时明示仅本页有效，恢复后能保存', () => {
  const view = render(<JiaCard />);
  const birth = view.container.querySelector('input[name="birth"]')!;
  const save = () => fireEvent.click(view.getByRole('button', { name: '保存', hidden: true }));
  fireEvent.change(birth, { target: { value: '1991-01-01' } });
  const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('full'); });
  try { save(); } finally { fail.mockRestore(); }
  expect(view.container.textContent).toContain('没存进这台设备');
  expect(view.container.textContent).not.toContain('已保存');
  save();
  expect(view.container.textContent).not.toContain('没存进这台设备');
  expect(localStorage.getItem('huangli.jia.v2')).toContain('1991-01-01');
  view.unmount();
  // 另一个窗口清除了本机家庭资料，返回选日页时不应还原已删除的生日。
  localStorage.clear();
  const next = render(<JiaCard />);
  expect(next.container.querySelector<HTMLInputElement>('input[name="birth"]')!.value).toBe('');
});
