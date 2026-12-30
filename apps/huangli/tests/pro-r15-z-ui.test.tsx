// @vitest-environment jsdom
/** 日课单页面走一遍（N39-10、13，N40-8）和「服务器还是旧的」兜底：接口直接用服务端函数答。 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { answerMember } from '../server/almanac';
import type { AlmanacEventAnswer } from '../src/domain/almanacShared';
import { newCommission } from '../src/domain/pro';
import { ProView } from '../src/ui/ProView';

const old = vi.hoisted(() => ({ on: false }));
vi.mock('../src/services/api', async (orig) => ({
  ...(await orig() as object),
  fetchEvent: async (month: string, event: string, couple?: object, zhu?: object) => answerMember({ kind: 'event', month, event, couple, zhu, ...(old.on ? {} : { pro: true }) }).body as AlmanacEventAnswer,
  fetchBasis: async (date: string, event?: string, couple?: object, zhu?: object) => answerMember({ kind: 'basis', date, event, couple, zhu, pro: true }).body,
}));

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T02:00:00Z') }));
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers(); old.on = false; });

async function page() {
  const c = { ...newCommission('marriage', '2027-08'), id: '20261223-0009', from: '2027-08', months: 2, office: '某某堂', master: '某师傅', client: '甲先生、乙女士（虚构）', couple: { bride: '寅', groom: '子', brideGz: '戊寅', groomGz: '丙子' }, items: ['anchuang', 'jiaqu'], choices: { jiaqu: { date: '2027-09-20' } } };
  localStorage.setItem('huangli.pro.v1', JSON.stringify([c]));
  const { container: el } = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
  await waitFor(() => { expect(el.querySelector('#pro-item-anchuang .pro-cands li')).toBeTruthy(); expect(el.querySelector('#pro-item-jiaqu .pro-hours')?.textContent).toContain('避开'); }, { timeout: 60_000 });
  return el;
}

it('安床卡头写周堂、只说一遍；孤辰写算法和书名；手打的时辰离开时补齐', async () => {
  const el = await page();
  const cards = [...el.querySelectorAll('#pro-item-anchuang .pro-cands > li')].map((x) => x.textContent!);
  const zt = cards.filter((x) => x.includes('安床周堂值'));
  expect(zt.length).toBeGreaterThan(0);
  for (const x of zt) { expect(x.match(/安床周堂/g)).toHaveLength(1); expect(x).toMatch(/安床周堂值「[疾凶倒病]」，不太好/); }
  expect(cards.join('')).toMatch(/这天(?:白天|7–21 点里)?只有[^。]*点能用/);
  expect(el.querySelector('#pro-item-jiaqu .pro-hours')!.textContent).toMatch(/逢孤辰（婚嫁忌：寅日「开」在子，《臞仙肘后神枢》《鳌头通书》）/);
  const box = el.querySelector<HTMLTextAreaElement>('#pro-item-jiaqu textarea[aria-label="时辰（选填）"]')!;
  fireEvent.change(box, { target: { value: '未时' } });
  fireEvent.blur(box);
  await waitFor(() => expect(box.value).toBe('未时（13–15 点，下午）'));
}, 90_000);

it('服务器还是旧的（没分过时辰）：候选卡不写钟点，日子照列，定日后的推荐照旧', async () => {
  old.on = true;
  const el = await page();
  expect(el.querySelectorAll('#pro-item-anchuang .pro-cands > li').length).toBeGreaterThan(0);
  expect(el.querySelector('#pro-item-anchuang')!.textContent).not.toMatch(/点能用|能用的时辰只有/);
}, 90_000);
