/**
 * 第三十三批第 1 组（今日页）：每条一句屏上看得见的话，照试用的人报的原样复现后改的。
 */
process.env.TZ = 'Asia/Shanghai';
import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { leafTags } from '../src/domain/plain';
import { SAY_IN, sayHref } from '../src/domain/dianji';
import { whyAsk } from '../src/domain/whyAsk';
import { App } from '../src/ui/App';
import { settle, setup, store, tick, type Look } from './one-voice/kit';

beforeAll(setup);
afterEach(cleanup);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
const Z = (s?: string | null) => (s ?? '').replace(/[\u200b\u2060\u00a0]/g, '');

/** 从空开始打开一页，记下首句出现过的每一种说法（占位不算）。slow：哪个接口最后才回来（别的都到了，再过 0.3 秒）。 */
async function leads(o: Look & { slow?: RegExp } = {}): Promise<string[]> {
  store(o);
  history.replaceState(null, '', '#/today');
  const real = globalThis.fetch, out: string[] = [];
  let busy = 0;
  vi.stubGlobal('fetch', async (u: string, i?: RequestInit) => {
    const last = o.slow?.test(String(u));
    if (last) { for (let n = 0; n < 200 && busy; n++) await tick(20); await tick(300); return real(u, i); }
    busy++;
    try { return await real(u, i); } finally { busy--; }
  });
  try {
    const r = render(<App />);
    const see = () => { const p = r.container.querySelector('.leaf-sum'); if (!p) return; const c = p.cloneNode(true) as Element; c.querySelectorAll('small').forEach((x) => x.remove()); const t = Z(c.textContent).replace(/\s*为什么.*$/, '').trim(); if (t && !/^正在/.test(t) && out.at(-1) !== t) out.push(t); };
    const ob = new MutationObserver(see); ob.observe(r.container, { childList: true, subtree: true, characterData: true });
    await settle(r.container); await tick(700); await settle(r.container); see(); ob.disconnect();
    return out;
  } finally { vi.stubGlobal('fetch', real); cleanup(); }
}

describe('头一句出现以后不再改口（r32h-5）', () => {
  // 每条换一天：取过的那天留在内存里，再开就不慢了。头四条是成品上真改过口的那几天：等级最后到，好钟点过了的半秒后没了（装修、理发），理发几点去、改到哪天后补上
  for (const [t, slow, jia] of [['2027-01-01T18:30', /often/], ['2026-12-30T18:30', /often/], ['2026-12-27T18:30', /often/], ['2026-12-26T18:30', /often/], ['2027-01-29T18:30', /often/, '只填生日'], ['2027-01-14T09:00', /day\?/], ['2027-01-15T09:00', /digest/], ['2027-01-23T10:00', undefined, '只填生日']] as [string, RegExp | undefined, '只填生日'?][])
    it(`${t} ${jia ?? '什么都没填'}，${slow ? `${slow.source} 最后到` : '都不慢'}`, async () => { at(t); const xs = await leads({ jia, slow }); expect(xs, xs.join(' → ')).toHaveLength(1); }, 60000);
});

describe('日期卡的标签', () => {
  it('破日一枚说完；黑道日逢危日、闭日和没有宜的那种同一句，都短得放得进一行', () => {
    expect(leafTags({ huangHei: '黄道', jianchu: '破', yi: ['祈福还愿'], ji: [] })).toEqual([{ text: '逢破日：大事不宜', good: false }]);
    for (const j of ['危', '闭']) expect(leafTags({ huangHei: '黑道', jianchu: j, yi: ['理发'], ji: [] })).toEqual(leafTags({ huangHei: '黑道', jianchu: j, yi: [], ji: [] }));
    for (const h of ['黄道', '黑道']) for (const j of '建除满平定执破危成收开闭') for (const yi of [[], ['理发']]) for (const t of leafTags({ huangHei: h, jianchu: j, yi, ji: [] })) expect(t.text.length, t.text).toBeLessThanOrEqual(14);
  });
});

describe('「为什么」里的书名点得进去（r26h）', () => {
  it('落到的那一节书里都有；没收的书不给链', () => {
    for (const [b, , head] of SAY_IN) expect(readFileSync(`../../docs/dianji/${b}.md`, 'utf8').split('\n').map((l) => l.replace(/^#+\s*/, '').trim()), `${b} ${head}`).toContain(head);
    const s = (n: string, near: string) => new URLSearchParams(sayHref(n, near)!.split('?')[1]).get('s');
    expect(s('《宿曜经》', '「理发」照的是《宿曜经》今天宜「剃头」')).toBe('各曜当值日的宜忌');
    expect(s('《宿曜经》', '出处：今天落在你的「危」位，《宿曜经》卷上说「宜结交」')).toMatch(/^卷上第三品/);
    expect(s('《协纪辨方书》', '《协纪辨方书》把今天排在最末一等')).toMatch(/^宜忌等第/);
    expect(sayHref('《齐东野语》', '')).toBeNull();
    // 锁屏问的那几句，答案里提到《协纪》的都落到讲它的那一节，不落到封面
    for (const [l, b] of [['腊月初五', '建'], ['腊月十四', '满'], ['冬月廿三', '破'], ['正月十三', '定'], ['二月十一', '定']] as const) for (const x of (whyAsk(l, '', '', b)?.a ?? '').split(/[。；]/).filter((v) => /《协纪/.test(v) && !/辨方书》$/.test(v))) expect(sayHref('《协纪辨方书》', x), x).toContain('&s=');
  });
});
