import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportJia, importJia, loadStore, sanitizeJia, type JiaStore } from '../src/services/jia';
import { JiaCard } from '../src/ui/JiaCard';
import { exportText, importText, loadCommissions, newCommission, previewImport, saveCommission } from '../src/domain/pro';

const empty: JiaStore = { cur: 0, sets: [] };
const a = { name: '甲家', birth: '1992-02-29' };
const b = { name: '乙家', birth: '1988-03-09' };
const file = (sets: JiaStore['sets'], cur = 0) => exportJia({ cur, sets });
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

describe('换设备与重复导入', () => {
  it('两人资料恢复本人勾选，旧文件、无效值和单人资料不引入称谓', () => {
    for (const self of ['男', '女'] as const) {
      const text = file([{ ...a, nvBirth: b.birth, self }]);
      const saved = importJia(text, empty)!.store;
      expect(saved.sets[0].self).toBe(self);
      expect(importJia(text, saved)).toMatchObject({ added: 0, same: 1 });
    }
    expect(importJia(file([a]), empty)?.store.sets[0].self).toBeUndefined();
    expect(sanitizeJia({ ...a, self: '孩子' })?.self).toBeUndefined();
    expect(sanitizeJia({ ...a, self: '男', single: true })?.self).toBeUndefined();
  });
  it('空设备还原原先选中的一套，有本机资料时不切换', () => {
    expect(importJia(file([a, b], 1), empty)?.store.cur).toBe(1);
    expect(importJia(file([b]), { cur: 0, sets: [a] })?.store.cur).toBe(0);
  });
  it('同名不同生日保留两套，重复导入同一份备份不再新增', () => {
    const original = { cur: 0, sets: [a] };
    const text = file([{ ...b, name: a.name }]);
    const once = importJia(text, original)!;
    expect(once.store.sets.map((j) => j.name)).toEqual(['甲家', '甲家·2']);
    expect(importJia(text, once.store)).toMatchObject({ added: 0, same: 1 });
  });
  it('重名后缀已被其他资料占用时仍生成唯一称呼', () => {
    const result = importJia(file([{ ...b, name: a.name }]), { cur: 0, sets: [a, { name: '甲家·3', birth: '1973-01-21' }] })!;
    expect(new Set(result.store.sets.map((j) => j.name)).size).toBe(3);
  });
  it('无效公历日期不进入成人、孩子或丧事资料，闰日仍可导入', () => {
    for (const birth of ['2023-02-29', '2024-02-30', '2024-13-01', '2024-04-31', '0000-01-01']) {
      expect(sanitizeJia({ ...a, birth, nvBirth: a.birth, kids: [{ name: '孩子', birth }] })).toEqual({ name: a.name, nvBirth: a.birth });
      expect(importJia(exportJia({ cur: 0, sets: [a] }, { wang: birth }), empty)?.wang).toBeUndefined();
    }
  });
  it('只有丧事页资料也能导出、换机恢复', () => {
    const text = exportJia(empty, { wang: '1940-02-29', fen: '午' });
    expect(importJia(text, empty)).toMatchObject({ wang: '1940-02-29', fen: '午', added: 0 });
  });
  it('文件读取期间另一标签页刚保存的家庭资料不会丢', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [a] }));
    render(<JiaCard />);
    const other = { name: '丙家', birth: '1986-12-01' };
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 1, sets: [a, other] }));
    const input = screen.getByLabelText('导入我家资料');
    fireEvent.change(input, { target: { files: [{ text: async () => file([b]) }] } });
    await waitFor(() => expect(loadStore().sets.some((x) => x.name === b.name)).toBe(true));
    expect(loadStore().sets).toEqual([a, other, b]);
    expect(loadStore().cur).toBe(1);
  });
  it('单独的附加资料写入失败不能显示成功', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [a] }));
    render(<JiaCard />);
    const orig = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
      if (k === 'huangli.wang') throw new DOMException('full', 'QuotaExceededError');
      orig.call(this, k, v);
    });
    const text = exportJia({ cur: 0, sets: [a] }, { wang: '1940-02-29', fen: '午' });
    fireEvent.change(screen.getByLabelText('导入我家资料'), { target: { files: [{ text: async () => text }] } });
    await waitFor(() => expect(localStorage.getItem('huangli.fen')).toBe('"午"'));
    expect(document.body.textContent).toContain('过世的人的生日没存进这台设备');
    expect(document.body.textContent).not.toContain('生日、坟的朝向也已带过来');
  });
});

it('日课单预览后发生本机修改或存储已满，原委托不被覆盖', () => {
  const c = newCommission('ruzhai', '2027-01');
  const text = exportText([c]);
  const plan = previewImport(text, [])!;
  expect(saveCommission({ ...c, office: '已修改' })).toBe(true);
  expect(importText(plan)).toMatchObject({ changed: true, added: 0, ok: false });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
  expect(importText(text, true)).toMatchObject({ added: 0, ok: false });
  expect(loadCommissions()[0].office).toBe('已修改');
});

it('同一份文件有坏日期时保留其他人并报告缺失项', () => {
  const text = file([{ ...a, nvBirth: '1991-02-29', kids: [{ name: '甲', birth: '2020-11-31' }] }, b]);
  expect(importJia(text, empty)).toMatchObject({ added: 2, invalidDates: 2, store: { sets: [a, b] } });
});

it('选中文件后开始编辑，读取完成也不能覆盖草稿', async () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [a] }));
  render(<JiaCard />);
  const input = screen.getByLabelText('导入我家资料') as HTMLInputElement;
  let finish!: (text: string) => void;
  const pending = new Promise<string>((resolve) => { finish = resolve; });
  fireEvent.change(input, { target: { files: [{ text: () => pending }] } });
  const name = screen.getByLabelText('这份资料叫什么') /* 复审 g2-67 */ as HTMLInputElement;
  fireEvent.change(name, { target: { value: '临时草稿' } });
  expect(input.disabled).toBe(true);
  finish(file([b]));
  await waitFor(() => expect(document.body.textContent).toContain('导入已暂停'));
  expect(name.value).toBe('临时草稿');
  expect(loadStore().sets).toEqual([a]);
});

it('八种日课单都能在新设备恢复并在重复导入时去重', () => {
  const types = ['marriage', 'ruzhai', 'zaozang', 'kaiye', 'zhuangxiu', 'kaidian', 'baobao', 'sangshi'] as const;
  const text = exportText(types.map((type, i) => ({ ...newCommission(type, '2027-01'), id: '20270101-000' + i })));
  expect(importText(text)).toMatchObject({ ok: true, added: 8 });
  expect(loadCommissions().map((c) => c.type).sort()).toEqual([...types].sort());
  expect(importText(text)).toMatchObject({ added: 0 });
});
