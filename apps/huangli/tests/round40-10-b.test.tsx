// @vitest-environment jsdom
/** 第 33 批第 10 组「定好以后」之二：定好那张卡、从手机日历点回来。资料全是虚构的。 */
import { fireEvent, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { leafAnswer } from '../server/almanac';
import { dropLabel, plus } from '../src/domain/familyDays';
import { hourSay, moreNotices } from '../src/services/homePlan';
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
    expect(keptSay([pay, end], t)).toMatch(/^记下了，付款 1月15日（周五），首页会倒数；合同到期 2031年12月30日（周二），在「我的」里倒数，加到日历，到期前 \d+ 天说一声。$/);
    expect(keptSay([end], t)).not.toMatch(/首页/);
  });
  it('去掉一样，撤回条写年份、字不挨着（20、23）', () => {
    expect(dropLabel('交接', '2031-12-30', '2026-12-30')).toBe('去掉：交接 2031年12月30日');
    expect(dropLabel('理发', '2027-01-10', '2026-12-30')).toBe('去掉：理发 1月10日');
    expect(dropLabel('搬家', '2026-11-10', '2027-01-30')).toBe('去掉：搬家 2026年11月10日'); // 年份只一条规矩（D-0047 第 154 条）：办过的也是两个月以外才写
    expect(dropLabel('搬家', '2026-12-10', '2027-01-30')).toBe('去掉：搬家 12月10日');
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
    expect((await see(`${h}&at=${encodeURIComponent('11–13 点')}`, { tag: '写了几点' })).txt).toContain('手机日历里放的是1月23日（周六） 11–13 点。');
    const old = (await see(`${h}&at=${encodeURIComponent('<b>乱写的</b>')}`, { tag: '没写几点' })).txt;
    expect(old).toContain('手机日历里放的是1月23日（周六）。'); expect(old).not.toContain('乱写');
  }, 90000);
});

describe('换一天、发出去', () => {
  it('勾过的跟着新日子走；和人家约过日子的那几样去了勾，说清是哪天改过来的（6）', async () => {
    at('2026-12-23T10:00:00+08:00');
    const hotel = '酒店或场地先订下来，好日子订得早', dress = '婚纱照拍好，礼服、西装去试', ls = { ...picked('jiaqu', '2027-05-24'), 'huangli.prep.v1': { '婚礼|2027-05-24': [hotel, dress] } };
    let prep = '';
    const x = await see('#/pick?e=jiaqu&m=2027-05&d=2027-05-15&huan=2027-05-24&lz=0', { ls, tag: '换', act: async (c) => { await tap(/^换成\d/)(c); await waitFor(() => expect(c.textContent).toMatch(/婚礼已定/)); prep = localStorage.getItem('huangli.prep.v1')!; } });
    expect(JSON.parse(prep)['婚礼|2027-05-15']).toEqual([dress]);
    expect(JSON.parse(prep)['婚礼|2027-05-24']).toBeUndefined();
    expect(x.txt).toMatch(/从2027年5月24日改过来的：和人家约过日子的 1 样先去了勾，按新日子对好再勾上/);
  }, 90000);
  it('定了的不带「备选」；还没定、先问家人的照旧带（5）', async () => {
    at('2026-12-23T10:00:00+08:00');
    const h = '#/pick?e=jiaqu&m=2027-05&d=2027-05-15&lz=0', jia = { engaged: true, birth: '1995-06-18', nvBirth: '1997-11-02', self: '男', name: '我家' } as never;
    expect(await copyOf(h, { member: true, jia, ls: picked('jiaqu', '2027-05-15') })).not.toContain('备选：');
    expect(await copyOf(h, { member: true, jia })).toContain('备选：');
  }, 120000);
  it('全年每个节：发出去的头一句，和收的人点开顶上那条灰的一样（14）', () => {
    let n = 0;
    for (let d = '2026-12-24'; d < '2027-12-31'; d = plus(d, 1)) {
      const leaf = leafAnswer(d), open = festOpen(leaf);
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

describe('先放着的、签完的', () => {
  it('先放着的婚礼点进来，先看倒排单子：过了时候的写「现在就办」，别的写最晚哪天；发出去的不带生日（24）', async () => {
    at('2027-01-21T21:10:00+08:00');
    const ls = { 'huangli.hold.v1': { 'jiaqu|2027-10-30': { n: '婚礼', at: '2027-02-04' }, 'jiaqu|2027-11-06': { n: '婚礼', at: '2027-02-04' } } };
    const x = await see('#/pick?e=jiaqu&m=2027-10&d=2027-10-30&lz=0', { jia: { engaged: true, birth: '1995-06-18', nvBirth: '1997-11-02', self: '男', name: '我家' } as never, ls, tag: '放着' });
    expect(x.txt).toMatch(/婚礼要是定 ?10月30日（周六），这样倒着排/);
    const flat = x.txt.replace(/\s/g, '');
    expect(flat).toMatch(/现在就办酒店或场地先订下来.*8月1日以前婚纱照拍好.*9月15日以前请帖发出去.*前一晚/);
    expect(x.txt).toMatch(/换成看 ?11月6日/);
    at('2027-08-20T10:00:00+08:00');
    const aug = (await see('#/pick?e=jiaqu&m=2027-10&d=2027-10-30&lz=0', { ls, tag: '放到八月' })).txt.replace(/\s/g, '');
    expect(aug).toMatch(/现在就办酒店或场地先订下来[^以]*婚纱照拍好/); // 都过了时候的合在一条里（盲审六）
    expect(aug).toContain('好日子有2028年1月18日');
  }, 120000);
  it('签完一个星期付款还没记：手机上说一次；记了、点过「不用」的不说（32）', () => {
    at('2027-01-12T10:00:00+08:00');
    const set = (o: object) => { localStorage.clear(); for (const [k, v] of Object.entries({ ...picked('qiyue', '2027-01-11'), ...o })) localStorage.setItem(k, JSON.stringify(v)); };
    const say = () => moreNotices({ picked: true } as never, '2027-01-12', []).filter((x) => /付款/.test(x.title));
    set({}); expect(say().map((x) => [x.at, x.title])).toEqual([['2027-01-18T10:00', '付款是哪天？记一下，到时叫你']]);
    set({ 'huangli.nextask.v1': { '签约|2027-01-11': 'x' } }); expect(say()).toEqual([]);
    set({ 'huangli.kept.v1': { next: [{ name: '付款', date: '2027-01-25' }] } }); expect(say()).toEqual([]);
  });
});

it('写过名字的：已定卡、换日子、取消、发出去的字都是同一个名字；面试写了哪家也认得是面试', async () => {
  at('2026-12-24T10:00:00+08:00');
  const n = { 'huangli.picked.v1': { kaiye: ['2027-01-11'] }, 'huangli.picked.info.v1': { 'kaiye|2027-01-11': { a: '2026-12-24', n: '旺角店开业' } } }, h = '#/pick?e=kaiye&m=2027-01&d=2027-01-11';
  expect((await see(h, { member: true, ls: n, tag: '店名' })).txt).toMatch(/旺角店开业已定 ?1月11日/);
  expect(await copyOf(h, { member: true, ls: n })).toMatch(/^旺角店开业（已定）：2027年1月11日/);
  const x = await see('#/pick?e=kaiye&m=2027-01&d=2027-01-23&huan=2027-01-11', { member: true, ls: n, tag: '店名换', act: async (c) => { expect(c.textContent).toMatch(/旺角店开业还定在/); expect(c.textContent).not.toMatch(/已经定了/); /* 只说一遍（合并时丢过） */ await tap(/^换成\d/)(c); await waitFor(() => expect(c.textContent).toMatch(/旺角店开业已定/)); await tap(/^取消定日$/)(c); } });
  expect(x.txt).toMatch(/旺角店开业 ?1月23日 ?取消了/);
  const m = { 'huangli.picked.v1': { kaoshi: ['2027-01-08'] }, 'huangli.picked.info.v1': { 'kaoshi|2027-01-08': { a: '2026-12-24', n: '某某公司面试' } } };
  expect((await see('#/pick?e=kaoshi&m=2027-01&d=2027-01-08', { ls: m, tag: '哪家', act: async (c) => { await tap(/^取消定日$/)(c); await tap(/^不去了$/)(c); } })).txt).toMatch(/还有别家的，面试约在哪天/);
  // 点「换一天」换的，哪家公司也跟着走（L01h-1，合并时丢过）；没说要换的不给「换成」，多半是又一家（盲审五 w55f-1）
  let info = ''; await see('#/pick?e=kaoshi&m=2027-01&d=2027-01-20&huan=2027-01-08', { ls: m, tag: '直接换', act: async (c) => { await tap(/^换成\d/)(c); await waitFor(() => expect(localStorage.getItem('huangli.picked.v1')).toMatch(/2027-01-20/)); info = localStorage.getItem('huangli.picked.info.v1')!; } });
  expect(JSON.parse(info)['kaoshi|2027-01-20'].n).toBe('某某公司面试');
}, 120000);

