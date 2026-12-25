/** 第三十三批 8-12：推算的表单先出来，算法和历法库后到。没到时每一样都画得出表单、点了会等，不白屏；下不到照实说、能重试。 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// 路径拆开写：不让 tests/ready-tools.ts 先把后到的那些取好
const RUN = '../src/ui/' + 'dianji/ToolRun';
let fail = false;
const waits: (() => void)[] = [];
vi.mock('../src/ui/dianji/toolBase', async (orig) => ({
  ...(await orig<object>()),
  late: () => ({ now: undefined, get: () => new Promise(() => {}) }),
  readyLate: () => new Promise(() => {}),
  lateWait: () => new Promise((ok, no) => { waits.push(() => (fail ? no(Error('net')) : ok(null))); }),
}));

beforeEach(() => {
  fail = false; waits.length = 0; localStorage.clear(); location.hash = '#/tuisuan';
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '甲', birth: '1990-05-05', nvBirth: '1991-06-06', shan: '子', kids: [{ name: '小乙', birth: '2020-03-03' }] }] }));
});
afterEach(cleanup);

const ids = 'qiming xiaoliuren zhanyan shendan chuxing yingqin wenchang suyao guansha anzao xiufang donggong benming hehun jiemeng riqi nianjing zuoqi zuoxiang menshui'.split(' ');
for (const id of ids) it(`${id}：算法没到，表单照样画得出来，点了不出错`, async () => {
  const { default: Tools, ONES } = await import(RUN);
  if (!ONES[id]) return; // 这个版本没放这一样
  await ONES[id].preload();
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { container } = render(<Tools id={id} />);
  const go = container.querySelector<HTMLButtonElement>('button[type=submit]');
  expect(go, '要有按钮').not.toBeNull();
  await act(async () => { fireEvent.submit(go!.form!); });
  expect(container.querySelector('button[type=submit]')).not.toBeNull();
  expect(err.mock.calls.filter((c) => /TypeError|Cannot read/.test(String(c[0]) + String(c[1])))).toEqual([]);
  err.mockRestore();
});

it('点了测算算法还没到：按钮说正在查；没下到照实说，能重试', async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES.guansha.preload();
  const { container } = render(<Tools id="guansha" />);
  fail = true;
  await act(async () => { fireEvent.submit(container.querySelector('form')!); });
  expect((screen.getByRole('button', { name: /正在查/ }) as HTMLButtonElement).disabled).toBe(true);
  await act(async () => { waits.splice(0).forEach((f) => f()); });
  expect(screen.getByRole('alert').textContent).toContain('没取到，网络可能断了或太慢');
  expect((screen.getByRole('button', { name: '重试' }) as HTMLButtonElement).disabled).toBe(false);
});

it('小六壬写了不想活、看病这类：算法没到也马上给求助电话，不让等', async () => {
  const { default: Tools, ONES } = await import(RUN);
  await ONES.xiaoliuren.preload();
  const { container } = render(<Tools id="xiaoliuren" />);
  const q = container.querySelector<HTMLInputElement>('input:not([type=date]):not([type=time])')!;
  const ask = [...container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input,textarea')].find((x) => /想问|问/.test(x.closest('label')?.textContent ?? '')) ?? q;
  await act(async () => { fireEvent.change(ask, { target: { value: '不想活了' } }); });
  await act(async () => { fireEvent.submit(container.querySelector('form')!); });
  expect(waits.length).toBe(0);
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
