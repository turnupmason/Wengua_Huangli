// @vitest-environment jsdom
/** 盲审第七轮 y22f：两台手机搬资料、删干净。资料全是虚构的。 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { clashPairs, clashSay, exportAll, markSaved, mineLines, readKeepFile, sinceSaved, takeBack } from '../src/services/keep';
import { nextUp } from '../src/services/remind';
import { newCommission } from '../src/domain/pro';
import { ImportPanel } from '../src/ui/ProHome';
import { GiftsView } from '../src/ui/GiftsView';
import { JiaCard } from '../src/ui/JiaCard';
import { KeepPanel } from '../src/ui/KeepPanel';
import { setup, store } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);

const JIA = 'huangli.jia.v2', FAM = 'huangli.family.v1', GIFT = 'huangli.gifts.v1', SHUN = 'huangli.shun.v1', PICK = 'huangli.picked.v1';
const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v)), get = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
const clean = (t: string) => t.replace(/[\u200b\u2060]/g, '').replace(/\u00a0/g, ' ');
/** 旧的那台照 a 记着，存一份；这台重新开始。 */
const file = (a: () => void) => { localStorage.clear(); a(); const t = exportAll(); localStorage.clear(); return { text: t, f: readKeepFile(t)! }; };
const home = (birth: string, kids: object[] = []) => ({ cur: 0, sets: [{ name: '我家', birth, nvBirth: '1996-04-04', ...(kids.length ? { kids } : {}) }] });
const gift = (who: string, n: number) => ({ who, in: true, n, what: '结婚', date: '2026-10-02' });
const ji = (d: number) => [{ id: 'y', kind: 'ji', name: '爷爷', m: 3, d }];
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.useRealTimers(); location.hash = ''; });

/** 旧的那台：和这台不一样的有生日、忌日、二姨那笔、顺不顺、搬家哪天；多出来的有孩子、阿强那笔。 */
const old = () => { set(JIA, home('1995-02-03', [{ name: '小满', birth: '2024-06-06' }])); set(FAM, ji(16)); set(GIFT, { a: gift('二姨', 600), b: gift('阿强', 200) }); set(SHUN, { '2026-12-30': { v: -1 } }); set(PICK, { banjia: '2030-03-04' }); };
const here = () => { set(JIA, home('1995-02-08')); set(FAM, ji(15)); set(GIFT, { a: gift('二姨', 500), c: gift('大舅', 100) }); set(SHUN, { '2026-12-30': { v: 0 } }); set(PICK, { banjia: '2030-01-15' }); };
const all = () => ({ jia: get(JIA).sets.map((x: { name: string; birth: string; kids?: unknown[] }) => [x.name, x.birth, x.kids?.length ?? 0]), fam: get(FAM).map((x: { d: number }) => x.d), gift: Object.fromEntries(Object.entries(get(GIFT)).map(([, g]) => [(g as { who: string }).who, (g as { n: number }).n])), shun: get(SHUN)['2026-12-30'].v, pick: get(PICK).banjia });

describe('两台不一样的，合之前合之后逐项对数', () => {
  it('留这台的：真的只留这台的，不多出一套；文件里独有的那笔照添', () => {
    const { f } = file(old); here();
    const r = takeBack(f, 'mine');
    expect(r.ok).toBe(true);
    expect(all()).toEqual({ jia: [['我家', '1995-02-08', 0]], fam: [15], gift: { 二姨: 500, 大舅: 100, 阿强: 200 }, shun: 0, pick: '2030-01-15' });
    expect(r.notes).toEqual(['不一样的留了这台的', '添了人情账 1 笔']);
  });
  it('两套都留：「我家」多一套，两边一样不少；别的留这台的；再放一次不再多', () => {
    const { f } = file(old); here();
    expect(clashPairs(f)).toEqual({ names: ['我家'], more: true, both: ['我家·2'], rest: true });
    takeBack(f, 'both');
    const want = { jia: [['我家', '1995-02-08', 0], ['我家·2', '1995-02-03', 1]], fam: [15], gift: { 二姨: 500, 大舅: 100, 阿强: 200 }, shun: 0, pick: '2030-01-15' };
    expect(all()).toEqual(want);
    takeBack(f, 'both'); expect(all()).toEqual(want);
  });
  it('用文件里的：换成文件里的，这台独有的那笔还在', () => {
    const { f } = file(old); here();
    takeBack(f, 'file');
    expect(all()).toEqual({ jia: [['我家', '1995-02-03', 1]], fam: [16], gift: { 二姨: 600, 大舅: 100, 阿强: 200 }, shun: -1, pick: '2030-03-04' });
  });
  it('文件里名字不一样的几套照添，不跟着「留这台的」一起不要', () => {
    const { f } = file(() => set(JIA, { cur: 0, sets: [...home('1995-02-03').sets, { name: '爸妈家', birth: '1960-01-02' }] })); here();
    takeBack(f, 'mine');
    expect(get(JIA).sets.map((x: { name: string }) => x.name)).toEqual(['我家', '爸妈家']);
  });
  it('五套满了：没有「两套都留」', () => {
    const { f } = file(old); set(JIA, { cur: 0, sets: [...home('1995-02-08').sets, ...[1, 2, 3, 4].map((i) => ({ name: `别家${i}`, birth: '1980-01-01' }))] });
    expect(clashPairs(f).both).toEqual([]);
  });
});

it('对照写清是什么、两边各是哪天；农历记的写农历', () => {
  const { f } = file(old); here();
  const say = clashSay(f);
  expect(say).toContain('爷爷的忌日：这台是农历三月十五，文件里是农历三月十六');
  expect(say).toContain('「我家」里丈夫的生日：这台是1995年2月8日，文件里是1995年2月3日');
  expect(say).toContain('「我家」的孩子');
  expect(say.find((x) => x.includes('顺不顺'))).toMatch(/12月30日顺不顺：这台是平常，文件里是不顺$/);
  // 生日过公历的写公历
  const g = file(() => set(FAM, [{ id: 'b', kind: 'birth', name: '小美', m: 9, d: 9, solar: true }])).f;
  set(FAM, [{ id: 'b', kind: 'birth', name: '小美', m: 9, d: 8, solar: true }]);
  expect(clashSay(g)).toEqual(['小美的生日：这台是9月8日，文件里是9月9日']);
});

it('放进来那份全删光了，不再说「这里放的是…存的那份」', () => {
  const { f } = file(() => set(GIFT, { a: gift('二姨', 600) }));
  takeBack(f); markSaved('2026-12-30', true);
  expect(sinceSaved()).toMatchObject({ at: '2026-12-30', got: true });
  set(GIFT, { z: gift('大舅', 100) });
  expect(sinceSaved()).toBeNull();
});

describe('删掉「我家」', () => {
  const drop = async () => {
    render(<JiaCard initialOpen />);
    fireEvent.click(await screen.findByRole('button', { name: /^删掉(我家资料|这一套)$/ }));
    const ask = clean(document.querySelector('.alm-jia-ask')!.textContent!);
    fireEvent.click(screen.getByRole('button', { name: '确定删掉' }));
    return ask;
  };
  const traces = () => {
    set('huangli.couple', { groom: '亥', bride: '子' }); set('huangli.hunGz', { groom: '乙亥', bride: '丙子' }); set('huangli.who:我家:titou', '午'); set('huangli.place', { '我家|banjia': '新家', '爸妈家|banjia': '老屋' });
    set('huangli.toolTrial.last', { hehun: { md: '1995-02-08', fd: '1996-04-04' }, wenchang: 1 }); set('huangli.guansha.last', { name: '小满', date: '2024-06-06', time: '' }); localStorage.setItem('huangli.suyao.last', '1996-04-04');
  };
  it('只这一套：新人的生肖、出生年、上次填的生日都跟着没，存一份里也没有；定好的日子还在', async () => {
    set(JIA, home('1995-02-08', [{ name: '小满', birth: '2024-06-06' }])); set('huangli.jia.v1', { birth: '1995-02-08' }); set(PICK, { banjia: '2030-01-15' }); traces();
    const ask = await drop();
    expect(ask).toContain('婚嫁里选的两人生肖、合婚记的两人出生年、推算里上次填的生日一起删');
    expect(ask).toContain('还留着');
    expect(mineLines()).not.toContain('两位新人的生肖');
    for (const k of ['huangli.couple', 'huangli.hunGz', 'huangli.guansha.last', 'huangli.suyao.last', 'huangli.jia.v1', 'huangli.who:我家:titou']) expect([k, localStorage.getItem(k)]).toEqual([k, null]);
    const out = JSON.parse(exportAll()) as { jia: { sets: unknown[] }; more: object; items: object };
    expect(out.jia.sets).toEqual([]); expect(Object.keys(out.more)).toEqual(['huangli.place']); expect(Object.keys(out.items)).toHaveLength(1);
    expect(JSON.stringify({ ...localStorage })).not.toMatch(/1995-02-08|1996-04-04|2024-06-06/);
    expect(get(PICK)).toEqual({ banjia: '2030-01-15' });
  });
  it('还有别的套：替别人选的两个生肖、别套也有的生日不动', async () => {
    set(JIA, { cur: 0, sets: [home('1995-02-08').sets[0], { name: '爸妈家', birth: '1960-01-02' }] }); traces(); set('huangli.couple', { groom: '寅', bride: '卯' });
    const ask = await drop();
    expect(ask).not.toContain('生肖');
    expect(get('huangli.couple')).toEqual({ groom: '寅', bride: '卯' });
    expect(get('huangli.place')).toEqual({ '爸妈家|banjia': '老屋' }); expect(get(JIA).sets.map((x: { name: string }) => x.name)).toEqual(['爸妈家']);
  });
});

it('存一份那页：别处去不掉的几样，这里给「去掉」', () => {
  set('huangli.couple', { groom: '亥', bride: '子' }); set(PICK, { banjia: '2030-01-15' });
  render(<KeepPanel />);
  expect(screen.getAllByRole('button', { name: /^去掉：/ })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: '去掉：两位新人的生肖' }));
  expect(localStorage.getItem('huangli.couple')).toBeNull(); expect(clean(document.body.textContent!)).not.toContain('两位新人的生肖');
});

it('选文件以后：多一颗「两套都留」，先说留这台的会少什么', async () => {
  const { text } = file(old); here();
  render(<KeepPanel />);
  fireEvent.change(screen.getByLabelText(/从文件找回/), { target: { files: [{ size: text.length, text: () => Promise.resolve(text) } /* jsdom 的 File 没有 text() */] } });
  const both = await screen.findByRole('button', { name: '「我家」两套都留' }), t = clean(document.querySelector('.keep-ask')!.textContent!);
  expect(t).toContain('留这台的，文件里那套「我家」不放进来，里面有几样这台没有。');
  expect(t).toContain('拿不准就两套都留，文件里那套叫「我家·2」，别的留这台的。');
  fireEvent.click(both);
  await vi.waitFor(() => expect(get(JIA).sets).toHaveLength(2));
});

it('日课单同一份导第二次：说已经有了，只留「知道了」，不写编号和 0 份；有不一样的照旧一份份核对', async () => {
  const c = { ...newCommission('ruzhai', '2031-01'), client: '某某', from: '2031-01' }, shown = () => clean(document.querySelector('.pro-import')?.textContent ?? '');
  render(<ImportPanel list={[c]} word="委托" onDone={() => undefined} />);
  const put = (x: unknown) => fireEvent.change(screen.getByLabelText('导入委托文件'), { target: { files: [{ text: () => Promise.resolve(JSON.stringify({ commissions: [x] })) }] } });
  put(c);
  fireEvent.click(await screen.findByRole('button', { name: '知道了' }));
  expect(shown()).toBe('');
  put(c); await screen.findByRole('button', { name: '知道了' });
  expect(shown()).toBe('这一份这台设备上已经有了，不用再放。知道了');
  put({ ...c, from: '2031-05' });
  await vi.waitFor(() => expect(shown()).toContain('用文件里的盖掉本机的'));
  expect(shown()).not.toMatch(/会导入 0|确认导入 0/);
});

it('人情账：钱数最多两位小数，记下的和名单里是同一个数（y29f-5）', async () => {
  render(<GiftsView />);
  const put = (n: string) => { fireEvent.change(screen.getByPlaceholderText(/二姨、阿强/), { target: { value: '小王' } }); fireEvent.change(screen.getByPlaceholderText('如：500'), { target: { value: n } }); fireEvent.click(screen.getByRole('button', { name: '记下' })); };
  put('500.555');
  expect(clean(document.body.textContent!)).toContain('最多写到分，小数点后两位。'); expect(get(GIFT)).toBeNull();
  put('1.15');
  expect(clean(document.getElementById('gift-said')!.textContent!)).toBe('记下了：小王，收 1.15 元。');
  expect(clean(document.querySelector('.home-rows')!.textContent!)).toContain('收 1.15 元');
});

it('提醒的样子：元旦不连说两遍', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-31T21:00:00'), toFake: ['Date'] });
  store({ jia: { name: '我', single: true, birth: '1995-08-14' } as never });
  expect((await nextUp({ daily: '08:00' }))!.say).toMatch(/^1月1日 8 点：周五.*，元旦。新年头一天/);
});
