/**
 * 第三轮「待核实」核对后顺手改的显示（docs/feedback/2026-12-08-第三轮-待核实结论.md）。不改等级与基线。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { BirthInput } from '../src/ui/JiaCard';
import Tools from '../src/ui/dianji/Tools';
import { whole } from './whole';

// 合婚用的机读表直接读仓库 docs/
vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(path.resolve('../../docs', p), 'utf8') }),
}));

describe('O-08 生日框另用中文写一遍日期', () => {
  it('填了公历生日：框旁写「即 1990年5月6日」；没填不写', () => {
    const { rerender } = render(<BirthInput label="你的生日" value="1990-05-06" onChange={() => {}} />);
    expect(screen.getByText(whole('即 1990年5月6日'))).toBeTruthy();
    rerender(<BirthInput label="你的生日" value="" onChange={() => {}} />);
    expect(screen.queryByText(/^即 /)).toBeNull();
  });

  it('推算工具（古书论日）的日期框也写一遍', () => {
    render(<Tools id="riqi" />);
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2026-12-08' } });
    expect(screen.getByText(whole('即 2026年12月8日'))).toBeTruthy();
  });
});

// O-04②：合婚表单自己填的出生时刻可选出生地，先换成北京时间再推
describe('O-04② 合婚表单出生地', () => {
  it('纽约 1990-02-03 23:00 出生：换成北京时间是 2月4日 12:00，已过立春，生年算庚午', async () => {
    Element.prototype.scrollIntoView ??= () => {}; // jsdom 没有；结果出来时会滚过去
    render(<Tools id="hehun" />);
    const [md, fd] = [...document.querySelectorAll('input[type="date"]')];
    const [mt] = [...document.querySelectorAll('input[type="time"]')];
    fireEvent.change(md, { target: { value: '1990-02-03' } });
    fireEvent.change(fd, { target: { value: '1992-06-01' } });
    fireEvent.change(mt, { target: { value: '23:00' } });
    fireEvent.click(screen.getByRole('button', { name: '测算' }));
    expect(await screen.findByText(/男方属蛇，/)).toBeTruthy();
    fireEvent.change(screen.getByRole('combobox', { name: /男方的出生地/ }), { target: { value: 'America/New_York' } });
    expect(screen.getByText('换成北京时间是 2月4日 12:00，属马')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '测算' }));
    expect(await screen.findByText(/男方属马，/)).toBeTruthy();
  });
});
