// @vitest-environment jsdom
/**
 * 第三十三批第 4 组：日课单和打印。不改任何一天的等级，不改定稿里的内容。
 * 客户单一张纸一个线框、一件一块；馆号、致谁在上，签名、盖章处、哪天择的在下；排不下一页才收紧。
 * 资料均为虚构。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { eventMonth } from '../server/almanac';
import { finalize, newCommission, type Commission, type KeTypeId } from '../src/domain/pro';
import { cellsOf, unitsOf } from '../src/domain/redSheetImage';
import { ProView } from '../src/ui/ProView';
import { clientFit } from '../src/ui/printFit';

beforeEach(() => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T02:00:00Z') }); });
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); vi.unstubAllGlobals(); });

/** 定好稿的一张单子，照地址直接打开它的客户单或核对单。 */
function sheet(type: KeTypeId, choices: Commission['choices'], over: Partial<Commission> = {}, kind: 'client' | 'master' = 'client') {
  const c = finalize({ ...newCommission(type, '2027-01'), id: '20261224-0001', office: '某某堂', master: '某师傅', client: '甲先生（虚构）', items: Object.keys(choices), choices, ...over },
    (id, date) => eventMonth(date.slice(0, 7), id === 'banjia' ? 'banjia' : 'anchuang').days.find((d) => d.date === date)! as never);
  localStorage.setItem('huangli.pro.v1', JSON.stringify([c]));
  return render(<ProView query={`c=${c.id}&print=${kind}&v=1`} entitlement="member" onRetryEntitlement={() => {}} />).container.querySelector('.print-sheet')!;
}
const plain = (el: Element | null) => (el?.textContent ?? '').replace(/[\u2060\u200b]/g, '');
const RU = { banjia: { date: '2027-01-08', hour: '巳时' } }, TWO = { ...RU, anchuang: { date: '2027-01-14', hour: '' } };

describe('客户单（横排）', () => {
  it('馆号、标题、致谁在上；签名横线、盖章处、哪天择的在落款；表头不再夹一行日期', () => {
    const el = sheet('ruzhai', TWO);
    expect(el.className).toMatch(/ps-client ps-card/);
    expect(plain(el.querySelector('header .ps-office'))).toBe('某某堂');
    expect(plain(el.querySelector('header .ps-to'))).toBe('致 甲先生（虚构）');
    expect(el.querySelector('thead .ps-running')).toBeNull();
    const foot = el.querySelector('footer')!;
    expect(plain(foot.querySelector('.ps-date'))).toBe('2026年12月24日择');
    expect(foot.querySelector('.ps-by .ps-line')).toBeTruthy();
    const seal = foot.querySelector('.ps-seal')!;
    expect([seal.textContent, seal.getAttribute('aria-label')]).toEqual(['印', '盖章处']);
  });
  it('一两件放大一号，一件再大一号；三件以上不放大；「时辰另定」写全', () => {
    expect(sheet('ruzhai', RU).className).toMatch(/ps-big ps-one/);
    cleanup();
    const two = sheet('ruzhai', TWO);
    expect(two.className).toMatch(/ps-big(?! ps-one)/);
    expect([...two.querySelectorAll('td[data-k="时辰"]')].map(plain)).toEqual(['巳时（9–11 点，上午）', '时辰另定']);
  });
  it('家用版没有择日师、签名、盖章处；有安葬的挂白事的颜色', () => {
    const el = sheet('ruzhai', RU, { home: true, office: '', master: '' });
    expect(el.className).toMatch(/ps-home/);
    expect(el.querySelector('.ps-by, .ps-line, .ps-seal')).toBeNull();
    cleanup();
    expect(sheet('zaozang', { anzang: { date: '2027-01-11', hour: '' } }).className).toMatch(/ps-mourn/);
  });
  it('排得下照平常的；排不下收紧；收紧还排不下的不撑满，照常分页（一页按信纸的高算）', () => {
    expect([clientFit(0.6, 0.5), clientFit(0.95, 0.9), clientFit(1.2, 1.1)]).toEqual(['asis', 'tight', 'long']);
  });
});

it('核对单还是表格，不挂客户单的排法；一条一条的记号单独一格，折下来的字对齐', () => {
  const el = sheet('ruzhai', TWO, {}, 'master');
  expect(el.className).toMatch(/ps-check/);
  expect(el.className).not.toMatch(/ps-card|ps-client/);
  const li = [...el.querySelectorAll('.ps-li')];
  expect(li.length).toBeGreaterThan(3);
  for (const x of li) expect(x.querySelector('i')!.textContent).toMatch(/^[✓✕·]$/);
  expect(li.map(plain).filter((x) => /已查/.test(x)).every((x) => /^✓ 已查/.test(x))).toBe(true);
});

it('竖排：农历日期不拆到两栏（「农历冬月｜十六」）', () => {
  expect(unitsOf(cellsOf('农历冬月十六　四柱')).map((u) => u.join(''))).toEqual(['农历冬月十六', '　', '四', '柱']);
});
