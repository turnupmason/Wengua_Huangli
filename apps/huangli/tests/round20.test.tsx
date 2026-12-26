/** D-0045 第二批：r22–r30 八位点名的（八分线）。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { see, setup, tap, type Look } from './one-voice/kit';
import type { Jia } from '../src/services/jia';
import { isUnsure, helpKind } from '../src/domain/qiuzhu';
import { askPrivate, readAsks, seenAsk, writeAsks, type Ask } from '../src/domain/asks';
import { todayHoursPick } from '../src/domain/goodHours';
import { farOn } from '../src/services/talk';
import { fixDay } from '../src/services/homeLine';
import { homeSay } from '../src/domain/homeSay';
import { keepSaid } from '../src/services/pickArgs';
import { dreamThemes } from '../src/domain/dreamPlain';

beforeAll(setup);
beforeEach(() => localStorage.clear());
const at = (d: string, t = '09:00') => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T${t}:00+08:00`)); };
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');

it('两可的话先问，明白说轻生的照旧直接给热线，平常问事不拦', () => {
  for (const q of ['不想过了', '撑不住了', '這日子過不下去了', '太累了怎么办']) expect(isUnsure(q) || !!helpKind(q), q).toBe(true);
  for (const q of ['面试能过吗', '他会回我消息吗', '钥匙丢哪了', '今天加班吗']) expect(isUnsure(q), q).toBe(false);
  expect(isUnsure('不想活了')).toBe(false);
  expect(helpKind('不想活了')).toBe('life');
});
it('首页回头问：私话不抄原话，哪天露过记着', () => {
  const a: Ask = { q: '我们会不会分手', date: '2026-12-20', time: '09:00', gong: '大安' };
  expect(['我们会不会分手', '他是不是外面有人了', '要不要辞职'].filter((q) => !askPrivate(q))).toEqual([]);
  expect(askPrivate('钥匙丢哪了')).toBe(false);
  writeAsks([a]);
  for (const d of ['2026-12-21', '2026-12-21', '2026-12-22', '2026-12-23']) seenAsk(readAsks()[0], d);
  expect(readAsks()[0].s).toEqual(['2026-12-21', '2026-12-22', '2026-12-23']);
});
it('大吉都标着「长途避」，照样推荐大吉，不说不用挑', () => {
  const h = (zhi: string, verdict: string, far = false) => ({ zhi, verdict, range: '', notes: far ? ['出门注意：不宜出远门'] : [] });
  const pick = (...xs: ReturnType<typeof h>[]) => ((x) => [x.level, x.pick.map((v) => v.zhi).join('')])(todayHoursPick(xs as never));
  expect(pick(h('辰', '大吉', true), h('午', '吉'))).toEqual(['大吉', '辰']);
  expect(pick(h('辰', '大吉', true), h('巳', '大吉'), h('午', '吉'))).toEqual(['大吉', '巳']); // 同一等里先给不用避的
});
it('出远门的话只在那趟当天说', () => {
  at('2026-12-23');
  fixDay('chuxing', '2027-01-10');
  const on = farOn('2026-12-23');
  expect(['2026-12-23', '2027-01-06', '2027-01-07', '2027-01-10', '2027-01-11', '2027-01-12'].map(on)).toEqual([false, false, false, true, false, false]);
  localStorage.clear();
  localStorage.setItem('huangli.last.v1', JSON.stringify({ e: 'chuxing' }));
  expect(farOn('2026-12-23')('2026-12-24')).toBe(false);
});
it('辞职当天和前一天，首页大字不写是什么事', () => {
  const h = { days: [{ name: '辞职', date: '2026-12-25' }] };
  for (const d of ['2026-12-24', '2026-12-25']) expect(JSON.stringify(homeSay(h, d, '今天')), d).not.toMatch(/辞职|交接/);
});
it('搜「面试」记成面试', () => {
  expect(keepSaid('kaoshi', '面试').said).toBe('面试');
  expect(keepSaid('kaoshi', '考试').said).toBe('');
  expect(dreamThemes('第一天上班迟到了')[0].word).toBe('第一天上班');
});
describe('屏上看得到', () => {
  it('小六壬写「撑不住了」：先问，热线在，没有起课的结论，也不记', async () => {
    at('2026-12-23');
    let kept = 0;
    const s = await face('#/tuisuan/xiaoliuren', { tag: 'r20-xlr', member: true, act: async (c) => {
      let q: HTMLInputElement | HTMLTextAreaElement | null = null;
      await vi.waitFor(() => { q = c.querySelector('.dj-tool textarea, .dj-tool input:not([type=date]):not([type=time])'); expect(q).toBeTruthy(); }, { timeout: 20_000 });
      fireEvent.change(q!, { target: { value: '撑不住了' } });
      await tap(/起一课|看结果|掐/)(c);
      await vi.waitFor(() => expect(c.textContent).toContain('说的是事情，起一课'), { timeout: 5000 });
      kept = readAsks().length;
    } });
    expect(s).toMatch(/是事情太多，还是人很难受/);
    expect(s).toMatch(/12356/);
    expect(kept).toBe(0);
  });
  it('太岁写清立春以后换成什么', async () => {
    at('2026-12-23');
    const s = await face('#/today', { tag: 'r20-sui', jia: { single: true, birth: '1997-08-14' } as Jia, act: async (c) => { await vi.waitFor(() => expect(c.querySelector('.leaf-chong-more')).toBeTruthy(), { timeout: 20_000 }); const b = [...c.querySelectorAll<HTMLButtonElement>('.leaf-chong-more')].find((x) => /太岁|提醒|本命/.test(x.textContent ?? '')); b?.click(); await new Promise((r) => setTimeout(r, 50)); } });
    expect(s).toMatch(/立春为止；立春以后你冲太岁/);
  });
});
