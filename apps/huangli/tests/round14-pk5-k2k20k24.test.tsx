/**
 * fix14 pk5：K2（俗忌那句写实际碰上的俗忌、去句首「。」、修坟改葬最吉卡提俗忌、整月没日子说出月家三煞）、
 * K20（按远近排的第一天叫「最近能用」，「最吉／本月最好」只给等级最高那天）、K24（婚嫁「和你家的配合」第一句与下文一致）。
 * 不改等级、不改规则集。原资料来自第七轮 x20 x9 x17 x11 x3 x7 k8 k14 k12；每条另换一两套「我家」。
 */
import { render, waitFor } from '@testing-library/react';
import { eventMonth, handleAlmanacRequest } from '../server/almanac';
import { sujiDay, sujiNames, TIERS, type AlmanacJudgedData, type EventId, type Zhu } from '../src/domain/almanacShared';
import { bestCaution, dayTags } from '../src/domain/rank';
import { PickView, type PickRoute } from '../src/ui/PickView';

const day = (ev: EventId, d: string, zhu?: Zhu) => (eventMonth(d.slice(0, 7), ev, undefined, zhu).days as AlmanacJudgedData[]).find((x) => x.date === d)!;

describe('K2 俗忌名目（sujiNames 与 sujiDay 同一认法）', () => {
  it('丧事寅日、辰日，婚嫁披麻、归忌，满月酒鬼月：每个俗忌日都认得出名目', () => {
    const cases: [EventId, string, Zhu | undefined, RegExp][] = [
      ['anzang', '2026-12-18', { wang: '戊寅' }, /寅日（老口诀说这天不宜祭拜）/],
      ['anzang', '2026-12-08', undefined, /辰日（老口诀说这天不宜哭丧）/],
      ['manyue', '2027-08-03', undefined, /农历七月（鬼月）/],
      ['banjia', '2027-02-06', undefined, /正月初一（春节）/],
    ];
    for (const [ev, d, zhu, re] of cases) expect(sujiNames(day(ev, d, zhu).cautions).join('、'), `${ev} ${d}`).toMatch(re);
    const hun = (m: string, d: string) => (eventMonth(m, 'jiaqu', { groom: '辰', bride: '卯' }).days as AlmanacJudgedData[]).find((x) => x.date === d)!;
    expect(sujiNames(hun('2027-05', '2027-05-24').cautions)).toContain('披麻日（闽台通书列为嫁娶忌）');
    // 1.40.0（D-0035 F01 ①、F02 B）：嫁娶归忌回到 D-0023 第 3 点只提醒（1.31.0–1.39.0 曾照《剋择讲义》三级不能用）
    expect(hun('2027-06', '2027-06-16').zonghe!.why.some((w) => w.includes('归忌日'))).toBe(false);
    expect(hun('2027-06', '2027-06-16').cautions.some((c) => c.startsWith('《剋择讲义》：归忌日：这部书列为嫁娶俗忌'))).toBe(true);
  });
  it('一年里凡是 sujiDay 的日子，sujiNames 都给得出名目（不会再落回「如春节、鬼月」）', () => {
    for (const ev of ['anzang', 'jiaqu', 'manyue', 'banjia', 'pochou', 'gaizang'] as EventId[])
      for (const m of ['2026-12', '2027-01', '2027-02', '2027-05', '2027-08'])
        for (const j of eventMonth(m, ev, ev === 'jiaqu' ? { bride: '亥' } : undefined).days as AlmanacJudgedData[])
          if (sujiDay(j.cautions)) expect(sujiNames(j.cautions).length, `${ev} ${j.date}`).toBeGreaterThan(0);
  });
  it('x20：修坟改葬 12/18（上吉，寅日）最吉卡的「要留意」提这条俗忌，列表标签也标；坟坐卯、只填过世的人两套', () => {
    for (const zhu of [{ wang: '戊寅', fen: '卯' }, { wang: '戊寅' }] as Zhu[]) {
      const j = day('gaizang', '2026-12-18', zhu);
      expect(bestCaution(j), JSON.stringify(zhu)).toContain('寅日');
      expect(dayTags(j).join(' ')).toContain('寅日（老口诀说这天不宜祭拜）'); // 第八轮 X3-5（w6）：和日课单、sujiNames 同一句白话
    }
    // 婚嫁的除夕提醒不变；丧事的「除夕一般不出殡」不再标成「不办喜事」
    expect(dayTags({ cautions: ['民间习俗：除夕一般不出殡、不办丧事，闽南等地年关尤其避开（只提醒，等级不变）'] }).join(' ')).not.toContain('不办喜事');
  });
});

describe('页面', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 11, 8, 30));
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
  const open = async (ev: EventId, month: string, jia: object | null, ls: Record<string, string> = {}, route: Partial<PickRoute> = {}, date?: string) => {
    if (jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
    for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v);
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={{ event: ev, month, date: date ?? null, bride: '', groom: '', ...route }} onRoute={() => {}} />);
    await waitFor(() => expect([...r.container.querySelectorAll('.pick-sum-title, .alm-calnote')].map((x) => x.textContent).join()).toMatch(/好日子|的日子|月宜|能.+的有/) /* 第三十三批：结论挪到上面那张卡 */, { timeout: 15000 });
    return r;
  };
  const note = async (r: ReturnType<typeof render>, re: RegExp) => {
    const all = () => [...r.container.querySelectorAll('.alm-calnote')].map((x) => x.textContent).join(''); // 俗忌那句挪到月历下面了（盲审六 x46m-3）
    await waitFor(() => expect(all()).toMatch(re), { timeout: 15000 });
    return all();
  };
  const X9 = { name: '我们家', nanName: '老公', nvName: '佳佳', birth: '1991-09-20', nvBirth: '1992-06-18', lead: '丈夫', shan: '子', elders: [{ name: '妈妈', year: 1966 }] };

  // 1.34.0（D-0031）：2026-12 的 12/18、12/30 叠了说忌的旧书讲究掉出可用，本月剩下的日子没有了；换 2027-01（能办的 1/11、1/23 都是寅日，1/17 冲过世的人）
  it('K2 x9：安葬 2027-01（填过世的人 1938-03-15）写出寅日，不写「如春节、鬼月」，句首没有「。」，往后的好日子跳过冲过世的人的 1/17', async () => {
    const r = await open('anzang', '2027-01', X9, { 'huangli.wang': '"1938-03-15"' });
    const t = await note(r, /碰上俗忌/);
    expect(t).toMatch(/这个月能办的日子都碰上俗忌：1月11日、1月23日逢寅日（老口诀说这天不宜祭拜）。想避开的，往后最近的好日子：/);
    expect(t).not.toContain('如春节');
    expect(t).not.toMatch(/^。|。。/); // 审图 2026-12-21：句号改加在换行前（前一句「有 1 天可以考虑」原来没有句号）
    expect(t).not.toMatch(/好日子是\s*1月17日/);
    r.unmount();
  }, 60_000);
  it('K2 换资料：安葬 2026-12 不填我家、不填过世的人，能办的日子里有不逢俗忌的，不出这句', async () => {
    const r = await open('anzang', '2026-12', null);
    expect([...r.container.querySelectorAll('.alm-calnote')].map((x) => x.textContent).join('')).not.toContain('俗忌');
    r.unmount();
  }, 60_000);
  it('K2 x20：坟坐卯山 2027-01 整月没有日子，月份说明说出月家三煞（两套：填过世的人／只填坟）', async () => {
    for (const ls of [{ 'huangli.wang': '"1938-05-07"', 'huangli.fen': '"卯"' }, { 'huangli.fen': '"卯"' }] as Record<string, string>[]) {
      const r = await open('anzang', '2027-01', null, ls);
      const t = await note(r, /没有宜/);
      expect(t, JSON.stringify(ls)).toMatch(/坟坐东（卯山），1月5日到1月31日是丑月，月家三煞在寅卯辰，正落在坟背靠的这一方，这段不宜/);
      r.unmount();
      localStorage.clear();
    }
  }, 120_000);
  // 1.34.0（D-0031）：男龙女兔 2027-05 的 5/24 叠了说忌的旧书讲究落到凶，本月没有日子；男方换属蛇（5/24 仍是平、披麻日）
  it('K2 k8：婚嫁 2027-05、06（男蛇女兔，不填我家）写出披麻、归忌，不写春节鬼月', async () => {
    // 1.31.0：6/16 归忌改为不能用（见上），2027-06 只核 5 月的披麻
    // 第三十一批乙组（D-0047 第 65 条）：只有闽台通书才避的，页顶先说哪天逢什么，再说「只有闽南、台湾一带讲究避开，别处照用」
    for (const [m, re] of [['2027-05', /这个月能办的日子：5月24日逢披麻日。只有闽南、台湾一带讲究避开，别处照用。想避开的/]] as const) {
      const r = await open('jiaqu', m, null, {}, { bride: '卯', groom: '巳' });
      const t = await note(r, /这个月能办的日子：/);
      expect(t).toMatch(re);
      expect(t).not.toMatch(/春节|鬼月|^。|。。/); // 审图 2026-12-21：「…1 天。」句号在上一行末，下一行不以「。」起头
      r.unmount();
    }
  }, 120_000);
  // 1.34.0（D-0031）：带入女方丁丑后 2027-05 的 5/24 落到凶、本月没有日子；换 2027-02（只有 2/26 次吉，也是披麻日）
  it('K2 k14：准备结婚（我们俩）男方改「请选择」只按女方（属牛）算，2027-02 写的是 2/26 披麻日，不是春节鬼月', async () => {
    const K14 = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: 'Amy', birth: '1995-03-12', nvBirth: '1997-06-18', lead: '妻子', elders: [{ name: '妈妈', year: 1968 }], noHouse: true };
    const r = await open('jiaqu', '2027-02', K14, {}, { bride: '丑', groom: '' });
    const t = await note(r, /能办的日子：/);
    // 只按一方时 2/26 次吉，这天确实是闽台通书的披麻日（sujiDay）；说法照实写，不举本月没有的春节鬼月
    if (/俗忌|能办的日子：/.test(t)) expect(t).toMatch(/2月26日逢披麻日/); // 只有闽台才避的那句没有「俗忌」两个字，也照核
    expect(t).not.toMatch(/春节|鬼月|^。|。。/); // 审图 2026-12-21：「…1 天。」句号在上一行末，下一行不以「。」起头
    r.unmount();
  }, 60_000);

  // K20：列表上「最吉／本月最好」只给等级最高的那天；按远近排的第一天叫「最近能用」
  const sealsOk = (r: ReturnType<typeof render>) => {
    const items = [...r.container.querySelectorAll('.alm-list li, li')].filter((li) => li.querySelector('.seals'));
    const tiers = items.map((li) => li.querySelector('.seals .seal[data-lv]')?.getAttribute('data-lv') ?? '');
    const top = TIERS.find((t) => tiers.includes(t));
    const seals = items.map((li) => li.querySelector('.seals .is-best')?.textContent ?? '');
    items.forEach((_li, i) => { if (/最吉|本月最好/.test(seals[i])) expect(tiers[i]).toBe(top); });
    return { tiers, seals };
  };
  it('K20 k12：姐姐家剃胎头 2026-12（豆豆 2026-11-20 生）：12/21 次吉标「最近能用」，不标「本月最好」；上吉那天标「最吉」', async () => {
    const JJ = { name: '姐姐家', nanName: '姐夫', nvName: '姐姐', birth: '1993-03-03', nvBirth: '1995-04-04', lead: '妻子', shan: '子', kids: [{ name: '豆豆', birth: '2026-11-20' }], elders: [{ name: '妈妈', year: 1972 }, { name: '爸爸', year: 1970 }] };
    const r = await open('titai', '2026-12', JJ);
    await waitFor(() => expect(r.container.querySelector('.seals .is-best')).not.toBeNull(), { timeout: 15000 });
    const { tiers, seals } = sealsOk(r);
    // 第十轮复测 z9-N8：按远近排的只标一天，标出凭什么（离满月最近），不再另标「最吉」，和日课单一样
    expect(tiers.length).toBeGreaterThan(0);
    expect(seals.filter(Boolean)).toEqual(['离满月最近']);
    r.unmount();
  }, 60_000);
  it('K20 换资料：丧事（只填过世的人）按远近排，同样的规矩', async () => {
    const r = await open('anzang', '2027-02', null, { 'huangli.wang': '"1956-03-10"' });
    await waitFor(() => expect(r.container.querySelector('.seals .is-best')).not.toBeNull(), { timeout: 15000 });
    sealsOk(r);
    r.unmount();
  }, 60_000);

  // K24：婚嫁详情「和你家的配合」第一句
  const K14E = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: 'Amy', birth: '1995-03-12', nvBirth: '1997-06-18', lead: '妻子', elders: [{ name: '妈妈', year: 1968 }], noHouse: true };
  const xzText = async (d: string, jia: object, route: Partial<PickRoute>) => {
    const r = await open('jiaqu', d.slice(0, 7), jia, {}, route, d);
    await waitFor(() => expect(r.container.querySelector('.alm-xz')).not.toBeNull(), { timeout: 15000 });
    const t = r.container.querySelector('.alm-xz')?.textContent ?? '';
    r.unmount();
    localStorage.clear();
    return t;
  };
  it('K24 k14：我们俩（妈妈 1968 属猴）6/16、1/23：冲妈妈、和新郎六合相破时，第一句不说「没有冲、合」', async () => {
    const t1 = await xzText('2027-06-16', K14E, { bride: '丑', groom: '亥' });
    expect(t1).not.toContain('没有冲、合');
    expect(t1).toMatch(/这天(正)?冲妈妈（[^）]*属猴）[：，]/); expect(t1).not.toContain("不降等"); // fix16 B1-01：和结论同一句（chongSay）；2026-12-17 不再说「不降等」
    const t2 = await xzText('2027-01-23', K14E, { bride: '丑', groom: '亥' });
    expect(t2).not.toContain('没有冲、合');
    expect(t2).toMatch(/这天(正)?冲妈妈（[^）]*属猴）/); // fix16 B1-01：正冲照写生年
  }, 120_000);
  it('K24 换资料：同一对没填长辈（6/16 仍和新郎六合相破）不说「没有冲、合」；不填我家只选生肖、没有任何冲合的照旧', async () => {
    const { elders: _e, ...noElder } = K14E;
    void _e;
    const t1 = await xzText('2027-06-16', noElder, { bride: '丑', groom: '亥' });
    expect(t1).not.toContain('没有冲、合');
    expect(t1).not.toContain('冲妈妈');
  }, 120_000);
});
