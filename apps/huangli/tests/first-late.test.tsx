/** 首屏瘦身（2026-12-27）里不看包也要对的几件：没取到以前先给的话和取到后一样、缺一样都不行。 */
import { render } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { skipPlain } from '../src/domain/nearBest';
import { skipDays } from '../src/services/ahead';
import { eager, ownStuff } from '../src/services/startup';
import * as rules from '../src/ui/pickRules';

beforeEach(() => localStorage.clear());

it('没资料的人，选日子先给的「不推哪几天」和全的那一份一样', () => {
  for (const e of ['banjia', 'zhuangxiu', 'chuxing', 'titou', 'jiaqu', 'kaiye', 'anzang'] as const) for (const from of ['2026-12-01', '2027-01-01', '2027-06-01']) {
    const off = (d: string) => /-0[1-3]$/.test(d);
    expect(skipPlain(e, from, off), `${e} ${from}`).toEqual(skipDays(e, from, {}, '2026-12-28', off));
  }
});

it('取到以后，每一样都换成真的', async () => {
  const [r, o] = await Promise.all([import('../src/ui/pickRulesReal'), import('../src/ui/pickOwnReal')]);
  await Promise.all([rules.loadRules(), rules.loadOwn()]);
  for (const [k, v] of [...Object.entries(r), ...Object.entries(o)]) expect((rules as Record<string, unknown>)[k], k).toBe(v);
  expect(rules.needOwn()).toBe(false);
});

it('只有取回来的黄历、上回看的哪件事，不算存过东西；填过、登录过的算', () => {
  for (const k of ['huangli.days.v2', 'huangli.last.v1', 'huangli.ent.last', 'huangli.shun.from', 'huangli.zt']) localStorage.setItem(k, '1');
  expect(ownStuff()).toBe(false);
  for (const k of ['huangli.jia.v2', 'huangli.picked.v1', 'wengua.auth.v1']) { localStorage.setItem(k, '1'); expect(ownStuff(), k).toBe(true); localStorage.removeItem(k); }
});

it('画完再取的排着队一块一块来；有人点开别的，先让它；排着的这时被用到，马上取', async () => {
  const { lazyRetry } = await import('../src/ui/shell'), { inTurn } = await import('../src/services/startup');
  const log: string[] = [], open: Record<string, () => void> = {};
  const slow = (n: string) => () => new Promise<never>((ok) => { log.push(n); open[n] = () => ok((() => null) as never); });
  const wait = (ms = 90) => new Promise((r) => setTimeout(r, ms));
  inTurn(slow('一')); inTurn(slow('二'));
  await wait();
  expect(log).toEqual(['一']);
  const Page = lazyRetry(slow('页'));
  void Page.preload(); // 点了别的页：不排队
  expect(log).toEqual(['一', '页']);
  open.一();
  await wait(150);
  expect(log).toEqual(['一', '页']); // 页还没到，二先等着
  open.页();
  await wait(150);
  expect(log).toEqual(['一', '页', '二']);
  const Soft = lazyRetry(slow('软'));
  const View = () => { Soft.useChunk(true, true); return null; };
  const v = render(<View />);
  await wait();
  expect(log).not.toContain('软'); // 二还没取完
  void Soft.preload();
  expect(log.at(-1)).toBe('软');
  v.unmount();
});

it('先摆着第一屏的，晚到的几块不排队：排队要多等几秒才换得上', () => {
  const g = globalThis as { __first?: { on?: boolean } };
  expect(eager()).toBe(false);
  g.__first = { on: true };
  expect(eager()).toBe(true);
  delete g.__first;
});
