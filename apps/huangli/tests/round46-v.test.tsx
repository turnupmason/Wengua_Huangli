/** @vitest-environment jsdom */
// 看 iPhone 截图改的几处（f33-31）
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { leadHour } from '../src/domain/decisive';
import { rowSay } from '../src/domain/pickCard';
import { HourClock } from '../src/ui/HourViews';
import { toldAs } from '../src/ui/tidy';

afterEach(cleanup);
const Z = [...'子丑寅卯辰巳午未申酉戌亥'], hs = (...z: string[]) => z.map((zhi) => ({ zhi }));

it('几个都能用的时辰，先说卡上推荐的那个（清单 9）', () => {
  expect(leadHour('titou', hs('戌', '未', '巳'))?.zhi).toBe('未');
  expect(leadHour('chuxing', hs('卯', '戌', '巳'))?.zhi).toBe('巳');
  expect(leadHour('chuxing', hs('卯', '戌'))?.zhi).toBe('卯');
  expect(leadHour('jiaqu', hs('戌', '未'))?.zhi).toBe('戌');
  expect(leadHour('titou', [])).toBeUndefined();
});

it('没办成的回话算出错，办成的不算（清单 53）', () => {
  expect(['没能复制，再点一次试试。', '手机存满了，没存上。', '已复制，发给家人就行。', '记下了'].map(toldAs)).toEqual(['alert', 'alert', 'status', 'status']);
});

it('标签已写「就是今天」，后面不再说一遍（清单 27）', () => {
  const o = { today: '2026-12-24', month: '2026-12', weekend: () => false } as unknown as Parameters<typeof rowSay>[1];
  const row = (tag: string) => ({ day: { date: '2026-12-24', tier: '平' }, tags: [tag] }) as unknown as Parameters<typeof rowSay>[0];
  expect(rowSay(row('就是今天'), o).match(/就是今天/g)).toHaveLength(1);
  expect(rowSay(row('离得最近'), o)).toBe('离得最近，就是今天');
});

it('交节那天，后半段能用的那格钟点从交节写起，不另贴标签把整排撑高；冲人的照旧标出来（清单 4、61）', () => {
  const hours = Z.map((zhi, i) => ({ zhi, range: `${(2 * i + 23) % 24}–${2 * i + 1} 点`, verdict: '大吉', good: [], bad: [], ref: [], other: [], dao: '黄道', yi: '', notes: [zhi === '亥' ? '交节注意：这个时辰有一部分在北京时间 22:10 交小寒之前，仍属上个月' : '交节注意：这个时辰在北京时间 22:10 交小寒之前，仍属上个月'] })) as unknown as ZiliaoHour[];
  const last = (c: HTMLElement) => c.querySelector('.zl-clock li:last-child')!;
  const a = render(<HourClock hours={hours} caption="" />).container;
  expect(last(a).querySelector('span')!.textContent).toBe('22:10 起');
  expect(a.querySelectorAll('.zl-now, li.is-pre')).toHaveLength(0);
  const b = render(<HourClock hours={hours} caption="" chong={new Map([['亥', '你']])} />).container;
  expect(last(b).querySelector('.zl-now')!.textContent).toBe('冲你');
  expect(last(b).querySelector('span')!.textContent).toBe('21–23');
});
