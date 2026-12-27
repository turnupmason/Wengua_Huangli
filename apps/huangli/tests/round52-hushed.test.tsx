// @vitest-environment jsdom
/** 求助的原话：权重表点进格子才取，没取到先等、取不到也给电话；原话不进账号、不进文件（自己勾了才带）；早先存下的客户称呼再定一版不印。 */
import { readFileSync } from 'node:fs';
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** 认不出词、要看口气的半句；平常的一句也要看口气。 */
const HALF = '想挑个安静的日子 把自己', LIFE = '不想活了 哪天走好';
const tels = () => document.querySelectorAll('a[href^="tel:"]').length;
beforeEach(() => { localStorage.clear(); vi.resetModules(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); vi.doUnmock('../src/domain/qiuzhuScore'); });

describe('权重表', () => {
  /** 表由测试放行：open(true) 取到，open(false) 取不到。 */
  async function field(keep: boolean) {
    let open!: (ok: boolean) => void;
    const gate = new Promise<boolean>((r) => { open = r; });
    vi.doMock('../src/domain/qiuzhuScore', async (real) => { if (!(await gate)) throw new Error('断网'); return real(); });
    const { Say } = await import('../src/ui/Say'), saved: string[] = [];
    const Form = () => { const [v, set] = useState(''); return <form onSubmit={(e) => e.preventDefault()}><Say keep={keep} value={v} onValue={set}>{(box, help) => <><label>备注<input {...box} /></label>{help}</>}</Say><button type="button" onClick={() => saved.push(v)}>记下</button></form>; };
    render(<Form />);
    const box = screen.getByLabelText('备注') as HTMLInputElement;
    fireEvent.focus(box);
    return { open, saved, box, type: (t: string) => fireEvent.change(box, { target: { value: t } }), press: () => fireEvent.click(screen.getByRole('button', { name: '记下' })) };
  }
  it('没取到就按「记下」：等取到判完再存；留在本机的照存，电话出来', async () => {
    const f = await field(true);
    f.type(HALF); f.press();
    expect(f.saved).toEqual([]);
    await act(async () => { f.open(true); });
    await waitFor(() => expect(f.saved).toEqual([HALF]));
    expect(tels()).toBeGreaterThan(0);
    const { fieldHelp } = await import('../src/domain/fieldHelp');
    expect(fieldHelp(HALF)).toBe('ask'); // 判过的，以后不等表也认得
    expect(JSON.stringify({ ...localStorage })).not.toContain('安静');
  });
  it('不该交出去的那种格子：不替他按，先看电话；字还在', async () => {
    const f = await field(false);
    f.type(HALF); f.press();
    await act(async () => { f.open(true); });
    await waitFor(() => expect(tels()).toBeGreaterThan(0));
    await new Promise((r) => setTimeout(r, 80));
    expect([f.saved, f.box.value]).toEqual([[], HALF]);
    f.press(); expect(f.saved).toEqual(['']);
  });
  it('取不到：字不丢，照样给电话，能存', async () => {
    const f = await field(true);
    f.type(HALF); f.press();
    await act(async () => { f.open(false); });
    await waitFor(() => expect(f.saved).toEqual([HALF]));
    expect([f.box.value, tels() > 0]).toEqual([HALF, true]);
  });
  it('平常的话不等表', async () => { const f = await field(false); f.type('给爷爷送饭'); f.press(); expect(f.saved).toEqual(['给爷爷送饭']); });
  it('首屏的东西都不直接带着表：只许推算、解梦那几块引', () => {
    expect(readFileSync('src/domain/fieldHelp.ts', 'utf8')).not.toMatch(/^import .*qiuzhuScore/m);
  });
  it('早先存下的，空闲时补判一遍', async () => {
    localStorage.setItem('huangli.shun.v1', JSON.stringify({ '2026-12-20': { v: -1, n: HALF } }));
    const { fieldHelp, hushKept } = await import('../src/domain/fieldHelp');
    expect(fieldHelp(HALF)).toBeNull();
    expect(await hushKept()).toBe(true);
    expect(fieldHelp(HALF)).toBe('ask');
    expect(await hushKept()).toBe(false);
  });
});

describe('原话只留在这台设备', () => {
  const put = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
  const get = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
  const fill = () => {
    put('huangli.shun.v1', { '2026-12-20': { v: -1, n: LIFE }, '2026-12-21': { v: 1, n: '孩子考得好' } });
    put('huangli.family.v1', [{ id: 'a', kind: 'birth', name: '妈妈', m: 3, d: 5 }, { id: 'b', kind: 'other', name: LIFE, m: 4, d: 6, from: '2026-04-06' }]);
    put('huangli.kept.v1', { quiet: [{ name: LIFE, date: '2027-03-01' }], next: [{ name: '交房租', date: '2027-02-01' }] });
    put('huangli.picked.v1', { banjia: '2027-01-23' }); put('huangli.picked.info.v1', { 'banjia|2027-01-23': { n: LIFE } });
  };
  it('账号那一份没有原话；账号里回来的，本机原话不动', async () => {
    const { readLocalItems, writeLocalItems } = await import('../src/services/keep');
    fill();
    const up = readLocalItems('home');
    expect(JSON.stringify([...up])).not.toContain('不想活');
    expect(JSON.stringify([...up])).toContain('妈妈');
    const id = '["picked","banjia","2027-01-23"]';
    expect(up.get(id)).toEqual({});
    expect(writeLocalItems(new Map([[id, { j: '爸妈家' }]]))).toEqual([]); // 另一台改过、存上来的
    expect(get('huangli.picked.info.v1')['banjia|2027-01-23']).toMatchObject({ n: LIFE, j: '爸妈家' });
    expect(get('huangli.family.v1')).toHaveLength(2);
  });
  it('文件默认写「一句话」，拿回来不盖掉本机原话、不多添；新手机上看得到有这么一天', async () => {
    const { exportAll, heldBack, readKeepFile, takeBack } = await import('../src/services/keep');
    fill();
    const before = { ...localStorage }, file = exportAll();
    expect(heldBack()).toBe(4);
    expect(file).not.toContain('不想活');
    expect(takeBack(readKeepFile(file)!).notes).toEqual(['这些这台设备上都有了，没有重复加']);
    for (const k of ['shun', 'family', 'kept', 'picked.info']) expect([k, localStorage.getItem(`huangli.${k}.v1`)]).toEqual([k, before[`huangli.${k}.v1`]]);
    localStorage.clear();
    takeBack(readKeepFile(file)!);
    expect(get('huangli.shun.v1')['2026-12-20'].n).toBe('一句话');
    expect(get('huangli.kept.v1').quiet).toEqual([{ name: '一句话', date: '2027-03-01' }, { name: '一句话', date: expect.stringMatching(/-04-06$/) }]);
    expect(get('huangli.kept.v1').next[0].name).toBe('交房租');
  });
  it('自己勾了才带原话；先拿了不带的、再拿带的，换得回来', async () => {
    const { exportAll, readKeepFile, takeBack } = await import('../src/services/keep');
    fill();
    const plain = exportAll(), raw = exportAll(true);
    expect(raw.match(/不想活/g)).toHaveLength(4);
    localStorage.clear();
    takeBack(readKeepFile(plain)!); takeBack(readKeepFile(raw)!);
    expect([get('huangli.shun.v1')['2026-12-20'].n, get('huangli.kept.v1').quiet[0].name]).toEqual([LIFE, LIFE]);
  });
  it('屏上：没有这种话的不多一项；有的写明不带，勾了说清谁都看得到', async () => {
    const { KeepView } = await import('../src/ui/KeepPanel');
    put('huangli.shun.v1', { '2026-12-21': { v: 1, n: '孩子考得好' } });
    render(<KeepView />);
    expect(screen.queryByLabelText(/连原话一起存/)).toBeNull();
    cleanup(); fill(); render(<KeepView />);
    const box = screen.getByLabelText(/连原话一起存/) as HTMLInputElement, says = () => document.body.textContent!.replace(/[\s\u2060\u200b]/g, '');
    expect(box.checked).toBe(false);
    expect(says()).toMatch(/有4句比较私人的话，默认不放进文件，只留在这台设备上。要带走，就勾上/);
    fireEvent.click(box);
    expect(says()).toMatch(/谁拿到这个文件都看得到/);
  });
});

describe('早先存下的客户称呼', () => {
  it('再定一版当没填；定过的那版不动；没改别的不催他再定；单子名字里没有原话', async () => {
    const { finalize, newCommission, orderTitle, sameAsFinal } = await import('../src/domain/pro');
    const c0 = { ...newCommission('ruzhai', '2027-01', new Date('2026-12-26T04:00:00Z')), office: '某某堂', master: '某师傅', client: '甲先生', items: ['banjia'], choices: { banjia: { date: '2027-03-06', custom: true, note: '虚构' } } };
    const v1 = finalize(c0 as never, () => null).finals[0];
    expect(v1.client).toBe('甲先生');
    const old = { ...c0, client: LIFE, finals: [{ ...v1, client: LIFE }] } as never;
    expect(sameAsFinal(old, { ...v1, client: LIFE })).toBe(true);
    const next = finalize(old, () => null);
    expect(next.finals.map((v) => v.client)).toEqual([LIFE, '']);
    expect(orderTitle(next)).not.toContain('不想活');
    expect(sameAsFinal(next, next.finals[1])).toBe(true);
  });
});
