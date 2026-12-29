/** 收尾（2026-12-29）：以前记着「以后再改」的几条。 */
import { render, screen, waitFor, within, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { newCommission, type Commission } from '../src/domain/pro';
import { isOfficeDay } from '../src/domain/holidayTables';
import { usePickChanges } from '../src/services/pickedCheck';
import { ProView } from '../src/ui/ProView';
import { bookLinks } from '../src/ui/dianji/answer';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.setSystemTime(new Date(2026, 11, 29, 9, 20)); });
afterEach(cleanup);

it('不标假日的地方，元旦也不算上班日', () => { expect([isOfficeDay('2027-01-01', null), isOfficeDay('2027-01-04', null), isOfficeDay('2027-01-02', null)]).toEqual([false, true, false]); });
/** 上牌、过户要窗口开门：不荐周末、元旦、春节。 */
it.each([['qiyue', '上牌', '2027-01'], ['maifang', '房子过户', '2027-02'], ['qiyue', '过户', '2027-02']])('%s「%s」%s 只荐上班日', async (e, n, m) => {
  for (const member of [false, true]) {
    const { face } = await see(`#/pick?e=${e}&n=${encodeURIComponent(n)}&m=${m}`, { member, ls: { 'huangli.said': { e, w: n }, 'huangli.holiday': '"cn"' }, jia: { birth: '1996-06-15', single: true } as never });
    const t = face.join('\n').replace(/\u2060/g, ''), card = t.slice(0, t.indexOf('换成列表'));
    expect(card).toMatch(/\d+月\d+日（周[一二三四五]）/);
    expect(card).not.toMatch(/\d+月\d+日（周[六日]）\s*(?:上吉|次吉|平)|1月1日（周五）\s*(?:上吉|次吉|平)/);
    if (member) { const list = t.slice(t.indexOf('工作日里能办')); expect(list).toMatch(/^工作日里能办/); expect(list.slice(0, 200)).not.toMatch(/周[六日]|假日/); }
  }
}, 60000);
it('一般的签约照旧：周末、假日也列', async () => {
  const { face } = await see('#/pick?e=qiyue&m=2027-01', { member: true, jia: { birth: '1996-06-15', single: true } as never });
  expect(face.join('\n')).not.toMatch(/工作日里能办/);
}, 60000);

it('丧事日课单：过世的日子可以按农历填，不能填到今天以后', async () => {
  const c = { ...newCommission('sangshi', '2026-12'), home: true } as Commission;
  localStorage.setItem('huangli.pro.v1', JSON.stringify([c]));
  render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
  const g = await screen.findByRole('group', { name: /过世的日子/ });
  expect(screen.getByLabelText(/^过世的日子（/, { selector: 'input' }).getAttribute('max')).toBe('2026-12-29');
  fireEvent.click(within(g).getByRole('button', { name: '农历' }));
  fireEvent.change(await screen.findByLabelText(/农历年/), { target: { value: '2026' } });
  fireEvent.change(screen.getByLabelText('农历月'), { target: { value: '11' } });
  fireEvent.change(screen.getByLabelText('农历日'), { target: { value: '15' } });
  await waitFor(() => expect(JSON.parse(localStorage.getItem('huangli.pro.v1')!)[0].death).toBe('2026-12-23'));
  expect(document.body.textContent!.replace(/\u2060/g, '')).toMatch(/头七 12月29日/);
}, 30000);

it('等级变了那张卡：第二回打开当场就有，不等算完再把下面顶下去；资料一变就不拿旧的', async () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, birth: '1996-05-05', noHouse: true }] }));
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: ['2027-01-23'] }));
  localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'banjia|2027-01-23': { t: '上吉' } }));
  const first: number[] = [];
  const P = () => { const xs = usePickChanges(); first.push(xs.length); return <i>{xs.length}</i>; };
  render(<P />); expect(first[0]).toBe(0); await waitFor(() => expect(first.at(-1)).toBe(1)); cleanup();
  first.length = 0; render(<P />); expect(first[0]).toBe(1); cleanup();
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, birth: '1995-05-05', noHouse: true }] }));
  first.length = 0; render(<P />); expect(first[0]).toBe(0);
}, 30000);

it('书名连排的那一行，每一块都有自己的 key', () => {
  const say = vi.spyOn(console, 'error').mockImplementation(() => {}); say.mockClear();
  render(<>{bookLinks('出处：《玉匣记》《协纪辨方书》所录，见《鳌头通书》。')}</>);
  expect(say.mock.calls.filter((x) => String(x[0]).includes('unique "key"'))).toEqual([]);
});

it('一天的底子只算一次、谁也改不了：扫一整年不再重算一万多遍', async () => {
  const { dayFacts } = await import('../server/yuxiaji');
  const a = dayFacts('2027-04-17');
  expect(dayFacts('2027-04-17')).toBe(a);
  expect(Object.isFrozen(a)).toBe(true);
  expect([a.ganzhi, a.monthZhi]).toEqual(['丙寅', '辰']);
});
