import { fireEvent, render, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';

// 看图清单第 34 条：出了结果，填的收成一行，结论提到第一屏
describe('推算：出结果后填写处收成一行', () => {
  beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
  it('收起时写着填了什么；点「改」展开、焦点进表单；再看一次又收起；填错时留着表单', async () => {
    const view = render(<Tools id="anzao" />), card = () => view.container.querySelector('form.pro-form')!.parentElement!;
    const nv = () => view.container.querySelector<HTMLInputElement>('form.pro-form input[inputmode=numeric]')!;
    fireEvent.click(view.getByRole('button', { name: '南' }));
    fireEvent.change(nv(), { target: { value: '1996' } });
    expect(card().className).not.toContain('is-shut');
    fireEvent.click(view.getByRole('button', { name: '看灶位' }));
    await waitFor(() => expect(card().className).toContain('is-shut'));
    expect(card().querySelector('.dj-sum span')!.textContent).toMatch(/^大门朝南，女主人\s*1996年出生，\d{4}年安灶$/);
    fireEvent.click(view.getByRole('button', { name: /^改房子朝向/ }));
    expect(card().className).not.toContain('is-shut');
    expect(document.activeElement).toBe(card().querySelector('h2'));
    fireEvent.click(view.getByRole('button', { name: '看灶位' }));
    expect(card().className).toContain('is-shut');
    fireEvent.click(view.getByRole('button', { name: /^改房子朝向/ }));
    fireEvent.change(nv(), { target: { value: '19' } });
    fireEvent.click(view.getByRole('button', { name: '看灶位' }));
    await waitFor(() => expect(nv().getAttribute('aria-invalid')).toBe('true'));
    expect(card().className).not.toContain('is-shut');
  });
});

describe('推算里的生日都能按农历填', () => {
  it.each([['guansha', '出生日期'], ['benming', '生日'], ['wenchang', '学生生日'], ['qiming', '出生日期（选填）'], ['donggong', '当家人的生日（选填）']])('%s', (id, label) => {
    localStorage.clear();
    const v = render(<Tools id={id} />);
    expect(v.getByLabelText(label)).toBeTruthy();
    expect(v.getByRole('group', { name: `${label}按公历还是农历` }).textContent).toBe('公历农历');
  });
});
