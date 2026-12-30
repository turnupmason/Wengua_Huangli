// 最常问的 301 句新测，选日子那几条：进对的事、借钱先问哪头、正在看时按回车排队、问的那几天先答
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { askSpan } from '../src/domain/askSpan';
import { searchEvents } from '../src/domain/eventSearch';
import { rowSay, warnSay } from '../src/domain/pickCard';
import type { TeaserDay } from '../src/services/api';
import { CERT } from '../src/services/pickArgs';
import { EventPicker } from '../src/ui/common';
import { SpanSay } from '../src/ui/SpanSay';

const first = (q: string) => { const r = searchEvents(q); return r.none ? `? ${r.none}` : r.hits[0]?.id; };
describe('回车进对的事', () => {
  it.each([
    ['装修开工', 'zhuangxiu'], ['装修开工选个好日子', 'zhuangxiu'], ['开工装修', 'zhuangxiu'], ['新房装修', 'zhuangxiu'], ['新房开工', 'zhuangxiu'],
    ['领结婚证', 'jiaqu'], ['领结婚证选个好日子', 'jiaqu'], ['扯证', 'jiaqu'], ['借钱给朋友', 'jiechu'],
  ])('%s → %s', (q, id) => { expect(first(q)).toBe(id); });
  it('只搜「开工」：先说年后开工照习俗，也列开业、装修、破土三件', () => { expect(searchEvents('开工').hits.map((h) => h.id)).toEqual(['kaiye', 'zhuangxiu', 'dongtu']); });
  it('领结婚证都算「只是去领证」，办婚礼的不算', () => {
    for (const q of ['领结婚证', '领证', '领个证', '扯证', '登记结婚', '領結婚證']) expect(CERT.test(q), q).toBe(true);
    for (const q of ['结婚', '婚礼', '办婚宴']) expect(CERT.test(q), q).toBe(false);
  });
  it('借钱先问是哪头；还钱、向别人借不用挑', () => {
    const r = searchEvents('借钱');
    expect(r.none).toContain('借给别人，还是向别人借');
    expect(r.hits).toMatchObject([{ id: 'jiechu', said: '借给别人' }]);
    for (const q of ['还钱', '找朋友借钱', '向银行借款']) expect(first(q), q).toContain('不用挑日子');
  });
});

describe('正在看的时候按回车', () => {
  afterEach(cleanup);
  it('记下，一看好就接着走；改了字就不算', async () => {
    Element.prototype.scrollIntoView = vi.fn();
    const pick = vi.fn(), c = render(<EventPicker value={null} onPick={pick} search />).container, box = c.querySelector<HTMLInputElement>('input[type=search]')!;
    fireEvent.change(box, { target: { value: '搬家' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    await waitFor(() => expect(pick).toHaveBeenCalledTimes(1), { timeout: 60000 });
    expect(pick.mock.calls[0][0]).toBe('banjia');
  });
});

describe('问的那几天先答', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(String(u), 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  const say = async (q: string, e: 'banjia' | 'chuxing' | 'titou' | 'saomu' | 'qiyue', doL: string) => {
    const t = '2026-12-26';
    render(<SpanSay span={askSpan(q, t)!} item={{ e }} loadKey={e} doL={doL} zang={e === 'saomu'} ok={() => true} avoid={() => false} name="" warn={(d) => warnSay(d as TeaserDay, { ev: e })} go={() => {}} />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/你[问说]的/), { timeout: 60000 });
    const s = screen.getByRole('status').textContent!;
    expect(s).not.toMatch(/undefined|能用能用|。。|，，/);
    return s;
  };
  it('一天的答那一天', async () => { expect(await say('1月23号搬家', 'banjia', '搬家')).toMatch(/1月23日（周六）：上吉，可以搬家；.*点能用/); });
  it('一周的答哪天好', async () => { expect(await say('下周理发', 'titou', '理发')).toMatch(/下周（12月28日.*有 \d 天好日子，先看/); });
  it('都不好的直说，不另荐一个凶日', async () => { expect(await say('下周去旅游', 'chuxing', '旅游')).toMatch(/没有适合旅游的日子。行程定了的照常走/); });
  it('清明扫墓照习俗，不说不适合', async () => { const s = await say('清明扫墓', 'saomu', '扫墓'); expect(s).toContain('照习俗扫墓就好'); expect(s).not.toContain('不适合'); });
  it('长的只说从哪个月看起', async () => { expect(await say('明年春天搬家', 'banjia', '搬家')).toContain('先看3月'); });
});

it('首选落在清明、除夕、中元，写明是什么日子', () => {
  const d = (x: object) => ({ date: '2027-04-05', tier: '上吉', ...x }) as TeaserDay;
  expect(warnSay(d({ qm: '2027-05-24' }), { ev: 'kaiye' }).join('，')).toMatch(/清明，民间少办喜事，介意的用5月24日/);
  expect(rowSay({ day: d({ qm: '2027-05-24' }), tags: ['最近的好日子'] } as never, { today: '2026-12-27', weekend: () => false } as never, warnSay(d({ qm: '2027-05-24' }), { ev: 'kaiye' }))).toMatch(/还有.99 天，这天是清明，民间少办喜事，介意的用5月24日（周一）$/); // 「还有 99 天」说的是首选那天
  expect(warnSay(d({}), { ev: 'kaiye', eve: true }).join()).toContain('这天是除夕');
  expect(warnSay(d({}), { ev: 'kaiye', sj: '鬼月' }).join()).toContain('不讲究的照用');
});
