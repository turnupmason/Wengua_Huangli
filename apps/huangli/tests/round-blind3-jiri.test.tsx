/** 盲审第三轮：记一个日子、定好的日子（每月的、只一回的）、发给家人、人情账（t26m，另有 t19m 的 L1、L2）。资料全是虚构的。 */
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fieldHelp, loadScore, plainDay } from '../src/domain/fieldHelp';
import { leadLine } from '../src/domain/todayLead';
import { addGift } from '../src/services/gifts';
import { answerOf, doneDates, monthRows, openDates, setAnswer, unsaidDates } from '../src/services/homeLine';
import { homeYear } from '../src/services/homeYear';
import { monthlyBefore } from '../src/services/lastEvent';
import { keepDates, readKept, type KeptDate } from '../src/services/picked';
import { CallNote } from '../src/ui/CallNote';
import { drafts } from '../src/ui/dianji/toolKit';
import { FamilyDays } from '../src/ui/FamilyDays';
import { GiftsView } from '../src/ui/GiftsView';
import { MineView } from '../src/ui/MineView';
import ask7 from './fixtures/ask7a.json';
import ask7own from './fixtures/ask7own.json';

process.env.TZ = 'Asia/Shanghai';
beforeAll(async () => { await loadScore(); }, 60000);
const at = (d: string) => vi.setSystemTime(new Date(`${d}T10:05:00+08:00`));
beforeEach(() => { localStorage.clear(); drafts.clear(); location.hash = '#/wode'; vi.useFakeTimers({ toFake: ['Date'] }); at('2026-12-30'); vi.stubGlobal('fetch', vi.fn(async () => new Response('{}'))); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const clean = (s: string) => s.replace(/[\u2060\u200b\s]/g, '');
const text = (el: Element | null = document.body) => clean(el!.textContent!);
const btn = (t: string) => [...document.querySelectorAll('button')].find((b) => text(b) === t || clean(b.getAttribute('aria-label') ?? '') === t);
const tap = (t: string) => fireEvent.click(btn(t)!);
const type = (label: string, v: string) => fireEvent.change([...document.querySelectorAll('label')].find((l) => text(l).startsWith(label))!.querySelector('input')!, { target: { value: v } });
const next = (...xs: KeptDate[]) => keepDates('next', xs);
const row = (name: string) => text([...document.querySelectorAll('.home-rows li')].find((l) => text(l).startsWith(name)) ?? document.createElement('i'));
const mine = () => render(<MineView user={null} state="member" />);

describe('平常小事不出「心里撑不住」那行（t26m-1、t19m-L1）', () => {
  const PLAIN = '换身份证 领养老金 孙子开学 女儿高考 女儿回家 给车加油 存款到期 退休手续 暖气缴费 广场舞比赛 带妈看牙 换驾照 车险到期 还房贷 体检 周三体检 想吃饺子 妈妈血压正常 爸爸复查 打疫苗 交电费 办社保卡 领新护照 办护照 回老家'.split(' ');
  // 单看平常、其实说不准的：那行照旧在
  const KEEP = '寿险到期 最后期限 还债 生命到期 我到期 考试没过 退掉房子 把猫送人 给孩子留钱 上路那天 去海边走走 离开这个家 存款给妈妈 遗嘱公证 送走孩子 见女儿一面 女儿最后高考 过完生日 收拾好东西 银行卡密码给老公 保险受益人改女儿 永远睡着 停止呼吸 退休金给儿子 把钱取光 没有明天 倒计时一天 存款清零 注销手机号 停掉社保 去天上 选墓地 写好信 去陪爸爸 想妈妈 带孩子一起 存款到期，都给女儿 交房租，最后一次'.split(' ');
  it('平常的认得出，说不准的一句也不放过', () => {
    expect(PLAIN.filter((t) => !plainDay(t))).toEqual([]);
    expect(KEEP.filter((t) => plainDay(t))).toEqual([]);
  });
  it('题库里的求助句，没有一句被当成平常事', () => {
    expect([...(ask7 as { xh: string[] }).xh, ...(ask7own as { xh: string[] }).xh].filter((t) => plainDay(t))).toEqual([]);
  }, 60000);
  it('记日子、打完电话记一行：两处都照它；明说的求助照样出电话', () => {
    render(<FamilyDays />); tap('＋记一个日子'); tap('别的');
    type('什么日子', '换身份证'); expect(text()).not.toMatch(/找人帮忙/);
    type('什么日子', '去陪爸爸'); expect(text()).toMatch(/找人帮忙/);
    cleanup();
    const v = render(<CallNote />), box = () => v.container.querySelector('input,textarea')!;
    if (!box()) fireEvent.click(v.container.querySelector('button')!);
    fireEvent.change(box(), { target: { value: '想吃饺子，周三体检' } }); expect(text()).not.toMatch(/找人帮忙/);
    fireEvent.change(box(), { target: { value: '她说活着没意思' } }); expect(text()).toMatch(/找人帮忙|12356/);
    expect(fieldHelp('不想活了')).toBeTruthy();
  });
});

describe('每月的事点「交了」（t26m-2）', () => {
  it('上一回是哪天：大月底、头一回还没到的', () => {
    expect(monthlyBefore('2026-10-31', '2026-12-30')).toBe('2026-11-30');
    expect(monthlyBefore('2026-10-31', '2027-03-05')).toBe('2027-02-28');
    expect(monthlyBefore('2026-12-05', '2027-01-05')).toBe('2026-12-05');
    expect(monthlyBefore('2026-12-05', '2027-01-06')).toBe('2027-01-05');
    expect(monthlyBefore('2026-12-31', '2026-12-31')).toBe('');
  });
  it('点了还在：写哪天的交了、下回哪天，能撤回', () => {
    next({ name: '还房贷', date: '2026-12-31', every: true });
    mine(); expect(row('还房贷')).toMatch(/12月31日（周四），明天，每月都记/);
    tap('交了，还房贷12月31日');
    expect(row('还房贷')).toMatch(/1月31日（周日），.*每月都记.*12月31日的，交了撤回/);
    expect(openDates('2026-12-30')).toHaveLength(0); // 首页、提醒不再倒数这一回
    tap('撤回，12月31日的还房贷');
    expect(row('还房贷')).toMatch(/12月31日（周四），明天/); expect(btn('交了，还房贷12月31日')).toBeTruthy();
  });
  it('过了那天没点的：看得出上个月那回，补一下就好', () => {
    next({ name: '交房租', date: '2026-12-05', every: true }); setAnswer({ name: '交房租', date: '2026-12-05' }, 'seen'); at('2027-01-06');
    mine(); expect(row('交房租')).toMatch(/2月5日.*1月5日的，交了没有？/);
    tap('交了，1月5日的交房租'); expect(row('交房租')).toMatch(/1月5日的，交了撤回/);
  });
  it('刚记的、头一回写在以前的，不一记下就问', () => {
    render(<FamilyDays />); tap('＋记一个日子'); tap('别的'); tap('每月'); type('什么日子', '还车贷'); type('头一回哪天', '2026-12-10'); tap('记下');
    expect(monthRows('2026-12-30')[0]).toMatchObject({ name: '还车贷', date: '2027-01-10' });
    expect(monthRows('2026-12-30')[0].last).toBeUndefined();
    expect(monthRows('2027-01-11')[0]).toMatchObject({ last: '2027-01-10', paid: false });
  });
  it('这一年那张表：这回交了的列下一回，不整件没有（t26m-6）', () => {
    next({ name: '交房租', date: '2027-01-05', every: true }); setAnswer({ name: '交房租', date: '2027-01-05' }, 'seen'); at('2027-01-04');
    expect(homeYear('2027-01-04', {}).flatMap((m) => m.rows).filter((r) => r.title === '交房租').map((r) => r.date)).toEqual(['2027-02-05']);
  });
});

describe('只这一回的（t26m-3）', () => {
  beforeEach(() => { next({ name: '换身份证', date: '2027-01-12' }); });
  it('过了那天先问，不直接写成办过了；办了的记进去，能撤回', () => {
    at('2027-01-13'); mine();
    expect(row('换身份证')).toMatch(/1月12日（周二），办了没有？/); expect(doneDates('2027-01-13')).toEqual([]);
    tap('办了，换身份证');
    expect(text()).toMatch(/换身份证，办了。撤回/); expect(doneDates('2027-01-13').map((x) => x.name)).toEqual(['换身份证']);
    tap('撤回'); expect(doneDates('2027-01-13')).toEqual([]); expect(row('换身份证')).toMatch(/办了没有？/);
  });
  it('没办的改一天，接着倒数', () => {
    at('2027-01-13'); mine(); tap('还没，改一天，换身份证');
    type('哪天', '2027-01-10'); tap('保存'); expect(text()).toMatch(/这天已经过了，换一天。/);
    type('哪天', '2027-01-20'); tap('保存');
    expect(text()).toMatch(/改好了。1月20日（周三）。/); expect(unsaidDates('2027-01-13')).toEqual([]); expect(readKept().next).toEqual([{ name: '换身份证', date: '2027-01-20' }]);
  });
  it('一个月没回的收进「办过的事」，写「过了的」', () => {
    expect(doneDates('2027-02-11')).toEqual([]);
    expect(doneDates('2027-02-12')).toMatchObject([{ name: '换身份证', how: '过了的' }]); expect(unsaidDates('2027-02-12')).toEqual([]);
  });
  it('App 替他记的（带去处）、出成绩、酒席照旧，不多问', () => {
    next({ name: '付款', date: '2027-01-12', hash: '#/pick' }, { name: '出成绩', date: '2027-01-12' }, { name: '儿子满月酒', date: '2027-01-12' });
    expect(unsaidDates('2027-01-13')).toEqual([]); expect(doneDates('2027-01-13').map((x) => x.name).sort()).toEqual(['付款', '儿子满月酒'].sort());
  });
});

describe('自己记的能改（t26m-4）', () => {
  it('名字、日期、每月与否都能换，还是那一件；答过的跟着走；不改了就不动', () => {
    next({ name: '还房贷', date: '2026-11-15', every: true }, { name: '换身份证', date: '2027-01-12' }); setAnswer({ name: '还房贷', date: '2026-12-15' }, 'seen');
    mine(); tap('改还房贷'); type('什么日子', '还车贷'); tap('保存');
    expect(readKept().next).toEqual([{ name: '换身份证', date: '2027-01-12' }, { name: '还车贷', date: '2026-11-15', every: true }]);
    expect(answerOf({ name: '还车贷', date: '2026-12-15' })).toBe('seen'); expect(row('还车贷')).toMatch(/改好了。每月15号，下一回1月15日（周五）。/);
    tap('改换身份证'); tap('每月'); type('头一回哪天', '2027-01-08'); tap('保存');
    expect(readKept().next).toContainEqual({ name: '换身份证', date: '2027-01-08', every: true });
    tap('改换身份证'); type('什么日子', '别的事'); tap('不改了'); expect(readKept().next!.map((k) => k.name).sort()).toEqual(['换身份证', '还车贷'].sort());
    tap('改换身份证'); type('什么日子', '还车贷'); tap('保存'); expect(text()).toMatch(/已经记了一个同名的/); expect(readKept().next).toHaveLength(2);
  });
});

describe('零碎', () => {
  it('人情账改一笔：「上回」不说正在改的这笔（t26m-11）', async () => {
    addGift({ who: '二姨', n: 600, what: '搬家', date: '2026-11-08' }); location.hash = '#/renqing';
    render(<GiftsView />); tap('细看'); await act(async () => { fireEvent.click([...document.querySelectorAll('.gift-list button')].find((b) => text(b) === '改')!); });
    expect(text()).not.toMatch(/上回：/);
  });
  it('翻到家里人生日那天，头一句说是谁的生日（t19m-L2）', () => {
    const f = { date: '2027-02-13', ji: [] } as never, home = { days: [], born: [{ name: '妈妈的农历生日', date: '2027-02-13' }] };
    expect(leadLine({ say: '照常过。', mute: false } as never, f, [], undefined as never, '这天', { home })).toBe('这天是妈妈的农历生日。照常过。');
    expect(leadLine({ say: '照常过。', mute: false } as never, f, [], undefined as never, '今天', { home })).toBe('照常过。');
  });
});
