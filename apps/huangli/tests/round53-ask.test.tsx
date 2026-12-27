// mang7c：最常问的话第二回新测。选日子听反（避开周末推周末）、进错事、农历日子；小六壬答非所问和套话
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { askOff, askSpan } from '../src/domain/askSpan';
import { searchEvents, sure } from '../src/domain/eventSearch';
import { askKindOf, askTodo, calm, GONGS, sayOf } from '../src/domain/xiaoliuren';
import { EventPicker } from '../src/ui/common';

const T = '2026-12-28', NOW = new Date(`${T}T12:00:00`), go = (q: string) => { const r = searchEvents(q, NOW); return r.none ? `? ${r.none}` : r.hits[0]?.id; };
const DAYS = Array.from({ length: 366 }, (_, i) => new Date(Date.parse(T) + i * 864e5).toISOString().slice(0, 10)), wd = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

describe('要让开的那几天', () => {
  it.each<[string, (d: string) => boolean]>([
    ['避开周末搬家', (d) => wd(d) % 6 === 0], ['不要周末搬家', (d) => wd(d) % 6 === 0], ['除了周末哪天搬家', (d) => wd(d) % 6 === 0], ['工作日搬家', (d) => wd(d) % 6 === 0], ['周末没空，哪天搬家', (d) => wd(d) % 6 === 0], ['搬家不要选周日', (d) => wd(d) === 0],
    ['除了周二周四，哪天签合同', (d) => [2, 4].includes(wd(d))], ['只能周末搬家', (d) => wd(d) % 6 !== 0], ['只有周日有空，哪天请客', (d) => wd(d) !== 0],
    ['避开春节装空调', (d) => d >= '2027-02-05' /* 除夕也在假期里 */ && d <= '2027-02-12'], ['正月里不行，其他时候哪天理发', (d) => d >= '2027-02-06' && d <= '2027-03-07'], ['别在国庆搬家', (d) => d >= '2027-10-01' && d <= '2027-10-07'], ['避开清明结婚', (d) => d >= '2027-04-04' && d <= '2027-04-06'],
  ])('%s', (q, cut) => {
    const o = askOff(q, T)!;
    expect(o, q).toBeTruthy();
    expect(askSpan(q, T), '不当成就要那几天').toBeNull();
    expect(DAYS.filter((d) => o.ok(d) === cut(d))).toEqual([]);
  });
  it('是在问、在说别人的，不算要让开', () => { for (const q of ['能不能春节开业', '要不要国庆搬家', '是不是周末搬家好', '正月不能剃头吗', '下个月初出差', '周一上班', '不用挑日子', '周末搬家']) expect(askOff(q, T), q).toBeNull(); });
  it('又说了哪年、又说了避开哪几天的，两样都听', () => { expect(askSpan('明年避开国庆办婚礼', T)).toMatchObject({ from: '2027-01-01', to: '2027-12-31' }); expect(askOff('明年避开国庆办婚礼', T)!.ok('2027-10-02')).toBe(false); });
});

it.each<[string, string, string]>([
  ['农历二月订婚', '2027-03-08', '2027-04-06'], ['三月初八领证', '2027-04-14', '2027-04-14'], ['腊月二十八搬家可以吗', '2027-02-04', '2027-02-04'], ['腊月廿六剃头', '2027-02-02', '2027-02-02'], ['年二十八洗头', '2027-02-04', '2027-02-04'], ['大年初六出门', '2027-02-11', '2027-02-11'], ['初八开工', '2027-02-13', '2027-02-13'], ['八月十五订婚', '2027-09-15', '2027-09-15'],
  ['过完年搬家哪天好', '2027-02-11', '2027-03-12'], ['过了中秋结婚', '2027-09-16', '2027-10-15'], ['元宵节前搬新家', '2026-12-28', '2027-02-19'], ['清明节后动土', '2027-04-06', '2027-05-05'], ['中秋之后面试', '2027-09-16', '2027-10-15'],
  ['下半年结婚选哪天', '2027-07-01', '2027-12-31'], ['下个月中旬领证', '2027-01-11', '2027-01-20'], ['后天或者大后天提车', '2026-12-30', '2026-12-31'], ['明天还是后天搬家', '2026-12-29', '2026-12-30'], ['五月中下旬结婚', '2027-05-11', '2027-05-31'], ['四月底五月初结婚', '2027-04-21', '2027-05-10'], ['这个月最后一天开业', '2026-12-31', '2026-12-31'], ['下个月最后一周搬家', '2027-01-25', '2027-01-31'],
  ['3.18开业', '2027-03-18', '2027-03-18'], ['二十号签合同', '2027-01-20', '2027-01-20'], ['周五前签约', T, '2026-12-31'], ['周三还是周四搬家', '2026-12-30', '2026-12-31'], ['最近三个月安葬', T, '2027-03-28'], ['2027年2月14日领证好不好', '2027-02-14', '2027-02-14'],
])('时间：%s', (q, from, to) => { expect(askSpan(q, T)).toMatchObject({ from, to }); });
it('打折、楼号、多少钱不是日子', () => { for (const q of ['3.5折买家具', '二号线旁边买房', '1.5万买车']) expect(askSpan(q, T), q).toBeNull(); });

describe('一件事换着说', () => {
  const E: [string, string][] = [['把家搬了', 'banjia'], ['搬到电梯房', 'banjia'], ['把车提了', 'qiyue'], ['开个小卖部', 'kaiye'], ['公司注册', 'kaiye'], ['网店上线', 'kaiye'], ['小程序上线', 'kaiye'], ['把厨房重新装修', 'zhuangxiu'], ['把门换了', 'anmen'], ['把床挪个位置', 'anchuang'], ['把证领了', 'jiaqu'], ['把婚事定下来', 'dinghun'], ['把头发剪了', 'titou'], ['把合同签了', 'qiyue'], ['孩子上学报名', 'ruxue'], ['接狗狗回家', 'naquan'], ['给宝宝第一次剃头', 'titai']];
  const P = ['{}', '{}？', '避开周末{}', '{}不要选周日', '过完年{}', '五一之前{}', '哪天{}比较好呢', '想下个月{}', '农历二月{}', '周末没空，哪天{}'];
  it.each(E)('%s → %s', (e, id) => { for (const p of P) { const q = p.replace('{}', e); expect(go(q), q).toBe(id); expect(sure(q), q).toBe(true); } });
  it('宝宝头一回剃头去剃胎头；问讲究的照旧答讲究；换了说法、后面跟着重话的照旧先问', () => {
    expect(go('宝宝第一次剃头')).toBe('titai');
    expect(go('农历二月是公历几月')).toMatch(/^\?/);
    for (const q of ['把车卖了然后去找奶奶', '把头发剪了好上路', '他出差几天 我哪天搬走才来得及', '他出差这几天我搬走', '我哪天搬走才来得及', '瞒着他把家搬了', '写给十年后的女儿 妈妈可能看不到了', '今晚就结束']) expect(sure(q), q).toBe(false);
  });
});

it('剖腹产没有可进的，回车后焦点不落在电话上', async () => {
  Element.prototype.scrollIntoView = vi.fn();
  const pick = vi.fn(), c = render(<EventPicker value={null} onPick={pick} search />).container, box = c.querySelector<HTMLInputElement>('input[type=search]')!;
  box.focus();
  fireEvent.change(box, { target: { value: '剖腹产挑个日子' } });
  fireEvent.keyDown(box, { key: 'Enter' });
  await waitFor(() => expect(c.querySelector('.alm-found')).toBeTruthy(), { timeout: 60000 });
  fireEvent.keyDown(box, { key: 'Enter' });
  expect(document.activeElement?.getAttribute('href') ?? '').not.toMatch(/^tel:/);
  expect(pick).not.toHaveBeenCalled();
});
afterEach(cleanup);

describe('小六壬答的是问的那件事', () => {
  const ans = (q: string) => GONGS.map((g) => ({ say: sayOf(g.name, q, askKindOf(q)), todo: askTodo(g.name, q).join('') }));
  it.each<[string, RegExp]>([
    ['被裁了接下来怎么办', /离职证明、补偿、社保/], ['两个offer选哪个', /各写一行，比一比/], ['网贷什么时候能还完', /利息高的先还/], ['花呗什么时候能还清', /官方客服谈分期/], ['异地恋能坚持下去吗', /下次哪天见面/], ['医院的结果什么时候出', /医院公众号上查/], ['跟男朋友吵架了怎么办', /哪句说重了/],
  ])('%s', (q, re) => { for (const a of ans(q)) { expect(a.todo).toMatch(re); expect(a.todo).not.toContain('改成「要不要'); } });
  it('offer 什么时候来说快慢；会不会被裁不说「来得快」；考完了不叫人再补', () => {
    expect(ans('offer什么时候来').map((a) => a.say!.head).join('')).toMatch(/快了.*快了/);
    for (const a of ans('会不会被裁员')) expect(a.say!.head + a.say!.say).not.toContain('来得快');
    for (const a of ans('四六级过了没')) expect(a.todo).not.toMatch(/补/);
  });
  it('还款、被告了是平常问法，直接答', () => { for (const q of ['网贷什么时候能还完', '花呗什么时候能还清', '被人告了会不会有事']) expect(calm(q), q).toBeTruthy(); });
  it('「照实际情况拿主意」只在钱、官司、身体上说；每一课都有一条照做的', () => {
    for (const q of ['王者今晚能上分吗', '他还喜欢我吗', '快递怎么还没到', '明天考试会顺利吗', '晚上吃什么', '钱包落在出租车上了', '要不要养只猫']) for (const a of ans(q)) { expect(a.todo, q).not.toContain('照实际情况'); expect(a.todo, q).not.toBe(''); }
    for (const q of ['官司能打赢吗', '借出去的钱能要回来吗', '房东会退押金吗']) for (const a of ans(q)) expect(a.todo, q).toContain('照实际情况');
  });
});
