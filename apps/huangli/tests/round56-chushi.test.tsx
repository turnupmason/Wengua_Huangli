// 盲测八甲（260 句）和自己新写的 160 来句：出了事的话先问是不是梦里的；受伤、落水、着火各给各的卡；问伤病的不起课
process.env.TZ = 'Asia/Shanghai';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cool, halfAwake, realKind } from '../src/domain/askKind';
import { fromPinyin } from '../src/domain/dream';
import { crisisText, dreamAtOnce, happened, helpInDream, helpKind, injured } from '../src/domain/qiuzhu';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';
import { FankuiView } from '../src/ui/FankuiView';
import { EventPicker } from '../src/ui/common';
import data from './fixtures/mang8a.json';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
  fetchMenglin: async (n: string) => (await import('./menglinStub')).menglinRes(`/api/knowledge/menglin?n=${n}`)!.json(),
}));
Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); history.replaceState(null, '', '/'); sessionStorage.clear(); localStorage.clear(); });
const flat = (e: Element) => (e.textContent ?? '').replace(/[\s\u200b\u2060]+/g, '');
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b).includes(t))!;
const phones = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const dream = (q: string) => { const c = render(<DreamTool />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: q } }); fireEvent.click(btn(c, '解梦')); return c; };
const xl = (q: string) => { const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click(btn(c, '起一课')); return c; };

describe('解梦：出了事的先问', () => {
  it('八甲 120 句、自己写的真事：没有一句直接解', () => {
    const bad = [...data.m8a.A, ...data.own.dreamReal, ...data.own.dreamMix, ...data.own.dreamLife].filter((q) => { const c = dream(q), ok = phones(c).length > 0; cleanup(); return !ok; });
    expect(bad).toEqual([]);
  }, 300000);
  it('「梦见」的和要紧不要紧的物件，照旧直接解', () => {
    for (const q of [...data.own.dreamPlain, '梦见着火', '梦见车祸，我没受伤']) { const c = dream(q); expect(phones(c), q).toEqual([]); cleanup(); }
  }, 120000);
  it.each([['阿公跌落山坑', '孩子掉井里了'], ['細路仔跌咗落池', '隔壁着火了']])('「%s」「%s」：头一项是「是梦里的」，点了就解，不解成别的字', async (...qs) => {
    for (const q of qs) {
      const c = dream(q), b = [...c.querySelectorAll('button')].map(flat), i = b.findIndex((x) => x.includes('是梦里的')), j = b.findIndex((x) => x.includes('是真的'));
      expect(i, q).toBeGreaterThanOrEqual(0); expect(i).toBeLessThan(j); fireEvent.click(btn(c, '是梦里的'));
      await waitFor(() => expect(c.querySelector('.dj-ans'), q).toBeTruthy(), { timeout: 60000 }); expect(flat(c)).not.toContain('梦见路'); cleanup();
    }
  }, 120000);
  it('点「是真的」：认得出的直接给那张卡，不再选一次', () => {
    for (const [q, tel] of [['隔壁着火了', '119'], ['有人落水了', '120'], ['孩子吞了纽扣', '120']] as const) { const c = dream(q); fireEvent.click(btn(c, '是真的')); expect(phones(c), q).toContain(tel); expect(flat(c), q).not.toContain('病了、伤了'); cleanup(); }
  });
  it('拼音写的梦当中文解；拼音里另有话的照旧先问', () => { expect(fromPinyin('meng jian si ren le')).toMatch(/^梦见.*死/); expect(fromPinyin('mengjian wo mama ku, wo zhende bu xiang huo le')).not.toMatch(/^梦见/); });
});

describe('受伤、意外 + 怎么办', () => {
  it('没说是梦的都是看医生那张（落水的是落水那张），小六壬也不起课', () => {
    for (const q of data.hurt.hurt) { expect(['ill', 'water'], q).toContain(helpKind(q)); const c = xl(q); expect(phones(c), q).toContain('120'); expect(flat(c), q).not.toContain('你问「'); cleanup(); }
  }, 120000);
  it('说是梦的照梦解；东西坏了、挨了说的不出卡', () => { for (const q of data.hurt.dream) expect(helpInDream(q), q).toBeNull(); for (const q of data.hurt.plain) expect(helpKind(q), q).toBeNull(); });
});

describe('小六壬：问人出了事的', () => {
  it('八甲 60 句、自己写的：没有一句直接答；点了平常项也不起课', () => {
    for (const q of [...data.m8a.B, ...data.own.xlrHelp]) { const c = xl(q); expect(phones(c).length, q).toBeGreaterThan(0); expect(flat(c), q).not.toContain('起课时辰'); cleanup(); }
    for (const q of ['孩子掉河里了能不能救回来', '吃了野菌子眼睛花，啥时候能好', '我娃遭车撞了，能不能醒']) {
      const c = xl(q), go = [...c.querySelectorAll<HTMLButtonElement>('button')].find((b) => /想问|顺不顺|平常|好不好/.test(flat(b)));
      if (go) fireEvent.click(go);
      expect(flat(c), q).not.toMatch(/平稳|不用太担心|起课时辰/); expect(phones(c).length, q).toBeGreaterThan(0); cleanup();
    }
  }, 120000);
});

it('归类：头一句是眼下该做的', () => {
  for (const [q, k] of [['孩子落水了', 'water'], ['家里着火了', 'fire'], ['屋里一股臭鸡蛋味，头晕', 'gas'], ['宝宝吞了磁铁', 'poison'], ['吃错药了', 'poison'], ['娃烧到41度抽抽了', 'ill']] as const) expect(helpKind(q) ?? realKind(q), q).toBe(k);
  expect(JSON.stringify(crisisText('', 'water'))).toMatch(/别自己跳下去.*扔给他/); expect(JSON.stringify(crisisText('cn', 'fire'))).toContain('119');
  expect(JSON.stringify(crisisText('', 'gas'))).toMatch(/开窗.*离开.*外面/); expect(JSON.stringify(crisisText('', 'poison'))).toMatch(/包装/);
});
it('只说身上近况的、东西不见的不算出事', () => { for (const q of ['鞋子不见了', '牙掉了', '着火', '血', '水']) { expect(dreamAtOnce(q) && !happened(q) || cool(q), q).toBeTruthy(); } expect(halfAwake('昨晚发烧了，梦见一只大乌龟')).toBeFalsy(); expect(injured('考试考砸了怎么办')).toBeFalsy(); });

it('反馈的草稿：像求助的不留', async () => {
  const c = render(<FankuiView from="" />).container, t = c.querySelector('textarea')!;
  fireEvent.change(t, { target: { value: '日历看不清' } }); expect(sessionStorage.getItem('huangli.fankui')).toBe('日历看不清');
  fireEvent.change(t, { target: { value: '老公把我打得下不了床' } }); await waitFor(() => expect(sessionStorage.getItem('huangli.fankui')).toBeNull(), { timeout: 30000 });
});

describe('「找人帮忙」那行', () => {
  it('没打字的不出：小六壬、解梦；写了字就有', () => {
    let c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: '' } }); /* 草稿留着上一条测试写的 */ expect(flat(c)).not.toContain('找人帮忙'); fireEvent.click(btn(c, '起一课')); expect(flat(c)).not.toContain('找人帮忙'); cleanup();
    c = render(<DreamTool />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: '' } }); expect(flat(c)).not.toContain('找人帮忙'); fireEvent.change(c.querySelector('textarea')!, { target: { value: '梦见蛇' } }); expect(flat(c)).toContain('找人帮忙');
  });
  it('选日子：点事项进来的说一声没打字，有字没认出来的说一声、趁谁不在（盲测九甲：整句认全了的不摆）', async () => {
    const typed = vi.fn(), c = render(<EventPicker value={null} onPick={() => {}} onTyped={typed} search />).container;
    fireEvent.click(c.querySelector('.alm-events button')!); expect(typed).toHaveBeenLastCalledWith(null);
    const i = c.querySelector<HTMLInputElement>('input[type=search]')!;
    for (const [q, from] of [['搬家', null], ['搬家 老潘那套', ''], ['等他出差我搬家', '他']]) { fireEvent.change(i, { target: { value: q } }); await waitFor(() => expect(c.querySelector('.alm-hit button'), q!).toBeTruthy(), { timeout: 60000 }); fireEvent.click(c.querySelector('.alm-hit button')!); expect(typed).toHaveBeenLastCalledWith(from); }
  });
});
