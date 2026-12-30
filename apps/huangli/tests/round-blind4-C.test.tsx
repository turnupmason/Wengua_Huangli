/** 第四轮盲审，推算组：谐音、几处可斟酌、生时的子时、宿曜和今日页同一套日子、发给家人不勾对象。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { badSound, hasXieyin, heedN, nameVerdict } from '../src/domain/qiming';
import { FamilyDays } from '../src/ui/FamilyDays';
import { shiSay } from '../src/ui/dianji/toolKit';
import { goSay } from '../src/domain/drive';
import { changes, jieMonthOf, wojia } from '../src/domain/wojia';
import type { Jia } from '../src/services/jia';
import { parseRoute, pickHash } from '../src/ui/App';
import type { PickRoute } from '../src/ui/PickView';
import { PickLink } from '../src/ui/PickLink';
import { ToldJia, useSeenJia, useTold } from '../src/ui/toldJia';

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks(); });

it('起名：报来的谐音都认得，平常的名字不误伤（v14f-6）', () => {
  const w = (s: string, fu = 1) => badSound(s.split(' '), fu)?.word;
  expect(['shi3 zhen1 xiang1', 'zhu1 yi4 qun2', 'wei4 sheng1 jin1', 'shen3 jing1 bing1', 'fan4 jian4', 'dai4 lü4 mao4'].map((x) => w(x))).toEqual(['屎真香', '猪一群', '卫生巾', '神经病', '犯贱', '戴绿帽']);
  // 只占前两个字的提示照给，不当头一句；声调不同的（高超、毛秉文、艾子涵）不算
  expect(hasXieyin(['「郝建」连着念，听着像「好贱」'], '郝建华')).toBe(false);
  for (const x of ['gao1 chao1', 'mao2 bing3 wen2', 'ai4 zi3 han2', 'ma3 tong2 tong2', 'yin1 jing4 yi2', 'lin2 zi3 xuan1', 'shi3 xiang1 yun2', 'wu2 zhi4 qiang2', 'chen2 si1 yuan3', 'jiang1 shi1 yun4', 'wei4 ming2 zhe2']) expect(w(x)).toBeUndefined();
});

it('有谐音的不说「大体不错」；几处照实数（v14f-3、6）', () => {
  expect(hasXieyin(['「史珍香」连着念，听着像「屎真香」'], '史珍香')).toBe(true);
  expect(hasXieyin(['最后一个字是第三声（拐弯的调），响亮程度稍差'], '李雅')).toBe(false);
  expect([1, 2, 3].map(heedN)).toEqual(['有一处可斟酌', '有两处可斟酌', '有几处可斟酌']);
  const o = { grades: ['吉', '吉', '吉'] as ('吉' | '凶')[], yin: 2, yong: 0, que: [], bu: [] };
  expect(nameVerdict(o)).toMatch(/^大体不错，有两处可斟酌：/);
  expect(nameVerdict({ ...o, xie: true })).toMatch(/^念出来有谐音，再想想：/);
});

it('生时写「子时（23–1 点，半夜）」，不写「前一天」（v12m-5）', () => expect(shiSay('子')).toBe('子时（23–1 点，半夜）'));

it('发给家人：「今天和 TA」存的那位默认不勾，要发自己勾（v14f-8）', () => {
  localStorage.setItem('huangli.ta.v1', JSON.stringify({ name: '小雨', birth: '2010-11-03' }));
  localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'a', kind: 'birth', name: '奶奶', m: 3, d: 5 }]));
  const { container } = render(<FamilyDays />);
  fireEvent.click([...container.querySelectorAll('button')].find((b) => b.textContent === '发给家人')!);
  const row = (n: string) => [...container.querySelectorAll<HTMLLabelElement>('.home-names label')].find((l) => l.textContent!.includes(n))!.querySelector<HTMLInputElement>('input[type=checkbox]')!;
  expect([row('奶奶').checked, row('小雨').checked]).toEqual([true, false]);
});

const TOLD: Jia = { birth: '1971-03-08', shan: '子' };
const Seen = () => { const [j] = useSeenJia(), t = useTold(); return <><i>{j.birth ?? '没有'}</i><b>{t?.from}</b><button type="button" onClick={t?.drop}>放下</button></>; };

it('推算页去挑日子：把这页填的人和朝向带过去，生日不进地址，不写进「我家」（v28m-1、2）', () => {
  const a = render(<PickLink id="donggong" from="哪年哪月动工" told={TOLD} href="#/pick?e=xiuzao">去</PickLink>).container.querySelector('a')!;
  expect(a.getAttribute('href')).toBe('#/pick?e=xiuzao&tf=donggong');
  fireEvent.click(a);
  expect(localStorage.getItem('huangli.jia.v2')).toBeNull();
  const { container } = render(<ToldJia id="donggong"><Seen /></ToldJia>);
  expect([container.querySelector('i')!.textContent, container.querySelector('b')!.textContent]).toEqual(['1971-03-08', '哪年哪月动工']);
  fireEvent.click(container.querySelector('button')!);
  expect(container.querySelector('i')!.textContent).toBe('没有');
});

it('页上没填别的、和「我家」一样：就是普通链接；翻月、刷新地址里的 tf 还在', () => {
  expect(render(<PickLink id="anzao" from="安灶方位" told={{}} href="#/pick?e=anzao">去</PickLink>).container.querySelector('a')!.getAttribute('href')).toBe('#/pick?e=anzao');
  const pickOf = (h: string) => (parseRoute(h, '2026-12-30') as { pick: PickRoute }).pick, r = pickOf('#/pick?e=anzao&m=2027-02&tf=anzao');
  expect(r.told).toBe('anzao');
  expect(pickHash(r)).toContain('tf=anzao');
  expect(pickOf('#/pick?e=anzao&tf=%3Cb%3E').told).toBeUndefined();
});

it('「过了×点再走」给的钟点自己能走：后面紧跟着凶时的等到过完（v28m-4）', () => {
  expect(goSay('08:00', '7–11 点', '', false, '11–13 点')).toMatch(/过了 13 点再走$/);
  expect(goSay('08:00', '7–11 点')).toMatch(/过了 11 点再走$/);
  expect(goSay('08:00', '7–11、15–17 点', '', false, '11–15 点')).toMatch(/过了 17 点再走$/);
  expect(goSay('18:00', '17–21 点', '', false, '21–23 点')).toMatch(/换个钟点$/);
});

it('九宫格下个月变什么：一边里只有一处变了的也说（v28m-6）', () => {
  const [a, b] = ['2026-12-24', '2027-01-20'].map((d) => wojia({ shan: '子', people: [] }, jieMonthOf(d)));
  expect(changes(a, b).at(-1)).toMatch(/东南偏东.*先别动了/);
});

it('大门水路：「五鬼运财」和上面「别开门」相反的，当场说听哪个（v28m-7）', async () => {
  const { MenshuiTool } = await import('../src/ui/dianji/tools/MenshuiTool');
  const { container } = render(<MenshuiTool />), btn = (t: string) => [...container.querySelectorAll('button')].find((b) => b.textContent!.replace('✓', '').trim() === t)!;
  fireEvent.click(btn('南'));
  fireEvent.submit(container.querySelector('form')!);
  await vi.waitFor(() => expect(container.textContent).toMatch(/正东南、正西南：别开门/));
  for (const d of container.querySelectorAll('details')) { d.open = true; fireEvent(d, new Event('toggle')); }
  expect(container.textContent).toMatch(/西南偏西、东南偏东，紧挨着最上面说「别开门」的地方，先用罗盘量准，别偏过去/) /* 盲审五：忌的只是正中那一段，点方位说偏东可以开，这里不再说别开 */;
});
