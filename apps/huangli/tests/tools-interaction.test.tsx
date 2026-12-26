/** 2026-12-14 交互自查：推算首页标签、起名免费次数、填错的栏、旧结果、坐向日期下限、会员状态取不到、典籍书单返回。 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cleanup, act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import DianjiView, { tagOf } from '../src/ui/dianji/DianjiView';
import { markToolTried } from '../src/domain/dianji';
import { MIN_DAY } from '../src/domain/almanacShared';
import * as knowledge from '../src/services/knowledge';
import { byText } from './textMatch';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));

beforeEach(() => {
  window.dispatchEvent(new Event('huangli:auth-changed'));
  localStorage.clear();
  sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

const invalid = () => document.querySelector<HTMLElement>('[aria-invalid=true]');
const tipOf = (el: HTMLElement) => document.getElementById(el.getAttribute('aria-describedby')!.split(' ').pop()!)!;

describe('第 3 条：推算首页的小标签和工具里的试用说明一致', () => {
  // D-0038 第 1、3 条：当天随便改，过后才算用完；七样每天免费
  it('一共 1 次的：当天写「今天随便改」，过后写「免费已用完」；早先记的数目按用过算', () => {
    for (const id of ['nianjing', 'hehun']) {
      expect(tagOf(id)).toBe('免费 1 次') /* 第十一轮 r22-11 */;
      markToolTried(id, {});
      expect(tagOf(id)).toBe('今天随便改');
      for (const old of ['2024-01-01', 1, 2]) {
        localStorage.setItem('huangli.toolTrial', JSON.stringify({ [id]: old }));
        expect(tagOf(id), String(old)).toBe('免费已用完');
      }
      localStorage.clear();
    }
  });
  it('每天免费的：解梦 3 个、小六壬 1 次写清数目（D-0039），其余当天随便改；早先记的数目不挡今天', () => {
    for (const id of ['jiemeng', 'xiaoliuren', 'shendan', 'zhanyan', 'riqi', 'suyao']) {
      localStorage.setItem('huangli.toolTrial', JSON.stringify({ [id]: 1 }));
      expect(tagOf(id)).toBe(({ jiemeng: '每天免费 3 个', xiaoliuren: '每天免费 1 次' } as Record<string, string>)[id] ?? '每天免费');
      markToolTried(id, 'x');
      expect(tagOf(id)).toBe(({ jiemeng: '今天还剩 2 个', xiaoliuren: '明天再来' } as Record<string, string>)[id] ?? '每天免费'); // D-0038 补定（p02-N3、p20-N1）：论日、神诞当天随便换日期
    }
  });
});

describe('第 6 条：起名免费用完后，名单里的「看这个名字」也要开通', () => {
  it('只填姓配出名单：当天能看名字（D-0038 第 3 条），过了当天要开通', async () => {
    render(<Tools id="qiming" trial />);
    fireEvent.change(screen.getByLabelText('姓'), { target: { value: '林' } });
    fireEvent.change(screen.getByLabelText(/男孩还是女孩/), { target: { value: '男' } }); // 第十轮 p15-2：配名先选男孩女孩
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await screen.findByText(/帮你配名字/, undefined, { timeout: 15000 });
    await waitFor(() => expect(screen.queryAllByRole('button', { name: '看这个名字' }).length).toBeGreaterThan(0));
    cleanup();
    render(<Tools id="qiming" trial spent />);
    await screen.findByText(/帮你配名字/, undefined, { timeout: 15000 });
    await waitFor(() => expect(screen.queryAllByRole('button', { name: '看这个名字（会员）' }).length).toBeGreaterThan(0));
    expect(screen.queryAllByRole('button', { name: '看这个名字' })).toHaveLength(0);
  }, 20000);
  it('会员（不限次数）照常能点「看这个名字」', async () => {
    render(<Tools id="qiming" />);
    fireEvent.change(screen.getByLabelText('姓'), { target: { value: '林' } });
    fireEvent.change(screen.getByLabelText(/男孩还是女孩/), { target: { value: '男' } }); // 第十轮 p15-2：配名先选男孩女孩
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(screen.queryAllByRole('button', { name: '看这个名字' }).length).toBeGreaterThan(0), { timeout: 15000 });
  }, 20000);
});

describe('第 4、5 条：错话写在那一栏下面、点名是哪一栏；校验不过收掉旧结果', () => {
  it('起名：看过一个名字后把姓改成「Li」，上一个名字的结果收掉，错话在姓的框下', async () => {
    render(<Tools id="qiming" />);
    fireEvent.change(screen.getByLabelText('姓'), { target: { value: '林' } });
    fireEvent.change(screen.getByLabelText(/名（选填）/), { target: { value: '昕' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await screen.findByText(/每个字的读音/, undefined, { timeout: 15000 });
    fireEvent.change(screen.getByLabelText('姓'), { target: { value: 'Li' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(invalid()).toBe(screen.getByLabelText('姓')));
    expect(document.activeElement).toBe(screen.getByLabelText('姓'));
    expect(tipOf(invalid()!).textContent).toContain('姓请填');
    expect(screen.queryByText(/每个字的读音/)).toBeNull();
  }, 20000);
  it('合婚：女方生日填到明年，错话点名女方、写在女方的框下，结果区不出错话', async () => {
    render(<Tools id="hehun" trial />);
    const [m, f] = document.querySelectorAll<HTMLInputElement>('input[type=date]');
    fireEvent.change(m, { target: { value: '1990-05-01' } });
    fireEvent.change(f, { target: { value: `${new Date().getFullYear() + 1}-01-01` } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(invalid()).toBe(f));
    expect(document.activeElement).toBe(f);
    expect(tipOf(f).textContent).toMatch(/^女方出生日期不能晚于今天/);
    expect(document.querySelector('.dj-result')!.textContent).toBe('');
    expect(m.getAttribute('aria-invalid')).toBeNull();
    // 改对后错话和标记都去掉
    fireEvent.change(f, { target: { value: '1991-06-01' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(invalid()).toBeNull());
    expect(f.getAttribute('aria-describedby') ?? '').not.toMatch(/\s/);
  });
});

describe('第 7 条：房子朝向配日子的日期从 1901 年 2 月 19 日起', () => {
  it('日期框下限是 MIN_DAY；1901-01-10 拦下、说清范围、不发请求、不记次数', async () => {
    const fetch = vi.fn(async () => Response.json({}));
    vi.stubGlobal('fetch', fetch);
    render(<Tools id="zuoxiang" trial />);
    const [shan, ev] = document.querySelectorAll<HTMLSelectElement>('select');
    fireEvent.change(shan, { target: { value: shan.options[1].value } });
    fireEvent.change(ev, { target: { value: 'banjia' } });
    const dates = document.querySelectorAll<HTMLInputElement>('input[type=date]');
    const day = dates[dates.length - 1];
    expect(day.min).toBe(MIN_DAY);
    fireEvent.change(day, { target: { value: '1901-01-10' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(invalid()).toBe(day));
    expect(tipOf(day).textContent).toContain('1901年2月19日到2099年12月31日');
    expect(fetch).not.toHaveBeenCalled();
    expect(localStorage.getItem('huangli.toolTrial.last')).toBeNull();
  });
});

describe('第 8 条：会员状态取不到时，推算照样能用（按免费试用算）', () => {
  it('做七排期天天免费：会员状态出错时照样排，不提会员；要会员的合婚说一句、给「重试」', async () => {
    const retry = vi.fn();
    vi.spyOn(knowledge, 'fetchDianjiIndex').mockResolvedValue({ fields: [], docCount: 0 });
    const hehun = render(<DianjiView hash="#/tuisuan/hehun" entitlement="error" onRetryEntitlement={retry} />);
    expect(screen.getByText(/刚才没连上，先按免费的算/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(retry).toHaveBeenCalled();
    hehun.unmount();
    render(<DianjiView hash="#/tuisuan/zuoqi" entitlement="error" onRetryEntitlement={retry} />);
    expect(screen.queryByText(/刚才没连上/)).toBeNull();
    const run = await screen.findByRole('button', { name: '排日期' }, { timeout: 10000 });
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2024-12-30' } });
    fireEvent.click(run);
    await waitFor(() => expect(document.querySelector('.dj-zuoqi')!.textContent).toMatch(/2025年1月5日\s*周日/));
  });
});

describe('第 2 条：典籍首页展开的书单，点进书再返回还展开着', () => {
  const book = (id: string) => ({ id, title: `《书${id}》`, field: 'zeri', author: '某某', era: '清', about: '', method: '', toc: [], docs: [{ path: `${id}.md`, title: id }] });
  it('「展开其余」记在本标签页，重新进首页时当场就是展开的', async () => {
    vi.spyOn(knowledge, 'fetchDianjiIndex').mockResolvedValue({ fields: [{ id: 'zeri', books: ['B1', 'B2', 'B3', 'B4', 'B5'].map(book) }], docCount: 5 });
    const view = render(<DianjiView hash="#/dianji" entitlement="free" onRetryEntitlement={vi.fn()} />);
    expect(screen.queryByText(byText(/^《书B5》/))).toBeNull(); // 电脑上先露三本（手机上样式只露一本）
    fireEvent.click(await screen.findByRole('button', { name: /^展开其余/ }));
    expect(screen.getByText(byText(/^《书B5》/))).toBeTruthy();
    view.unmount();
    render(<DianjiView hash="#/dianji" entitlement="free" onRetryEntitlement={vi.fn()} />);
    await act(async () => {});
    expect(await screen.findByText(byText(/^《书B5》/))).toBeTruthy();
    expect(screen.queryByRole('button', { name: /展开其余/ })).toBeNull();
  });
});
