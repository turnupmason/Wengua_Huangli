// @vitest-environment jsdom
/** 盲审第六轮，选日子。资料全是虚构的。 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { dayFacts, wangGuiOf } from '../server/yuxiaji';
import { folkNotes, teaserOf } from '../server/almanac';
import { WORK_MOVE } from '../src/domain/after';
import { fewDays } from '../src/domain/fewDays';
import { plus } from '../src/domain/familyDays';
import { dayGz } from '../src/domain/ganzhi';
import { guijiDays } from '../src/domain/lunarLite';
import { alsoSay, cardBase, cardRows } from '../src/domain/pickCard';
import { isLockWord } from '../src/domain/secret';
import { hostChong } from '../src/services/homePlan';
import { eldersFor, pickArgs } from '../src/services/pickArgs';
import { badSay } from '../src/services/picked';
import { MyDays } from '../src/ui/MyDays';
import { jielingOf } from '../src/ui/common';
import { noDouble } from '../src/ui/motion';
import { see, setup } from './one-voice/kit';
import type { Jia } from '../src/services/jia';

const clean = (t: string) => t.replace(/[\u200b\u2060]/g, '');

describe('不开页的', () => {
  it('x18m-1：归忌那几天和服务器同一张表', () => {
    const from = '2026-12-01', want = Array.from({ length: 400 }, (_, i) => plus(from, i)).filter((d) => wangGuiOf(dayFacts(d)).includes('归忌'));
    expect(want.length).toBeGreaterThan(25);
    expect(guijiDays(from, 400, (d) => dayGz(d)[1])).toEqual(want);
  });
  it('x07m-11、x19m-3、x03m-6：有更好的写出哪天，隔得远又跨年的写年份', () => {
    expect(alsoSay(['2027-01-23'], '2026-12', '2027-01', true, '2027-01-15')).toBe('，1月15日有更好的');
    expect(alsoSay(['2028-02-08'], '2027-08', '2028-02', true, '2028-02-04')).toBe('，2028年2月4日有更好的');
    expect(alsoSay(['2027-01-23'], '2026-12', '2027-01')).toBe('，1月也有');
    const y = teaserOf('2026-12', 'titou', undefined, '2026-12-30').year;
    if (y?.laterTop) expect(y.laterDay?.slice(0, 7)).toBe(y.later);
  });
  it('x18m-4：前头有上吉，自己是「平」的，不叫年前最好的一天', () => {
    const o = { ...cardBase('chuxing', '2027-11-01'), month: '2027-11', today: '2027-10-31', weekend: () => false };
    const t = { top: 1, flat: 0, part: null, best: { date: '2027-11-17', tier: '上吉', ties: 1 }, spring: { before: { date: '2028-01-18', tier: '平' }, after: null } };
    expect(JSON.stringify(cardRows(t as never, o as never))).not.toContain('年前最好的一天');
  });
  it('x06f-4：满八天只说最近看过的 8 天', () => {
    const seen = Array.from({ length: 9 }, (_, i) => plus('2027-03-01', i * 2));
    const x = fewDays('2027-03-19', seen, () => null, '2027-02-01');
    expect(x?.say).toBe('最近看过的 8 天'); expect(x?.days).toHaveLength(8);
  });
  it('x02m-3、x07m-9、x11m-M1：凶日说法、搬厂认得出、寿材寿衣锁屏上不写', () => {
    expect(badSay('大凶')).toBe('这天算大凶');
    expect(['搬厂', '公司搬迁', '店铺入伙'].every((x) => WORK_MOVE.test(x))).toBe(true);
    expect(['搬家', '搬家公司'].some((x) => WORK_MOVE.test(x))).toBe(false);
    expect(['做寿材', '裁寿衣', '修生基'].every((x) => isLockWord(x))).toBe(true);
    expect(isLockWord('搬家入宅')).toBe(false);
  });
  it('x16m-2：重阳当天扫墓照习俗去，隔天不带', () => {
    const on = folkNotes('saomu', dayFacts('2027-10-08')), off = folkNotes('saomu', dayFacts('2027-10-09'));
    expect(on.join()).toContain('重阳'); expect(off.join()).not.toContain('重阳');
    expect(jielingOf('saomu', { cautions: on } as never, { lunarLabel: '九月初九', festival: '重阳' } as never)).toMatch(/重阳/);
  });
  it('x16m-1：长辈和家里别人都在这个月过生日的，寿星是长辈', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1971-08-09', nvBirth: '1973-03-02', elders: [{ name: '阿妈', year: 1947, lunar: '1-15' }] }] }));
    localStorage.setItem('huangli.family.v1', JSON.stringify([{ kind: 'birth', name: '阿妈', lunar: true, m: 1, d: 15 }]));
    expect(hostChong('2027-02-21', '2026-12-30')).not.toMatch(/妻子|丈夫|你/);
    localStorage.clear();
  });
  it('x11m-2：做寿材没选给谁的，先给通用结论；选了爸爸按爸爸算', () => {
    const jia = { birth: '1968-05-12', single: true, elders: [{ name: '爸爸', year: 1937, lunar: '3-8' }] } as unknown as Jia;
    expect(eldersFor(jia, 'shoumu').map((x) => x.name)).toEqual(['爸爸']);
    expect(eldersFor(jia, 'banjia')).toEqual([]);
    const at = (whoSel: number | null) => pickArgs({ event: 'shoumu', jia, today: '2026-12-30', bride: '', groom: '', whoSel } as never) as { unpicked?: unknown; elder?: { name: string } };
    expect(at(null).unpicked).toBeTruthy();
    expect(at(-10).elder?.name).toBe('爸爸');
  });
  it('x46m-5、7：定好的那一下，快点两下的第二下不算数，单独点的照收', () => {
    let n = 0; const b = document.body.appendChild(document.createElement('button')); b.onclick = () => { n++; };
    noDouble();
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 })); expect(n).toBe(0);
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })); expect(n).toBe(1);
    b.remove();
  });
  it('x45m-6：一天没圈就点「圈好了」，说还没圈', () => {
    const setOn = vi.fn(), c = render(<MyDays days={[]} on setOn={setOn} pick={() => {}} loadKey="x" load={async () => ({}) as never} judge={async () => []} hour={() => ({ t: '', say: '' })} opts={{}} doWhat="搬家" retryText={String} share={{ opts: {}, url: '' }} />);
    c.getByText('圈好了').click();
    return Promise.resolve().then(() => { expect(clean(c.container.textContent!)).toContain('还没圈日子。'); expect(setOn).not.toHaveBeenCalled(); cleanup(); });
  });
});

describe('开页看', () => {
  beforeAll(setup);
  afterEach(() => { cleanup(); localStorage.clear(); });
  it('x10f-1：看病先推最近那天，不写还要等几天', async () => {
    const t = clean((await see('#/pick?e=qiuyi&m=2027-02', { member: true })).txt);
    expect(t).toContain('医院排了哪天就哪天'); expect(t).not.toMatch(/上吉[^。]{0,40}还有 \d+ 天/);
  }, 90_000);
  it('x17m-1：二月开业页头一句先答老店年后哪几天开门', async () => {
    const t = clean((await see('#/pick?e=kaiye&m=2027-02', { member: true })).txt);
    expect(t).toMatch(/老店年后开门，照习俗开工就好：正月初四到初八（2月9日/);
  }, 90_000);
  it('x18m-1：搜回老家的，逢归忌那天头一句就说', async () => {
    const t = clean((await see(`#/pick?e=chuxing&n=${encodeURIComponent('回老家')}&m=2027-06&d=2027-06-16`, { member: true })).txt);
    expect(t).toContain('但这天逢归忌，老说法不宜远行回家，能换就换'); expect(t).not.toContain('只是出差、出门办事');
  }, 90_000);
});
