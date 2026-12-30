/** @vitest-environment jsdom
 * iPhone 第二版看图（2026-12-26）「今日／我的／开通」几条：凶日那句能折行、到期提醒来得及取消、付费卡都提试用、提醒页次序固定。资料全是虚构的。 */
import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { icsCalendar } from '../src/domain/ics';
import { noteTrial, trialSay, trialTail } from '../src/domain/products';
import { notices } from '../src/domain/remind';
import { dueDay, DUE_SAY } from '../src/ui/AccountSheet';
import { Phrases } from '../src/ui/DriveAsk';
import { RemindView } from '../src/ui/RemindView';
import { AlmanacLock, LockLine } from '../src/ui/shell';

vi.mock('../src/services/digest', () => ({ digest: async () => [], myDigest: async () => { throw new Error('断网'); }, homeNow: () => ({ days: [] }) }));
let app = false;
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => app }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'prompt' }), getPending: async () => ({ notifications: [] }) } }));
afterEach(() => { cleanup(); app = false; localStorage.clear(); });
const flat = (s: string | null) => (s ?? '').replace(/[\s\u2060\u200b]/g, '');

it('「这一周」凶日那句：一小句一块，括号里不断；这种块比一行长就在块里折，不冲出屏幕（A高1）', () => {
  const { container } = render(<p><Phrases s="这天对你家算凶，能改就换一天；改不了的，钟点挑巳时（9–11 点，上午）" /></p>);
  expect([...container.querySelectorAll('.nobr')].map((x) => flat(x.textContent))).toEqual(['这天对你家算凶，', '能改就换一天；', '改不了的，', '钟点挑巳时（9–11点，上午）']);
  expect(readFileSync('src/redesign.css', 'utf8')).toMatch(/\.app \.nobr \{ display: inline-block; max-width: 100%; white-space: normal;/);
});

describe('到期提醒', () => {
  it('试用、会员，网页、App：响的那一刻都比扣款早 24 小时以上；页面写的「两天」就是真响的那天（A中10）', () => {
    for (const native of [true, false]) for (const what of ['试用', '会员'] as const) for (const due of ['2027-01-03', '2027-03-01', '2028-03-01']) {
      const d = dueDay(due, what, native), ics = icsCalendar([d]);
      expect(ics).toContain('TRIGGER:-PT4H'); // 前一晚 8 点；App 里 Swift 那边写死的也是这个
      const ring = Date.parse(`${d.date}T00:00:00Z`) - 4 * 36e5, charge = Date.parse(`${due}T00:00:00Z`); // 扣款最早在那天零点
      expect(charge - ring).toBeGreaterThan(24 * 36e5);
      expect(new Date(ring).toISOString().slice(0, 10)).toBe(new Date(charge - 2 * 864e5).toISOString().slice(0, 10));
      expect(d.title).toContain(`${Number(due.slice(5, 7))}月${Number(due.slice(8))}日到期`); expect(ics).not.toContain('明天'); expect(d.ring).toBe(DUE_SAY);
    }
    expect(DUE_SAY).toBe('到期前两天的晚上 8 点');
  });
});

it('能试的，每张付费卡都提「先免费试 7 天」，丧事的也提（按钮照旧写开通会员）；试过的都不提（F中14）', () => {
  const card = (title: string) => { cleanup(); return flat(render(<><AlmanacLock title={title} text="一样；两样" /><LockLine say="要会员。" about={title} /></>).container.textContent); };
  for (const t of ['为搬家选日子', '定稿、打印丧葬的日课单']) for (app of [true, false]) {
    noteTrial(true); expect(card(t).split('要会员。')).toEqual([expect.stringMatching(/先免费试7天，第8天起扣款并自动续费/), expect.stringMatching(/免费试7天/)]);
    noteTrial(false); expect(card(t)).not.toMatch(/免费试/);
  }
  noteTrial(true); expect(trialTail('搬家', false)).toBe(''); expect(trialTail('安葬', false)).toBe(trialSay(false));
});

it('提醒页的次序不跟着开没开、定没定日子变（A旧69）；冲着哪一格来的那格在最前', async () => {
  app = true;
  const order = async (hash: string, r: object, picked = {}) => { cleanup(); localStorage.clear(); location.hash = hash; localStorage.setItem('huangli.remind.v1', JSON.stringify(r)); localStorage.setItem('huangli.picked.v1', JSON.stringify(picked)); const { container } = render(<RemindView />); await vi.waitFor(() => expect(container.querySelector('details.remind-card')).toBeTruthy()); return [...container.querySelectorAll('.remind-card')].map((x) => flat(x.querySelector('b, h2')!.textContent)); };
  const base = await order('#/tixing', {});
  expect(base.slice(0, 2)).toEqual(['每天说一句', '定好的日子']); expect(base).toContain('我拜的神');
  expect(await order('#/tixing', { gods: ['财神'], moon: true, week: true })).toEqual(base);
  expect(await order('#/tixing', { daily: '08:00', gods: ['财神'] }, { banjia: ['2099-03-06'] })).toEqual(base);
  expect((await order('#/tixing?to=gods', {}))[0]).toBe('我拜的神');
});

it('「某某的提醒设好了」只单独响，不接在别的后面（A旧70）', () => {
  const at = '2026-12-24T20:00', set = { rank: 2 as const, at, title: '做牙的提醒设好了', body: '下次响是1月8日晚上 8 点。', hash: '#/tixing?to=moon' };
  const run = (home: object[]) => notices({ birth: true, ya: true } as never, '2026-12-24T10:00', { days: [], picked: [], home, more: [set] } as never);
  expect(run([]).some((x) => x.title === '做牙的提醒设好了')).toBe(true);
  const both = run([{ date: '2026-12-25', title: '在一起十周年', kind: 'other', name: '在一起' }]).filter((x) => x.at === at);
  expect(both).toHaveLength(1); expect(both[0].title).toMatch(/在一起/); expect(both[0].body).not.toContain('设好了');
});
