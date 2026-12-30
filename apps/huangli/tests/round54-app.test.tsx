// @vitest-environment jsdom
/** App 实拍的定版前最后一轮（第 2、16、31、36、38、40、71、72 条）。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bedDay, stepsOf } from '../src/domain/nextThing';
import { dayFrom } from '../src/domain/familyDays';
import { orderWarnings } from '../src/domain/pro';
import { addFamily } from '../src/services/family';
import { homeYear } from '../src/services/homeYear';
import { badHour } from '../src/services/picked';
import { FamilyDays } from '../src/ui/FamilyDays';
import { clear } from '../src/ui/shelf';

const css = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-24T09:00')); localStorage.clear(); location.hash = '#/wode'; Element.prototype.scrollIntoView = () => {}; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); Reflect.deleteProperty(document, 'elementsFromPoint'); });

it('16：对他家算凶的，先说能改就换，再说改不了的挑几点', () => {
  expect(badHour('这天对你家算凶', '钟点挑巳时')).toBe('这天对你家算凶，能改就换一天；改不了的，钟点挑巳时');
  expect(badHour('', '钟点挑巳时')).toBe('钟点挑巳时'); expect(badHour('这天对你家算凶', '')).toBe('这天对你家算凶');
});
it('4：安床什么时候，几处同一句', () => {
  expect(stepsOf('move', '2027-03-06', '2026-12-24').find((x) => x.name === '安床')!.when).toBe(bedDay('和搬进去'));
  expect(orderWarnings('ruzhai', (id) => ({ banjia: '2026-12-18', anchuang: '2026-12-08' } as Record<string, string>)[id])[0].text).toContain(bedDay());
});
it('71：生了以后「起名」不再排第一、不写「出生前后」', () => {
  const at = (d: string) => stepsOf('baby', d, '2026-12-24');
  expect(at('2027-01-20').find((x) => x.name === '起名')!.when).toBe('出生前后');
  const born = at('2026-11-28'); expect(born[0].name).toBe('满月'); expect(born.find((x) => x.name === '起名')!.when).toMatch(/^还没起的/);
});
it('72：「过世当天算第一天」一位老人一年里只说一回', () => {
  addFamily([{ kind: 'ji', name: '奶奶', m: 11, d: 10, from: '2026-12-18' }]);
  const says = homeYear('2026-12-24', {}).flatMap((m) => m.rows).flatMap((r) => r.says).filter((s) => /这是第 \d+ 天/.test(s));
  expect(says.length).toBeGreaterThan(3); expect(says.filter((s) => s.startsWith('过世当天算第一天'))).toHaveLength(1);
});
it('38：发给家人只勾最近五个，排在前面；空着的称呼点了发送才标红', async () => {
  addFamily(['甲', '乙', '丙', '丁', '戊', '己', '庚'].map((name, i) => ({ kind: 'birth' as const, name, m: 12 - i, d: 20 })));
  addFamily([{ kind: 'other', name: '在一起', m: 5, d: 20 }]);
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ sets: [{ name: '我家', birth: '1990-01-02', single: true }], at: 0 }));
  render(<FamilyDays />);
  const by = (t: RegExp) => [...document.querySelectorAll<HTMLElement>('button')].find((b) => t.test(b.textContent ?? ''))!;
  await act(async () => { fireEvent.click(by(/^发给家人/)); });
  const form = await waitFor(() => { const f = document.querySelector('.home-names'); expect(f).toBeTruthy(); return f!; }), box = [...form.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
  expect(box.map((x) => x.checked)).toEqual(box.map((_, i) => i < 5)); expect(form.textContent).toContain('在一起纪念日'); // 和名单里同一处取
  expect(dayFrom('在一起纪念日', '2027-05-20', '', true)).toMatchObject({ kind: 'other', name: '在一起' });
  expect(form.querySelector('[aria-invalid=true]')).toBeNull();
});
describe('31：「回到刚才」底下有字就不出', () => {
  it('压着半行字的不行，挨着没碰到的可以', () => {
    const p = document.createElement('p'); p.textContent = '巳时'; document.body.append(p);
    let top = 90; Range.prototype.getClientRects = () => [{ left: 100, right: 200, top, bottom: top + 20 }] as unknown as DOMRectList; // jsdom 没有这一个
    document.elementsFromPoint = () => [p];
    const r = { left: 90, right: 210, top: 100, bottom: 140, width: 120, height: 40 } as DOMRect;
    expect(clear(r)).toBe(false); top = 70; expect(clear(r)).toBe(true);
    Reflect.deleteProperty(Range.prototype, 'getClientRects'); p.remove();
  });
  it('不再垫一层渐隐', () => expect(css('ui/feel-more.css')).not.toMatch(/feel-box[^{]*\{[^}]*gradient/));
});
it('2：已定的灰卡，字不贴卡顶；接在推荐下面的那张定了也不另铺灰底', () => expect(css('ui/pro.css')).toMatch(/\.pro-cands > li\.on:not\(\.is-top\) \{ padding: 12px/));
