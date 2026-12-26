// @vitest-environment jsdom
/** 两位 30 天走查（r12j、r17j）留下的几条，除了理发钟点那条（round46-q，要扫一个月，慢）。资料全是虚构的。 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as A from './fixtures/crisis-lines';
import * as B from './fixtures/crisis-lines-2';
import { nhSay } from '../src/domain/pickCard';
import { homely, searchEvents } from '../src/domain/eventSearch';
import { fixDay, readAsk, setTicked, ticked, TURN } from '../src/services/homeLine';
import { NianNext } from '../src/ui/Nexts';
import { PrepList } from '../src/ui/NextThing';
import { NextFew } from '../src/ui/NextFew';
import { PickedDays } from '../src/ui/PickedDays';
import { EventPicker } from '../src/ui/common';
import { STEP_NAME } from '../src/domain/after';

const plain = (s: string | null | undefined) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');
const at = (s: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(s)); };
beforeEach(() => { localStorage.clear(); location.hash = ''; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it('退一步用的，直接说是几点（j-2）', () => {
  expect(nhSay('11–13 点')).toBe('钟点挑 11–13 点（跟新人不算最合）');
  expect(nhSay()).toMatch(/退一步挑/);
});

it('两个人的单子：谁勾的写在后面；没勾也能发，写着还差几样、先办哪样（j-3、j-6）', () => {
  at('2027-01-05T10:00'); fixDay('jiaqu', '2027-05-15', '婚礼');
  const x = { name: '婚礼', date: '2027-05-15' }, c = render(<PrepList name="婚礼" event="jiaqu" date={x.date} today="2027-01-05" />).container;
  expect(plain(c.textContent)).toMatch(/可以两个人一起勾：还差\d+样，最急的是[^。]+。发给另一半/);
  const box = c.querySelectorAll('input')[0], word = plain(box.closest('label')!.textContent);
  fireEvent.click(box);
  expect(plain(box.closest('label')!.textContent)).toBe(`${word}你1月5日勾的`);
  // 记号跟在后面，别处读到的还是那几个字；对方勾的不改已经勾过的
  const mine = ticked(x); expect(mine.join()).not.toMatch(/\t|2027/);
  setTicked(x, [...mine, '酒店'], '对方');
  expect(ticked(x)).toEqual([...mine, '酒店']);
  expect(JSON.parse(localStorage.getItem('huangli.prep.v1')!)['婚礼|2027-05-15']).toEqual([`${mine[0]}\t2027-01-05`, '酒店\t对方']);
});

it('换月那天首页最上面一行，点「换好了」收走；不是那天没有（17j-1）', async () => {
  localStorage.setItem('huangli.wojia', '{"家":"zu"}');
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ shan: '子', single: true, birth: '1991-06-15' }] }));
  at('2027-01-06T10:00');
  let c = render(<PickedDays today="2027-01-06" onPick={() => {}} />).container;
  await act(async () => { await import('../src/services/wojia'); await new Promise((r) => setTimeout(r, 50)); });
  expect(plain(c.textContent)).not.toMatch(/今天起/); cleanup();
  at('2027-02-04T10:00');
  c = render(<PickedDays today="2027-02-04" onPick={() => {}} />).container;
  await waitFor(() => expect(plain(c.querySelector('.today-picked')?.textContent)).toBe('今天起：头换成朝东睡、坐着朝南›换好了'));
  fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '换好了')!);
  expect(plain(c.textContent)).not.toMatch(/今天起/);
  expect(readAsk()[TURN]).toBe('2027-02-04');
});

it('从「挪床」进去，网址上带着这个叫法，定下来、提醒都照它叫（17j-3）', () => {
  expect([STEP_NAME.挪床, STEP_NAME.换床]).toEqual(['anchuang', 'anchuang']);
});

it('搜认得的平常词，底下不出「心里撑不住」那行；不认得的、求助的话照出（17j-4）', async () => {
  const line = async (q: string) => {
    const c = render(<EventPicker value={null} onPick={() => {}} search />).container;
    await act(async () => { fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } }); });
    await waitFor(() => expect(c.querySelector('.alm-found') || /是事情太多/.test(plain(c.textContent))).toBeTruthy(), { timeout: 20000 });
    return /心里撑不住|是事情太多|一个人扛着/.test(plain(c.textContent));
  };
  for (const q of ['风水', '大扫除', '书桌', '厨房对门', '看电影']) expect(await line(q), q).toBe(false);
  for (const q of ['天台', '遗书', '永别', '难受', '失眠']) expect(await line(q), q).toBe(true);
  // 盲测的求助句、难处一句也不许当成平常事
  const xs = Object.entries({ ...A, ...B }).filter(([k, v]) => !/^DAILY/.test(k) && Array.isArray(v)).flatMap(([, v]) => v as string[]);
  expect(xs.length).toBeGreaterThan(400);
  expect(xs.filter((q) => typeof q === 'string' && homely(q, searchEvents(q)))).toEqual([]);
}, 60_000);

it('除夕那通电话设过提醒的不再问，几点打照写（17j-5）', async () => {
  at('2027-01-21T10:00');
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: 'America/Vancouver', locale: 'zh-CN', calendar: 'gregory', numberingSystem: 'latn' } as Intl.ResolvedDateTimeFormatOptions);
  vi.stubGlobal('Capacitor', { isNativePlatform: () => true, Plugins: {} });
  const say = () => { const t = plain(render(<NianNext today="2027-01-21" />).container.textContent); cleanup(); return t; };
  expect(say()).toMatch(/除夕是.*给家里打个电话？/);
  localStorage.setItem('huangli.remind.v1', JSON.stringify({ call: '2027-02-05' }));
  expect(say()).toMatch(/^除夕是[^？]*到时会提醒你。$/);
  vi.restoreAllMocks();
});

it('「往后几天」整行能点，箭头在行尾，不夹在事和日子中间（17j-6）', async () => {
  at('2027-01-02T10:00');
  vi.stubGlobal('fetch', async () => new Response('{}', { status: 500 }));
  fixDay('titou', '2027-01-06', '理发');
  const c = render(<NextFew today="2027-01-02" event="anchuang" />).container;
  await waitFor(() => expect(c.querySelector('.go-rows a')).toBeTruthy(), { timeout: 10000 });
  for (const a of c.querySelectorAll('.go-rows a')) expect(plain(a.textContent)).toMatch(/月\d+日（周.）.*›$/);
});
