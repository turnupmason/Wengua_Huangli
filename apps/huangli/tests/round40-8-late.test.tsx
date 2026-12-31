/**
 * 第三十三批 8-12：推算的表单先出来，算法和历法库后到（toolBase late、toolKit useRun）。
 * 每一样都在算法没到的时候画出来、把表单上能点的点一遍、点「看结果」：不报错、按钮说「正在取…」；到了自己出结果；断网说清、能重试。
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Late } from '../src/ui/dianji/toolBase';

// 路径拆开写：不让 tests/ready-tools.ts 先把后到的那些取好
const RUN = '../src/ui/' + 'dianji/ToolRun';
/** net：hold 一直不到；ok 到；lost 断网。放行时把等着的一起放。 */
const net = vi.hoisted(() => ({ s: 'hold' as 'hold' | 'ok' | 'lost', waits: [] as (() => void)[], all: [] as { now?: unknown }[] }));
const release = (s: 'ok' | 'lost') => act(async () => { net.s = s; net.waits.splice(0).forEach((f) => f()); for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 5)); });
vi.mock('../src/ui/dianji/toolBase', async (orig) => ({
  ...(await orig<object>()),
  late: <T,>(load: () => Promise<T>): Late<T> => {
    const x: Late<T> = { get: () => (x.now ? Promise.resolve(x.now) : new Promise((ok, no) => {
      const go = () => (net.s === 'ok' ? load().then((m) => ok((x.now = m ?? (true as T))), no) : net.s === 'lost' ? no(Error('net')) : void net.waits.push(go));
      go();
    })) };
    net.all.push(x);
    return x;
  },
  readyLate: () => new Promise(() => {}),
}));

beforeEach(() => {
  Element.prototype.scrollIntoView ??= () => {};
  net.s = 'hold'; net.waits.length = 0; net.all.forEach((x) => { x.now = undefined; }); localStorage.clear(); location.hash = '#/tuisuan';
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '甲', birth: '1990-05-05', nvBirth: '1991-06-06', shan: '子', kids: [{ name: '小乙', birth: '2020-03-03' }] }] }));
});
afterEach(cleanup);

const ids = 'qiming xiaoliuren zhanyan shendan chuxing yingqin wenchang suyao guansha anzao xiufang donggong benming hehun jiemeng riqi nianjing zuoqi zuoxiang menshui'.split(' ');
const ISO = '2026-12-20';
/** 把能填的都填上：日期、时刻、下拉、朝向、名字。 */
const fill = (box: HTMLElement) => {
  for (const x of box.querySelectorAll<HTMLInputElement>('form input')) if (!x.value && !/checkbox|radio/.test(x.type) && !/考试/.test(x.closest('label')?.textContent ?? '')) fireEvent.change(x, { target: { value: x.type === 'time' ? '10:30' : x.type === 'date' ? '1990-05-05' : /年/.test(x.closest('label')?.textContent ?? '') && x.inputMode === 'numeric' ? '2027' : /生日|日期|日子|哪天/.test(x.closest('label')?.textContent ?? '') ? '1990-05-05' : '李' } });
  for (const x of box.querySelectorAll<HTMLSelectElement>('form select')) if (!x.value) { const o = [...x.options].find((y) => y.value); if (o) fireEvent.change(x, { target: { value: o.value } }); }
};
const errs = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map((c) => c.map(String).join(' ')).filter((c) => /TypeError|Cannot read|is not a function/.test(c));

for (const id of ids) it(`${id}：算法没到就点，不报错；到了自己出结果`, async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES[id].preload();
  const err = vi.spyOn(console, 'error').mockImplementation(() => {}), lost: unknown[] = [];
  const onErr = (e: ErrorEvent | PromiseRejectionEvent) => { lost.push('reason' in e ? e.reason : e.error); }; window.addEventListener('error', onErr);
  const { container } = render(<Tools id={id} />);
  await act(async () => {});
  // 表单上的小按钮（宝宝／大人、常用的几样、哪一处）、下拉一个个点过去
  for (let k = 0; k < 40; k++) { const b = [...container.querySelectorAll<HTMLButtonElement>('button:not([type=submit]):not(:disabled)')][k]; if (!b) break; if (/罗盘|量|分享|日历/.test(b.textContent ?? '')) continue; await act(async () => { fireEvent.click(b); }); }
  for (const x of container.querySelectorAll('select')) for (const o of [...x.options].slice(0, 4)) await act(async () => { fireEvent.change(x, { target: { value: o.value } }); });
  await act(async () => { fill(container); });
  const go = container.querySelector<HTMLButtonElement>('button[type=submit]')!;
  await act(async () => { fireEvent.submit(go.form!); fireEvent.submit(go.form!); });
  await release('ok');
  await vi.waitFor(() => expect(container.querySelector('button[type=submit]')!.textContent).not.toMatch(/正在取/), { timeout: 15000 });
  expect(lost).toEqual([]);
  expect(errs(err)).toEqual([]);
  window.removeEventListener('error', onErr); err.mockRestore();
}, 30000);

const NEED = { guansha: '关', shendan: '神', wenchang: '文昌', yingqin: '方', suyao: '宿', zuoqi: '七' };
it('没到时点「看结果」：按钮说正在取；断网照实说、点重试接着等；到了就出结果，等的时候连点也只算一次', async () => {
  const { default: Tools, ONES } = await import(RUN);
  for (const id of Object.keys(NEED) as (keyof typeof NEED)[]) {
    net.s = 'hold'; net.all.forEach((x) => { x.now = undefined; });
    await ONES[id].preload();
    const { container } = render(<Tools id={id} />);
    await act(async () => { fill(container); });
    const form = container.querySelector('form')!, btn = () => container.querySelector<HTMLButtonElement>('button[type=submit]')!, out = () => container.querySelector('.dj-result')?.textContent ?? '';
    const before = out();
    await act(async () => { fireEvent.submit(form); });
    expect(btn().textContent, id).toMatch(/正在取…/); expect(btn().disabled).toBe(true);
    await release('lost');
    expect(screen.getByRole('alert').textContent, id).toContain('没取到，网络可能断了或太慢');
    net.s = 'hold';
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '重试' })); });
    expect(btn().textContent, id).toMatch(/正在取…/);
    await release('ok');
    expect(btn().disabled, id).toBe(false); expect(out(), id).not.toBe(before); expect(out(), id).toContain(NEED[id]);
    cleanup();
  }
});

it('链接带日子进来、上回试用的恢复：算法没到先等，到了自己出结果', async () => {
  const { default: Tools, ONES } = await import(RUN);
  for (const [id, q] of [['shendan', `d=${ISO}`], ['suyao', `d=${ISO}`]] as const) {
    net.s = 'hold'; net.all.forEach((x) => { x.now = undefined; });
    location.hash = `#/tuisuan/${id}?${q}`;
    if (id === 'suyao') localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, self: '男', birth: '1990-05-05' }] }));
    await ONES[id].preload();
    const { container } = render(<Tools id={id} />);
    await act(async () => {});
    expect(container.querySelector('button[type=submit]')!.textContent, id).toMatch(/正在取…/);
    await release('ok');
    expect((container.querySelector('.dj-result')?.textContent ?? '').length, id).toBeGreaterThan(20);
    cleanup();
  }
});

it('小六壬：存着占问、点朋友的链接打开，算法没到也画得出来；到了补上', async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES.xiaoliuren.preload();
  localStorage.setItem('huangli.asks', JSON.stringify([{ q: '面试能过吗', date: '2026-12-01', time: '10:30', gong: '大安' }]));
  location.hash = '#/tuisuan/xiaoliuren?from=1&d=2026-12-20&t=10:30';
  const { container } = render(<Tools id="xiaoliuren" />);
  const len = container.textContent!.length;
  expect(container.textContent).toContain('面试能过吗'); expect(container.textContent).not.toContain('巳时（10:30）');
  await release('ok');
  expect(container.textContent!.length).toBeGreaterThan(len + 60); // 朋友那一课画出来了
  expect(container.textContent).toContain('巳时（10:30）');
});

it('每样推算里用到 now 的那几份，run 都等着它们（新加的别忘了写进 useRun）', () => {
  const D = 'src/ui/dianji/tools/';
  for (const f of readdirSync(D).filter((x) => x.endsWith('Tool.tsx') && !/^(Dream|Wojia|Qiming)/.test(x))) {
    const s = readFileSync(D + f, 'utf8'), used = [...s.matchAll(/^const (\w+) = late\(/gm)].map((m) => m[1]).filter((n) => s.includes(`${n}.now!`)), need = /useRun\(\[([^\]]*)\]/.exec(s)?.[1] ?? '';
    expect(used.filter((n) => !need.split(/,\s*/).includes(n)), f).toEqual([]);
  }
});

it('小六壬写了不想活、看病这类：算法没到也马上给求助电话，不让等', async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES.xiaoliuren.preload();
  const { container } = render(<Tools id="xiaoliuren" />);
  const q = container.querySelector<HTMLInputElement>('input:not([type=date]):not([type=time])')!;
  const ask = [...container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input,textarea')].find((x) => /想问|问/.test(x.closest('label')?.textContent ?? '')) ?? q;
  await act(async () => { fireEvent.change(ask, { target: { value: '不想活了' } }); });
  await act(async () => { fireEvent.submit(container.querySelector('form')!); });
  expect(container.querySelector('.alm-found[role=alert]')).not.toBeNull();
});
it('朋友发来的小六壬、宿曜链接：算法没到不白屏', async () => {
  const { default: Tools, ONES } = await import(RUN);
  for (const [id, q] of [['xiaoliuren', 'from=1&d=2026-12-20&t=10:30'], ['suyao', 'from=1&xiu=角'], ['shendan', 'd=2026-12-20'], ['riqi', 'd=2026-12-20'], ['jiemeng', 'q=梦见蛇']]) {
    location.hash = `#/tuisuan/${id}?${q}`;
    await ONES[id].preload();
    const { container } = render(<Tools id={id} />);
    await act(async () => {});
    expect(container.querySelector('button[type=submit]'), id).not.toBeNull();
    cleanup();
  }
});
it('我家九宫格填过朝向的：算法没到说正在画，不白屏；没填的先问朝向', async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES.wojia.preload();
  const a = render(<Tools id="wojia" />);
  await act(async () => {});
  expect(a.container.textContent).toContain('正在画你家的图');
  cleanup();
  localStorage.clear();
  const b = render(<Tools id="wojia" />);
  expect(b.container.textContent).toContain('你家大门朝哪边');
  expect(b.container.textContent).not.toContain('正在画');
});

it('解梦：认急事的那套没到就点「解梦」，号码先摆着、不当梦解；断网也在；到了换成整张卡', async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES.jiemeng.preload();
  const { container } = render(<Tools id="jiemeng" />);
  await act(async () => { fireEvent.change(container.querySelector('textarea')!, { target: { value: '不想活了' } }); });
  await act(async () => { fireEvent.submit(container.querySelector('form')!); });
  const out = () => container.querySelector('.dj-result')!;
  const calls = () => out().querySelectorAll('a[href^="tel:"]').length;
  expect(calls()).toBeGreaterThan(0);
  expect(out().textContent).not.toMatch(/老书|只看这/);
  await release('lost');
  expect(calls()).toBeGreaterThan(0);
  expect(out().textContent).toMatch(/没取到/);
  net.s = 'ok';
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '重试' })); });
  await vi.waitFor(() => expect(out().textContent).not.toMatch(/没取到|正在查/), { timeout: 15000 });
  expect(calls()).toBeGreaterThan(0);
  expect(out().textContent).toContain('别一个人扛着');
}, 30000);

// 盲审六 x37m-H1：九宫格借修房那份的 laterOf，那份自己要的历法库没人取，点「西北」整页没了。每样出了结果以后，再把结果里能点的都点一遍、折叠全打开：谁借了别处的、没等它，当场就报错。
for (const id of ['wojia', ...ids]) it(`${id}：只有它自己等的那几份到了，结果里每颗钮、每格点过去都不报错`, async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES[id].preload();
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { container } = render(<Tools id={id} />);
  await act(async () => {});
  if (id !== 'wojia') { await act(async () => { fill(container); }); await act(async () => { fireEvent.submit(container.querySelector('form')!); }); }
  await release('ok');
  const poke = async (sel: string) => { for (let k = 0; k < 60; k++) { const b = [...container.querySelectorAll<HTMLElement>(sel)][k]; if (!b) break; if (/罗盘|量|分享|日历|复制|保存|存进|记下|提醒|免费试|开通/.test(b.textContent ?? '')) continue; await act(async () => { fireEvent.click(b); }); } };
  if (id === 'wojia') {
    await vi.waitFor(() => expect(container.querySelectorAll('.wj-grid button')).toHaveLength(9), { timeout: 15000 });
    for (const own of ['租的', '自己的']) for (const mon of [/^这个月/, /^下个月/]) {
      for (const re of [new RegExp(own), mon]) await act(async () => { fireEvent.click([...container.querySelectorAll('.wj-own button, .wj-when button')].find((x) => re.test(x.textContent!))!); });
      for (let k = 0; k < 9; k++) { await act(async () => { fireEvent.click(container.querySelectorAll('.wj-grid button')[k]); }); expect(container.querySelector('#wj-more h3'), `${own} 第 ${k} 格`).not.toBeNull(); }
    }
  }
  await poke('.dj-result button:not(:disabled)'); await poke('.dj-result summary');
  expect(errs(err)).toEqual([]);
  expect(container.querySelector('.dj-tool'), id).not.toBeNull();
  err.mockRestore();
}, 60000);
