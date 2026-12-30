// 2026-12-14 交互自查：坏的导入文件不白屏、能删；「已定此日」再点取消；换日子师傅意见照留；不是会员时不自相矛盾。资料均为虚构。
import { fireEvent, render, within } from '@testing-library/react';
import * as api from '../src/services/api';
import { exportText, finalize, loadCommissions, newCommission, previewImport, importText, sanitizeImport, saveCommission, type Commission } from '../src/domain/pro';
import { ProView } from '../src/ui/ProView';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

const base = () => ({ ...newCommission('marriage', '2027-01'), office: '某某堂', master: '某师傅', client: '甲先生、乙女士（虚构）' });
const badFinal = { version: 1, at: '2026-12-01T00:00:00Z', ruleset: 'x', timeBasis: 'x', office: '', master: '', client: '', couple: null, print: { client: true, couple: true },
  items: [{ itemId: 'jiaqu', label: '嫁娶', ancient: '嫁娶', date: '2027-01-23', hour: '', dateSource: '规则候选', hourSource: '未选', judged: { level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '腊月十六', jianchu: '成' }, note: '' }] };

describe('导入文件里层看不懂', () => {
  it('去掉看不懂的栏位、说出来，整份照收；页面打得开', () => {
    const bad = { ...base(), family: '甲', couple: { bride: 5, groom: '午', groomGz: '甲子' }, choices: { jiaqu: { date: 'garbage', note: '留着' }, anchuang: { date: '2027-02-30' } }, finals: [badFinal] };
    const plan = previewImport(JSON.stringify({ commissions: [bad] }), [])!;
    const row = plan.rows[0];
    expect(row.status).toBe('新增');
    expect(row.fixed).toEqual(expect.arrayContaining(['家人', '新人生肖、生年', '嫁娶（迎亲）定的日子', '安床定的日子', '定稿']));
    const f = row.file!;
    expect(f.family).toBeUndefined();
    expect(f.couple).toEqual({ groom: '午' }); // 甲子不是午年，生年也去掉
    expect(f.choices.jiaqu).toEqual({ note: '留着' });
    expect(f.finals).toEqual([]);
    expect(importText(plan)!.ok).toBe(true);
    const c = loadCommissions()[0];
    const view = render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
    expect(view.container.querySelector('.alm-pagehead h2')!.textContent!.replace(/[\u200b\u2060]/g, '')).toBe(c.client); // 标题按标点折行，里头有看不见的折行点
  });

  it('正常导出的委托原样收，不报看不懂', () => {
    const c = finalize({ ...base(), couple: { bride: '子', groom: '午', groomGz: '庚午' }, items: ['nacai'], choices: { nacai: { date: '2027-01-20', hour: '巳时', reasons: ['理由'] } } }, () => null);
    expect(sanitizeImport(c)).toEqual({ c, dropped: [] });
    expect(previewImport(exportText([c]), [])!.rows[0].fixed).toBeUndefined();
  });

  it('定稿第 2 版缺干支：只收第 1 版（版次不跳号）', () => {
    const v1 = { ...badFinal, items: [{ ...badFinal.items[0], judged: { ...badFinal.items[0].judged, ganzhi: '庚子' } }] };
    const { c, dropped } = sanitizeImport({ ...base(), finals: [v1, { ...badFinal, version: 2 }] } as unknown as Commission);
    expect(c.finals.map((v) => v.version)).toEqual([1]);
    expect(dropped).toEqual(['第 2 版起的定稿']);
  });

  it('本机已存的坏委托：不白屏，可返回、可删（可撤回）', () => {
    const c = { ...base(), couple: { bride: 5, groom: '' } } as unknown as Commission;
    localStorage.setItem('huangli.pro.v1', JSON.stringify([c]));
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const view = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
      expect(view.getByRole('heading', { name: '这份委托打不开' })).toBeTruthy();
      expect(view.getByRole('button', { name: '返回列表' })).toBeTruthy();
      fireEvent.click(view.getByRole('button', { name: '删掉这份委托' }));
      fireEvent.click(view.getByRole('button', { name: '确定删掉' }));
      expect(loadCommissions()).toEqual([]);
    } finally {
      err.mockRestore();
    }
  });
});

describe('定日', () => {
  it('再点「已定此日」取消；换日子师傅意见照留', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T12:00:00Z'));
    const day = (date: string, ganzhi: string) => ({ date, ganzhi, lunarLabel: '腊月十六', jianchu: '成', level: '上吉' as const, reasons: [], cautions: [], ji: [] });
    const days = [day('2027-01-23', '庚子'), day('2027-01-25', '壬寅')];
    const events = vi.spyOn(api, 'fetchEvent').mockImplementation(async (month) => ({ days: month === '2027-01' ? days : [], nextGood: null, yearWarn: [] }));
    const basis = vi.spyOn(api, 'fetchBasis').mockResolvedValue({ rows: [], judged: days[0] });
    try {
      const c = { ...newCommission('ruzhai', '2027-01'), office: '某某堂', master: '某师傅', items: ['banjia'], choices: { banjia: { note: '某师傅的意见' } } };
      saveCommission(c);
      const view = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
      const panel = within(view.container.querySelector<HTMLElement>('#pro-item-banjia')!);
      const card = async (d: string) => within((await view.findByText((_, el) => el?.id === `cand-banjia-${d}`)) as HTMLElement);
      fireEvent.click((await card('2027-01-23')).getByRole('button', { name: /^定为此日/ }));
      expect(loadCommissions()[0].choices.banjia.date).toBe('2027-01-23');
      // 第三十三批：定了就只留定好的那天，别的候选点「换一天」再列出来
      expect(view.container.querySelector('#cand-banjia-2027-01-25')).toBeNull();
      fireEvent.click(panel.getByRole('button', { name: '换一天' }));
      expect(panel.getByRole('button', { name: '不换了' })).toBeTruthy();
      fireEvent.click((await card('2027-01-25')).getByRole('button', { name: /^定为此日/ }));
      expect(loadCommissions()[0].choices.banjia).toMatchObject({ date: '2027-01-25', note: '某师傅的意见' });
      fireEvent.click(panel.getByRole('button', { name: /^已定此日/ }));
      expect(loadCommissions()[0].choices.banjia.date).toBeUndefined();
      expect(loadCommissions()[0].choices.banjia.note).toBe('某师傅的意见');
    } finally {
      events.mockRestore();
      basis.mockRestore();
      vi.useRealTimers();
    }
  });
});

describe('不是会员', () => {
  it('定稿后没改：不说「待排期」「改动后定稿」', () => {
    const draft = { ...newCommission('ruzhai', '2027-01'), office: '某某堂', master: '某师傅', items: ['banjia'], choices: { banjia: { date: '2027-01-23' } } };
    const c = finalize(draft, () => null);
    saveCommission(c);
    for (const ent of ['free', 'checking', 'error'] as const) {
      const view = render(<ProView query={`c=${c.id}`} entitlement={ent} onRetryEntitlement={() => {}} />);
      const steps = view.getByRole('navigation', { name: '日课单步骤' });
      expect(steps.textContent).toContain('第 1 版');
      expect(view.getByRole('button', { name: '已定稿（第 1 版）' })).toBeTruthy();
      expect(view.container.textContent).not.toMatch(/待排期|改动后定稿/);
      view.unmount();
    }
  });
});

describe('从「我家」带入', () => {
  it('要换掉手填的先问；选回「不带入」还原', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '甲家', birth: '1980-05-05', shan: '子' }] }));
    const c = { ...newCommission('ruzhai', '2027-01'), zhuBirth: '1975-03-03' };
    saveCommission(c);
    const view = render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
    const pick = view.getByRole('combobox', { name: '从「我家」带入（选填）' }) as HTMLSelectElement;
    const opt = [...pick.options].find((o) => o.value && o.text.includes('带生日'))!;
    fireEvent.change(pick, { target: { value: opt.value } });
    expect(loadCommissions()[0].zhuBirth).toBe('1975-03-03');
    expect(view.getByRole('alert').textContent).toContain('宅主生日');
    fireEvent.click(view.getByRole('button', { name: '换成「我家」的' }));
    expect(loadCommissions()[0]).toMatchObject({ zhuBirth: '1980-05-05', shan: { shan: '子' } });
    fireEvent.change(pick, { target: { value: '' } });
    expect(loadCommissions()[0].zhuBirth).toBe('1975-03-03');
    expect(loadCommissions()[0].shan).toBeUndefined();
  });
});
