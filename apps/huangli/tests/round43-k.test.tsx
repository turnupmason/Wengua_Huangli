/** 第二十五组再改（r24k）：八分走查留下的几条。资料全是虚构的。 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { see, settle, setup } from './one-voice/kit';
import { clockSet } from '../src/domain/decisive';
import { homely, searchEvents } from '../src/domain/eventSearch';
import { hourSay } from '../src/services/homePlan';
import { putBirth } from '../src/services/jia';
import { pickedIcs } from '../src/services/pickedIcs';
import { YueAgain } from '../src/ui/MonthlyCal';
import { haoOf, keepHao, yueIcs, yueJia, type YueMonth } from '../src/services/yue';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const Z = (s?: string | null) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');
const at = (t: string, ls: Record<string, unknown> = {}) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); };
const BORN = { birth: '1998-01-15' }, ME = { cur: 0, sets: [{ name: '我', birth: '1998-01-15', single: true }] };

it('每月一条：没存先放、存了再放、没存也没填再放，荐的是同一批日子；网址里不带生日（k-1）', async () => {
  const T = '2027-01-01T08:00', out = (xs: { title: string; url?: string }[]) => xs.map((x) => `${x.title}|${x.url}`);
  at(T); let good: string[] = [];
  const first = await yueIcs('丑', '你', BORN, (xs) => { good = xs; });
  expect(first[0].title).toContain('11日（周一）、14日（周四）'); expect(good).toContain('2027-01-11');
  expect(out(first).join()).not.toMatch(/1998/); expect(localStorage.getItem('huangli.jia.v2')).toBeNull();
  at(T, { 'huangli.yuecal.v1': { z: '丑', who: '你', to: '2027-12', picks: [], good } }); expect(out(await yueIcs('丑'))).toEqual(out(first));
  at(T, { 'huangli.jia.v2': ME }); expect(out(await yueIcs('丑'))).toEqual(out(first));
}, 200_000);

it('替谁看就照谁的生日：自己存着的不动，别人的不拿我的生日挑', () => {
  at('2027-01-01T08:00', { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '1990-05-02', nvBirth: '1992-08-08', nanName: '阿明', nvName: '小丽', self: '男', kids: [{ name: '豆豆', birth: '2019-03-03' }] }] } });
  expect(yueJia('午').birth).toBe('1990-05-02'); expect(yueJia('申', '小丽')).toMatchObject({ single: true, birth: '1992-08-08' });
  expect(yueJia('亥', '豆豆')).toMatchObject({ birth: '2019-03-03' }); expect(yueJia('子', '奶奶')).toEqual({});
  expect(yueJia('丑')).toEqual({}); expect(yueJia('丑', '你', BORN)).toMatchObject({ single: true, birth: '1998-01-15' });
  at('2027-01-01T08:00'); expect(yueJia('丑', '你', BORN)).toEqual(putBirth({}, BORN));
});

it('存了生日，月页少掉的那天说一句为什么（k-1）', async () => {
  at('2027-01-01T20:10', { 'huangli.jia.v2': ME });
  const m = { ym: '2027-01', chong: [], good: ['2027-01-11'], fests: [], own: [] } as YueMonth, hao = ['2027-01-17', '2027-01-23'];
  const k = await keepHao(m, hao, '2027-01-01', yueJia('丑'));
  expect(k.good).toEqual(['2027-01-23']); expect(k.off).toBe(true); expect(k.was).toBe('日历上写的日子，照你的生日又算了一遍：17日办事缓一缓，没再列。还剩：');
  expect((await keepHao({ ...m, chong: ['2027-01-04'] }, ['2027-01-04', '2027-01-17'], '2027-01-01', yueJia('丑'))).was).toBe('日历上写的日子，照你的生日又算了一遍：4日冲你，17日办事缓一缓，没再列。换成：');
}, 60_000);

it('钟点是别人定的，定下以后不叫他挑钟点；自己约的照说（k-2）', async () => {
  const D = '2027-02-01', SET = [['shangren', '入职'], ['kaoshi', '面试'], ['kaoshi', '考试'], ['qiuyi', '近视手术'], ['susong', '开庭'], ['ruxue', '入学'], ['jiaqu', '领证']] as const;
  at('2027-01-20T12:00', { 'huangli.jia.v2': ME });
  for (const [event, name] of SET) {
    expect(await hourSay({ event, name, date: D }), name).toBe('');
    const [x] = await pickedIcs([{ event, name, date: D, hash: '' }], ME.sets[0]); expect([x.hours, x.at, /钟点|时（/.test(x.note ?? '')], name).toEqual([undefined, undefined, false]);
  }
  for (const [e, n] of [['ruxue', '拜师'], ['qiyue', '签约'], ['susong', '申请仲裁'], ['banjia', '搬家']]) expect(clockSet(e, n), n).toBe(false);
  const p = await see('#/today', { member: true, tag: 'eve', ls: { 'huangli.jia.v2': ME, 'huangli.picked.v1': { shangren: ['2027-01-20'] } }, act: settle } as never);
  await settle(p.el); expect(Z(p.el.textContent)).toContain('今天照定好的时间来'); expect(Z(p.el.textContent)).not.toMatch(/入职[^。]{0,4}钟点挑/);
}, 120_000);

it('定日卡上换每月那条的钮，放好就收掉，剩一句；没放成的留着（k-4）', async () => {
  const PICK = { 'huangli.picked.v1': { qiyue: ['2027-02-05'] }, 'huangli.jia.v2': ME, 'huangli.yuecal.v1': { z: '丑', who: '你', to: '2027-12', picks: [] } };
  at('2027-01-10T12:00', PICK);
  URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn(); HTMLAnchorElement.prototype.click = vi.fn();
  render(<YueAgain date="2027-02-05" today="2027-01-10" />);
  const find = () => [...document.querySelectorAll('button')].filter((b) => Z(b.textContent).startsWith('把每月那条换新'));
  expect(find()).toHaveLength(1);
  await act(async () => { fireEvent.click(find()[0]); });
  await waitFor(() => { expect(document.querySelector('.yue-again [role=status]')).toBeTruthy(); }, { timeout: 60_000 });
  expect(find()).toHaveLength(0); expect(document.querySelectorAll('.yue-again button')).toHaveLength(0);
  expect(Z(document.querySelector('.yue-again')!.textContent)).toContain('要是有两条，删掉旧的');
}, 200_000);

it('网页被清了，月页照列日历上那天，说清是清掉了；网址里只有几号（k-5）', async () => {
  at('2027-01-10T12:00', { 'huangli.jia.v2': ME, 'huangli.picked.v1': { shangren: ['2027-02-01'] } });
  const x = (await yueIcs('丑'))[0], hash = x.url!.slice(x.url!.indexOf('#'));
  expect(x.title).toContain('1日入职'); expect(hash).toMatch(/^#\/yue\?m=2027-02&sx=%E4%B8%91(&hao=[\d.]+)?&ji=1&from=cal$/);
  expect(haoOf('#/yue?m=2027-02&ji=0.31.x&from=cal', '2027-02', 'ji')).toEqual([]);
  const page = async (ls: object, tag: string) => { at('2027-02-01T20:05'); const p = await see(hash, { member: false, tag, ls, act: settle } as never); await settle(p.el); const t = Z(p.el.textContent); cleanup(); return t; };
  const t = await page({}, 'wiped');
  expect(t).toContain('你记下的事2月1日（周一）'); expect(t).toContain('1日那件，这个网页里记的清掉了。日历带来的只有日子，不带是什么事。');
  expect(await page({ 'huangli.jia.v2': ME, 'huangli.picked.v1': { shangren: ['2027-02-01'] } }, 'kept')).not.toMatch(/清掉了|已经没有了/);
  expect(await page({ 'huangli.jia.v2': ME }, 'moved')).toContain('1日那件，这里已经没有了：改了日子、取消了的不用管。');
}, 200_000);

it('整个词就是查黄历、查命理的，不出求助那行；多一个难字、换成人话就照出（k-3）', () => {
  const on = (q: string) => { const r = searchEvents(q); return !!(r.none || !r.hits.length) && !homely(q, r); };
  for (const q of ['犯太岁', '流年', '本命年', '安太岁', '运势', '今年运势', '今日运势', '生肖', '宿曜', '黄道吉日', '财位', '八字']) expect(on(q), q).toBe(false);
  for (const q of ['流年不利', '本命年难熬', '运气差', '命苦', '转运', '倒霉', '失眠', '今年不顺', '犯太岁怎么办', '本命年想死']) expect(on(q), q).toBe(true);
});
