// @vitest-environment jsdom
/** 第 33 批第 10 组「定好以后」之二：定好那张卡、从手机日历点回来。资料全是虚构的。 */
import { fireEvent, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { yuxiajiLeaf } from '../server/yuxiaji';
import { dropLabel, plus } from '../src/domain/familyDays';
import { hourSay } from '../src/services/homePlan';
import { keptSay } from '../src/ui/NextThing';
import { festOpen, todayShare } from '../src/domain/todayShare';
import { copyOf, see, setup, tap } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => { process.env.TZ = 'Asia/Shanghai'; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(t)); };
const picked = (e: string, d: string, info: object = {}) => ({ 'huangli.picked.v1': { [e]: [d] }, 'huangli.picked.info.v1': { [`${e}|${d}`]: { a: '2026-12-23', ...info } } });

describe('定好那张卡', () => {
  it('勾「不写是什么事」不在上面冒出一行：那句话写在勾的旁边，一开始就占好位子（33）', async () => {
    at('2026-12-23T10:00:00+08:00');
    const h = '#/pick?e=banjia&m=2027-03&d=2027-03-06', ls = picked('banjia', '2027-03-06');
    const says = () => document.querySelector('.next-thing > .add-cal')!.textContent;
    let was = '', now = '';
    await see(h, { ls, tag: '勾', act: async () => {
      was = says()!;
      const box = await waitFor(() => document.querySelector<HTMLInputElement>('.next-hush input')!);
      expect(box.parentElement!.textContent).toBe('手机日历里不写是什么事，点开才看得到');
      fireEvent.click(box); await waitFor(() => expect(box.checked).toBe(true)); now = says()!;
    } });
    expect(now).toBe(was);
  }, 90000);
  it('记到期日照真的说：付款首页倒数，四年后的到期在「我的」里（19）', () => {
    const t = '2026-12-30', pay = { name: '付款', date: '2027-01-15' }, end = { name: '合同到期', date: '2031-12-30' };
    expect(keptSay([pay], t)).toBe('记下了，付款 1月15日（周五），首页会倒数。');
    expect(keptSay([pay, end], t)).toMatch(/^记下了，付款 1月15日（周五），首页会倒数；合同到期 2031年12月30日（周二），在「我的」里倒数，放进手机日历，到期前 \d+ 天说一声。$/);
    expect(keptSay([end], t)).not.toMatch(/首页/);
  });
  it('去掉一样，撤回条写年份、字不挨着（20、23）', () => {
    expect(dropLabel('交接', '2031-12-30', '2026-12-30')).toBe('去掉：交接 2031年12月30日');
    expect(dropLabel('理发', '2027-01-10', '2026-12-30')).toBe('去掉：理发 1月10日');
    expect(dropLabel('搬家', '2026-12-10', '2027-01-30', -Infinity)).toBe('去掉：搬家 2026年12月10日');
  });
  it('钟点过了就不再叫人挑（27）；白天还说', async () => {
    const x = { event: 'chuxing' as const, name: '出远门', date: '2027-01-21' };
    at('2027-01-21T09:00:00+08:00'); expect(await hourSay(x)).toMatch(/\d+–\d+ 点/);
    at('2027-01-21T23:30:00+08:00'); expect(await hourSay(x)).toBe('');
  }, 60000);
});

describe('从手机日历点回来，资料清掉了', () => {
  it('头一屏就写几点最好；点「再定一次」停在「已定」那张卡（7、25）', async () => {
    at('2027-01-10T20:05:00+08:00');
    const h = '#/pick?e=kaiye&m=2027-01&d=2027-01-11&from=cal', tops: string[] = [];
    Element.prototype.scrollIntoView = function () { tops.push((this as Element).className || this.tagName); };
    const a = await see(h, { tag: '回来' });
    expect(a.txt).toMatch(/明天开业/); expect(a.txt).toMatch(/钟点挑.时（\d+–\d+ 点/);
    const b = await see(h, { tag: '再定', act: async (c) => { tops.length = 0; await tap(/^再定一次$/)(c); } });
    expect(b.txt).toMatch(/开业已定/);
    await waitFor(() => expect(tops.at(-1)).toMatch(/pick-fixed/));
  }, 90000);
  it('隔了年的写年份（9）', async () => {
    at('2026-12-23T10:00:00+08:00');
    expect((await see('#/pick?e=jiaqu&m=2027-05&d=2027-05-15&from=cal', { tag: '隔年' })).txt).toMatch(/2027年5月15日/);
  }, 90000);
  it('「该理发了」那条：顶上说日历里放的是哪天几点；链接里没写几点的只说哪天（18）', async () => {
    at('2027-01-16T20:05:00+08:00');
    const h = `#/pick?e=titou&m=2027-01&d=2027-01-23&n=${encodeURIComponent('该理发了')}&from=cal`;
    expect((await see(`${h}&at=${encodeURIComponent('11–13 点')}`, { tag: '写了几点' })).txt).toContain('手机日历里放的是 1月23日（周六） 11–13 点。');
    const old = (await see(`${h}&at=${encodeURIComponent('<b>乱写的</b>')}`, { tag: '没写几点' })).txt;
    expect(old).toContain('手机日历里放的是 1月23日（周六）。'); expect(old).not.toContain('乱写');
  }, 90000);
});

describe('换一天、发出去', () => {
  it('勾过的跟着新日子走；和人家约过日子的那几样去了勾，说清是哪天改过来的（6）', async () => {
    at('2026-12-23T10:00:00+08:00');
    const hotel = '酒店或场地先订下来，好日子订得早', dress = '婚纱照拍好，礼服、西装去试', ls = { ...picked('jiaqu', '2027-05-24'), 'huangli.prep.v1': { '婚礼|2027-05-24': [hotel, dress] } };
    let prep = '';
    const x = await see('#/pick?e=jiaqu&m=2027-05&d=2027-05-15&huan=2027-05-24&lz=0', { ls, tag: '换', act: async (c) => { await tap(/^换成这天$/)(c); await waitFor(() => expect(c.textContent).toMatch(/婚礼已定/)); prep = localStorage.getItem('huangli.prep.v1')!; } });
    expect(JSON.parse(prep)['婚礼|2027-05-15']).toEqual([dress]);
    expect(JSON.parse(prep)['婚礼|2027-05-24']).toBeUndefined();
    expect(x.txt).toMatch(/从 5月24日 改过来的：和人家约过日子的 1 样先去了勾，按新日子对好再勾上/);
  }, 90000);
  it('定了的不带「备选」；还没定、先问家人的照旧带（5）', async () => {
    at('2026-12-23T10:00:00+08:00');
    const h = '#/pick?e=jiaqu&m=2027-05&d=2027-05-15&lz=0', ls = { 'huangli.couple': ['丑', '亥'] };
    expect(await copyOf(h, { member: true, ls: { ...ls, ...picked('jiaqu', '2027-05-15') } })).not.toContain('备选：');
    expect(await copyOf(h, { member: true, ls })).toContain('备选：');
  }, 120000);
  it('全年每个节：发出去的头一句，和收的人点开顶上那条灰的一样（14）', () => {
    let n = 0;
    for (let d = '2026-12-24'; d < '2027-12-31'; d = plus(d, 1)) {
      const leaf = yuxiajiLeaf(d), open = festOpen(leaf);
      if (open) { n++; expect(todayShare(leaf).summary, d).toMatch(new RegExp(`^${open.slice(0, 6)}`)); }
    }
    expect(n).toBeGreaterThan(12);
  }, 60000);
  it('定好以后点「看这天」：打开「这天书上怎么说」（17）', async () => {
    at('2026-12-23T10:00:00+08:00');
    let open = false;
    await see('#/pick?e=banjia&m=2027-03&d=2027-03-06', { ls: picked('banjia', '2027-03-06'), tag: '看这天', act: async (c) => { await waitFor(() => c.querySelector('.pick-day-details') || expect(0).toBe(1)); fireEvent.click(c.querySelector('.pick-day-details')!); open = c.querySelector<HTMLDetailsElement>('.pick-fixed-books')!.open; } });
    expect(open).toBe(true);
  }, 90000);
});
