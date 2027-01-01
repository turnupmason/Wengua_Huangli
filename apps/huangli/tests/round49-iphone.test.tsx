// @vitest-environment jsdom
/** 2026-12-26 iPhone 实拍（免费、标准字号、App 两套）看出的几条：同一件事一句话、病句、词从中间断开。资料全是虚构的。 */
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerOften } from '../server/almanac';
import { trialNote } from '../src/domain/dianji';
import { occurrences, yearsIn } from '../src/domain/familyDays';
import { toFan, toJian } from '../src/domain/fanti';
import { taisuiSay } from '../src/services/homeYear';
import { badLines } from '../src/services/pickedCheck';
import type { Coming } from '../src/services/picked';
import { bare } from '../src/ui/shelf';
import { KeepPanel } from '../src/ui/KeepPanel';
import { MineView } from '../src/ui/MineView';
import { RemindView } from '../src/ui/RemindView';
import { ShunView } from '../src/ui/ShunView';
import { tidy } from '../src/ui/tidy';
import ShendanTool from '../src/ui/dianji/tools/ShendanTool';
import { ToolPage } from '../src/ui/dianji/ToolPage';

process.env.TZ = 'Asia/Shanghai';
HTMLElement.prototype.scrollIntoView = () => {}; // jsdom 没有
const text = (el: Element | null = document.body) => el!.textContent!.replace(/[\u2060\u200b\ufeff\s]/g, '');
const btn = (c: Element, re: RegExp) => [...c.querySelectorAll('button')].find((b) => re.test(text(b)))!;
let net = true;
beforeEach(() => {
  net = true; localStorage.clear(); location.hash = '';
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T10:05:00+08:00') });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    if (!net || !/often/.test(u)) throw new Error('offline');
    const r = answerOften(JSON.parse(String(init!.body))); return new Response(JSON.stringify(r.body), { status: r.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

/** 页面上出得来的字：src 里去掉注释。 */
const SRC = (function walk(d: string): [string, string][] {
  return readdirSync(d, { withFileTypes: true }).flatMap((x) => x.isDirectory() ? walk(join(d, x.name)) : /\.tsx?$/.test(x.name) ? [[join(d, x.name).replace(/\\/g, '/'), readFileSync(join(d, x.name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')] as [string, string]] : []);
})('src');
const hits = (re: RegExp) => SRC.flatMap(([f, s]) => (s.match(new RegExp(re, 'g')) ?? []).map((m) => `${f}：${m}`));

describe('全站一句话', () => {
  it('病句和两样写法不再出现', () => {
    expect(hits(/离婚(期|礼)|列前三名|算你是本命年|你是本命年|那天没取到|那天没加载出来|已用过，明天可再用|学生还没出生|来求你问事|留意[^，。`]{0,8}这一方|看下一个这天/)).toEqual([]);
    expect(hits(/这天对\$\{?[^`]{0,20}算|这天对你家算/)).toHaveLength(1); // 只有 picked 里 badSay 那一处
  });
  it('年份、日期前后不空格', () => {
    expect(hits(/[\u4e00-\u9fff] \$\{(?:rowDate|mdOf|dayOf|dateLabel|nearMd|when)\(/).filter((x) => !/[定回年七世期] \$/.test(x))).toEqual([]);
    expect(hits(/(?:出生|\d{4}) \d{4}年|(?:1[4-9]|20)\d\d 年(?!前)/)).toEqual([]);
  });
  it('同一张单子：有一行要写年份的，明年的都写；都不用写的一行也不写', () => {
    const all = ['2026-12-29', '2027-01-11', '2027-03-06'], yr = yearsIn(all, '2026-12-26');
    expect(all.map(yr)).toEqual(['', '2027年', '2027年']);
    expect(all.slice(0, 2).map(yearsIn(all.slice(0, 2), '2026-12-26'))).toEqual(['', '']);
  });
  it('正月初五叫迎财神，别的日子记的财神照旧', () => {
    expect(occurrences({ id: '', kind: 'god', name: '财神', m: 1, d: 5 }, '2026-12-26')[0].title).toBe('迎财神');
    expect(occurrences({ id: '', kind: 'god', name: '财神', m: 7, d: 22 }, '2026-12-26')[0].title).toBe('财神圣诞');
  });
  it('本命年、用过了：说通', () => {
    expect(taisuiSay('2027-02-20', { me: '1991-05-01', gender: '男' } as never).join()).not.toMatch(/你是本命年/);
    expect(trialNote('jiemeng', true)).not.toMatch(/已用/);
  });
  it('换成简体，「遊」也换；繁体照旧', () => {
    expect(toJian('神遊、遊魂、仙遊')).toBe('神游、游魂、仙游');
    expect(toFan('旅游')).toMatch(/旅[遊游]/);
  });
});

describe('定在凶日', () => {
  it('我的、提醒说同一句，提醒里能换一天；出远门、领证不说', async () => {
    const list = Array.from({ length: 40 }, (_, i) => ({ event: 'banjia', name: '搬家', date: new Date(Date.UTC(2027, 0, 5 + i)).toISOString().slice(0, 10) }) as Coming);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: list.map((x) => x.date) })); // 只有记着的日子才存等级
    const m = await badLines(list), [key, line] = [...m][0], date = key.split('|')[1];
    expect([...m.values()].every((x) => /^这天对你家算(大凶|凶)$/.test(x))).toBe(true);
    expect((await badLines(list.map((x) => ({ ...x, event: 'chuxing' }) as Coming))).size + (await badLines(list.map((x) => ({ ...x, event: 'jiaqu', name: '领证' }) as Coming))).size).toBe(0);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: [date] }));
    for (const el of [<MineView user={null} state="free" />, <RemindView />]) {
      const { container: c } = render(el as never);
      await waitFor(() => expect(text(c)).toContain(line));
      cleanup();
    }
    const { container: c } = render(<RemindView />);
    await waitFor(() => expect(btn(c, /^换一天$/)).toBeTruthy());
    fireEvent.click(btn(c, /^换一天$/)); expect(location.hash).toContain(`huan=${date}`);
  });
});

describe('顺不顺：没取到', () => {
  it('整页说一次、给重试，不逐行写', async () => {
    net = false;
    localStorage.setItem('huangli.shun.v1', JSON.stringify(Object.fromEntries(['20', '21', '22', '23', '24'].map((d) => [`2026-12-${d}`, { v: 1 }]))));
    const { container: c } = render(<ShunView />);
    await waitFor(() => expect(btn(c, /^重试$/)).toBeTruthy(), { timeout: 15000 });
    expect(text(c).match(/没加载出来/g)).toHaveLength(1);
    expect(c.querySelectorAll('.home-rows small')).toHaveLength(0);
  }, 20000);
  it('格子里只写日，几月到几月写在上面那句', () => {
    const { container: c } = render(<ShunView />);
    expect([...c.querySelectorAll('.shun-cal b')].every((x) => /^\d{1,2}$/.test(x.textContent!))).toBe(true);
    expect(text(c)).toMatch(/\d+月\d+日到\d+月\d+日。漏了的/);
    expect(readFileSync('src/ui/shun.css', 'utf8')).not.toMatch(/is-md/);
  });
});

describe('推算', () => {
  const day = async (d: string) => { const { container: c } = render(<ShendanTool />); const i = c.querySelector<HTMLInputElement>('input[type=date], .datebox input, input')!; fireEvent.change(i, { target: { value: d } }); fireEvent.click(btn(c, /查一查/)); await waitFor(() => expect(text(c)).toContain('农历')); return c; };
  it('神诞大字只写听得懂的圣诞名，别的收在下面', async () => {
    const c = await day('2027-02-13');
    expect(text(c.querySelector('.dj-ans-head, .dj-answer h3, .dj-ans h3') ?? c.querySelector('.dj-result h3'))).not.toMatch(/显大神通/);
    expect(text(c)).toMatch(/显大神通降魔/);
  });
  it('连着几天的带「闰」字', async () => {
    const t = text(await day('2028-07-01'));
    const rows = t.match(/农历闰?五月[^，。]{0,12}/g) ?? [];
    expect(rows.length).toBeGreaterThan(1); expect(t).toMatch(/7月\d+日到7月\d+日，农历闰五月/);
  });
  it('眼跳耳鸣：另一部书没有这一占，页底出处不列它；有的照列', async () => {
    for (const [sign, has] of [['耳热', false], ['鹊噪', true]] as const) {
      const { container: c } = render(<ToolPage ctx={{ ent: 'member', retry: () => {}, index: null, from: '' }} id="zhanyan" />);
      await waitFor(() => expect(c.querySelector('select')).toBeTruthy(), { timeout: 8000 });
      const s = c.querySelector('select')!; fireEvent.change(s, { target: { value: [...s.options].find((o) => o.value === sign)!.value } });
      fireEvent.click(btn(c, /^看看$/));
      await waitFor(() => expect(text(c.querySelector('.dj-tintro-foot')).includes('臞仙')).toBe(has));
      cleanup(); localStorage.clear();
    }
  });
});

describe('排版', () => {
  it('这几个词不从中间断', () => {
    for (const [s, w] of [['你家大门是西偏北，和西北不同，照常用', '西偏北'], ['书上叫「口舌星」，防官非口舌、眼疾', '官非口舌'], ['《选择求真》排在酉位（正西）那边', '酉位'], ['芒神罨耳（护耳）用右手提着', '芒神罨耳']]) {
      const { container: c } = render(<p>{tidy(s)}</p>);
      expect([...c.querySelectorAll('.alm-nw')].some((x) => x.textContent!.includes(w)), s).toBe(true); cleanup();
    }
  });
  it('时辰格不出省略号，名字长的也写得下', () => {
    expect(readFileSync('src/ui/r10-today.css', 'utf8')).not.toMatch(/zl-ok[^}]*ellipsis/);
  });
  it('浮条底下有窄钮就不出：横着看得够密，不从中间漏过', () => {
    const b = document.createElement('button'); document.body.append(b);
    b.getBoundingClientRect = () => ({ left: 326, right: 379, top: 600, bottom: 700, width: 53, height: 100 }) as DOMRect;
    document.elementsFromPoint = (x) => (x >= 326 && x <= 379 ? [b] : []);
    try { expect(bare({ left: 14, top: 620, width: 385, height: 60 } as DOMRect)).toBe(false); } finally { b.remove(); Reflect.deleteProperty(document, 'elementsFromPoint'); }
  });
});

describe('存一份资料', () => {
  it('选了认不出的文件，写「这个文件认不出来」', async () => {
    const { container: c } = render(<KeepPanel />);
    const i = c.querySelector<HTMLInputElement>('input[type=file]')!;
    await act(async () => { fireEvent.change(i, { target: { files: [{ size: 9, text: async () => '不是资料' } /* jsdom 的 File 没有 text() */] } }); });
    await waitFor(() => expect(text(c)).toContain('这个文件认不出来'));
  });
  it('「我的」数得多的，写明差在哪', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1991-05-01', single: true }] }));
    const { container: c } = render(<KeepPanel />);
    expect(text(c)).toMatch(/「我家」填的生日算出来的日子，找回来时会自动补上/);
  });
});
