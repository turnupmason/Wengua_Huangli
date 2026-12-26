/** 第十轮余项 T 组（推算与典籍）：D-0038 第 1、3、12 条，p15-2 p30-1 p08-6 p21-4 p22-8 p26-1 p26-11 p36-7，坏结果给出路。 */
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { duizhaoOf } from '../server/duizhao';
import { DAILY_TOOLS, ORIGINAL_BOOKS, TRIAL_TOOLS, markToolTried, noteRecent, recentTools, toolLeft, toolTried, whiteOnly } from '../src/domain/dianji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { cleanDoc } from '../src/domain/dianjiClean';
import { shenPlain } from '../src/domain/shenPlain';
import DianjiView, { TOOLS } from '../src/ui/dianji/DianjiView';
import Tools, { westLine } from '../src/ui/dianji/Tools';
import type { DreamSymbol } from '../src/domain/dream';

const DOCS = resolve(__dirname, '../../../docs');
vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  fetchMenglin: async (n: string) => (await import('./menglinStub')).menglinRes(`/api/knowledge/menglin?n=${n}`)!.json(),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));

const now = (d: string) => vi.setSystemTime(new Date(`${d}T10:00:00+08:00`));
beforeEach(() => {
  localStorage.clear();
  window.dispatchEvent(new Event('huangli:auth-changed'));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('免费次数（D-0038 第 1、3 条）', () => {
  it('八样每天免费（D-0039：解梦 3 个、宿曜改每天；做七 2026-12-23 改每天；我家九宫格 2026-12-24 加）；其余 1 次：当天随便重算、第二天锁，改了不续命', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    expect([...DAILY_TOOLS].sort()).toEqual(['jiemeng', 'riqi', 'shendan', 'suyao', 'wojia', 'xiaoliuren', 'zhanyan', 'zuoqi']);
    now('2026-12-01');
    for (const id of TRIAL_TOOLS) markToolTried(id, 'a');
    for (const id of TRIAL_TOOLS) expect(toolTried(id), id).toBe(id === 'xiaoliuren'); // 第十轮复测 p02-N3
    now('2026-12-02');
    markToolTried('hehun', 'b');
    for (const id of TRIAL_TOOLS) expect(toolTried(id), id).toBe(!DAILY_TOOLS.has(id));
    now('2026-12-03');
    expect(toolLeft('zuoqi')).toBeNull();
    expect(toolLeft('jiemeng')).toBeNull();
  });
  it('早先记的数目（1、2）按用过算', () => {
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ hehun: 1, qiming: 2, zuoqi: 2 }));
    expect([toolTried('hehun'), toolTried('qiming'), toolTried('zuoqi')]).toEqual([true, true, false]);
  });
});

describe('推算首页（p22-8）', () => {
  const home = (hash = '#/tuisuan') => render(<DianjiView hash={hash} entitlement="member" onRetryEntitlement={() => {}} />).container;
  it('刚用过：最近 4 项（第十轮复测 p05-N4、p08-N7），收成一行，下面各项位置不变（第十一轮 r22-10）；没有就不显示', () => {
    expect(home().textContent).not.toContain('刚用过');
    cleanup();
    for (const id of ['benming', 'hehun', 'anzao', 'suyao', 'wenchang']) noteRecent(id);
    expect(recentTools()[0]).toBe('wenchang');
    const c = home();
    const box = c.querySelector('.dj-recent')!;
    expect([...box.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['#/tuisuan/wenchang', '#/tuisuan/suyao', '#/tuisuan/anzao', '#/tuisuan/hehun']);
  });
  it('房子五项收在一张「开门、安灶、动工方位」里，直达链接还在；每一项首页都找得到', () => {
    const c = home();
    expect(c.querySelectorAll('.dj-tools-fold a')).toHaveLength(5);
    for (const t of TOOLS) expect(c.querySelector(`a[href="#/tuisuan/${t.id}"]`), t.id).toBeTruthy();
  });
  it('认不得的工具地址落到推算首页（首版藏起的三项也走这条）', () => {
    expect(home('#/tuisuan/meiyou').textContent).toContain('开门、安灶、动工方位');
  });
});

describe('上架首版不含三项（D-0038 第 12 条）', () => {
  it('VITE_CALENDAR_ONLY=1：TOOLS 少三项，三项的地址落到推算首页；网页版 21 项', async () => {
    expect(TOOLS).toHaveLength(21);
    vi.stubEnv('VITE_CALENDAR_ONLY', '1');
    vi.resetModules();
    const f = await import('../src/domain/flags');
    expect([f.CALENDAR_ONLY, [...f.HIDDEN_TOOLS].sort()]).toEqual([true, ['jiemeng', 'xiaoliuren', 'zhanyan']]);
    const v = await import('../src/ui/dianji/DianjiView');
    expect(v.TOOLS.map((t) => t.id)).toHaveLength(18);
    expect(v.TOOL_TOP).toHaveLength(4);
    for (const id of f.HIDDEN_TOOLS) {
      const { container: c } = render(<v.default hash={`#/tuisuan/${id}`} entitlement="free" onRetryEntitlement={() => {}} />);
      expect(c.textContent).toContain('开门、安灶、动工方位');
      expect(c.textContent).not.toMatch(/解梦|小六壬|眼跳/);
      cleanup();
    }
    vi.resetModules();
  }, 30000);
  it('App 打包用的 .env.app 开着这个开关，打完包查一遍', () => {
    expect(readFileSync(resolve(__dirname, '../.env.app'), 'utf8')).toMatch(/^VITE_CALENDAR_ONLY=1$/m);
    expect(readFileSync(resolve(__dirname, '../package.json'), 'utf8')).toContain('scripts/check-calendar-only.ts');
  });
});

describe('解梦（p08-6、p21-4）', () => {
  it('一个梦有几样：列成按钮，点一样只看它', async () => {
    render(<Tools id="jiemeng" />);
    fireEvent.change(document.querySelector('textarea')!, { target: { value: '掉牙，又梦见蛇' } });
    fireEvent.click(screen.getByRole('button', { name: '解梦' }));
    const chips = await waitFor(() => {
      const el = document.querySelector('.dj-dream-parts');
      expect(el).toBeTruthy();
      return el!;
    }, { timeout: 15000 });
    const names = [...chips.querySelectorAll('button')].map((b) => b.textContent);
    expect(names[0]).toBe('合起来看');
    expect(names).toEqual(expect.arrayContaining(['掉牙', '蛇']));
    fireEvent.click([...chips.querySelectorAll('button')].find((b) => b.textContent === '蛇')!);
    expect(document.querySelector('.dj-ans-head')!.textContent).toContain('蛇');
    expect(document.querySelector('.dj-ans-head')!.textContent).not.toContain('掉牙');
  }, 20000);
  it('《解梦大全》露出来的几行：成句的在前，零碎的词合成「代表……」', () => {
    const s = westLine({ name: '水', theme: '', text: '财富；创意；梦见水很清，多半心情也平静；流动。' } as DreamSymbol, '水');
    expect(s).toMatch(/^水：梦见水很清.*也代表财富、创意、流动。$/);
  });
});

describe('典籍（p26-1、p26-11）', () => {
  it('只有白话的书每本都说得出为什么；有原文的确实有', () => {
    for (const [id, b] of Object.entries(BOOKS)) if (!ORIGINAL_BOOKS[id]) expect(whiteOnly(b), id).toMatch(/没有收全书原文：.+。$/);
    expect(whiteOnly(BOOKS.B086)).toContain('版权');
    const has: [string, string][] = [
      ['dianji/B064.md', '太岁甲子年，水潦损田畴'], ['knowledge/suishi/B020-四民月令.md', '躬率妻孥'], ['knowledge/yunqi/B051/05-卷九至十.md', '肝熱病者，小便先黃'],
      ['dianji/B056-表.md', '嚴飾、造衣裳'], ['knowledge/liuren/B099-武经总要-出军择日占候.md', '以順天心'],
    ];
    for (const [p, s] of has) {
      expect(ORIGINAL_BOOKS[/B\d{3}/.exec(p)![0]], p).toBeTruthy();
      expect(cleanDoc(readFileSync(resolve(DOCS, p), 'utf8'), {}, p), p).toContain(s);
    }
  });
  it('今日页会列出的神煞个个有解释；书上没讲的照实说', () => {
    const seen = new Set<string>();
    const d = new Date(Date.UTC(1990, 0, 1));
    for (let i = 0; i < 366 * 8; i++, d.setUTCDate(d.getUTCDate() + 1)) {
      const x = duizhaoOf(d.toISOString().slice(0, 10)).books.find((b) => b.id === 'xieji')!;
      [...x.jishen, ...x.xiongshen].forEach((n) => seen.add(n));
    }
    expect(seen.size).toBeGreaterThan(130);
    for (const n of [...seen, '孤阳', '纯阳', '绝阴']) expect(shenPlain(n), n).not.toMatch(/^$|没说意思/);
    expect(shenPlain('没这个神')).toBe('书上只列名字，没说意思');
  }, 30000);
});

describe('把生日存进「我家」（p36-7）', () => {
  const jia = () => JSON.parse(localStorage.getItem('huangli.jia.v2') ?? 'null')?.sets?.[0];
  const suyao = async () => {
    const { container: c } = render(<Tools id="suyao" />);
    fireEvent.change(c.querySelector('input[type=date]')!, { target: { value: '1998-05-06' } });
    fireEvent.click(screen.getByRole('button', { name: '看本命宿' }));
    await waitFor(() => expect(c.querySelector('.dj-ans-head')).toBeTruthy(), { timeout: 10000 });
    return c;
  };
  it('点「存」才存，存完就不问', async () => {
    const c = await suyao();
    expect(c.querySelector('.dj-save')!.textContent).toContain('把这个生日存进「我家」？以后今日页会告诉你冲不冲');
    expect(jia()?.birth).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: '存下' }));
    expect(jia()).toMatchObject({ single: true, birth: '1998-05-06' });
    cleanup();
    expect((await suyao()).querySelector('.dj-save')).toBeNull();
  }, 20000);
  it('点「不用」以后不再问', async () => {
    await suyao();
    fireEvent.click(screen.getByRole('button', { name: '不用' }));
    expect(jia()?.birth).toBeUndefined();
    cleanup();
    expect((await suyao()).querySelector('.dj-save')).toBeNull();
  }, 20000);
});

it('合婚有「要留意」的，结论下说怎么办（余项 9）；存两人的生日不动已算出的结果', async () => {
  const { container: c } = render(<Tools id="hehun" />);
  fireEvent.click(screen.getByRole('button', { name: '已经结婚' }));
  const [m, f] = [...c.querySelectorAll<HTMLInputElement>('input[type=date]')];
  fireEvent.change(m, { target: { value: '1996-03-02' } });
  fireEvent.change(f, { target: { value: '1998-05-06' } });
  fireEvent.click(screen.getByRole('button', { name: '看结果' }));
  await waitFor(() => expect(c.querySelector('.dj-todo')).toBeTruthy(), { timeout: 15000 });
  expect(c.textContent).toContain('已经结婚的，照常过日子');
  fireEvent.click(screen.getByRole('button', { name: '存两人的' }));
  expect(JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0]).toMatchObject({ birth: '1996-03-02', nvBirth: '1998-05-06' });
  expect(c.textContent).not.toContain('输入已改动');
}, 20000);
