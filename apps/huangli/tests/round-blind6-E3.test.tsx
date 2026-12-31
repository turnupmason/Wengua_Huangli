/** 盲审第六轮 字母 E3：今日、分享弹层、过年安排剩下的小毛病。资料全是虚构的。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { leafOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { JIAZI } from '../src/domain/ganzhi';
import { guonian, guonianNext } from '../src/domain/guonian';
import { seasons } from '../src/domain/season';
import { plus } from '../src/domain/familyDays';
import { commonSearch } from '../src/domain/searchCommon';
import { yinFolk } from '../src/ui/common';
import { SharePreview, ShareButtons } from '../src/ui/ShareButtons';
import { ShareBar } from '../src/ui/dianji/toolKit';

beforeEach(() => {
  localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T10:05:00+08:00') });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const btn = (t: string) => [...document.querySelectorAll('button')].find((b) => b.textContent!.replace(/[\u2060\u200b\s›]/g, '') === t);

it('过年安排有年廿八洗邋遢，写明是哪里的习俗；首页倒数、提醒不拿它打头', () => {
  const x = guonian('2026-12-30').rows.find((s) => s.name === '年廿八')!;
  expect(x.date).toBe('2027-02-04');
  expect(x.what).toMatch(/广东.*洗邋遢.*北方多在廿四/);
  expect(guonianNext('2027-02-03')).toBe('除夕还有 2 天');
  expect(seasons('2026-12-30').some((s) => s.name === '年廿八')).toBe(false);
});
it('换成古书那句的几天，第几候照样有（x49f-6）', () => {
  expect(leafOf('2026-12-22').wu).toMatchObject({ k: '冬至', hou: expect.stringMatching(/^冬至/) });
  expect(leafOf('2026-12-30').wu!.hou).toBeUndefined();
});
it('寅日碰上尾牙、小年、清明，说照习俗祭拜；平常的寅日不说', () => {
  const f = (ganzhi: string, lunarLabel: string, jieqi = '') => yinFolk({ ganzhi, lunarLabel, jieqi, festival: '' });
  expect(f('甲寅', '腊月十六')).toBe('（尾牙照习俗祭拜，不论这条）');
  expect(f('甲寅', '六月十六')).toBe('（做牙的日子照习俗祭拜，不论这条）');
  expect(f('甲寅', '二月廿九', '清明')).toBe('（清明照习俗祭拜，不论这条）');
  expect([f('甲寅', '六月十一'), f('甲子', '腊月十六')]).toEqual(['', '']);
});
it('方位里《诹吉便览》的贵神，六十天和录入的书对得上（x49f-8）', () => {
  const book = Object.fromEntries((JSON.parse(readFileSync('../../docs/sources/data/B066-zhuji.json', 'utf8')).days as { day: string; guishen: string }[]).map((x) => [x.day, x.guishen]));
  for (let i = 0; i < 60; i++) {
    const d = plus('2026-12-16', i), gz = leafOf(d).ganzhi; // 甲子日起
    expect(gz).toBe(JIAZI[i]);
    expect(`${todayZiliao(d).sections.find((s) => s.id === 'fangwei')!.rows.find(([k]) => k === '贵神·诹吉便览')![1].split('（')[0]}方`, gz).toBe(book[gz]);
  }
});
it('周日搜「这周」，按钮写下周（x57m-8）', () => {
  const say = () => commonSearch('这周', new Date())?.go?.find((g) => g.href === '#/zhou')?.label;
  expect(say()).toBe('看这一周怎么安排');
  vi.setSystemTime(new Date('2027-01-03T10:05:00+08:00'));
  expect(say()).toBe('看下周怎么安排');
});
it('「分享这天」的预览里能复制文字；没给文字的不出这颗（x58f-4）', async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const image = async () => new File(['x'], 'a.png', { type: 'image/png' });
  const open = async (text?: () => string) => { cleanup(); render(<><SharePreview /><ShareButtons quick="分享这天" image={image} text={text} /></>); fireEvent.click(btn('分享这天')!); await waitFor(() => expect(btn('关闭')).toBeTruthy()); };
  await open();
  expect(btn('复制文字')).toBeUndefined();
  await open(() => '搬家：1月9日');
  fireEvent.click(btn('复制文字')!);
  await waitFor(() => expect(document.querySelector('.share-preview-tip')!.textContent).toContain('文字已复制'));
  expect(writeText).toHaveBeenCalledWith('搬家：1月9日');
  writeText.mockRejectedValueOnce(new Error('denied'));
  fireEvent.click(btn('复制文字')!);
  await waitFor(() => expect(document.querySelector('.share-preview-tip')!.textContent).toContain('没能复制'));
});
it('推算结果换了，「已复制」不留着（x30f-13）', async () => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => {} } });
  const bar = (big: string) => <ShareBar tool="小六壬" big={big} lines={['照常办']} path="xiaoliuren" />;
  const r = render(bar('大安'));
  fireEvent.click(btn('复制文字')!);
  await waitFor(() => expect(document.body.textContent).toContain('已复制'));
  r.rerender(bar('速喜'));
  expect(document.body.textContent).not.toContain('已复制');
});
