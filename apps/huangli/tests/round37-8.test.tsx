/** 第三十批第 8 组：我的、人情账、过得顺不顺。每条照原步骤复现；资料全是虚构的。提醒、这一周和要整页打开看的在 round37-8.test.ts；纯样式的（细看两栏、最小一档字号）由 e2e/results/jiali.cjs 在浏览器里量。 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { occurrences } from '../src/domain/familyDays';
import { shunSays } from '../src/domain/shun';
import { addFamily, readFamily } from '../src/services/family';
import { readGifts } from '../src/services/gifts';
import { FamilyDays } from '../src/ui/FamilyDays';
import { GiftsView } from '../src/ui/GiftsView';
import { stepLine, trialSteps } from '../src/ui/AccountSheet';
import { ShunView } from '../src/ui/ShunView';

process.env.TZ = 'Asia/Shanghai';
const TODAY = '2026-12-24';
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${TODAY}T10:05:00+08:00`)); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const text = (el: Element | null = document.body) => el!.textContent!.replace(/[\u2060\u200b\s]/g, '');
const tap = (c: Element, t: string) => fireEvent.click([...c.querySelectorAll('button')].find((b) => text(b) === t.replace(/\s/g, ''))!);

describe('我的：家里的日子', () => {
  it('发给家人：每个日子和上面那一行同一个叫法（原来「结婚」写成「结婚结婚」、「财神圣诞」写成「财神」；正月初五叫「迎财神」）', () => {
    addFamily([{ kind: 'wed', name: '结婚', m: 5, d: 20, from: '2020-05-20' }, { kind: 'cert', name: '', m: 9, d: 9, from: '2019-09-09' }, { kind: 'god', name: '财神', m: 1, d: 5 }, { kind: 'birth', name: '妈妈', m: 11, d: 28 }, { kind: 'ji', name: '爷爷', m: 11, d: 10, from: '2026-12-18' }]);
    const r = render(<FamilyDays />);
    tap(r.container, '发给家人');
    const said = [...r.container.querySelectorAll('.home-form label > span')].map((x) => text(x).replace(/，\d+月\d+日$/, '')); // 后面带着日期好核对（盲审六 x13m-9）
    // 行上的叫法（不带第几周年）就是发出去时看到的叫法
    for (const x of readFamily()) expect(said).toContain(occurrences({ ...x, from: undefined }, TODAY)[0].title);
    expect(said).toEqual(expect.arrayContaining(['结婚纪念日', '领证纪念日', '迎财神', '妈妈的农历生日', '爷爷的忌日']));
    expect(said.join()).not.toMatch(/结婚结婚|周年/);
  });
  it('农历生日的年份：太早、还没到、不是四位数，各说各的', () => {
    const r = render(<FamilyDays />);
    tap(r.container, '＋记一个日子');
    const set = (label: string, v: string) => fireEvent.change(r.container.querySelector(`[aria-label="${label}"]`)!, { target: { value: v } });
    fireEvent.change(r.container.querySelector('input[placeholder="如：奶奶"]')!, { target: { value: '太奶奶' } });
    set('农历几月', '3'); set('农历初几', '8');
    const year = (v: string) => { fireEvent.change(r.container.querySelector('input[maxlength="4"]')!, { target: { value: v } }); tap(r.container, '记下'); return text(r.container.querySelector('[role="alert"]')); };
    expect(year('1846')).toMatch(/1900年以前的换算不了。年份空着就行/);
    expect(year('2030')).toMatch(/这一天还没到.*出生年份再看一下/);
    expect(year('195')).toMatch(/年份写四位数/);
    expect(year('abcd')).toMatch(/年份写四位数/);
    expect(readFamily()).toEqual([]);
    fireEvent.change(r.container.querySelector('input[maxlength="4"]')!, { target: { value: '1930' } }); tap(r.container, '记下');
    expect(readFamily()).toMatchObject([{ kind: 'birth', name: '太奶奶', m: 3, d: 8, from: '1930-04-06' }]); // 1930 年三月初八 = 公历 4 月 6 日
  });
  it('选「别的」时，「什么日子」只指那一个输入框（读屏不把那排按钮也念成「什么日子」）', () => {
    const r = render(<FamilyDays />);
    tap(r.container, '＋记一个日子'); tap(r.container, '别的');
    expect(r.container.querySelectorAll('[aria-label="什么日子"]').length).toBe(0);
    expect(r.getByRole('group', { name: '记哪一种' })).toBeTruthy();
    expect(r.getByLabelText('什么日子').tagName).toBe('INPUT');
  });
});

describe('人情账', () => {
  it('钱数写成全角、带逗号、带「元」都认；乱写的照旧拦住', () => {
    const r = render(<GiftsView />);
    const put = (who: string, n: string) => { const [a, b] = r.container.querySelectorAll<HTMLInputElement>('.home-form input:not([type="date"])'); fireEvent.change(a, { target: { value: who } }); fireEvent.change(b, { target: { value: n } }); tap(r.container, '记下'); return text(r.container.querySelector('#gift-said, .home-form [role="alert"]')) /* 「记下了」移到表上头（盲审七 y38f-5） */; };
    expect(put('二姨', '１０００')).toBe('记下了：二姨，收1,000元。');
    expect(put('阿强', '1,200')).toBe('记下了：阿强，收1,200元。');
    expect(put('表妹', '500元')).toBe('记下了：表妹，收500元。');
    expect(put('老板', 'abc')).toMatch(/多少钱只写数字/);
    expect(put('老板', '-5')).toMatch(/多少钱只写数字/);
    expect(Object.values(readGifts()).map((g) => g.n).sort()).toEqual([1000, 1200, 500]);
  });

  it('「多少元（送东西的不用填）」：括号里那句是一整块折下去，开括号过了 tidy（折到行首才顶得到左边线）', () => {
    const lab = [...render(<GiftsView />).container.querySelectorAll('.home-form label > span')].find((x) => /多少元/.test(x.textContent!))!;
    expect(lab.textContent!.replace(/\u2060/g, '')).toBe('多少元（送东西的不用填）');
    expect(lab.textContent).toContain('送\u2060东\u2060西\u2060的\u2060不\u2060用\u2060填）'); // 中间没有能断的地方：不剩「填）」单独一行
    expect(lab.querySelector('.pq-l')?.textContent).toBe('（'); // 原来手工包一层 .alm-nw，括号没收：320 宽超大字折到行首时左边空半格
    expect(lab.querySelector('.pq-l')!.previousElementSibling?.className).toBe('zw zh'); // 断点在括号前
  });
});

describe('过得顺不顺', () => {
  it('「不顺 9 天」不拆成「不｜顺 9 天」：一小句一小句折行', () => {
    const all = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`2026-12-${String(10 + i).padStart(2, '0')}`, { v: [1, 0, -1][i % 3] }]));
    localStorage.setItem('huangli.shun.v1', JSON.stringify(all));
    expect(shunSays(all as never)).toContain('记了 9 天：顺 3 天，平常 3 天，不顺 3 天。');
    const r = render(<ShunView />);
    const parts = [...r.container.querySelectorAll('p > .nobr')].map((x) => text(x));
    expect(parts).toEqual(expect.arrayContaining(['记了9天：', '顺3天，', '平常3天，', '不顺3天。']));
  });
});

describe('开通卡：试用怎么收钱那几步', () => {
  it('窄屏大字下只在该断的地方断：字一个不改；「12月31日以前到」连着、路径每一段是一整块，「当天不扣钱」「24 小时」「苹果账户」「30 天内」「取消，」不拆，邮箱只在 @ 后面断', () => {
    const WJ = '\u2060', glued = (w: string) => [...w].join(WJ);
    const show = (x: string) => { const li = render(<ol><li>{stepLine(x)}</li></ol>).container.querySelector('li')!; return { li, raw: li.textContent!, nw: [...li.querySelectorAll('.alm-nw')].map((e) => e.textContent!.replace(/[\u2060\u200b]/g, '')) }; };
    for (const native of [false, true]) for (const x of trialSteps(7, native, '2026-12-31')) expect(show(x).raw.replace(/[\u2060\u200b]/g, ''), x).toBe(x); // 只垫不断行的零宽字、加断点，字照原样
    const web = trialSteps(7, false, '2026-12-31'), app = trialSteps(7, true, '2026-12-31');
    expect(show(web[0]).raw).toContain(glued('当天不扣钱'));
    // 320 宽超大字原来「…以前｜到「我的」›｜「我的账号」›｜「管理订阅」取消，」路径占三行：「以前到」连着，路径才从行头起；路径每一段 tidy 照旧包成一整块
    const cancel = show(web[2]); expect(cancel.raw).toContain(`12月31日${WJ}${glued('以前到')}`); expect(cancel.raw).toContain(glued('取消，'));
    expect(cancel.nw).toEqual(expect.arrayContaining(['12月31日', '「我的」›', '「我的账号」›', '「管理订阅」']));
    for (const w of ['当天不扣钱', '苹果账户']) expect(show(app[0]).raw, w).toContain(glued(w));
    for (const w of [`24 小${WJ}时`, glued('苹果账户'), glued('取消，')]) expect(show(app[2]).raw, w).toContain(w);
    expect(show(app[2]).nw.some((v) => v.startsWith('24 小')), '「24 小」tidy 照旧包成一块，后面的「时」垫字粘住').toBe(true);
    expect(show(app[2]).nw, 'App 里的「设置」「订阅」也各是一整块（拆成小段交给 tidy 时出过「订｜阅」）').toEqual(expect.arrayContaining(['「设置」', '「订阅」']));
    const mail = show(web[3]); expect(mail.raw).toContain(`30 天${WJ}内`); expect(mail.nw).toEqual(expect.arrayContaining(['support@', 'wengualabs.com']));
    expect(mail.raw, '邮箱里不能垫看不见的字：复制出去要能直接用').toContain('support@wengualabs.com');
    const domain = [...mail.li.querySelectorAll('.alm-nw')].find((e) => e.textContent === 'wengualabs.com')!;
    expect(domain.previousElementSibling?.className, '邮箱 @ 后面要有一个断点').toBe('zw');
  });
});
