// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { bornKids, kidDays, kidSince, kidTooEarly, lateSay, twinsOne, unborn, type Jia } from '../src/services/jia';
import { kidStart, kidsFor } from '../src/services/pickArgs';
import { stepsOf } from '../src/domain/nextThing';
import { cutBefore } from '../src/domain/pickCard';
import { babyDayHours } from '../src/domain/share';
import { finalize, KE_TYPES, newCommission } from '../src/domain/pro';
import { BabyDays } from '../src/ui/NextThing';
import { comingDates } from '../src/services/picked';

/** 盲审三 t12m（过了预产期没生）、t13m（龙凤双胞胎）。资料都是编的。 */
const late: Jia = { birth: '1995-03-20', nvBirth: '1997-08-12', pregnant: true, kids: [{ name: '宝宝', birth: '2027-02-10' }] };
const twins: Jia = { birth: '1990-03-02', nvBirth: '1992-05-18', kids: [{ name: '大宝', birth: '2026-12-10' }, { name: '小宝', birth: '2026-12-10' }] };
const put = (j: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [j] }));
const at = (d: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${d}T10:00:00+08:00`)); };
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('过了预产期还没生', () => {
  it('不当已经出生：满月、百日不进家里的日子，双胞胎两个一起认', () => {
    expect(unborn(late, late.kids![0], '2027-02-20')).toBe(true);
    expect(kidDays(late, '2027-02-20')).toEqual([]);
    const two: Jia = { ...late, kids: [{ name: '大宝', birth: '2027-02-10' }, { name: '小宝', birth: '2027-02-10' }] };
    expect(bornKids(two, '2027-02-20')).toEqual([]);
    expect(unborn({ ...late, pregnant: undefined }, late.kids![0], '2027-02-20')).toBe(false); // 点了「已经生了」
  });
  it('今日页：日子是估的，标出来', () => {
    expect(kidStart('manyue', late, '2027-02-20')).toMatchObject({ from: '2027-03-11', est: true, late: true });
    expect(kidStart('manyue', late, '2027-01-20')).toMatchObject({ est: true, late: false });
    expect(kidStart('manyue', twins, '2026-12-30')).toMatchObject({ from: '2027-01-08', est: false });
  });
  it('过一周以内说按约好的查，满一周（41 周）说去医院', () => {
    expect(lateSay(3)).toMatch(/按医院约的时间/);
    expect(lateSay(6)).not.toMatch(/41/);
    expect(lateSay(7)).toMatch(/满 41 周.*去医院/);
  });
  it('起名、胎神还在', () => {
    const names = (l: boolean) => stepsOf('baby', '2027-02-10', '2027-02-20', { late: l }).map((x) => x.name);
    expect(names(true)).toEqual(expect.arrayContaining(['每天的胎神', '起名']));
    expect(names(false)).not.toContain('每天的胎神');
  });
  it('「我的」那张卡：说过了几天、按预产期估，不说「出生」', () => {
    at('2027-02-20'); put(late);
    render(<BabyDays today="2027-02-20" />);
    const t = document.body.textContent!.replace(/[\u200b\u2060]/g, '');
    expect(t).toMatch(/过了 10 天。满 41 周了，该去医院/);
    expect(t).toMatch(/按预产期估/);
    expect(t).not.toMatch(/常有的事|2月10日出生/);
    expect(screen.getByRole('button', { name: /已经生了/ })).toBeTruthy();
  });
  it('宝宝日课：过了预产期带进来的，定稿照写按预产期', () => {
    const c = { ...newCommission('baobao', '2027-02'), home: true, items: ['manyue'], choices: { manyue: { date: '2027-03-15' } }, zhuBirth: '2027-02-10' };
    const exp = (x: typeof c) => finalize(x, () => null, new Date('2027-02-20T10:00:00+08:00')).finals.at(-1)!.context?.expected;
    expect(exp({ ...c, due: '2027-02-10' })).toBe(true);
    expect(exp(c)).toBeUndefined();
  });
});

describe('太小的不推荐', () => {
  it('断奶从周岁、学坐和穿耳洞从半岁起；月底生的夹在月底', () => {
    expect(kidSince('duanru', '2026-12-10')).toEqual(['2027-12-10', '周岁']);
    expect(kidSince('zuolan', '2026-08-31')).toEqual(['2027-02-28', '半岁']);
    expect(kidSince('chuaner', '2026-12-10')).toEqual(['2027-06-10', '半岁']);
    expect(kidSince('bairi', '2026-12-10')).toEqual(['2027-03-19', '百日']);
    expect(kidSince('kaiye', '2026-12-10')).toBeUndefined();
  });
  it('今日宜栏不列；家里有大些的孩子照列', () => {
    expect(kidTooEarly(twins, '2027-01-04', '小儿断奶')).toBe(true);
    expect(kidTooEarly(twins, '2027-01-04', '小儿学坐')).toBe(true);
    expect(kidTooEarly(twins, '2027-07-04', '小儿学坐')).toBe(false);
    expect(kidTooEarly({ kids: [...twins.kids!, { name: '姐姐', birth: '2025-06-01' }] }, '2027-01-04', '小儿断奶')).toBe(false);
    expect(kidTooEarly({}, '2027-01-04', '小儿断奶')).toBe(false);
  });
  it('有个到了年纪的，断奶先给他；只有快出生的，不当没填孩子', () => {
    expect(kidStart('duanru', { ...twins, kids: [...twins.kids!, { name: '姐姐', birth: '2025-06-01' }] }, '2026-12-30')!.from).toBe('2026-06-01');
    expect(kidsFor(late, 'duanru', '2027-02-20')).toHaveLength(1);
    expect(kidsFor(late, 'chuaner', '2027-02-20')).toHaveLength(0);
  });
  it('起算日以前「先让开」的那天也不提', () => {
    const d = (date: string) => ({ date, tier: '上吉' });
    expect(cutBefore({ top: 1, flat: 0, passed: d('2027-12-06'), best: d('2027-12-22') } as never, '2027-12-10').passed).toBeUndefined();
  });
});

describe('双胞胎、叫法', () => {
  it('同一天生的并在一起说，不同天的不并', () => {
    expect(twinsOne(twins.kids!).map((k) => k.name)).toEqual(['大宝、小宝']);
    expect(twinsOne([...twins.kids!, { name: '姐姐', birth: '2025-06-01' }])).toHaveLength(2);
    expect(twinsOne([{ name: '', birth: '2026-12-10' }, { name: '', birth: '2026-12-10' }])[0].name).toBe('宝宝');
    expect(kidDays(twins, '2026-12-30').map((x) => x.name)).toEqual(['大宝、小宝满月', '大宝、小宝百日', '大宝、小宝周岁']);
  });
  it('「我的」只有一张卡', () => {
    at('2026-12-30'); put(twins);
    render(<BabyDays today="2026-12-30" />);
    expect(document.body.textContent!.replace(/[\u200b\u2060]/g, '').match(/大宝、小宝的日子/g)).toHaveLength(1);
    expect(screen.getAllByText('起名', { selector: 'b' })).toHaveLength(1);
  });
  it('日课单里叫「百日宴」，和正日子「百日」分开；老单子也这么认', () => {
    expect(KE_TYPES.baobao.items.map((i) => i.label)).toContain('百日宴');
    localStorage.setItem('huangli.kept.v1', JSON.stringify({ 'pro:1': [{ name: '百日', date: '2027-03-29', hash: '#/pro?c=1' }] }));
    expect(comingDates('2026-12-30').map((x) => x.name)).toEqual(['百日宴']);
  });
  it('满月酒页的好时辰只说拜神，不说剃头', () => {
    const hs = [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi, i) => ({ zhi, range: `${(i * 2 + 23) % 24}–${(i * 2 + 1) % 24} 点`, verdict: zhi === '巳' ? '大吉' : '凶' }));
    expect(babyDayHours(hs as never)).toMatch(/^；白天拜神挑巳时/);
  });
});

describe('起名：释义跟着标出来的那个读音（盲审 t24m-低14）', () => {
  it('莎念 shā，不说莎草（suō）；另几个多音字同样', async () => {
    const { default: { ziyi } } = (await import('../../../docs/sources/data/qiming-app.json')) as unknown as { default: { ziyi: Record<string, string> } };
    for (const [z, other] of [['莎', '莎草'], ['冠', '冠军'], ['朝', '早晨'], ['长', '成长'], ['兴', '兴致'], ['相', '样貌'], ['量', '度量'], ['将', '将领']]) {
      expect(ziyi[z], z).toBeTruthy();
      expect(ziyi[z], z).not.toContain(other);
    }
  });
});
