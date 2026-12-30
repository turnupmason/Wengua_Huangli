// @vitest-environment jsdom
/** 盲审第四轮 丧事组（v11m、v09m）：清明、冬至、中元、除夕几处说法一致；入殓不叫人等日子；填坟的方向说对原因。资料虚构。 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { answerOften, eventMonth } from '../server/almanac';
import type { EventId } from '../src/domain/almanacShared';
import { tierOf } from '../src/domain/almanacShared';
import { elseWho, folkElse, folkGo, graveWait } from '../src/domain/calendarShare';
import { noneWhy } from '../src/domain/noGood';
import { detailCautions, fixedDay, shareText } from '../src/domain/share';
import { sealOf, shareImageContent } from '../src/domain/shareImage';
import { cardTitle, type CardOpts } from '../src/domain/pickCard';
import { pickChanges } from '../src/services/pickedCheck';
import { setPicked } from '../src/services/picked';
import Tools from '../src/ui/dianji/Tools';
import { graveTerm } from '../src/ui/PickView';

const at = (d: string, e: EventId, zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(d.slice(0, 7), e, undefined, zhu).days.find((x) => x.date === d)!;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-03-20T09:00:00') });
  vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => { const r = answerOften(JSON.parse(String(init.body))); return new Response(JSON.stringify(r.body), { status: r.status }); }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const QM = '2027-04-05', ZY = '2027-08-16', DZ = '2027-12-22', CX = '2027-02-05';
it('照习俗当天办的那几样：分享文字、图章同一个说法，不列不宜的理由', () => {
  const DAYS: [string, EventId[]][] = [[QM, ['saomu', 'jisi', 'gaizang', 'libei']], [ZY, ['saomu', 'jisi']], [DZ, ['saomu', 'jisi']], [CX, ['saomu', 'jisi']]];
  for (const [d, folk] of DAYS) for (const e of ['saomu', 'gaizang', 'libei', 'jisi', 'shigu', 'anzang'] as EventId[]) {
    const j = at(d, e), jl = fixedDay(j.cautions), k = `${d} ${e}`;
    expect(!!jl, k).toBe(folk.includes(e));
    if (!jl || /吉/.test(tierOf(j))) continue;
    const o = { date: d, eventLabel: '那件事', judged: j, ev: e, grave: e !== 'jisi' } as Parameters<typeof shareImageContent>[0], text = shareText(o as never), im = shareImageContent(o);
    expect(text, k).toContain(e === 'gaizang' ? `${jl}，照习俗修坟、添土就好（要迁坟的：` : `${jl}，照常办（另外择日办的：`);
    expect(text, k).not.toMatch(/寅不祭祀|尤宜|不宜：/);
    expect(sealOf(im.tier, im.flatDown, '', im).sub, k).toContain(e === 'gaizang' ? '迁坟' : '另外');
  }
});

it('修坟改葬逢清明：修坟、添土照习俗，迁坟照看等级；等级没动', () => {
  const j = at(QM, 'gaizang');
  expect(tierOf(j)).toBe('凶');
  expect([folkGo('gaizang', fixedDay(j.cautions)), folkElse('gaizang', '凶'), elseWho('gaizang'), elseWho('saomu')]).toEqual(['照习俗修坟、添土就好', '要迁坟的看这里：这天凶', '要迁坟的', '另外择日办的']);
  expect([graveWait('gaizang'), graveWait('libei'), graveWait('shigu')].map((s) => /清明/.test(s))).toEqual([true, true, false]);
});

it('三月、四月翻到这几页都提清明；五月不提，扫墓十一月起提冬至', () => {
  expect((['2027-03', '2027-04', '2027-05'] as const).map((m) => graveTerm('libei', m, '2027-03-20')?.[1])).toEqual([QM, QM, QM]); // 清明就在半个月后，页面跳到五月也说（盲审五 w54m-2）
  expect(graveTerm('gaizang', '2027-04', '2027-04-20')).toBeUndefined();
  expect(graveTerm('saomu', '2027-11', '2027-03-20')).toEqual(['冬至', DZ]);
  expect(graveTerm('libei', '2027-11', '2027-03-20')).toBeUndefined();
});

it('开坟起骨那条：写大白话，凶的那天说清合起来照等级', () => {
  const said = (d: string, e: EventId) => detailCautions(at(d, e), e).map((c) => c.text).find((t) => t.includes('开坟起骨')) ?? '';
  expect(said(QM, 'gaizang')).toBe('《鳌头通书》说这天开坟起骨、移棺合适；合起来算，照上面的等级');
});

it('入殓：吉时撞上和这天相冲的，说清不取', () => {
  const t = (d: string) => detailCautions(at(d, 'rulian'), 'rulian').map((c) => c.text).find((x) => x.includes('逐日大殓吉时')) ?? '';
  expect(t('2026-12-30')).toMatch(/巳、申时；申时和这天相冲，这里不取$/);
  expect(t('2027-01-01')).not.toContain('这里不取');
});

it('没有好日子的原因：填了哪样只说那样', () => {
  const ds = eventMonth('2026-12', 'rulian', undefined, { wang: '甲申' }).days.filter((d) => /凶/.test(tierOf(d)));
  expect(noneWhy(ds, '生日')).toMatch(/和填的生日不合/);
});

it('定好改葬、再填坟的方向：说填了坟的方向，不说生日删掉', async () => {
  setPicked('gaizang', '2027-05-06');
  await pickChanges();
  localStorage.setItem('huangli.fen', '"子"');
  expect((await pickChanges())[0].say).toBe('修坟改葬 5月6日：填了坟的方向以后，从次吉变成平。');
});

it('只问中元那一天：标题说那天就是好日子，不说「有 1 天好日子」', () => {
  const o = { month: '2027-08', today: '2027-01-03', from: '2027-01-03', verb: '祭祀拜神', wk: false, weekend: () => false } as CardOpts, t = { top: 1, best: { date: ZY, tier: '上吉' } } as never;
  expect(cardTitle(t, { ...o, cut: { from: ZY, to: ZY } } as CardOpts, '祭祀拜神')).toBe('照你说的，8月16日就是好日子');
  expect(cardTitle(t, o, '祭祀拜神')).toBe('8月有 1 天好日子');
});

it('做七排到 2100 年：农历照写，不剩半句「，撞七」；那几天不给点', async () => {
  vi.setSystemTime(new Date('2099-12-31T10:00:00'));
  localStorage.setItem('huangli.zuoqi', '"2099-12-20"');
  const { container: c } = render(<Tools id="zuoqi" />);
  if (!c.querySelector('.dj-zuoqi')) fireEvent.click(await screen.findByRole('button', { name: '排日期' }));
  await waitFor(() => expect(c.querySelectorAll('.dj-zuoqi tbody tr')).toHaveLength(7));
  const rows = [...c.querySelectorAll('.dj-zuoqi tbody tr')];
  for (const r of rows) { expect(r.querySelector('small')!.textContent).toMatch(/^农历/); expect(!!r.querySelector('a')).toBe(!/2100年/.test(r.textContent!)); }
  expect(c.textContent!.replace(/[\u200b\u2060]/g, '')).toContain('时辰只能查到 2099年底，以后的只排日子');
});
