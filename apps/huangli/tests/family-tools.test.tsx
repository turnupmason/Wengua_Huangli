import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Solar } from 'lunar-javascript';
import { searchEvents } from '../src/domain/eventSearch';
import { nextJi } from '../src/domain/zuoqi';
import { nowParts } from '../src/ui/dianji/toolKit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import { whole } from './whole';
import { byText } from './textMatch';
import { menglinRes } from './menglinStub';

const zuoqiJi = (d: string) => nextJi(d, nowParts().date).date.split('-').map(Number);

describe('专项推算 · 家庭用户', () => {
  beforeEach(() => {
    window.dispatchEvent(new Event('huangli:auth-changed'));
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      const url = decodeURIComponent(String(u));
      const ml = menglinRes(url);
      if (ml) return ml;
      const data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      if (data) return Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]), 'utf8') });
      if (url.includes('/api/knowledge/dream')) return Response.json({ symbols: [] });
      return new Response('{}', { status: 403 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());
  const change = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
  const submit = (name = '看结果') => fireEvent.click(screen.getByRole('button', { name }));
  it('只填出生日期的复姓宝宝先列候选，详情依据排后，六字不说成八字', async () => {
    render(<Tools id="qiming" />);
    change(screen.getByLabelText('姓'), '欧阳');
    change(screen.getByLabelText(/男孩还是女孩/), '都'); // 第十轮 p15-2：配名先选
    change(document.querySelector('input[type=date]')!, '2026-11-14');
    submit();
    await screen.findByText(whole('按出生时间看五行'), undefined, { timeout: 12000 });
    const result = document.querySelector('.dj-result')!.textContent!;
    expect(result).toContain('缺的那一样可能就有了');
    expect(result.indexOf('帮你配名字')).toBeGreaterThan(0);
    expect(result.indexOf('帮你配名字')).toBeLessThan(result.indexOf('按出生时间看五行'));
    expect(result).not.toContain('八字缺');
    expect(result).not.toContain('出生时间里缺');
  }, 15000);
  it('时辰缺一方，合婚在总评前说明影响', async () => {
    render(<Tools id="hehun" />);
    change(screen.getByLabelText('男方出生日期'), '1992-01-15');
    change(screen.getByLabelText('女方出生日期'), '1992-06-12');
    change(document.querySelector('input[type=time]')!, '10:00');
    submit();
    expect(await screen.findByText(/女方没填出生时刻，只数了年、月、日六个字/)).toBeTruthy(); // 通读 A89：只在「两人五行」里说一次
  });
  it('解梦总评不报句数统计（2026-12-17）', async () => {
    render(<Tools id="jiemeng" />);
    change(screen.getByPlaceholderText('梦见……'), '梦见流星、剪刀和白衣');
    submit('解梦');
    // 2026-12-19 起总评先看《梦林玄解》，对不上才按《周公解梦》；两种都不报句数
    await screen.findByText(/分享会带上你写的梦/, undefined, { timeout: 8000 });
    expect(document.querySelector('.dj-ans')!.textContent).not.toMatch(/\d+\s?句/);
  });
  it('过世的日子只记得农历的也能填，忌日往后每年按农历算到公历', async () => {
    render(<Tools id="zuoqi" />);
    fireEvent.click(screen.getByRole('button', { name: '农历' }));
    change(await screen.findByLabelText(/农历年/), '2020');
    change(screen.getByLabelText('农历月'), '2');
    change(screen.getByLabelText('农历日'), '12');
    expect(document.querySelector('.alm-zhdate')!.textContent!.replace(/\s/g, '')).toContain('换成公历是2020年3月5日');
    submit('排日期');
    await waitFor(() => expect(document.querySelector('.dj-ans')!.textContent).toContain('下一个忌日'));
    const [y, m, d] = zuoqiJi('2020-03-05');
    expect(document.querySelector('.dj-ans')!.textContent!.replace(/\s/g, '')).toContain(`${m}月${d}日`);
    expect([Solar.fromYmd(y, m, d).getLunar().getMonth(), Solar.fromYmd(y, m, d).getLunar().getDay()]).toEqual([2, 12]);
  });
  it('安灶填了年份，写明那一年从哪天算起，不叫人自己查立春', () => {
    render(<Tools id="anzao" />);
    change(screen.getByLabelText(/女主人出生年份/), '1996');
    change(screen.getByLabelText(/哪一年安灶/), '2027');
    const t = document.body.textContent!.replace(/[\s\u2060\u200b]/g, '');
    expect(t).toContain('1996年从2月4日（立春）算起，那年1月到2月3日出生的，填1995。');
    expect(t).toContain('2027年从2月4日（立春）算起，那年1月到2月3日装的，填2026。');
  });
  it('跨年做七写明起算日和周年口径', () => {
    render(<Tools id="zuoqi" />);
    change(document.querySelector('input[type=date]')!, '2024-12-30');
    submit('排日期');
    expect(document.querySelector('.dj-zuoqi')!.textContent).toMatch(/2025年1月5日\s*周日/);
    expect(document.body.textContent).toMatch(/周年、三周年按农历过世那天算/);
    change(document.querySelector('input[type=date]')!, '2024-12-31');
    for (const name of ['分享图片', '复制文字', '加到日历']) {
      expect(screen.getByRole('button', { name }).matches(':disabled')).toBe(true);
    }
  });
  it('做七先填日期，空值不计次，排出的结果可以回来看，两天内随便改（D-0038 第 3 条，原「更正一次」）', () => {
    const view = render(<Tools id="zuoqi" trial />);
    submit('排日期');
    expect(screen.getByRole('alert').textContent).toContain('先选过世的日子');
    expect(localStorage.getItem('huangli.toolTrial.last')).toBeNull();
    change(document.querySelector('input[type=date]')!, '2024-12-30');
    submit('排日期');
    view.unmount();
    render(<Tools id="zuoqi" trial />);
    expect(document.querySelector('.dj-zuoqi')!.textContent).toMatch(/2025年1月5日\s*周日/);
    expect(screen.getByRole('button', { name: '排日期' }).matches(':disabled')).toBe(false);
    change(document.querySelector('input[type=date]')!, '2024-12-31');
    submit('排日期');
    expect(document.querySelector('.dj-zuoqi')!.textContent).toMatch(/2025年1月6日\s*周一/);
    expect(screen.getByRole('button', { name: '排日期' }).matches(':disabled')).toBe(false);
    cleanup();
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ zuoqi: '2024-01-01' })); // 过了两天
    render(<Tools id="zuoqi" trial spent />);
    expect(screen.getByRole('button', { name: '开通会员，继续排日期' /* 丧事不写免费试 */ })).toBeTruthy();
    expect(document.querySelector('.dj-zuoqi')!.textContent).toMatch(/2025年1月6日\s*周一/); // 看到的是最后改的那次
  });
  it('未提交的姓名只留在当前页内存，切换账号清除', () => {
    const view = render(<Tools id="qiming" trial />);
    change(screen.getByLabelText('姓'), '欧阳');
    view.unmount();
    const next = render(<Tools id="qiming" trial />);
    expect((screen.getByLabelText('姓') as HTMLInputElement).value).toBe('欧阳');
    expect(JSON.stringify(localStorage)).not.toContain('欧阳');
    next.unmount();
    window.dispatchEvent(new Event('huangli:auth-changed'));
    render(<Tools id="qiming" trial />);
    expect((screen.getByLabelText('姓') as HTMLInputElement).value).toBe('');
  });
  it('坐向只列平日时不当成吉日，也不假设核对过未填的生年', async () => {
    const judged = { date: '2035-12-20', zonghe: { tier: '平', no: [], why: [] }, cautions: [] };
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ basis: { judged }, month: { days: [judged, { ...judged, date: '2035-12-21' }] } /* 只有填的那天时不再列「可选的日子」（和大字说的是同一天） */ })));
    render(<Tools id="zuoxiang" trial />);
    change(screen.getByLabelText('大门朝向（24 个方向）'), '午');
    change(screen.getByLabelText(/要办的事/), 'zhuangxiu');
    change(document.querySelectorAll('input[type=date]')[1], judged.date);
    submit();
    expect(await screen.findByText(byText(/这个月都只是「平」/))).toBeTruthy();
    expect(document.querySelector('.dj-tool')!.textContent).toContain('填上家人的生日，还能看合不合');
  });
  it('再次测算坐向，等待期间不沿用上次的结果', async () => {
    const judged = { date: '2035-12-20', zonghe: { tier: '平', no: [], why: [] }, cautions: [] };
    vi.stubGlobal('fetch', vi.fn(async (_url, init) =>
      Response.json(JSON.parse(init.body).kind === 'basis' ? { judged } : { days: [judged, { ...judged, date: '2035-12-21' }] })));
    render(<Tools id="zuoxiang" />);
    change(screen.getByLabelText('大门朝向（24 个方向）'), '午');
    change(screen.getByLabelText(/要办的事/), 'kaiye');
    change(document.querySelectorAll('input[type=date]')[1], judged.date);
    submit();
    await screen.findByText(byText(/这个月都只是「平」/));
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    change(screen.getByLabelText('大门朝向（24 个方向）'), '子');
    submit();
    expect(document.querySelector('.dj-zx-days')).toBeNull();
  });
  it.each(['riqi', 'nianjing'])('%s：测算后白话可直接读，依据可展开', async (id) => {
    render(<Tools id={id} />);
    submit();
    await screen.findAllByText('白话');
    const entry = document.querySelector<HTMLDetailsElement>('.dj-book-lines')!;
    expect(entry.open).toBe(false);
    fireEvent.click(entry.querySelector('summary')!);
    expect(entry.open).toBe(true);
  });
});

it('买金条这类：直接说不用挑日子，真想挑再给一处', () => {
  for (const q of ['买金条', '买两根金条', '金条哪天买', '囤点黄金', '攒金豆', '卖金条', '买黄金']) { const r = searchEvents(q); expect([r.none?.slice(0, 12), r.hits.map((h) => h.id)], q).toEqual(['买金条、金子不用挑日子，', ['qiyue']]); }
  for (const q of ['梦见买金条', '买黄金做嫁妆', '黄金会涨吗']) expect(searchEvents(q).none ?? '', q).not.toContain('哪天买都行');
});
