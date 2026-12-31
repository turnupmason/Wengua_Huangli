// @vitest-environment jsdom
/** 第十一轮 M 组：家里的日子、接下一件的界面。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FamilyDays } from '../src/ui/FamilyDays';
import { LineMore, NextThing } from '../src/ui/NextThing';
import { answerOf, lineItems, ticked } from '../src/services/homeLine';
import { familyLink, readFamily } from '../src/services/family';
import { addPicked, readPicked } from '../src/services/picked';

vi.mock('../src/domain/almanacShared', async (o) => { const m = await o<typeof import('../src/domain/almanacShared')>(); return { ...m, nowClock: () => ({ ...m.nowClock(), day: '2026-12-22' }) }; });
vi.mock('../src/services/digest', async (o) => ({ ...(await o<object>()), digest: async () => [], myDigest: async () => [] })); // 只换这两个，别的照原样（homeNow、busyOn 排提醒要用）
vi.mock('../src/services/api', async (o) => ({ ...(await o<object>()), fetchHour: async () => '钟点挑巳时（9–11 点）', fetchOften: async (d: string, n: number, xs: object[]) => ({ days: Array.from({ length: n }, (_, i) => ({ date: new Date(Date.parse(d) + i * 864e5).toISOString().slice(0, 10), tiers: xs.map(() => ({ tier: '平' })) })) }) }));
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 22, 10) }); localStorage.clear(); location.hash = '#/wode'; });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const btn = (n: string | RegExp) => screen.getByRole('button', { name: n });
const text = () => document.body.textContent!.replace(/\s/g, '');

describe('家里的日子', () => {
  it('只知道农历月日也能记；公历的替你换；记完说下一次是哪天', async () => {
    render(<FamilyDays />);
    fireEvent.click(btn('＋ 记一个日子'));
    fireEvent.click(btn('记下'));
    expect(screen.getAllByRole('alert').map((x) => x.textContent!.replace(/\u2060/g, '')).join('；')).toMatch(/写.*；选一下/); // 哪格没填，那格底下各写一句（盲审六）
    fireEvent.change(screen.getByLabelText('谁的'), { target: { value: '奶奶' } });
    fireEvent.change(screen.getByLabelText('农历几月'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('农历初几'), { target: { value: '20' } });
    fireEvent.click(btn('记下'));
    expect(text()).toMatch(/奶奶的农历生日.*记好了，1月27日（周三）。/); // 话写在刚记的那一行（N37g-2）
    await waitFor(() => expect(text()).toMatch(/想周末提前过，选1月23日（周六）/));
    fireEvent.click(btn('＋ 记一个日子'));
    fireEvent.click(btn('忌日'));
    fireEvent.change(screen.getByLabelText('谁的'), { target: { value: '爸爸' } });
    fireEvent.click(btn('只知道公历'));
    fireEvent.change(document.querySelector('.home-form input[type=date]')!, { target: { value: '2024-01-05' } });
    fireEvent.click(btn('记下'));
    expect(readFamily()).toMatchObject([{ kind: 'birth', m: 12, d: 20 }, { kind: 'ji', m: 11, d: 24, from: '2024-01-05' }]);
    expect(text()).toMatch(/爸爸的忌日1月1日（周五），还有10天农历冬月廿四，三周年/);
    fireEvent.click(screen.getAllByRole('button').find((b) => b.textContent!.replace(/\s/g, '').startsWith('奶奶的农历生日'))!); // D-0042 L04-2：点开这一行才有「去掉」
    fireEvent.click(btn('去掉：奶奶的农历生日'));
    expect(readFamily()).toHaveLength(1);
  });
  it('发给家人：先说清谁拿到都能看；自己那条要写家里人怎么叫', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, birth: '1995-05-03' }] }));
    const write = vi.fn(async (_: string) => {});
    Object.assign(navigator, { clipboard: { writeText: write } });
    render(<FamilyDays />);
    fireEvent.click(btn('发给家人'));
    expect(text()).toMatch(/链接里有称呼、日期和属相，谁拿到都能看。没有出生年份。/);
    const own = () => screen.getByLabelText('你，家里人怎么叫');
    expect(own().getAttribute('aria-invalid')).toBeNull(); // 没点过先不标红（App 实拍 38）
    fireEvent.click(btn('复制链接'));
    expect(own().getAttribute('aria-invalid')).toBe('true'); expect(document.activeElement).toBe(own()); expect(write).not.toHaveBeenCalled();
    fireEvent.change(own(), { target: { value: '小周' } });
    fireEvent.click(btn('复制链接'));
    await waitFor(() => expect(write).toHaveBeenCalled());
    expect(decodeURIComponent(write.mock.calls[0][0])).toMatch(/#\/wode\?f=s,5,3,小周,亥$/); // D-0042 r14-3、L04-1：自己的过公历；带属相（不带年份），两边说的是同一天
    expect(write.mock.calls[0][0]).not.toMatch(/1995/);
  });
  it('收到的：不登录就能看、能存；称呼里的标签只当文字；认不出的说一声', () => {
    location.hash = familyLink([{ kind: 'birth', name: '奶奶', m: 12, d: 20 }, { kind: 'wed', name: '爸妈', m: 10, d: 1 }]).split('#')[1];
    const r = render(<FamilyDays />);
    expect(text()).toMatch(/家里人发来2个日子/);
    fireEvent.click(btn(/存进我的/));
    expect(readFamily().map((x) => x.name)).toEqual(['奶奶', '爸妈']);
    expect(location.hash).toBe('#/wode');
    r.unmount();
    location.hash = '#/tixing?f=' + encodeURIComponent('b,1,1,<b>坏</b>');
    const q = render(<FamilyDays />);
    expect(q.container.querySelector('b b')).toBeNull();
    q.unmount();
    location.hash = '#/tixing?f=xx';
    render(<FamilyDays />);
    expect(text()).toMatch(/这条链接认不出来/);
  });
});

describe('接下一件', () => {
  it('准备的事打了勾就记住；婚礼已经定了的给那天，没定的给去挑', () => {
    addPicked('jiaqu', '2027-05-01');
    render(<NextThing name="领证" date="2027-01-08" today="2026-12-22" />);
    fireEvent.click(screen.getByLabelText('说好几点在哪儿碰头'));
    expect(ticked({ name: '领证', date: '2027-01-08' })).toEqual(['说好几点在哪儿碰头']);
    expect(text()).toMatch(/领证一周年.*2028年1月8日.*婚礼.*5月1日.*安床.*去挑.*回门.*5月3日/);
  });
  it('昨天搬家：顺利的记成纪念日、给下一件；改期的带回选日子', () => {
    addPicked('banjia', '2027-01-23');
    addPicked('kaiye', '2027-01-23');
    const today = '2027-01-24';
    render(<LineMore items={lineItems(today)} today={today} />);
    expect(text()).toMatch(/昨天搬家，顺利吗？/);
    fireEvent.click(screen.getAllByRole('button', { name: '顺利' })[text().indexOf('昨天搬家') < text().indexOf('昨天开业') ? 0 : 1]);
    expect(answerOf({ name: '搬家', date: '2027-01-23' })).toBe('ok');
    fireEvent.click(btn('把搬家这天记成纪念日'));
    expect(readFamily()).toMatchObject([{ kind: 'move', from: '2027-01-23' }]);
    expect(text()).toMatch(/安床.*暖房/); // 从头到尾叫暖房（16g-D）
    fireEvent.click(btn('改期了'));
    const a = screen.getByRole('link', { name: (s) => /^再挑一天开业/.test(s.replace(/[\s\u2060\u200b]/g, '')) /* 折行点不算字 */ });
    expect(a.getAttribute('href')).toBe('#/pick?e=kaiye&m=2027-01');
    fireEvent.click(a);
    expect(readPicked().kaiye).toBeUndefined();
  });
  it('丧事第二天不问顺不顺利，给下一个要记的日子', () => {
    addPicked('anzang', '2027-05-10');
    localStorage.setItem('huangli.zuoqi', '"2027-05-07"');
    render(<LineMore items={lineItems('2027-05-11')} today="2027-05-11" />);
    expect(text()).toMatch(/这几天辛苦了，好好歇一歇。下一个要记的是头七，5月13日（周四）。/);
    expect(text()).not.toMatch(/顺利|恭喜|纪念日/);
    fireEvent.click(btn('知道了'));
    expect(lineItems('2027-05-11').some((x) => x.ask)).toBe(false);
  });
});
