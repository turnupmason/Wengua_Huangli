import { fireEvent, render } from '@testing-library/react';
import { exportText, finalize, forPrint, peopleOf, importText, loadCommissions, newCommission, previewImport, saveCommission } from '../src/domain/pro';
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

describe('换机导入预览', () => {
  const a = { ...newCommission('ruzhai', '2027-01'), client: '甲（虚构）' };
  const b = { ...newCommission('baobao', '2027-02'), client: '乙（虚构）' };
  const file = { ...a, client: '甲的新称呼（虚构）' };

  it('逐项列出新增、重复、冲突与坏记录，确认前不写入，默认保留本机', () => {
    saveCommission(a);
    const input = JSON.stringify([file, b, b, null, { ...a, createdAt: '' }, { ...b, id: '甲'.repeat(101) }]);
    const plan = previewImport(input, loadCommissions())!;
    expect(plan.rows.map((r) => r.status)).toEqual(['冲突', '新增', '重复', '跳过', '跳过', '跳过']);
    expect(loadCommissions()).toEqual([a]);
    expect(importText(plan)).toEqual({ added: 1, skipped: 2, bad: 3, long: 1, ok: true });
    expect(loadCommissions()).toEqual([a, b]);
  });

  it('只覆盖勾选的那一份，选文件之后本机有变化则终止', () => {
    saveCommission(a);
    saveCommission(b);
    const input = exportText([file, { ...b, client: '乙的新称呼（虚构）' }]);
    const plan = previewImport(input, loadCommissions())!;
    expect(importText(plan, new Set([a.id]))).toMatchObject({ added: 1, skipped: 1, ok: true });
    expect(loadCommissions()).toEqual([b, file]);
    expect(importText(plan, new Set([b.id]))).toMatchObject({ added: 0, ok: false, changed: true });
    expect(loadCommissions()).toEqual([b, file]);
  });

  it('本机数据无法读取时，不得用导入文件覆盖', () => {
    localStorage.setItem('huangli.pro.v1', '损坏');
    expect(importText(exportText([a]))).toMatchObject({ added: 0, ok: false });
    expect(localStorage.getItem('huangli.pro.v1')).toBe('损坏');
  });
});

it('重印按原版的生年、家庭和工期，不取后来改动的资料', () => {
  const c = { ...newCommission('zhuangxiu', '2027-01'), home: true, zhuBirth: '1990-05-01', gongqi: 30,
    family: [{ name: '甲（虚构）', gz: '甲子' }], items: ['banjia'], choices: { banjia: { date: '2027-01-23' } } };
  const v = finalize(c, () => null).finals[0];
  const printed = forPrint({ ...c, zhuBirth: '1992-05-01', family: [], gongqi: 60 }, v);
  expect(peopleOf(printed, 'banjia')).toEqual([['宅主', '庚午']]);
  expect(printed.gongqi).toBe(30);
  expect(printed.family).toEqual(c.family);
  expect(JSON.stringify(v)).not.toContain(c.zhuBirth);
});
