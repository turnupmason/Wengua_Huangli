// @vitest-environment jsdom
/** 第十一轮 T 组：一件事定几天、改「我家」后哪天等级变了、倒数事在前（D-0039）。生日、称呼虚构。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { answerOften } from '../server/almanac';
import { notices } from '../src/domain/remind';
import { errandOf } from '../src/domain/errand';
import { leftSay } from '../src/domain/countdown';
import { loadStore, putJia } from '../src/services/jia';
import { addPicked, comingDates, dropPicked, readPicked, setPicked } from '../src/services/picked';
import { badPicks, keepChange, pickChanges, whyOf } from '../src/services/pickedCheck';
import { keepFromUrl } from '../src/ui/AddToCalendar';
import { askedName, PickChanges, PickThis } from '../src/ui/PickedDays';

const TODAY = '2026-12-22';
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T10:00:00`) });
  // 真接口的判定，只把网络换成直接调用
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => { const r = answerOften(JSON.parse(String(init.body))); return new Response(JSON.stringify(r.body), { status: r.status }); }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const info = () => JSON.parse(localStorage.getItem('huangli.picked.info.v1') ?? '{}') as Record<string, { t?: string; n?: string }>;

describe('一件事定几天', () => {
  it('旧存档（一件一天的字符串）照读；加、去一天', () => {
    localStorage.setItem('huangli.picked.v1', '{"kaoshi":"2026-12-26","坏":"x","banjia":123}');
    expect(readPicked()).toEqual({ kaoshi: ['2026-12-26'] });
    addPicked('kaoshi', '2026-12-25');
    expect(comingDates(TODAY).map((x) => `${x.name}${x.date}`)).toEqual(['考试2026-12-25', '考试2026-12-26']);
    comingDates(TODAY)[0].drop();
    expect(JSON.parse(localStorage.getItem('huangli.picked.v1')!)).toEqual({ kaoshi: '2026-12-26' });
    dropPicked('kaoshi', '2026-12-26');
    expect(readPicked()).toEqual({});
  });
  it('已定过的给两个按钮；页面上叫领证，倒数也叫领证', () => {
    // 婚礼和领证是两件事：先定了婚礼，领证仍是「就定这天」，换领证的日子不动婚礼（D-0040 第二节第 3 条，接下一件）
    setPicked('jiaqu', '2027-02-14');
    const r = render(<PickThis event="jiaqu" date="2027-02-20" label="领证" />);
    fireEvent.click(screen.getByText('就定这天'));
    expect(readPicked().jiaqu).toEqual(['2027-02-14', '2027-02-20']);
    expect(comingDates(TODAY).map((x) => x.name)).toEqual(['婚礼', '领证']);
    expect(screen.getByText('取消定日')).toBeTruthy();
    r.unmount();
    render(<PickThis event="jiaqu" date="2027-02-22" label="领证" />);
    expect(screen.getByText('再加一天')).toBeTruthy();
    fireEvent.click(screen.getByText(/^换成\d/));
    expect(comingDates(TODAY).map((x) => [x.name, x.date])).toEqual([['婚礼', '2027-02-14'], ['领证', '2027-02-22']]);
  });
  it('手术用搜的词，后加的一天叫复查，不反过来（30 天验收 10-1）', () => {
    expect(askedName('qiuyi', '看病')).toBeUndefined();
    setPicked('qiuyi', '2027-01-18', askedName('qiuyi', '近视手术'));
    render(<PickThis event="qiuyi" date="2027-01-19" label="看病" />);
    fireEvent.click(screen.getByText('再加这天，记成复查'));
    expect(comingDates(TODAY).map((x) => `${x.name}${x.date}`)).toEqual(['近视手术2027-01-18', '复查2027-01-19']);
  });
  it('加到日历叫领证，今日页也叫领证（r14-6）', () => {
    keepFromUrl('https://x/#/pick?e=jiaqu&m=2027-02&d=2027-02-14', '领证');
    expect(comingDates(TODAY)[0].name).toBe('领证');
  });
  it('倒数事在前，不出「离婚」', () => {
    expect([leftSay('婚礼', 153), leftSay('领证', 1), leftSay('头七', 0, true)]).toEqual(['婚礼还有 153 天', '明天领证', '今天是头七']);
  });
});

describe('定了日子再改「我家」', () => {
  it('记下定的时候的等级；填了冲的生肖就说从什么变成什么、为什么；点知道了不再提', async () => {
    const d = '2027-01-23'; // 不填资料上吉；属鼠的人搬家降成平
    setPicked('banjia', d);
    await waitFor(() => expect(info()[`banjia|${d}`]?.t).toMatch(/吉/));
    expect(await pickChanges()).toEqual([]);
    localStorage.setItem('huangli.jia.v2', JSON.stringify(putJia(loadStore(), { single: true, birth: '1996-05-05', noHouse: true })));
    const [c] = await pickChanges();
    expect(c.say).toBe('搬家 1月23日：按你的生日重算，从上吉变成平。');
    expect(c.worse).toBe(true);
    expect(c.why).toBe('11–13 点每天都冲属鼠的，避开和你不合的时辰以后，白天没有能用的了');
    expect(await whyOf('banjia', d)).toBe('白天没有能用的时辰');
    render(<PickChanges />);
    await waitFor(() => expect(screen.getByText('换一天').getAttribute('href')).toBe(`#/pick?e=banjia&m=${d.slice(0, 7)}&huan=${d}` /* 换的是哪天写进链接：去程、返程都定着时，只换变了的那天（34h-1） */));
    keepChange(c);
    await waitFor(() => expect(screen.queryByText('换一天')).toBeNull());
    expect(await pickChanges()).toEqual([]);
  });
});

it('变成凶的：提醒问一句换不换，当天不说「顺顺利利」；点了「知道了」也不再说顺（N32-2）', async () => {
  // 找一天：不填资料是吉，属狗的人冲了变凶
  const d = '2027-02-13';
  setPicked('banjia', d);
  await waitFor(() => expect(info()[`banjia|${d}`]?.t).toBeTruthy());
  const { t } = info()[`banjia|${d}`];
  localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ [`banjia|${d}`]: { t: '上吉' } }));
  let ask: string | undefined;
  for (const birth of ['1990-05-05', '1991-05-05', '1992-05-05', '1993-05-05', '1994-05-05', '1995-05-05', '1996-05-05', '1997-05-05', '1998-05-05', '1999-05-05', '2000-05-05', '2001-05-05']) {
    localStorage.setItem('huangli.jia.v2', JSON.stringify(putJia(loadStore(), { single: true, birth, noHouse: true })));
    if ((ask = (await badPicks(comingDates(TODAY))).get(`banjia|${d}`)?.ask)) break;
  }
  expect(ask, String(t)).toBe(`#/pick?e=banjia&m=2027-02&huan=${d}`);
  const say = (bad?: { ask?: string }) => notices({ picked: true }, `${TODAY}T09:00`, { days: [], picked: [{ name: '搬家', event: 'banjia', date: d, hash: '#/today', ...(bad ? { bad } : {}) }] });
  const all = say({ ask });
  expect(all.find((x) => x.body.includes('要换的点开挑一天'))?.hash).toBe(ask);
  expect(all.map((x) => x.body).join()).not.toContain('顺顺利利');
  // 第三十三批：当天不再一律「顺顺利利」，每件事说自己那句（errand.ts）；变成凶的换成「照准备好的来，慢慢办」
  const good = errandOf('搬家', 'banjia').day, today = (xs: { at: string; body: string }[]) => xs.find((x) => x.at.startsWith(d))!.body;
  for (const xs of [all, say({})]) { expect(today(xs)).toContain('照准备好的来，慢慢办'); expect(today(xs)).not.toContain(good); }
  expect(say({}).map((x) => x.body).join()).not.toMatch(/挑一天/);
  expect(today(say())).toContain(good);
  keepChange((await pickChanges())[0]);
  await pickChanges();
  expect((await badPicks(comingDates(TODAY))).get(`banjia|${d}`)).toEqual({});
});
