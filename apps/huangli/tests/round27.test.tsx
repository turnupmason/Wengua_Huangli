/** 第二十七批：前几轮报过、一直没改完的小毛病，一条一条照原场景走。 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { doneWord } from '../src/domain/after';
import { elseSay } from '../src/domain/calendarShare';
import { duoWeekends } from '../src/domain/duo';
import { forMe } from '../src/domain/forMe';
import { notices } from '../src/domain/remind';
import { jiGoSay } from '../src/domain/plain';
import { hourUse } from '../src/domain/decisive';
import { tierSay } from '../src/ui/common';
import { fireEvent } from '@testing-library/react';
import { see, setup } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
beforeEach(() => { localStorage.clear(); at('2026-12-23T10:10'); });
const jia = (x: object) => ({ 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }) });

describe('话说得对', () => {
  it('考完说「考完了」，不说「考过了」（r29-新7）', () => expect(doneWord('期末考试', 'kaoshi')).toBe('考完了'));
  it('出行赶上凶日：先叫他照常走，后面不甩一个「大凶」（r08-32-5）', () => expect(elseSay('大凶', 'chuxing')).not.toMatch(/凶/));
  it('满月酒的凶日：写不适合摆酒，家里过照常（r13-B3）', () => { expect(tierSay('凶', 'manyue')).toMatch(/摆酒.*照常/); expect(tierSay('平', 'manyue')).not.toMatch(/摆酒/); });
  it('怀着孩子的，诸事不宜那天说一声生孩子不看这个（r13-B4）', () => {
    const f = { ji: ['诸事不宜'], yi: [], lunarLabel: '十一月二十' } as never;
    expect(jiGoSay(f, undefined, true)).toContain('生孩子不看这个');
    expect(jiGoSay(f)).not.toContain('生孩子');
  });
  it('开店：下午的钟点最好，上午能用的也说（r20-30-7）', () => {
    const h = (zhi: string, verdict: string) => ({ zhi, verdict, range: { 巳: '9–11 点', 申: '15–17 点' }[zhi] ?? '', yi: [], ji: [] });
    const say = hourUse('kaiye', { cautions: [] } as never, [h('申', '大吉'), h('巳', '次吉')] as never).say;
    expect(say).toMatch(/^钟点挑申时.*；上午开门的，巳时.*也行/);
  });
  it('出门前四天，「出门」那格说收拾行李；坐月子四格不写「顺」（r08-31-6、r13-B6）', () => {
    for (let i = 0; i < 28; i++) {
      const d = new Date(Date.parse('2027-01-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10);
      expect(forMe('1996-08-12', d, {}, { pack: true })!.items.find((x) => x.kind === 'men')!.say).toMatch(/行李|证件|路上|充电/);
      expect(forMe('1996-08-12', d, {}, { yue: true })!.items.some((x) => x.word === '顺')).toBe(false);
    }
  });
  it('周四晚说周末：周五也写「周五也行」（那时候的「明天」已经是周五）', () => {
    const days = Array.from({ length: 14 }, (_, i) => new Date(Date.parse('2026-12-24T00:00:00Z') + i * 864e5).toISOString().slice(0, 10));
    const me = days.map((d) => forMe('1996-08-12', d, {})!), ta = days.map((d) => forMe('2000-03-05', d, {})!);
    const all = duoWeekends(me, ta, '小鹿');
    expect(all.length).toBeGreaterThan(0);
    for (const x of all) expect(`${x.title}${x.body}`).not.toContain('明天也行');
  });
  it('昨晚刚定的事，第二天早上不为它响（r17-N5）', () => {
    const xs = notices({ picked: true }, '2026-12-23T21:30', { days: [], picked: [{ name: '搬家', date: '2026-12-31', set: '2026-12-23', hash: '#/x', week: ['请好帮手'] }] as never });
    expect(xs.filter((x) => x.at.startsWith('2026-12-24'))).toEqual([]);
    expect(xs.length).toBeGreaterThan(0);
  });
});

describe('页面上', () => {
  it('从典籍点干支来的，写一句是哪个月的下一个（r26d-3）；网址里乱写的不照登', async () => {
    const q = (w: string) => `#/today?d=2028-07-01&gz=${encodeURIComponent(w)}`;
    expect((await see(q('五月的下一个丁亥日'), { tag: 'gz' })).txt).toContain('点过来的是五月的下一个丁亥日');
    expect((await see(q('点这里领红包日'), { tag: 'gz2' })).txt).not.toContain('领红包');
  }, 60000);
  it('月历上考试的坏日子不盖凶章（r29-新6）', async () => {
    const t = (await see('#/pick?e=kaoshi&m=2027-01', { member: true, tag: 'ks' })).face.join('\n');
    expect(t).not.toMatch(/凶\s*不宜/);
  }, 60000);
  it('搜「回国」：定了出门的，直说那天碰没碰上归忌（r08-31-5）', async () => {
    const act = async (c: HTMLElement) => {
      const box = await vi.waitFor(() => { const b = c.querySelector<HTMLInputElement>('.alm-search input'); expect(b).toBeTruthy(); return b!; }, { timeout: 20000 });
      fireEvent.focus(box); fireEvent.change(box, { target: { value: '回国' } });
      await vi.waitFor(() => expect(c.textContent).toMatch(/归忌/), { timeout: 20000 });
      await vi.waitFor(() => expect(c.textContent).toMatch(/你定的/), { timeout: 20000 }).catch(() => {});
    };
    expect((await see('#/pick', { ls: { 'huangli.picked.v1': JSON.stringify({ chuxing: ['2026-12-28'] }) }, act, tag: 'gui1' })).txt).toMatch(/你定的12月28日(不是|正好是)/);
    expect((await see('#/pick', { act, tag: 'gui2' })).txt).toContain('点到那天会告诉你');
  }, 90000);
  it('「我的」：放进过日历的写「已放进」（r04f-10）', async () => {
    const ls = { ...jia({ birth: '2003-06-18', single: true }), 'huangli.kept.v1': JSON.stringify({ next: [{ name: '看牙', date: '2026-12-30', hash: '#/today' }] }) };
    expect((await see('#/wode', { ls, tag: 'k1' })).txt).toContain('放进手机日历');
    expect((await see('#/wode', { ls: { ...ls, 'huangli.nextask.v1': JSON.stringify({ '历|看牙|2026-12-30': '2026-12-23' }) }, tag: 'k2' })).txt).toContain('已放进，再放一次');
  }, 60000);
  it('自己没填生日的，朋友发来的那天先看到他说的那一句（38d-3）', async () => {
    const { DAY_TIP } = await import('../src/domain/talk');
    at('2026-12-25T10:10');
    const t = (await see('#/today?d=2026-12-25&off=480&tp=0', { tag: 'tp' })).txt;
    expect(t).toContain(DAY_TIP[0].t.replace(/^适合/, ''));
  }, 60000);
  it('「该理发了」点进来：说清日历里提醒的是哪天（38d-5）', async () => {
    const t = (await see(`#/pick?e=titou&d=2027-01-23&from=cal&n=${encodeURIComponent('该理发了')}`, { tag: 'cut' })).txt;
    expect(t).toContain('1月23日');
  }, 60000);
});

describe('最后六条', () => {
  it('主事的人属相相冲：冲煞那行不再说「当天留意即可」（r20c-1、F21）', async () => {
    const l = (await see('#/pick?e=kaiye&m=2027-04&d=2027-04-05', { member: true, ls: jia({ birth: '1992-05-10', head: '小林' }), tag: 'lin' } as never)).lines.find((x) => /^冲猴/.test(x));
    expect(l).toBeTruthy();
    expect(l).not.toMatch(/留意即可/);
  }, 60000);
  it('首页叫他哪天约人，前一晚的提醒也说一声（r01f-5）', async () => {
    Object.entries(jia({ birth: '1996-08-12' })).forEach(([k, v]) => localStorage.setItem(k, v));
    const [{ planned }, { myDigest }, { forMeDays }, { meetOf }] = await Promise.all([import('../src/services/remind'), import('../src/services/digest'), import('../src/services/forMe'), import('../src/services/meet')]);
    // 那一周头一个合适的日子（周一 12 月 28 日起）
    const d = (await meetOf(await forMeDays('1996-08-12', '2026-12-28', 3, { birth: '1996-08-12' }))).days[0]!;
    expect(d).toBeTruthy();
    const eve = new Date(Date.parse(`${d}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
    const n = (await planned({ daily: '21:00' } as never, await myDigest())).find((x) => x.at.startsWith(eve) && x.at.slice(11) === '21:00');
    expect(`${n?.title}${n?.body}`).toMatch(/约人见面|见朋友|约人吃饭|找人聊聊|见面顺/) /* 那句已拿见面打头的，不再说一遍 */;
  }, 60000);
  it('掉头发的梦：「头秃发落」归在老书的原话，不算「只沾到几个字」（r21-30-6）', async () => {
    const { mlFit } = await import('../src/domain/menglin');
    expect(mlFit({ t: '髮白落', k: ['头发'] }, '头发掉光了')).toBe(true);
    expect(mlFit({ t: '齿牙露', k: ['牙'] }, '牙齿掉了')).toBe(false);
  });
});

describe('第九批之前补的两条', () => {
  it('「房子朝向配日子」和选日子给同一条理由、同样往后找（r17-N2）', async () => {
    at('2026-12-23T21:12');
    const t = (await see('#/tuisuan/zuoxiang', { member: true, ls: { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我', birth: '1991-06-15', shan: '子', single: true }] }) }, tag: 'zx', act: async (c: HTMLElement) => {
      for (let i = 0; i < 500 && !c.querySelector('.dj-tool select'); i++) await new Promise((ok) => setTimeout(ok, 20)); // 工具是分开加载的，机器忙的时候等它出来
      const sel = [...c.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'anchuang'))!;
      fireEvent.change(sel, { target: { value: 'anchuang' } });
      fireEvent.change([...c.querySelectorAll<HTMLInputElement>('.dj-tool input[type=date]')].at(-1)!, { target: { value: '2026-12-26' } });
      fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '看结果')!);
      for (let i = 0; i < 200 && !/月可选的日子/.test(c.textContent ?? ''); i++) await new Promise((r) => setTimeout(r, 20));
    } } as never)).txt;
    expect(t).toMatch(/和事主（属羊）的生肖不太合[^。]*。?几部书合看本来是「次吉」/); // 第三十三批：「三杀」外面改说「和生肖不太合」（不吓人），两处同一句
    expect(t).toMatch(/没有合适的。最近 ?2027年1月1日 周五/);
  }, 90000);
  it('勾了拜财神的，桌面小组件天天写着财神在哪边（p04d-1）', async () => {
    const { widgetJson } = await import('../src/services/remind');
    const d = [{ d: '2026-12-24', w: '周四', l: '冬月十六', t: '', yi: [], ji: [], p: { s: '照片备份', t: '适合备份照片' } }] as never;
    expect(JSON.parse(widgetJson(d, '2026-12-24')).days[0].n).toBe('');
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ gods: ['财神'] }));
    expect(JSON.parse(widgetJson(d, '2026-12-24')).days[0].n).toBe('财神正南');
  });
});
