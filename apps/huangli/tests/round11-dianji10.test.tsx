/** 第十一次外人盲测（乙）典籍收尾：冲×煞× 照问的讲、答到问的那一点、死路给下一步、拼音也认。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHA } from '../src/domain/calendarShare';
import type { DianjiBook } from '../src/domain/dianji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { ZHI, dayGz } from '../src/domain/ganzhi';
import { JIE } from '../src/domain/jieQuotes';
import { chongSha } from '../src/domain/searchTerms';
import { addDays, iso } from '../src/domain/searchDays';
import { heldQ } from '../src/domain/held';
import { readAsk, SearchPage } from '../src/ui/dianji/DianjiBook';

const NOW = new Date('2026-12-27T12:00:00'), ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
const say = (q: string) => { const r = readAsk(q, ALL, NOW); return r.ask?.say ?? r.lib?.say ?? ''; };
const SHU = '鼠牛虎兔龙蛇马羊猴鸡狗猪';

it('冲×煞×：十二天一轮，每一天冲谁、煞哪边都和日历上印的一样', () => {
  for (let n = 0; n < 12; n++) {
    const z = dayGz(addDays(iso(NOW), n))[1], x = SHU[(ZHI.indexOf(z) + 6) % 12], d = SHA[z];
    for (const q of [`冲${x}煞${d}`, `冲${x}煞${d}啥意思`, `冲${x}煞${d}是什么意思`, `煞${d}冲${x}`]) {
      const s = say(q);
      expect(s, q).toContain(`这天是${z}日，和属${x}的对着`); expect(s, q).toContain(`别往${d}去`);
      expect([...'东南西北'].filter((y) => y !== d && s.includes(`煞${y}`)), q).toEqual([]);
    }
    expect(say(`冲${x}`)).toContain(`都煞${d}`);
    expect(say(`煞${d}是什么意思`)).toContain(`冲${x}`);
    // 对不上的说对不上，不照着错的讲
    for (const y of '东南西北') if (y !== d) { const s = chongSha(`冲${x}煞${y}`)!; expect(s).toContain(`煞的是${d}边`); expect(s).toContain(`别往${d}去`); expect(s).not.toContain(`别往${y}去`); }
  }
});

it.each([
  ['床头能不能对着门', /对着门/, /朝东/], ['守孝期间能参加婚礼吗', /礼到人不到/, /领证/], ['守孝期间能结婚吗', /百日/, /礼到人不到/],
  ['腊八粥怎么来的', /释迦牟尼/, /^$/], ['压岁钱啥来历', /同音/, /利是/], ['寒食节跟清明啥关系', /寒食.*清明/, /^$/], ['家里供佛有啥讲究', /清水/, /奏书/],
  ['新娘子脚不沾地 为什么', /脚不沾地/, /^$/], ['天干地支怎么算', /减 3/, /^$/], ['属虎的不能看新娘？', /白虎/, /^$/], ['耳朵发烫是有人骂我？', /念叨/, /^$/],
  ['撞喜怎么办', /各地不一/, /^$/], ['撞衫… 不对 撞喜怎么办', /撞喜/, /^$/], ['shengxiao xiangchong', /鼠和马/, /^$/], ['chong she sha xi', /属蛇.*别往西去/, /煞北/],
  ['chongyangjie chi shenme', /重阳糕/, /^$/], ['寒衣节', /送寒衣/, /^$/], ['床对着镜子怎么办', /镜子/, /^$/],
])('%s', (q, has, no) => { const s = say(q); expect(s).toMatch(has); expect(s).not.toMatch(no); });

it('耳朵发烫的带到眼跳耳鸣；同一句不说两遍', () => {
  expect(readAsk('耳朵发烫是有人骂我？', ALL, NOW).ask?.go.map((g) => g.href)).toContain('#/tuisuan/zhanyan');
  expect(say('纳音海中金').split('六十甲子两个一组')).toHaveLength(2);
});

it('天干地支那条算法算得对', () => {
  for (const y of [1984, 1990, 2000, 2023, 2026, 2027]) expect('癸甲乙丙丁戊己庚辛壬'[(y - 3) % 10] + '亥子丑寅卯辰巳午未申酉戌'[(y - 3) % 12], String(y)).toBe('甲乙丙丁戊己庚辛壬癸'[(y - 4) % 10] + ZHI[(y - 4) % 12]);
});

it('拼音换出来像求助的，不换、照原话先问', () => {
  for (const q of ['banjia', 'jie hun']) expect(readAsk(q, ALL, NOW).q).toMatch(/搬家|结婚/);
  for (const q of ['china', 'line', 'tesla']) expect(readAsk(q, ALL, NOW).q).toBe(q);
});

it('节名单搜都答得上，或有「古书里的×」那一条', () => { for (const k of ['寒衣节', '春节', '尾牙', '人日']) { expect(JIE[k], k).toBeTruthy(); expect(say(k), k).not.toBe(''); } });

describe('一处都没有的那一屏', () => {
  const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
  beforeEach(() => { vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ total: 0, hits: [], books: [], suggest: [] }), { headers: { 'content-type': 'application/json' } })); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  const page = (q: string) => render(<SearchPage ctx={{ ent: 'member', index: null } as never} p={new URLSearchParams(heldQ(q))} />).container;
  it('上面列着「古书里的×」的，下面不说「没找到」', async () => {
    for (const k of ['花朝节', '社日', '百花生日', '盂兰盆', '寒衣节', '北方小年', '粽子']) {
      const c = page(k); await waitFor(() => expect(c.querySelector('#dj-total'), k).not.toBeNull());
      expect(c.querySelector('.dj-continue'), k).not.toBeNull(); expect(flat(c), k).not.toContain('没找到'); cleanup();
    }
  });
  it('点了「接着找」还是没有的，给下一步；求助的只指回书目，电话留着', async () => {
    const go = async (q: string) => { const c = page(q); fireEvent.click([...c.querySelectorAll('button')].find((b) => flat(b) === '我在查书，接着找')!); await waitFor(() => expect(c.querySelector('.dj-none'), q).not.toBeNull()); return c; };
    const a = await go('不想活了');
    expect([...a.querySelectorAll('.dj-none a')].map((x) => x.getAttribute('href'))).toEqual(['#/dianji']); expect(a.querySelector('a[href^="tel:"]')).not.toBeNull();
  });
});
