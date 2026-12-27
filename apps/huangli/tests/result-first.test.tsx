/** iPhone 看图第二版：出了结果，头一屏先是结果；修房先说白话；过了的神诞不提。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import { plainFirst } from '../src/ui/dianji/tools/XiufangTool';
import { SH24, xiufang } from '../src/domain/xiufang';
import { TOC_GROUPS } from '../src/domain/tocGroups';
import { headText } from '../src/ui/dianji/Markdown';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const btn = (c: Element, re: RegExp) => [...c.querySelectorAll('button')].find((b) => re.test(b.textContent!))!;
const at = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('出结果后表单收成一行，「用过了」跟在结果后面', () => {
  it.each([['xiaoliuren', /^起一课$/, /月\d+日/], ['zhanyan', /^看看$/, /时（/]] as const)('%s', async (id, press, line) => {
    const c = render(<Tools id={id} trial />).container;
    if (id === 'zhanyan') fireEvent.change(c.querySelector('select')!, { target: { value: [...c.querySelectorAll('option')].map((o) => o.value).filter(Boolean)[0] } });
    fireEvent.click(btn(c, press));
    await waitFor(() => expect(c.querySelector('.pro-card.is-shut .dj-sum')?.textContent?.replace(/\u2060/g, '')).toMatch(line));
    expect(at(c.querySelector('.dj-sum')!, c.querySelector('.dj-result')!)).toBe(true);
    if (id !== 'xiaoliuren') return;
    const note = [...c.querySelectorAll('[role=note]')].find((x) => /免费/.test(x.textContent!))!;
    expect(note.textContent).toMatch(/用过了/);
    expect(at(c.querySelector('.dj-result')!, note)).toBe(true);
    // 次数用完，写字的那格仍打得开（写了难受的话，电话照样出得来）
    fireEvent.click(btn(c, /^改$/));
    expect(c.querySelector('.is-shut')).toBeNull();
    expect(c.querySelector('input[type=text]')).not.toBeNull();
  });
});

it('修房：正中、屋前屋后每一句都先说白话，书上的话在后', () => {
  let n = 0;
  for (let y = 2024; y < 2036; y++) for (const shan of SH24) for (const m of [undefined, 3, 8]) for (const [fang, where] of [['中', undefined], [shan, '后'], [SH24[(SH24.indexOf(shan) + 12) % 24], '前']] as const) {
    for (const e of xiufang(y, fang, { m, shan, where: where as never }).extra) {
      if (/^修中宫忌戊日/.test(e.text)) continue; // 这句本来就是白话
      n++; expect(e.say, e.text).not.toBe(''); expect(e.say).not.toMatch(/三煞占|在向|坐山|中宫|入中/); expect(plainFirst(e)).toMatch(new RegExp(`^${e.say.slice(0, 6)}`));
    }
  }
  expect(n).toBeGreaterThan(100);
});

it('神诞找地藏：腊月里不再说「今年七月没有三十」；七月以前照说', async () => {
  for (const [day, said] of [['2026-12-27', false], ['2026-06-01', true]] as const) {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${day}T12:00:00`) });
    const c = render(<Tools id="shendan" />).container;
    fireEvent.click(btn(c, /找神佛/));
    if (!said) fireEvent.change(c.querySelector('input[type=date]')!, { target: { value: '2026-06-01' } }); // 往回选的日子也一样
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: '地藏' } });
    fireEvent.click(btn(c, /查一查/));
    await waitFor(() => expect(c.querySelector('.dj-result')?.textContent).toContain('地藏'));
    expect(/今年七月没有三十/.test(c.querySelector('.dj-result')!.textContent!.replace(/\u2060/g, '')), day).toBe(said);
    cleanup(); vi.useRealTimers();
  }
});

it('长目录的分段都对得上书里的节名，头一节就有分段', () => {
  for (const [path, groups] of Object.entries(TOC_GROUPS)) {
    const heads = readFileSync(resolve(__dirname, '../../../docs', path), 'utf8').split('\n').filter((l) => /^## /.test(l)).map((l) => headText(l.slice(3)));
    const idx = Object.keys(groups).map((k) => heads.indexOf(k));
    expect(idx[0], path).toBe(0);
    expect(idx.filter((x, i) => x < 0 || (i > 0 && x <= idx[i - 1])), path).toEqual([]);
  }
});
