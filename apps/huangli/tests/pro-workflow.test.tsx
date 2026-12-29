import { fireEvent, render, waitFor, within } from '@testing-library/react';
import * as api from '../src/services/api';
import { proTime, siZhu, deleteCommission, exportText, finalize, forPrint, peopleOf, importText, loadCommissions, newCommission, retainedNotes, previewImport, saveCommission } from '../src/domain/pro';
import { CARD_LEFT } from '../src/ui/CrisisHelp';
import { ProView, timeOrderWarnings } from '../src/ui/ProView';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('日课单填写与核对', () => {
  it.each([['client', '客户日课表', 1], ['master', '师傅核对单', 2]] as const)('从 %s 预览返回，聚焦并滚回原版次的按钮', async (kind, label, version) => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    const draft = { ...newCommission('ruzhai', '2027-01'), office: '甲堂', master: '甲',
      items: ['banjia'], choices: { banjia: { date: '2027-01-23' } } };
    const c = finalize(finalize(draft, () => null), () => null);
    saveCommission(c);
    const page = (query: string) => <ProView query={`c=${c.id}${query}`} entitlement="free" onRetryEntitlement={() => {}} />;
    const view = render(page(''));
    view.rerender(page(`&print=${kind}&v=${version}`));
    expect(view.getByRole('article', { name: label })).toBeTruthy();
    view.rerender(page(''));
    const row = view.getByText(`第 ${version} 版`, { selector: 'li b' }).closest('li')!;
    const entry = within(row).getByRole('button', { name: label });
    entry.scrollIntoView = vi.fn();
    await waitFor(() => expect(document.activeElement).toBe(entry));
    expect(entry.scrollIntoView).toHaveBeenCalledOnce();
  });

  it('定稿区同步提醒预产期和百日相害，不增加必勾项或改动客户理由', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T12:00:00Z'));
    const day = { date: '2027-05-21', ganzhi: '庚子', lunarLabel: '四月十六', jianchu: '危', level: '上吉' as const, reasons: [], cautions: [], ji: [] };
    const events = vi.spyOn(api, 'fetchEvent').mockImplementation(async (month) => ({
      days: month === '2027-05' ? [day] : [], nextGood: null, yearWarn: [],
    }));
    const basis = vi.spyOn(api, 'fetchBasis').mockResolvedValue({ rows: [], judged: day });
    try {
      const c = { ...newCommission('baobao', '2027-02'), office: '甲堂', master: '甲', zhuBirth: '2027-02-10',
        items: ['bairi'], choices: { bairi: { date: day.date, reasons: ['原理由'], note: '办完这件事我就去死' } } };
      saveCommission(c);
      const view = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
      const box = view.container.querySelector<HTMLElement>('#pro-review')!, review = within(box);
      // 句子里插了折行用的小段（tidy），按单个节点找不到，改看整块的字
      await waitFor(() => expect(box.textContent).toMatch(/这天和宝宝（属羊）相害/));
      expect(box.textContent).toMatch(/预产期.*出生后/);
      expect(review.queryByRole('checkbox')).toBeNull();
      const left = vi.fn(); window.addEventListener(CARD_LEFT, left);
      fireEvent.click(review.getByRole('button', { name: '定稿' }));
      expect(loadCommissions()[0].finals[0].items[0].clientReasons).toEqual(['原理由']);
      // 换到「已定稿」那屏，求助的电话接着在（盲测十二甲第 9 节）；那句不印
      await waitFor(() => expect(left).toHaveBeenCalledOnce()); window.removeEventListener(CARD_LEFT, left);
      expect((left.mock.calls[0][0] as CustomEvent).detail.kind).toBe('life'); expect(JSON.stringify(loadCommissions()[0].finals)).not.toContain('去死');
    } finally {
      events.mockRestore();
      basis.mockRestore();
      vi.useRealTimers();
    }
  });
  it('改安床时辰要复核入宅意见，保留历史版，改过的意见不再提示', () => {
    const a = { itemId: 'banjia', date: '2027-01-23', hour: '丑时', note: '辰时再安床' };
    const b = { itemId: 'anchuang', date: a.date, hour: '辰时', note: '' };
    const old = [a, b];
    const now = { ...b, hour: '巳时' };
    expect(retainedNotes(old, [a, now])).toEqual([a]);
    expect(retainedNotes(old, [a])).toEqual([a]);
    expect(retainedNotes(old, [a, b])).toEqual([]);
    expect(retainedNotes(old, [{ ...a, note: '巳时再安床' }, now])).toEqual([]);
    expect(old[1].hour).toBe('辰时');
  });
  it('无法读取原档时，新增和删除都不会覆盖原数据', () => {
    const c = newCommission('baobao', '2027-02');
    localStorage.setItem('huangli.pro.v1', '{');
    expect(saveCommission(c)).toBe(false);
    expect(deleteCommission(c.id)).toBe(false);
    expect(localStorage.getItem('huangli.pro.v1')).toBe('{');
  });
  it('删除写入失败时保留委托，可以重试', () => {
    const c = newCommission('baobao', '2027-02');
    expect(saveCommission(c)).toBe(true);
    const fail = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('full'); });
    try {
      expect(deleteCommission(c.id)).toBe(false);
      expect(loadCommissions()[0].id).toBe(c.id);
    } finally { fail.mockRestore(); }
    expect(deleteCommission(c.id)).toBe(true);
    expect(loadCommissions()).toHaveLength(0);
  });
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
    fireEvent.click(view.getByRole('button', { name: '改成替客户出单' })); // 第三十三批：单子页里不再摆一组单选，只留一句「自己家用的单子。改成替客户出单」
    const office = view.container.querySelector<HTMLInputElement>('#pro-office')!;
    office.scrollIntoView = vi.fn();
    fireEvent.click(view.getAllByRole('button').find((b) => /^请填写馆号/.test(b.textContent!.replace(/[\u200b\u2060]/g, '')))!);
    expect(document.activeElement).toBe(office);
  });

  const check = (first: string, second: string, date = '2027-01-23') =>
    timeOrderWarnings('ruzhai', (id) => id === 'banjia' ? { hour: first, date: '2027-01-23' } : id === 'anchuang' ? { hour: second, date } : undefined); // 第十一轮 r16-10：入宅日课多了签约、交房
  it('入宅与安床同日，明确倒序的时辰、钟点才提示，保留地方习俗', () => {
    expect(check('午時（11–13點）', '辰时')[0].text).toContain('安床（辰时）早于入宅（午时）');
    expect(check('11:30', '8点')[0].text).toContain('可保留');
    expect(check('午时', '辰时', '2027-01-24')).toEqual([]);
    expect(check('辰时', '午时')).toEqual([]);
    expect(check('午时', '午时')).toEqual([]);
    expect(check('午时', '另定')).toEqual([]);
    expect(check('午时', '')).toEqual([]);
  });

  it('明确的中文钟点和 24 小时钟点共用排序、时柱和交节判断，不猜含混的写法', () => {
    expect(check('午时', '早上八点')[0].text).toContain('安床（早上八点）早于入宅（午时）');
    expect(check('上午八点半', '08:15')).toHaveLength(1);
    expect(check('午时', '下午两点')).toEqual([]);
    expect(proTime('晚上八點半')).toEqual({ zhi: '戌', hm: [20, 30] });
    for (const hour of ['早上八点', '08:00', '上午8點半']) expect(siZhu('2027-01-23', hour)).toContain('甲辰时');
    expect(siZhu('2027-02-04', '上午九点半')).toBe(siZhu('2027-02-04', '巳时（09:30）'));
    for (const hour of ['辰时或午时', '辰时（13–15点）', '辰时（14:30）', '早上八点左右', '晚上十二点', '8:60', '下午14点']) {
      expect(proTime(hour)).toBeNull();
      expect(siZhu('2027-01-23', hour)).toEqual(siZhu('2027-01-23'));
    }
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
