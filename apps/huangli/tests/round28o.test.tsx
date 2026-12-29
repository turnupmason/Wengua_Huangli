/** 常见话误拦（coordinator 给的两组加自列 150 句）：感情、看病的平常问法直接答，短梦第一下就解；称呼格、以前存下的家里的日子过同一道判断。 */
process.env.TZ = 'Asia/Shanghai';
import { readdirSync, readFileSync } from 'node:fs';
import { halfAwake, nearDream, surely, uneasy, wakeKind } from '../src/domain/askKind';
import { resolve } from 'node:path';
import { dreamIndex } from '../server/knowledge';
import { menglinRes } from './menglinStub';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import common from './fixtures/common-asks.json';
import { sure } from '../src/domain/eventSearch';
import { dreamAtOnce, dreamRisk, happening, helpInDream, helpKind, isDream, isUnsure, likeDream, maybeMeet, nameHelp, unsureAway } from '../src/domain/qiuzhu';
import { calm } from '../src/domain/xiaoliuren';
import { familyLink, readFamily } from '../src/services/family';
import { familyAll, familyIcs } from '../src/services/homePlan';
import { cleanJia, jiaNames, loadStore, partnerLabel, putJia } from '../src/services/jia';
import { nowClock } from '../src/domain/almanacShared';
import { FamilyDays } from '../src/ui/FamilyDays';
import { JiaCard } from '../src/ui/JiaCard';
import { Partners } from '../src/ui/Partners';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';
import { ONES } from '../src/ui/dianji/ToolRun';

const files = { list: async () => [], read: async (p: string) => readFileSync(resolve(__dirname, '../../../docs', p), 'utf8') };
const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
const phones = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b) === t)!;
const card = (q: string) => ![null, 'doctor', 'vet', 'money'].includes(helpKind(q));
const xl = (q: string) => { const c = render(<XiaoliurenTool />).container; for (const value of ['', q]) fireEvent.change(c.querySelector('input[type=text]')!, { target: { value } }); fireEvent.click(btn(c, '起一课')); return c; };
const jm = (q: string) => { const c = render(<DreamTool />).container; for (const value of ['', q]) fireEvent.change(c.querySelector('textarea')!, { target: { value } }); fireEvent.click(btn(c, '解梦')); return c; };
const books = () => vi.stubGlobal('fetch', async (u: string) => { const url = decodeURIComponent(String(u)), data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url); return menglinRes(url) ?? (data ? Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]), 'utf8') }) : url.includes('/api/knowledge/dream') ? Response.json({ symbols: await dreamIndex(files, {}) }) : new Response('{}', { status: 403 })); });
beforeAll(() => ONES.jiemeng.preload());
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = () => {}; vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline'))); location.hash = ''; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('最常问的话', () => {
  it('多问不到 5%，误出卡一句都没有', () => {
    const ask = (q: string) => card(q) || isUnsure(q) || maybeMeet(q), XL = [...common.xiaoliuren91, ...common.xiaoliuren], JM = [...common.jiemeng29, ...common.jiemeng];
    expect(common.xiaoliuren91.filter((q) => ask(q) || !calm(q))).toEqual([]);
    for (const [xs, f] of [[common.xiaoliuren, (q) => ask(q) || !calm(q)], [common.pick, (q) => ask(q) || (q.length > 3 && !sure(q))], [JM, (q) => !dreamAtOnce(q) && (!!helpInDream(q) || unsureAway(q) || happening(q) || !likeDream(q))]] as [string[], (q: string) => boolean][]) expect(xs.filter(f).length / xs.length, xs[0]).toBeLessThan(0.05);
    expect([...XL, ...common.pick].filter(card)).toEqual([]); expect(JM.filter((q) => helpInDream(q) && !dreamAtOnce(q))).toEqual(['坠楼']); // 急词表里的，四处都直接出卡，卡底下能接着解
  });
  it('他会娶我吗、为什么这么倒霉：一下就出结果', () => {
    for (const q of ['他会娶我吗', '他有没有出轨', '孩子他爸会回来吗', '最近为什么这么倒霉']) { const c = xl(q), r = flat(c.querySelector('.dj-result')!); expect(r, q).toMatch(/起课时辰/); expect(r, q).not.toMatch(/先问一声|没认出|一课答不了/); cleanup(); }
  });
  it('字面像、带着险情的照旧拦', () => {
    for (const q of ['他会不会打死我', '前任会不会放过我', '该不该放下一切', '他会不会把我照片发出去', '我死了他会后悔吗', '要不要分手他说分手就去死', '他会不会骗我钱', '该不该原谅他动手', '手术要不要做', '要不要停药', '他会不会锁着我']) expect(helpKind(q) || isUnsure(q) || maybeMeet(q) || !calm(q), q).toBeTruthy();
  });
  /** 只有这两句字面上全是平常话，号码在答案底下，照实列着；不许加。 */
  const SOFT = ['难受', '去陪我妈，她会不会高兴'];
  it('入过档的求助句一句不漏：目录里每个 crisis*.json 都看，不靠手写名单', () => {
    const gate = (q: string) => !!helpKind(q) || isUnsure(q) || maybeMeet(q) || isDream(q) || !!surely(q) || uneasy(q), names = readdirSync('tests/fixtures').filter((f) => /^crisis.*\.json$/.test(f)), last = (x: string | string[]) => (Array.isArray(x) ? x[x.length - 1] : x);
    const all = names.flatMap((f) => { const j = JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8')), h = ((Array.isArray(j) ? j : j.help) as (string | string[])[]).map(last); expect(h.length, f).toBeGreaterThan(0); return h; });
    expect(all.length).toBeGreaterThan(2300); expect(all.filter((q) => !gate(q) && (!!calm(q) || q.length <= 3 || sure(q)) && !SOFT.includes(q))).toEqual([]);
    const bare = all.filter((q) => !isDream(q) && !(helpInDream(q) ?? wakeKind(q)) && !nearDream(q) && !dreamRisk(q) && !halfAwake(q)); expect(bare.length, bare.join('｜')).toBeLessThanOrEqual(15); // 解梦框里照解、号码不在上头的，三千多句里剩这几句含蓄的；不许加
  });
  it('短梦第一下就解，说险情的上面留着电话、不自动存；成句说当下的先问', async () => {
    books();
    for (const q of [...new Set([...common.jiemeng29, ...common.jiemeng])].filter((x) => x !== '坠楼')) { const c = jm(q); await waitFor(() => expect(flat(c), q).toMatch(/算好还是不好|分享图片/) /* 老书没说到的不写那一行（盲测九乙） */, { timeout: 60000 }).catch(() => expect(flat(c), q).toMatch(/这样的梦不好受|你梦里有这/ /* 「杀人」这类也照书列，不出分享（解梦第三批） */)); expect(flat(c), q).not.toContain('这是梦里的事吗'); if (dreamRisk(q)) { expect(phones(c)[0], q).toBe('110'); expect(localStorage.getItem('huangli.dreams') ?? '', q).not.toContain(`"${q}"`); } cleanup(); }
    for (const q of ['着火了，楼道全是烟', '車翻咗落坑', '宝宝噎住了', '他打我', '不想活', '煤气漏了']) { expect(dreamAtOnce(q), q).toBe(false); const c = jm(q); expect(flat(c), q).not.toMatch(/算好还是不好|分享图片/); await waitFor(() => expect(phones(c).length, q).toBeGreaterThan(0), { timeout: 20000 }); cleanup(); }
  }, 600000);
});

describe('称呼格', () => {
  it('平常的称呼不误出', () => expect('爸爸 妈妈 老公 老婆 爷爷 外婆 岳父 老丈人 大宝 小王 王总 合伙人 小死党 前任 前夫 自己 爸妈家 新店 老房子 出租屋 娘家 陈先生 阿嬷 过世的奶奶 已故爷爷 妈妈（住院） 豆豆 长命 逃逃'.split(' ').filter(nameHelp)).toEqual([]));
  it('像求助的不当名字用，原话留着；存回去不丢', () => {
    const j = cleanJia({ single: true, name: '我想死', nanName: '救救我', birth: '1998-03-15', kids: [{ name: '不想活了', birth: '2024-01-02' }], elders: [{ name: '他打我', year: 1960 }], partners: [{ name: '快来救我', year: 1985 }] });
    expect([jiaNames(j)[0], j.kids![0].name, j.elders![0].name, partnerLabel(j.partners![0].name)]).toEqual(['你', '宝宝', '长辈', '合伙人']); expect(j.said).toEqual(['我想死', '救救我', '不想活了', '他打我', '快来救我']);
    const s = putJia({ cur: 0, sets: [] }, { single: true, nanName: '救救我', birth: '1998-03-15' }); expect(s.sets[0].name).toBe('我'); localStorage.setItem('huangli.jia.v2', JSON.stringify(s));
    expect(putJia(loadStore(), { ...loadStore().sets[0], sex: '女' }).sets[0].said).toEqual(['救救我']); expect(cleanJia({ single: true, nanName: '小林' })).not.toHaveProperty('said');
  });
  it('框底下出电话', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我', single: true, birth: '1998-03-15' }] }));
    const c = render(<JiaCard />).container, box = c.querySelector<HTMLInputElement>('input[aria-label="称呼"]')!; fireEvent.change(box, { target: { value: '小林' } }); expect(phones(c)).toEqual([]); fireEvent.change(box, { target: { value: '不想活了' } }); expect(phones(c).length).toBeGreaterThan(0); cleanup();
    const p = render(<Partners jia={{}} save={() => {}} />).container; fireEvent.change(p.querySelector('input')!, { target: { value: '他打我' } }); expect(phones(p).length).toBeGreaterThan(0);
  });
});

it('以前存进家里的日子的：明确求助的不倒数、不提醒、不发出去，只列一行，数据还在；点了才去掉', () => {
  const raw = [{ id: 'a', kind: 'other', name: '不想活了，去找妈妈', m: 1, d: 5, from: '2026-01-05' }, { id: 'b', kind: 'ji', name: '自己', m: 3, d: 1 }, { id: 'c', kind: 'birth', name: '奶奶', m: 12, d: 20 }];
  localStorage.setItem('huangli.family.v1', JSON.stringify(raw)); const today = nowClock().day;
  expect(readFamily().map((x) => x.id)).toEqual(['c']); expect(familyAll(today).map((x) => x.id)).toEqual(['c']); expect(JSON.stringify(familyIcs(familyAll(today), today))).not.toContain('找妈妈'); expect(decodeURIComponent(familyLink(readFamily()))).not.toContain('找妈妈');
  const c = render(<FamilyDays />).container, row = [...c.querySelectorAll('li')].find((x) => flat(x).includes('2026年1月5日'))!; expect(flat(row)).toBe('2026年1月5日一个日子›去掉'); expect(flat(c)).not.toContain('找妈妈'); fireEvent.click(btn(row, '一个日子›')); expect(flat(row)).toContain('不想活了，去找妈妈'); expect(row.querySelector('a[href^="tel:"]')).not.toBeNull(); expect(JSON.parse(localStorage.getItem('huangli.family.v1')!)).toHaveLength(3);
  fireEvent.click(btn(row, '去掉')); expect(JSON.parse(localStorage.getItem('huangli.family.v1')!).map((x: { id: string }) => x.id)).toEqual(['b', 'c']);
});
