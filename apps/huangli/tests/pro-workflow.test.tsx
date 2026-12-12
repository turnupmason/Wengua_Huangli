import { fireEvent, render } from '@testing-library/react';
import { newCommission, saveCommission } from '../src/domain/pro';
import { ProView, timeOrderWarnings } from '../src/ui/ProView';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('日课单填写与核对', () => {
  it('宝宝生日是排期前提，旧草稿中已有日期也不能直接定稿，排期按钮回到生日', () => {
    const c = newCommission('baobao', '2027-02');
    c.home = true;
    c.items = ['manyue'];
    c.choices = { manyue: { date: '2027-03-15' } };
    saveCommission(c);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const view = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
    const birth = view.container.querySelector<HTMLInputElement>('#pro-baby')!;
    expect(birth.required).toBe(true);
    expect(view.container.querySelector<HTMLButtonElement>('.pro-final')?.disabled).toBe(true);
    expect(view.container.querySelector<HTMLInputElement>('#pro-office')?.required).toBe(false);
    birth.scrollIntoView = vi.fn();
    fireEvent.click(view.getByRole('button', { name: /2 排期/ }));
    expect(document.activeElement).toBe(birth);
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(view.getByRole('radio', { name: /专业版/ }));
    const office = view.container.querySelector<HTMLInputElement>('#pro-office')!;
    office.scrollIntoView = vi.fn();
    fireEvent.click(view.getByText('请填写馆号'));
    expect(document.activeElement).toBe(office);
  });

  const check = (first: string, second: string, date = '2027-01-23') =>
    timeOrderWarnings('ruzhai', (id) => id === 'banjia' ? { hour: first, date: '2027-01-23' } : { hour: second, date });
  it('入宅与安床同日，明确倒序的时辰、钟点才提示，保留地方习俗', () => {
    expect(check('午時（11–13點）', '辰时')[0].text).toContain('安床（辰时）早于入宅（午时）');
    expect(check('11:30', '8点')[0].text).toContain('可保留');
    expect(check('午时', '辰时', '2027-01-24')).toEqual([]);
    expect(check('辰时', '午时')).toEqual([]);
    expect(check('午时', '午时')).toEqual([]);
    expect(check('午时', '另定')).toEqual([]);
    expect(check('午时', '')).toEqual([]);
  });

  it('装修入伙只检查已勾选的事项，不重复提醒本就不能同日的两项', () => {
    const choice = (hour: string) => ({ date: '2027-01-23', hour });
    const selected = { banjia: choice('午时'), anchuang: choice('巳时'), dongtu: choice('未时') };
    const warnings = timeOrderWarnings('zhuangxiu', (id) => selected[id as keyof typeof selected]);
    expect(warnings.map((w) => w.ids)).toContainEqual(['banjia', 'anchuang']);
    expect(warnings.map((w) => w.ids)).not.toContainEqual(['dongtu', 'banjia']);
  });
});
