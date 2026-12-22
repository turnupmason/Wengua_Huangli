import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Solar } from 'lunar-javascript';
import * as almanac from '../server/almanac';
import { d28Tips, dayFacts } from '../server/yuxiaji';
import { zeriPage } from '../server/zeri';
import worker from '../worker/index';
import { exportJia, importJia, loadStore, zhuFor } from '../src/services/jia';
import { JiaCard } from '../src/ui/JiaCard';
import { PickView } from '../src/ui/PickView';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const change = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
async function lunar() {
  fireEvent.click(screen.getAllByText('农历')[0]);
  const y = await screen.findByLabelText(/^农历年/);
  const m = screen.getByLabelText('农历月') as HTMLSelectElement;
  const d = screen.getByLabelText('农历日') as HTMLSelectElement;
  const save = document.querySelector('.alm-jia-ok') as HTMLButtonElement;
  return { y, m, d, save };
}

describe('我家 · 农历生日的显示、换算和保存必须一致', () => {
  it('闰二月廿九换到无闰月年份，重选后保存、重开、导出再导入', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ single: true, birth: '2023-04-19' }] }));
    const view = render(<JiaCard />);
    const { y, m, d, save } = await lunar();
    expect([m.value, d.value]).toEqual(['-2', '29']);
    change(y, '２０２４');
    fireEvent.blur(y);
    expect([m.value, d.value]).toEqual(['0', '0']);
    expect(d.disabled).toBe(true);
    expect(document.body.textContent).toContain('这一年没有这个闰月');
    expect(document.body.textContent).not.toContain('换成公历是 2023');
    expect(save.disabled).toBe(true);
    fireEvent.click(save);
    expect(loadStore().sets[0].birth).toBe('2023-04-19');
    change(m, '1');
    expect(save.disabled).toBe(true);
    change(d, '29');
    expect(document.body.textContent).toContain('2024年3月9日');
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    view.unmount();
    render(<JiaCard />);
    expect((document.querySelector('input[name="birth"]') as HTMLInputElement).value).toBe('2024-03-09');
    const file = exportJia(loadStore());
    const restored = importJia(file, { cur: 0, sets: [] })!;
    expect(restored.store.sets[0].birth).toBe('2024-03-09');
    expect(zhuFor(restored.store.sets[0])?.gz).toBe('甲辰');
    expect(importJia(file, restored.store)?.same).toBe(1);
  });
  it('三十换小月、逐字改年、无效年份、切回公历再改', async () => {
    render(<JiaCard />);
    const { y, m, d, save } = await lunar();
    change(y, '2023');
    change(m, '2');
    change(d, '30');
    expect(save.disabled).toBe(false);
    change(m, '-2');
    expect(d.value).toBe('0');
    expect(save.disabled).toBe(true);
    change(d, '29');
    expect(document.body.textContent).toContain('2023年4月19日');
    for (const raw of ['', '2', '20', '202', '1899', '20e2', '2024']) {
      change(y, raw);
      expect(save.disabled).toBe(true);
      expect(document.body.textContent).not.toContain('换成公历是 2023');
    }
    change(m, '1');
    change(d, '29');
    fireEvent.click(screen.getAllByText('公历')[0]);
    change(document.querySelector('input[name="birth"]')!, '2024-02-10');
    const again = await lunar();
    expect([again.m.value, again.d.value]).toEqual(['1', '1']);
  });
});

it('会员查询中打开指定日期，不显示开通会员', async () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  const view = render(<PickView entitlement="checking" onRetryEntitlement={() => {}} initial={{ event: 'banjia', date: '2027-01-23', month: '2027-01', bride: '', groom: '' }} onRoute={() => {}} />);
  await waitFor(() => expect(view.container.textContent).toContain('正在确认会员资格'));
  expect(view.container.textContent).not.toContain('开通会员');
});

it('搬家、开业、理发、婚嫁的官网示例与当前规则一致，家用版不承诺印日等级', () => {
  const html = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8');
  const tiers = almanac.oftenOf('2027-04-17', 1, [{ e: 'banjia' }, { e: 'kaiye' }, { e: 'titou' }]).days[0].tiers;
  ['搬家入宅', '开业开张', '理发剃头'].forEach((name, i) => expect(html).toContain(`<b>${tiers[i].tier}</b>${name}`));
  expect(html).toContain(`没填生日和朝向，只按日子看，是${almanac.oftenOf('2027-01-23', 1, [{ e: 'banjia' }]).days[0].tiers[0].tier}。`);
  const wed = almanac.oftenOf('2027-10-17', 1, [{ e: 'jiaqu', couple: { bride: '巳', groom: '辰' } }]).days[0].tiers[0];
  expect(html).toContain(`所以算一般（${wed.tier}）`);
  expect(html).toContain('客户单和家用版都不印日等级');
});

it('求子节气提醒含前后第五天，不含第六天，冬至取当年', () => {
  for (const y of [1901, 2024, 2026, 2027, 2099]) {
    const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
    for (const term of ['春分', '夏至', 'DONG_ZHI']) {
      expect(dayFacts(t[term].toYmd()).jieqi).toBe(term === 'DONG_ZHI' ? '冬至' : term);
      for (const k of [-6, -5, 0, 5, 6]) {
        const date = t[term].next(k).toYmd();
        expect(d28Tips('qiusi', dayFacts(date)).some((tip) => tip.includes('夫妻分房')), date).toBe(Math.abs(k) <= 5);
      }
    }
  }
});

it('求子页报错时可重试并进入对应日历，不显示虚构的日期或等级', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(almanac, 'teaserOf').mockImplementation(() => { throw new Error('test'); });
  for (const hant of [false, true]) {
    const { status, html } = zeriPage('/zeri/qiusi', hant);
    expect(status).toBe(503);
    expect(html).toContain('noindex');
    expect(html).toContain(hant ? '重試' : '重试');
    expect(html).toContain('#/pick?e=qiusi');
    expect(html).not.toContain('class="card month"');
  }
});

it('专题页缓存读写失败仍返回结果，北京午夜前限制缓存时间，错误页不入缓存', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-19T15:59:50Z'));
  const cache = {
    match: vi.fn().mockRejectedValue(new Error('cache read')),
    put: vi.fn().mockRejectedValue(new Error('cache write')),
  };
  vi.stubGlobal('caches', { default: cache });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const env = { ASSETS: { fetch: async () => new Response('') }, SUPABASE_URL: '', SUPABASE_ANON_KEY: '' };
  const request = new Request('https://example.test/zeri/qiusi');
  const ok = await worker.fetch(request, env);
  expect(ok.status).toBe(200);
  expect(ok.headers.get('Cache-Control')).toBe('public, max-age=10');
  expect(await ok.text()).toContain('12月24日');
  expect(cache.put).toHaveBeenCalledTimes(1);
  vi.spyOn(almanac, 'teaserOf').mockImplementation(() => { throw new Error('test'); });
  const error = await worker.fetch(request, env);
  expect(error.status).toBe(503);
  expect(error.headers.get('Cache-Control')).toBe('no-store');
  expect(cache.put).toHaveBeenCalledTimes(1);
});
