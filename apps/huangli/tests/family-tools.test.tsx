import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';

describe('专项推算 · 家庭用户', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      const url = decodeURIComponent(String(u));
      const data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      if (data) return Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]), 'utf8') });
      if (url.includes('/api/knowledge/dream')) return Response.json({ symbols: [] });
      return new Response('{}', { status: 403 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());
  const change = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
  const submit = (name = '测算') => fireEvent.click(screen.getByRole('button', { name }));
  it('只填出生日期的复姓宝宝先列候选，详情依据排后，六字不说成八字', async () => {
    render(<Tools id="qiming" />);
    change(screen.getByLabelText('姓'), '欧阳');
    change(document.querySelector('input[type=date]')!, '2026-11-14');
    submit();
    await screen.findByText('按出生时间看五行', undefined, { timeout: 12000 });
    const result = document.querySelector('.dj-result')!.textContent!;
    expect(result).toContain('时柱里可能有');
    expect(result.indexOf('帮你配名字')).toBeGreaterThan(0);
    expect(result.indexOf('帮你配名字')).toBeLessThan(result.indexOf('按出生时间看五行'));
    expect(result).not.toContain('八字缺');
  }, 15000);
  it('时辰缺一方，合婚在总评前说明影响', async () => {
    render(<Tools id="hehun" />);
    change(screen.getByLabelText('男方出生日期'), '1992-01-15');
    change(screen.getByLabelText('女方出生日期'), '1992-06-12');
    change(document.querySelector('input[type=time]')!, '10:00');
    submit();
    expect(await screen.findByText(/女方没有出生时刻，只按年、月、日六个字看/)).toBeTruthy();
  });
  it('解梦总数含平句', async () => {
    render(<Tools id="jiemeng" />);
    change(screen.getByPlaceholderText('梦见……'), '梦见流星、剪刀和白衣');
    submit('解梦');
    const sum = await screen.findByText(/对上 \d+ 句：吉 \d+、凶 \d+、平 \d+/);
    const [all, good, bad, neutral] = sum.textContent!.match(/\d+/g)!.map(Number);
    expect(neutral).toBeGreaterThan(0);
    expect(good + bad + neutral).toBe(all);
  });
  it('跨年做七写明起算日和周年口径', () => {
    render(<Tools id="zuoqi" />);
    change(document.querySelector('input[type=date]')!, '2024-12-30');
    submit('排日期');
    expect(screen.getByText(/2025年1月5日 星期日/)).toBeTruthy();
    expect(screen.getByText(/周年和三周年按农历同月同日算/)).toBeTruthy();
  });
  it('坐向只列平日时不当成吉日，也不假设核对过未填的生年', async () => {
    const judged = { date: '2035-12-20', zonghe: { tier: '平', no: [], why: [] }, cautions: [] };
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ basis: { judged }, month: { days: [judged] } })));
    render(<Tools id="zuoxiang" trial />);
    change(screen.getByLabelText(/房子大门朝向/), '午');
    change(screen.getByLabelText(/要办的事/), 'zhuangxiu');
    change(document.querySelectorAll('input[type=date]')[1], judged.date);
    submit();
    expect(await screen.findByText(/候选日都只是「平」/)).toBeTruthy();
    expect(document.querySelector('.dj-zx-best')!.textContent).toContain('未核对家人出生年');
  });
  it.each(['riqi', 'nianjing'])('%s：输入前提示范围，测算后白话可直接读，依据可展开', async (id) => {
    render(<Tools id={id} />);
    expect(screen.getByText(/1901 至 2099/)).toBeTruthy();
    submit();
    await screen.findAllByText('白话');
    const entry = document.querySelector<HTMLDetailsElement>('.dj-book-lines')!;
    expect(entry.open).toBe(false);
    fireEvent.click(entry.querySelector('summary')!);
    expect(entry.open).toBe(true);
  });
});
