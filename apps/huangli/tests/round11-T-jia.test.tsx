// @vitest-environment jsdom
/** 第十一轮 T 组：「我家」表单两处丢资料（r37-2 生日归错人、r40-1 第一次点「保存」没存上，后者的测试在 round15-pr6-jia）与长辈农历生日（r37-1）。生日虚构。 */
import { beforeEach, afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { JiaCard } from '../src/ui/JiaCard';
import { familyBirths } from '../src/services/remind';
import { sanitizeJia } from '../src/services/jia';
import { lunarBirthdays } from '../src/domain/lunarNext';

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(cleanup);
const saved = () => JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets.at(-1);
const btn = (name: string) => screen.getByRole('button', { name });
const birth = (v: string) => fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: v } });
const first = () => document.querySelector<HTMLInputElement>('.alm-jia-birth input')!;

it('先填自己的生日、再选已婚：问你是哪一方，没答也能存（D-0042 L04-10、L05-8）；答妻子，生日就归妻子，日期还在原处', () => {
  render(<JiaCard lite />);
  birth('1992-03-15');
  fireEvent.click(btn('已婚'));
  expect(document.body.textContent!.replace(/\s/g, '')).toMatch(/你是哪一方？.*选填；不选，刚才填的生日先记在丈夫那边/);
  expect((btn('保存') as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(btn('妻子'));
  expect([first().name, first().value]).toEqual(['nvBirth', '1992-03-15']);
  fireEvent.click(btn('丈夫')); // 点错了改回来，跟着搬
  expect([first().name, first().value]).toEqual(['birth', '1992-03-15']);
  fireEvent.click(btn('妻子'));
  fireEvent.click(btn('保存'));
  expect(saved()).toMatchObject({ nvBirth: '1992-03-15', self: '女' });
  expect(saved().birth).toBeUndefined();
});
it('替朋友填的：问刚才填的是哪一方，不把朋友记成「我」', () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, birth: '1990-01-01' }] }));
  render(<JiaCard />);
  fireEvent.click(screen.getAllByRole('button', { name: /再加一套/ })[0]);
  fireEvent.click(btn('朋友'));
  birth('1993-05-05');
  fireEvent.click(btn('准备结婚'));
  fireEvent.click(btn('新娘'));
  for (const b of screen.queryAllByRole('button', { name: /^在国内/ })) fireEvent.click(b); // 测试机在海外时要多答一句
  fireEvent.click(btn('保存'));
  expect(saved()).toMatchObject({ nvBirth: '1993-05-05', engaged: true });
  expect(saved().self).toBeUndefined();
});
it('长辈只记得农历月日也能存，进提醒；加进日历一次存五年，三十没有的月份取月底', () => {
  render(<JiaCard />);
  birth('1992-03-15');
  fireEvent.click(btn('＋ 加一位长辈'));
  fireEvent.change(screen.getByLabelText('长辈的称呼'), { target: { value: '婆婆' } });
  fireEvent.change(screen.getByLabelText('长辈的农历生日，月'), { target: { value: '5' } });
  expect(document.body.textContent).toContain('长辈的出生年或农历生日');
  fireEvent.change(screen.getByLabelText('长辈的农历生日，日'), { target: { value: '20' } });
  fireEvent.click(btn('保存'));
  expect(saved().elders).toEqual([{ name: '婆婆', year: 0, lunar: '5-20' }]);
  expect(sanitizeJia(saved())!.elders).toEqual([{ name: '婆婆', year: 0, lunar: '5-20' }]);
  const b = familyBirths(saved()).filter(([n]) => n === '婆婆').map(([n, d]): [string, string] => [n, d]);
  const xs = lunarBirthdays(b, '2026-12-22', 5);
  expect(xs.map((x) => x.date.slice(0, 4))).toEqual(['2027', '2028', '2029', '2030', '2031']);
  expect(xs[0]).toEqual({ name: '婆婆', date: '2027-06-24', lunar: '五月二十' });
});
