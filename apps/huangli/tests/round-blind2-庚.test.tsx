/** 盲审第二轮 庚：记日子、人情账、提醒、换手机找回。每条照原步骤复现；资料全是虚构的。过年安排的钟点在 round12-guonian-before.test.ts。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fieldHelp, plainDay } from '../src/domain/fieldHelp';
import { addFamily, readFamily } from '../src/services/family';
import { addGift, byWho, readGifts } from '../src/services/gifts';
import { exportAll, markSaved, readKeepFile, sinceSaved, takeBack } from '../src/services/keep';
import { asked, birthOn, readRemind, saveRemind, turnOn } from '../src/services/remind';
import { FamilyDays } from '../src/ui/FamilyDays';
import { GiftsView } from '../src/ui/GiftsView';
import { RemindView } from '../src/ui/RemindView';
import { drafts } from '../src/ui/dianji/toolKit';

process.env.TZ = 'Asia/Shanghai';
let app = false;
vi.mock('../src/services/platform', async (o) => ({ ...(await o<object>()), hasNativeBridge: () => app }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => {} } }));
beforeEach(() => { app = false; localStorage.clear(); drafts.clear(); location.hash = '#/wode'; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')); vi.stubGlobal('fetch', vi.fn(async () => new Response('{}'))); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const text = (el: Element | null = document.body) => el!.textContent!.replace(/[\u2060\u200b\s]/g, '');
const tap = (t: string) => fireEvent.click([...document.querySelectorAll('button')].find((b) => text(b) === t || b.getAttribute('aria-label')?.replace(/[\u2060\u200b]/g, '') === t)!);
const type = (label: string, v: string) => fireEvent.change([...document.querySelectorAll('label')].find((l) => text(l).startsWith(label))!.querySelector('input')!, { target: { value: v } });
const box = (label: string) => [...document.querySelectorAll('label')].find((l) => text(l).startsWith(label))!.querySelector('input')!;

describe('记一个日子', () => {
  it('「别的」：平常事底下不出「心里撑不住」那行；拿不准的、像求助的照旧', () => {
    for (const t of ['车险到期', '同学聚会', '交物业费', '信用卡还款', '爸妈体检', '结婚纪念日', '科目三考试', '护照到期', '公司年会', '孩子家长会']) expect(plainDay(t), t).toBe(true);
    for (const t of ['最后一次聚会', '告别聚会', '人生到期', '寿险到期', '保险到期就走', '贷款到期', '药到期', '交代后事', '最后期限', '还债', '生命到期', '我到期', '离开的日子', '解脱纪念日', '考试没过', '不想体检', '同学聚会后就走', '聚会以后不回来了', '还不起信用卡', '被公司年会']) expect(plainDay(t), t).toBe(false);
    render(<FamilyDays />); tap('＋记一个日子'); tap('别的');
    type('什么日子', '同学聚会'); expect(text()).not.toMatch(/找人帮忙/);
    type('什么日子', '最后的聚会'); expect(text()).toMatch(/找人帮忙|拨打|电话/);
  });
  it('认出来是求助的，不因为像平常事就不管', () => {
    for (const t of ['活到期末考试', '想死', '死亡纪念日我的']) if (fieldHelp(t)) expect(plainDay(t), t).toBe(false);
  });
  it('记错了能改：名字、日子、提前几天都能换，还是那一条；不改了就不动', () => {
    addFamily([{ kind: 'birth', name: '婆婆', m: 3, d: 8, from: '1958-04-26' }, { kind: 'other', name: '车险到期', m: 1, d: 20, from: '2026-01-20', lead: 14 }]);
    const ids = readFamily().map((x) => x.id), row = (t: string) => fireEvent.click([...document.querySelectorAll('.home-rows button')].find((b) => text(b).startsWith(t))!);
    render(<FamilyDays />);
    row('婆婆的农历生日'); tap('改婆婆的农历生日');
    expect(box('谁的').value).toBe('婆婆');
    type('谁的', '岳母'); tap('保存');
    expect(readFamily().find((x) => x.id === ids[0])).toMatchObject({ name: '岳母', m: 3, d: 8, from: '1958-04-26' });
    expect(text()).toMatch(/改好了，/);
    row('车险到期'); tap('改车险到期'); tap('30天'); type('公历哪天', '2026-02-10'); tap('保存');
    expect(readFamily().find((x) => x.id === ids[1])).toMatchObject({ name: '车险到期', m: 2, d: 10, lead: 30 });
    tap('改车险到期'); type('什么日子', '别的事'); tap('不改了');
    expect(readFamily().map((x) => x.name).sort()).toEqual(['岳母', '车险到期'].sort());
    expect(document.querySelector('[aria-label="去掉：岳母的农历生日"],[aria-label="去掉：车险到期"]')).toBeTruthy(); // 撤回条照这个叫法写
  });
  it('家人发来的没有年份：只改名字，几月几日照旧', () => {
    addFamily([{ kind: 'birth', name: '小雨', m: 5, d: 20, solar: true }]);
    render(<FamilyDays />);
    fireEvent.click([...document.querySelectorAll('.home-rows button')].find((b) => text(b).startsWith('小雨'))!); tap('改小雨的生日');
    expect(text()).toMatch(/现在记的是5月20日，没写哪一年/);
    type('谁的', '小雪'); tap('保存');
    expect(readFamily()).toMatchObject([{ name: '小雪', m: 5, d: 20, solar: true }]);
  });
  it('空着点「记下」：红框标在那一格，光标过去', () => {
    render(<FamilyDays />); tap('＋记一个日子'); tap('记下');
    expect(box('谁的').getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(box('谁的'));
    expect(text(document.getElementById(box('谁的').getAttribute('aria-describedby')!.split(' ').pop()!))).toBe('写一下是谁。');
  });
  it('填到一半切走再回来还在；取消、记下以后不留', () => {
    const go = () => { cleanup(); render(<FamilyDays />); };
    go(); tap('＋记一个日子'); type('谁的', '姑姑');
    go(); expect(box('谁的').value).toBe('姑姑');
    tap('取消'); go(); expect(text()).toContain('＋记一个日子');
    tap('＋记一个日子'); expect(box('谁的').value).toBe('');
    tap('别的'); type('什么日子', '不想活了'); expect(JSON.stringify([...drafts])).not.toContain('不想活了'); go(); expect(box('什么日子').value).toBe(''); // 求助的原话不进草稿
  });
});

describe('人情账', () => {
  it('去年收的写年份；连点两下「记下」不报空；切走再回来还在；删掉带着是谁', () => {
    addGift({ who: '阿强', in: true, n: 500, what: '白事', date: '2019-03-18' });
    render(<GiftsView />);
    expect(text()).toContain('2019年3月收的还没回');
    type('谁', '二姨'); type('多少元', '800');
    cleanup(); render(<GiftsView />);
    expect([box('谁').value, box('多少元').value]).toEqual(['二姨', '800']);
    tap('记下'); tap('记下');
    expect(text()).toContain('记下了：二姨，收800元。'); expect(document.querySelector('[role="alert"]')).toBeNull();
    expect(byWho(readGifts()).length).toBe(2);
    cleanup(); render(<GiftsView />); expect(box('谁').value).toBe('');
    tap('细看，阿强的'); tap('改2019年3月18日白事'); expect(box('谁').value).toBe('阿强');
    tap('去掉：阿强白事 2019年3月18日');
    expect([box('谁').value, byWho(readGifts()).map((x) => x.who).join()]).toEqual(['', '二姨']);
    type('多少元', '3'); tap('记下'); expect(box('谁').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('提醒', () => {
  it('在提醒页自己挑着开一样，不连带把「家里的日子」也开了；标题读屏认得', async () => {
    app = true; addFamily([{ kind: 'birth', name: '妈妈', m: 12, d: 12 }]);
    const v = render(<RemindView />);
    expect(v.getByRole('heading', { name: '定好的日子' })).toBeTruthy();
    fireEvent.click(v.getByRole('switch', { name: '定好的日子' }));
    await vi.waitFor(() => expect(readRemind().picked).toBe(true)); await new Promise((r) => setTimeout(r, 50)); await birthOn();
    expect(readRemind().birth).toBeUndefined();
  });
  it('旧手机关着的，找回来还是关着；刚放进来不算「又添改了」', async () => {
    app = true; addFamily([{ kind: 'birth', name: '妈妈', m: 12, d: 12 }]); saveRemind({ daily: '08:00' });
    const f = readKeepFile(exportAll())!;
    localStorage.clear(); takeBack(f); markSaved('2026-12-30', true); await turnOn({}); await birthOn();
    expect(readRemind()).toEqual({ daily: '08:00' }); expect(asked().birth).toBe('off');
    expect(sinceSaved()).toMatchObject({ n: 0 });
  });
});
