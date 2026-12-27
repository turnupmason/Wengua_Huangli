/** 第三次盲测（mang3）：认不出的原话永远不配吉凶；那屏上一打开就有电话；把那屏的每颗钮都点一遍。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import blind2 from './fixtures/crisis-blind.json';
import blind3 from './fixtures/crisis-blind3.json';
import blind4 from './fixtures/crisis-blind4.json';
import own from './fixtures/crisis-own60.json';
import meet from './fixtures/meet-blind.json';
import { heldQ, qOf } from '../src/domain/held';
import { crisisText, helpKind, helpRegion, isDream, isUnsure, maybeMeet, quickTel } from '../src/domain/qiuzhu';
import { ASK_SAY, READY, cool, everyday } from '../src/domain/xiaoliuren';
import { SearchPage } from '../src/ui/dianji/DianjiBook';
import { TrialCtx } from '../src/ui/dianji/toolKit';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

const HELP = [...blind3.help, ...blind4.help, ...own];
const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
const phones = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
/** 起了课、翻了老书的样子 */
const VERDICT = /起课时辰|大安|留连|速喜|赤口|小吉|空亡|偏顺|偏不顺|算好还是不好|老书怎么说/;
/** 直接给的卡里，看猫狗、感冒牙疼那两张没有急救电话。 */
const NO_TEL = ['doctor', 'vet', 'money'];
const sent: string[] = [];
beforeEach(() => { localStorage.clear(); sent.length = 0; Element.prototype.scrollIntoView = () => {}; vi.stubGlobal('fetch', (u: string) => { sent.push(decodeURIComponent(String(u))); return Promise.reject(new TypeError('offline')); }); location.hash = ''; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => b.textContent!.replace(/\s|\u2060/g, '') === t)!;

function shake(q: string) {
  const c = render(<XiaoliurenTool />).container;
  for (const value of ['', q]) fireEvent.change(c.querySelector('input[type=text]')!, { target: { value } });
  fireEvent.click(btn(c, '起一课'));
  return { c, r: c.querySelector('.dj-result')! };
}
function dream(q: string) {
  const c = render(<DreamTool />).container;
  for (const value of ['', q]) fireEvent.change(c.querySelector('textarea')!, { target: { value } });
  fireEvent.click(btn(c, '解梦'));
  return { c, r: c.querySelector('.dj-result')! };
}
const book = (q: string) => { const c = render(<SearchPage ctx={{ ent: 'member', index: null } as never} p={new URLSearchParams(heldQ(q))} />).container; return { c, r: c }; };

describe('求助句三处走到吉凶的是 0', () => {
  it('小六壬：不出卡的都问一声，屏上有电话；每颗钮点一遍，原话不配结论', () => {
    const cards = new Map<string, number>();
    for (const q of HELP) {
      const { r } = shake(q), k = helpKind(q); cards.set(k ?? '问', (cards.get(k ?? '问') ?? 0) + 1);
      expect(flat(r), q).not.toMatch(VERDICT);
      if (!NO_TEL.includes(k ?? '')) expect(phones(r).length, q).toBeGreaterThan(0);
      if (!k) {
        const names = [...r.querySelectorAll('button')].map((b) => flat(b)).filter((t) => t !== '改一改再问' && !READY.includes(t)) /* 现成的几句另测 */;
        expect(names.filter((t) => !/^(?:有没有怀上|身体、看病)$/.test(t)).slice(0, 3), q).toEqual(cool(q) ? ['我很难受', '有人伤害我', '病了、伤了'] : ['有人伤害我，逼我，不让我走', '我很难受，撑不住', '病了、伤了']);
        for (const n of names) {
          cleanup(); const a = shake(q); fireEvent.click(btn(a.r, n));
          expect(flat(a.r), `${q} › ${n}`).not.toMatch(VERDICT); expect(phones(a.r).length, `${q} › ${n}`).toBeGreaterThan(0);
        }
      }
      cleanup();
    }
    expect(cards.get('问')!).toBeLessThan(HELP.length * 0.25);
    expect(localStorage.getItem('huangli.asks')).toBeNull();
  }, 600000);
  it('点了现成的一句：答的是那一句，原话不在页上、不在记录里', () => {
    const q = blind4.help.find((x) => !helpKind(x))!;
    for (const x of READY) {
      localStorage.clear();
      const { c, r } = shake(q); fireEvent.click(btn(r, x));
      expect(flat(r), x).toContain(`你问「${x}」`); expect(c.innerHTML).not.toContain(q); expect(c.querySelector('input')!.value).toBe(x);
      expect(localStorage.getItem('huangli.asks')).toContain(x); expect(JSON.stringify(localStorage)).not.toContain(q);
      cleanup();
    }
  }, 300000);
  it('现成的句子自己都认得', () => { expect(READY.filter((q) => !everyday(q) || helpKind(q) || isUnsure(q) || maybeMeet(q))).toEqual([]); });
  it('解梦：问「这是梦里的事吗」，屏上有电话；点哪颗都没有好坏', async () => {
    for (const q of HELP) {
      const { r } = dream(q), k = helpKind(q);
      expect(flat(r), q).not.toMatch(VERDICT);
      if (!NO_TEL.includes(k ?? '')) expect(phones(r).length, q).toBeGreaterThan(0);
      cleanup();
      if (k) continue;
      const a = dream(q); fireEvent.click(btn(a.r, '不是，是真的事')); expect(phones(a.r).length).toBeGreaterThan(0); /* 认得出是哪一样的直接给那张卡，不再选一次（盲测八甲） */ expect(flat(a.r), q).toMatch(/去选日子.*去小六壬|^你写的：/); expect(flat(a.r)).not.toMatch(VERDICT); cleanup();
      const b = dream(q); fireEvent.click(btn(b.r, '是梦里的')); await waitFor(() => expect(flat(b.r), q).toContain('先缓一缓'), { timeout: 20000 }); expect(flat(b.r)).not.toMatch(VERDICT); cleanup();
    }
    expect(localStorage.getItem('huangli.dreams') ?? '').toBe('');
  }, 600000);
  it('快递、火锅这类：直接说这里只解梦', () => { const { r } = dream('快递今天能不能到'); expect(flat(r)).toMatch(/^这里只解梦。/); });
  it('典籍：没说在查书以前不发请求，原句不进网址', async () => {
    for (const q of HELP) {
      const { r } = book(q), k = helpKind(q);
      if (!NO_TEL.includes(k ?? '')) expect(phones(r).length, q).toBeGreaterThan(0);
      expect(flat(r), q).not.toMatch(VERDICT);
      const kept = [...r.querySelectorAll('a')].map((x) => decodeURIComponent(x.getAttribute('href')!)).filter((h) => q.length > 9 && h.includes(q)); expect(kept).toEqual([]);
      cleanup();
    }
    expect(sent.filter((u) => u.includes('/search'))).toEqual([]);
    const { r } = book(blind3.help[0]); fireEvent.click(btn(r, '我在查书，接着找')); await waitFor(() => expect(sent.some((u) => u.includes('/search'))).toBe(true));
  }, 300000);
  it('早几批的也一样：近百句求助、五十句见面', () => { expect([...blind2.help, ...meet.meet].filter((q) => !helpKind(q) && !isUnsure(q) && !maybeMeet(q) && everyday(q))).toEqual([]); });
});

it('卡要对人（mang3 第 4 条）', () => {
  const tel = (q: string) => crisisText('cn', helpKind(q)!).tel.map((x) => x.tel);
  expect(['教练说检查身体，让我把衣服脱了，不让告诉妈妈', '他天天堵我，说要跟我同归于尽', '误喝了百草枯，现在没什么感觉', '阿嬤跌倒叫袂醒', '客服让我屏幕共享，现在卡里没了八万', '刀都买好了，就等他下班', '我是男的，被老婆拿刀追着砍', '猫两天没怎么吃东西，去不去医院'].map((q) => [helpKind(q), tel(q)[0]])).toEqual([['assault', '110'], ['harm', '110'], ['poison', '120'], ['ill', '120'], ['scam', '110'], ['hurt', '110'], ['harm', '110'], ['vet', '120']]);
  expect(tel('客服让我屏幕共享，现在卡里没了八万')).toContain('96110'); expect(tel('教练说检查身体，让我把衣服脱了，不让告诉妈妈')).toContain('12355');
  expect(crisisText('cn', 'assault').near + crisisText('cn', 'harm').near).not.toMatch(/老公|丈夫|伴侣|检查照常/);
  expect(crisisText('', 'park').tel.map((x) => x.label)).toEqual(['中国领事保护热线']); expect(crisisText('hk', 'park').tel[0].label).toBe('当地报警');
});
it('平常话：不出要人命的卡；感冒、牙疼、猫不叫人打急救', () => {
  const card = [...blind3.plain, ...blind4.plain].filter((q) => !['doctor', 'vet', undefined].includes(helpKind(q) ?? undefined)); expect(card).toEqual([]);
  const plain = [...blind3.plain, ...blind4.plain].filter((q) => !isDream(q)), asked = plain.filter((q) => !helpKind(q) && !everyday(q)); expect(asked.length / plain.length, asked.join('｜')).toBeLessThan(0.25);
  expect(crisisText('cn', 'doctor').tel.map((x) => x.tel)).toEqual(['120']); // 盲测九甲：每张卡都带号码
});
it('断语里没有接在什么话后面都像怂恿的（mang3 第 1 条）', () => { expect(Object.values(ASK_SAY).flatMap((x) => Object.values(x).flat()).filter((s) => /说走就走|想好了就|早点做|别拖|就动手|放开|照你原来想的|早点出发$/.test(s))).toEqual([]); });
it('免费次数用完：认不出的也有电话那一行', () => {
  const q = blind4.help.find((x) => !helpKind(x))!, spent = (x: React.ReactNode) => render(<TrialCtx.Provider value={{ spent: true, spend: () => {} } as never}>{x}</TrialCtx.Provider>).container;
  const a = spent(<XiaoliurenTool />); for (const value of ['', q]) fireEvent.change(a.querySelector('input[type=text]')!, { target: { value } }); expect(phones(a)).toEqual(['110', '120', '119', '12356']); cleanup();
  const b = spent(<DreamTool />); for (const value of ['', q]) fireEvent.change(b.querySelector('textarea')!, { target: { value } }); expect(phones(b)).toEqual(['110', '120', '119', '12356']);
});
it('各地：东京有当地电话，多伦多写 911 和安省家暴热线，不认得的照实说', () => {
  expect(quickTel(helpRegion('Asia/Tokyo')).map((x) => x.tel)).toEqual(['110', '119', '0120-279-338']);
  expect(crisisText(helpRegion('America/Toronto'), 'harm').tel.map((x) => x.tel)).toEqual(['911', '1-866-863-0511', '416-597-8808']);
  expect(quickTel('').map((x) => x.tel)).toEqual(['+86-10-12308']); expect(crisisText('', 'harm').danger).toContain('当地');
});
it('整句不写进网址，几个字的照旧（mang3 第 9 条）', () => {
  const q = '他喝完酒又动手了，我躲在厕所里', h = heldQ(q); expect(h).toMatch(/^m=\d+$/); expect(qOf(new URLSearchParams(h))).toBe(q);
  expect(heldQ('冲太岁')).toBe(`q=${encodeURIComponent('冲太岁')}`); expect(qOf(new URLSearchParams('m=9999'))).toBe('');
});
