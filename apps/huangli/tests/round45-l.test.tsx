/** 第三十三批 l 组：看图清单里今日、选日子、我的、提醒、过年、人情账、顺不顺改过的几条，结论一处算、前后不打架。资料全是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent, render } from '@testing-library/react';
import { byWho, giftSum, yuan } from '../src/services/gifts';
import { noteSay } from '../src/services/goodDays';
import type { Jia } from '../src/services/jia';
import { stepsOf } from '../src/domain/nextThing';
import { badSay } from '../src/services/picked';
import { FamilyDays } from '../src/ui/FamilyDays';
import { endR, tidy } from '../src/ui/tidy';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.setSystemTime(new Date('2026-12-24T10:05:00+08:00')); });
const HOME = { birth: '1992-05-20', self: '男', nvBirth: '1994-09-03', lead: '丈夫', shan: '子', where: 'local', name: '我家' } as Jia;
const FAMILY = JSON.stringify([
  { id: 'a', kind: 'birth', name: '妈妈', m: 11, d: 28 }, { id: 'b', kind: 'ji', name: '爷爷', m: 11, d: 16 },
  { id: 'c', kind: 'other', name: '车险到期', m: 1, d: 9, solar: true }, { id: 'd', kind: 'wed', name: '爸妈', m: 2, d: 1, solar: true },
  { id: 'e', kind: 'birth', name: '外婆', m: 12, d: 30 }]);

it('过年、这一周的附注同一个说法：不夸口「最近、钟点好挑的」，给钟点', () => {
  expect(noteSay('更好的，只有 15–19 点能用')).toBe('这天更好，挑 15–19 点');
  expect(noteSay('最近、钟点好挑的')).toBe('白天有好钟点');
  expect(noteSay('只有 7–9 点能用')).toBe('白天只有 7–9 点能用'); // 盲审三 t25f-3：和选日子同一句，写明是白天
});

it('人情账：几千几万带千位号；收、送各说各的', () => {
  expect(yuan(12000)).toBe('12,000 元');
  const xs = { a: { who: '甲先生', what: '结婚', date: '2025-05-01', in: true, n: 1200 }, b: { who: '甲先生', what: '满月', date: '2026-03-01', n: 800 }, c: { who: '甲先生', what: '搬家', date: '2026-05-01' } } as never;
  expect(giftSum(byWho(xs)[0])).toBe('收 1,200 元，送 800 元和 1 份礼');
});

it('搬家清单：过户、约搬家公司各只办一次，后面那条只核对', () => {
  const steps = stepsOf('move', '2027-03-06', '2026-12-24', {});
  expect(steps.find((x) => /水电/.test(x.name))?.note).toMatch(/^核对过户办好没有/);
});

it('定在凶日的，每一处同一句，不说成冲着他来的（盲审六 x02m-3）', () => {
  expect([badSay('凶'), badSay('大凶')]).toEqual(['这天算凶', '这天算大凶']);
});

it('发给家人：忌日、自己写的私事默认不勾，能一次全选；开着时别的按钮不夹在中间', () => {
  localStorage.setItem('huangli.family.v1', FAMILY);
  const { container } = render(<FamilyDays />);
  fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent === '发给家人')!);
  const on = () => [...container.querySelectorAll<HTMLLabelElement>('.home-names label')].filter((l) => l.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked).map((l) => l.textContent);
  expect(on().join('、')).not.toMatch(/忌日|车险/);
  expect(on()).toHaveLength(3);
  expect(container.textContent).not.toContain('记一个日子');
  fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent === '全选')!);
  expect(on()).toHaveLength(5);
  fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent === '收起')!);
  expect(container.querySelector('.home-names')).toBeNull();
});

it('「我的」首屏：定好的、家里的各只列三件，点开才全列', async () => {
  const x = await see('#/wode', { jia: HOME, ls: { 'huangli.family.v1': FAMILY, 'huangli.picked.v1': { lifa: '2026-12-27', qiyue: '2026-12-30', banjia: '2027-03-06', chuxing: '2027-01-01', kaiye: '2027-02-18' } }, tag: '我的三件' });
  expect(x.el.querySelectorAll('.home-days .home-rows > li').length).toBeLessThanOrEqual(3);
  expect(x.txt).toMatch(/看全部 \d+ 个/);
  expect(x.txt).toMatch(/看全部 \d+ 件/);
}, 60_000);

it('从「我的」点进去的页，顶上有回去的路', async () => {
  for (const h of ['#/tixing', '#/guonian', '#/shun', '#/renqing']) expect((await see(h, { tag: h })).el.querySelector('.app-back a')?.getAttribute('href'), h).toBe('#/wode');
}, 60_000);

it('没说哪天考：不摆空月历', async () => {
  const x = await see('#/pick?e=kaoshi', { tag: '考试' });
  expect(x.el.querySelector<HTMLElement>('.alm-cal')!.hidden).toBe(true);
}, 60_000);

it('链接以「）」收尾：括号单独包一格，下划线画到括号为止；后面的逗号不掉到行首', () => {
  const a = render(<a href="#x">{endR('2月5日（周五）')}</a>).container.querySelector('a')!;
  expect([a.textContent, a.querySelector('.alm-nw > .pq-r:last-child')?.textContent]).toEqual(['2月5日（周五）', '）']);
  const p = render(<p>{tidy(['最好的是', <button key="b" type="button">1月1日（周五，次吉）</button>, '，那天签约'])}</p>).container;
  expect(p.querySelector('button > .alm-nw')?.textContent).toBe('次吉）');
  expect(p.textContent).toBe('最好的是1月1日（周五，次吉），那天签约');
});
