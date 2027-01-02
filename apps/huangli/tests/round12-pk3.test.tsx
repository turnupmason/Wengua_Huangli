/**
 * 第二次回归后修复（pk3：选日子结果、推荐时辰、依据说明）。都不改等级、不改规则集。
 * 来源：regress7/s2.md（rC 六 C-15，rF 六 F-03、F-54，rC 新「准备结婚仍标你家」，rF 新 1、新 2，新发现 1–4）、s1.md（rA 六 A-13）。
 * 每条：原资料走一遍，再换一两套「我家」；「同一天跨页」的写成对比（详情 vs 分享 vs 最凶卡 vs 一览）。
 */
import { render, waitFor } from '@testing-library/react';
import { basisOf, eventMonth, eventYear, handleAlmanacRequest, teaserOf } from '../server/almanac';
import { isGood, noHourDay, tierOf, type AlmanacJudgedData, type Couple, type EventId, type ZiliaoHour, type Zhu } from '../src/domain/almanacShared';
import { bestHours, hourWhy, hourWindow } from '../src/domain/hourSay';
import { downWhy, noDownFix, plainZonghe, tierWhy, xingPoHai } from '../src/domain/plain';
import { RANK_RULE, bestCaution, bestWhy, rankMonth, worstWhy } from '../src/domain/rank';
import { detailCautions, heedFromCodes, heedItems, shareText } from '../src/domain/share';
import { HourList } from '../src/ui/HourViews';
import { PickView, yxjNoWhy, type PickRoute } from '../src/ui/PickView';

const MONTHS = new Map<string, AlmanacJudgedData[]>();
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => {
  const k = `${d.slice(0, 7)}|${ev}|${JSON.stringify(couple ?? '')}|${JSON.stringify(zhu ?? '')}`;
  if (!MONTHS.has(k)) MONTHS.set(k, eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]);
  return MONTHS.get(k)!.find((x) => x.date === d)!;
};
const H = (zhi: string, verdict: string, x: Partial<ZiliaoHour> = {}): ZiliaoHour =>
  ({ zhi, range: '', verdict, huang: true, dao: '青龙', yi: '', yiBy: [], jiBy: [], good: [], bad: [], notes: [], ref: [], other: [], ...x }) as unknown as ZiliaoHour;

describe('C-15（D-0023 补记）：推荐的时辰任何地方都不再叫人避开', () => {
  const mind = H('未', '大吉', { notes: ['刑破害注意：未时与房子坐向（子山）相害（只提醒，不改等级）'] });
  it('逐时说明：推荐里的写「只作提醒，不影响推荐」，没推荐的照旧「介意的可避开」', () => {
    expect(hourWhy(mind, undefined, undefined, '小吃门面', true)).toContain('（照样能用）');
    expect(hourWhy(mind, undefined, undefined, '小吃门面', true)).not.toContain('介意的可避开');
    expect(hourWhy(mind, undefined, undefined, '小吃门面')).toContain('介意的可避开');
    const r = render(<HourList hours={[mind, H('寅', '大吉', { notes: mind.notes.map((n) => n.replace('未时', '寅时')) })]} shop="小吃门面" rec={new Set(['未'])} />);
    const say = [...r.container.querySelectorAll('.zl-say')].map((x) => x.textContent ?? '');
    expect(say[0]).not.toContain('介意的可避开');
    expect(say[1]).toContain('介意的可避开');
    r.unmount();
  });
  // 原资料 x4（一个人＋小吃门面坐子）、k12；换资料：夫妻（张哥家）、准备结婚（订婚不填我家，x8）
  const cases: [string, EventId, string, Zhu | undefined, Couple | undefined, boolean][] = [
    ['x4 开业 12/18（一个人＋店）', 'kaiye', '2026-12-18', { gz: '辛巳', shan: '子' }, undefined, true],
    ['张哥家 装修 12/18（夫妻）', 'zhuangxiu', '2026-12-18', { gz: '壬戌', nv: '甲子', shan: '子' }, undefined, false],
    ['x8 订婚 2/8（不填我家，新人生肖）', 'dinghun', '2027-02-08', undefined, { bride: '卯', groom: '辰' }, false],
  ];
  for (const [name, ev, d, zhu, couple, shop] of cases)
    it(`分享文字与逐时说明一致：${name}`, () => {
      const j = day(ev, d, couple, zhu);
      const hours = basisOf(d, ev, couple, zhu).hours!;
      const win = hourWindow(ev, shop);
      const t = shareText({ date: d, eventLabel: ev, judged: j, hours, win, ev, couple, shop, owners: {}, single: true, fam: '我' });
      expect(t).not.toContain('介意的可避开');
      for (const h of bestHours(hours, new Set(), win).hours) expect(hourWhy(h, undefined, undefined, shop ? '小吃门面' : undefined, true)).not.toContain('介意的可避开');
    });
});

describe('F-03：凶、大凶日的「排序参考」不说「照常可以办」', () => {
  it('理发、洗浴、求医、剃胎头 2026-12 到 2027-03 逐日', () => {
    let kept = 0;
    for (const ev of ['titou', 'muyu', 'qiuyi', 'titai', 'banjia'] as EventId[])
      for (const m of ['2026-12', '2027-01', '2027-02', '2027-03'])
        for (const j of eventMonth(m, ev).days as AlmanacJudgedData[]) {
          const s = plainZonghe(j.zonghe!).lines.join('；');
          if (/凶/.test(tierOf(j))) expect(s, `${ev} ${j.date}`).not.toContain('照常可以办');
          else if (s.includes('照常可以办')) kept++;
          // 最凶卡与详情同一来源
          if (/凶/.test(tierOf(j))) expect(worstWhy(j)).not.toContain('照常可以办');
        }
    expect(kept).toBe(0); // fix16 B3-02（k16）：平、次吉、上吉的也不说「照常可以办」
  });
});

describe('F 新 1：最好卡第一句已说的降等原因，「要留意」不再说一遍', () => {
  // 原资料：一个人（女，1998，属虎）；换资料：夫妻以妻子为主（妻子同岁）
  for (const zhu of [{ gz: '戊寅' }, { gz: '戊寅', nv: '戊寅' }] as Zhu[])
    it(`求医 2026-12 ${zhu.nv ? '夫妻' : '一个人'}`, () => {
      const r = rankMonth(eventMonth('2026-12', 'qiuyi', undefined, zhu).days as AlmanacJudgedData[], false);
      for (const d of r.best) {
        const said = bestWhy(d, { single: !zhu.nv });
        const heed = bestCaution(d, { single: !zhu.nv, said });
        if (said.includes('四煞')) expect(heed).not.toContain('四煞');
      }
    });
});

describe('F 新 2：已经是凶，降不下去的，同一处只一种说法', () => {
  const list: [string, EventId, string, Couple | undefined, Zhu | undefined][] = [
    ['搬家 1/9 归忌（不填我家）', 'banjia', '2027-01-09', undefined, undefined],
    ['搬家 1/10 往亡（不填我家）', 'banjia', '2027-01-10', undefined, undefined],
    ['搬家 1/9（夫妻＋坐子）', 'banjia', '2027-01-09', undefined, { gz: '壬戌', nv: '甲子', shan: '子' }],
    ['婚嫁 3/19 卯／辰', 'jiaqu', '2027-03-19', { bride: '卯', groom: '辰' }, undefined],
  ];
  for (const [name, ev, d, couple, zhu] of list)
    it(name, () => {
      const j = day(ev, d, couple, zhu);
      expect(tierWhy(j)).not.toContain('不再往下降'); // 2026-12-17 创始人：不说「不再往下降」
      const fix = noDownFix(j);
      // 详情留意、分享文字、最凶卡、✕ 不利、一览，都不说「已降一等」「，降一等」
      for (const c of detailCautions(j, ev)) expect(c.text, c.raw).not.toMatch(/，已?降一等/);
      for (const b of plainZonghe(j.zonghe!).bad.map(fix)) expect(b).not.toMatch(/，已?降一等$/);
      for (const w of j.zonghe!.why.filter((x) => /，降一等$/.test(x))) expect(fix(w)).not.toMatch(/，已?降一等$/);
      const t = shareText({ date: d, eventLabel: ev, judged: j, ev, couple, owners: {}, jiaWord: '我家' });
      expect(t).not.toMatch(/已降一等/);
      expect(worstWhy(j)).not.toMatch(/，降一等/);
      // 分享链接的码：落地页照码写，也不说「已降一等」
      const codes = heedItems(j, []).map((x) => x.code).filter(Boolean).join('.');
      if (codes) expect(heedFromCodes(codes).join('；')).not.toContain('已降一等');
    });
  it('真降了一等的仍说「已降一等」（搬家 2027-01 归忌、往亡日里是平以上降下来的）', () => {
    const days = eventMonth('2027-01', 'banjia').days as AlmanacJudgedData[];
    const down = days.filter((j) => tierWhy(j).match(/逢(往亡|忌搬家)\S*?，降一等成/));
    for (const j of down) expect(noDownFix(j)('这天是往亡日（…），已降一等')).toContain('已降一等');
  });
});

describe('新发现：月忌、杨公忌对这件事不算忌时，「每部书怎么说」第一栏不拿它当不宜理由', () => {
  const cases: [EventId, string][] = [['muyu', '2026-12-13'], ['qiuyi', '2027-01-21'], ['muyu', '2027-01-26'], ['muyu', '2027-02-19'], ['qiuyi', '2026-12-13']];
  for (const [ev, d] of cases)
    it(`${ev} ${d}`, () => {
      const j = day(ev, d);
      expect(j.level).toBe('忌');
      const w = yxjNoWhy(j);
      expect(w === '月忌日' || w === '杨公忌日').toBe(false);
    });
});

describe('新发现：剃胎头初五判凶，结论、为什么、不利都说出原因', () => {
  // 原资料：不填我家；换资料：有孩子（小宝 2026-11-20 生，庚午？按服务器）
  for (const d of ['2027-03-12', '2026-12-13', '2027-01-12'])
    it(`剃胎头 ${d}`, () => {
      const j = day('titai', d);
      expect(tierOf(j)).toBe('凶');
      expect(tierWhy(j)).toContain('初五剃胎头孩子会黑');
      // 1.31.0：2027-01-12 又逢天瘟日（剃胎头《剋择讲义》《鳌头》同说不能用），先说天瘟，初五一句改说「已经是凶，不再往下降」
      expect(tierWhy(j)).toMatch(d === '2027-01-12' ? /天瘟日[^]*初五剃胎头孩子会黑[^。]*。$/ : /最多只算「凶」。$/);
      expect(downWhy(j.zonghe!, { ji: j.ji })).toContain('这天是农历初五');
      const t = shareText({ date: d, eventLabel: '剃胎头', judged: j, ev: 'titai', owners: {}, jiaWord: '孩子' });
      expect(t).toContain('初五剃胎头孩子会黑');
    });
  it('有孩子（按孩子的出生年算）也说', () => {
    const j = day('titai', '2027-03-12', undefined, { gz: '丙午' });
    expect(tierWhy(j)).toContain('初五剃胎头孩子会黑');
  });
});

describe('新发现 3：「点开看怎么比出来的」和 1.27.0 一致', () => {
  const t = RANK_RULE.join('');
  it('不限交节当天；俗忌含除夕、丧事辰日；胎神在床', () => {
    expect(t).not.toContain('交节当天没有能用的时辰的，最多算「平」');
    expect(t).toContain('一个能用的时辰都没有的（不限交节当天），最多算「平」');
    expect(t).toContain('除夕');
    expect(t).toContain('辰日');
    expect(t).toContain('胎神在床');
    expect(t).toContain('不列进「可考虑」'); // 走查 2026-12-20：和图例同叫「可考虑」
  });
});

describe('新发现 4：时段里没有能用时辰的不进「可以考虑」（会员列表、免费天数同一口径）', () => {
  // 阿峰家（夫妻＋坐午＋新房坐乾）；换资料：不填我家
  for (const zhu of [{ gz: '甲戌', nv: '丙子', shan: '午' }, undefined] as (Zhu | undefined)[])
    it(`室内装修 2027-01 ${zhu ? '阿峰家' : '不填我家'}`, () => {
      const good = (eventMonth('2027-01', 'zhuangxiu', undefined, zhu).days as AlmanacJudgedData[]).filter((d) => isGood(d) && !noHourDay(d));
      const t = teaserOf('2027-01', 'zhuangxiu', undefined, null, zhu);
      expect(t.top + t.flat).toBe(good.length);
      const y = eventYear('2027-01', 'zhuangxiu', undefined, zhu).days;
      if (t.year) expect(t.year.top + t.year.flat).toBe(y.filter((d) => !noHourDay(d)).length);
    });
});

describe('A-13：纳采（订婚）按新郎看，和新娘六合不升等，不说「按六合算」', () => {
  // 我们俩：阿宏 1993 癸酉、小雯 1995 乙亥（属猪）；2027-01-23 壬寅日，寅亥既六合又相破
  const zhu: Zhu = { gz: '癸酉', nv: '乙亥' };
  it('规则本就不升：纳采 xz 里没有和新娘的六合，安床（以女主人为主）有、升到上吉', () => {
    // 1.34.0（D-0031）：01-23 安床另有朱雀中、周堂值倒等三条说忌的旧书讲究叠到降一等（上吉→次吉），换同是寅日、不叠的 2026-12-18
    const na = day('dinghun', '2026-12-18', undefined, zhu);
    const an = day('anchuang', '2026-12-18', undefined, zhu);
    expect(na.zonghe?.xz?.good.some((g) => g.includes('与本命亥六合'))).toBe(false);
    expect(an.zonghe?.xz?.good.some((g) => g.includes('与本命亥六合'))).toBe(true);
    expect(tierOf(an)).toBe('上吉');
    expect(xingPoHai('寅', [['新娘', '亥']], ['刑'], na.zonghe?.xz?.good ?? [])).toEqual(['和新娘（属猪）既六合又相破（这件事升等只看主事的那一位，这个六合不加分；相破只提醒）']);
    expect(xingPoHai('寅', [['新娘', '亥']], [], an.zonghe?.xz?.good ?? [])).toEqual(['和新娘（属猪）既六合又相破（按六合算，相破只提醒）']);
  });
  it('换资料：夫妻以丈夫为主开业，妻子属猪逢寅日也不说「按六合算」；一个人属蛇逢申日仍按六合算', () => {
    const k = day('kaiye', '2026-12-18', undefined, { gz: '丙寅', nv: '乙亥', shan: '子' });
    expect(xingPoHai('寅', [['小芳', '亥']], [], k.zonghe?.xz?.good ?? [])[0]).toContain('这个六合不加分');
    const s = day('kaiye', '2026-12-24', undefined, { gz: '辛巳' });
    expect(xingPoHai('申', [['小美', '巳']], [], s.zonghe?.xz?.good ?? [])[0]).toContain('按六合算');
  });
});

describe('页面（组件）：同一天各处同一说法', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 9, 10, 0));
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
  const open = async (ev: EventId, d: string, jia: object | null, ls: Record<string, string> = {}, route: Partial<PickRoute> = {}) => {
    if (jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
    for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v);
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={{ event: ev, month: d.slice(0, 7), date: d, bride: '', groom: '', ...route }} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.querySelector('.alm-verdict')).not.toBeNull(), { timeout: 10000 }); // 第三十三批：等级那行已经说了原因的，下面不再出 .alm-verdict-sum 重说一遍
    await waitFor(() => expect(r.container.querySelector('.zl-hours')).not.toBeNull(), { timeout: 10000 });
    r.container.querySelectorAll('details').forEach((x) => ((x as HTMLDetailsElement).open = true));
    return r;
  };
  const X4 = { name: '我', single: true, sex: '男', nanName: '小马', birth: '2001-08-15', noHouse: true, places: [{ name: '小吃门面', shan: '子', shop: true }] };
  const K13 = { name: '张哥家', nanName: '张哥', nvName: '张嫂', birth: '1982-05-10', nvBirth: '1984-08-20', lead: '丈夫', shan: '子' };
  const K14 = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: 'Amy', birth: '1995-03-12', nvBirth: '1997-06-18', lead: '妻子', noHouse: true };
  const K11 = { name: '我们俩', engaged: true, nanName: '阿哲', nvName: '小雨', birth: '1998-05-20', nvBirth: '2000-08-16', lead: '丈夫', noHouse: true };
  it('C-15：x4 开业 12/18 推荐的时辰，逐时说明里不叫人避开', async () => {
    const r = await open('kaiye', '2026-12-18', X4);
    const rec = [...r.container.querySelectorAll('.alm-xz-hours > p > b')].map((b) => (b.textContent ?? '')[0]).filter((z) => '子丑寅卯辰巳午未申酉戌亥'.includes(z));
    expect(rec.length).toBeGreaterThan(0);
    for (const li of r.container.querySelectorAll('.zl-hours > li')) {
      const z = (li.querySelector('.zl-hhead b')?.textContent ?? '')[0];
      if (rec.includes(z)) expect(li.querySelector('.zl-say')?.textContent, z).not.toContain('介意的可避开');
    }
    r.unmount();
  }, 60_000);
  it('F-54：安葬 1/11 只填过世的人，不叫「你家」', async () => {
    const r = await open('anzang', '2027-01-11', null, { 'huangli.wang': '"1956-03-10"' });
    const t = r.container.textContent ?? '';
    expect(t).not.toContain('和你家单独看');
    if (t.includes('单独看不宜')) expect(t).toContain('和过世的人单独看不宜');
    r.unmount();
  }, 60_000);
  it('C 新发现：准备结婚（阿杰／Amy）婚嫁 1/23 看依据，点名了 Amy 的不冠「你家：」；换资料以新郎为主（阿哲／小雨）同', async () => {
    for (const jia of [K14, { ...K14, lead: '丈夫' }, K11]) {
      const r = await open('jiaqu', '2027-01-23', jia);
      const marks = [...r.container.querySelectorAll('.zl-marks li')].map((x) => x.textContent ?? '');
      for (const m of marks) if (/Amy|阿杰|小雨|阿哲|新娘|新郎/.test(m)) expect(m).not.toMatch(/你家：/);
      r.unmount();
      localStorage.clear();
    }
  }, 120_000);
  it('F 新 2：搬家 1/9 结论、为什么、✕、一览同一说法（夫妻＋坐子；不填我家）', async () => {
    for (const jia of [K13, null]) {
      const r = await open('banjia', '2027-01-09', jia);
      const v = r.container.querySelector('.alm-verdict')?.textContent ?? '';
      expect(v).not.toContain('不再往下降');
      expect(v).not.toMatch(/已降一等|△ 降一等/);
      const orig = [...r.container.querySelectorAll('.alm-orig p')].map((x) => x.textContent ?? '');
      for (const o of orig) expect(o).not.toMatch(/，降一等$/);
      r.unmount();
      localStorage.clear();
    }
  }, 120_000);
  it('新发现：洗浴 12/13「每部书怎么说」第一栏不说「月忌…诸事不宜」', async () => {
    const r = await open('muyu', '2026-12-13', null);
    const t = r.container.textContent ?? '';
    expect(t).not.toContain('这天是月忌日（每月初五、十四、廿三），古书说诸事不宜');
    expect(t).toContain('不在《鳌头通书》「洗头沐浴」的名单里');
    r.unmount();
  }, 60_000);
  it('新发现：剃胎头 3/12 结论和「✕ 不利」说出初五', async () => {
    const r = await open('titai', '2027-03-12', null);
    expect(r.container.querySelector('.alm-verdict-sum')?.textContent).toContain('农历初五');
    expect([...r.container.querySelectorAll('.alm-verdict .is-bad')].map((x) => x.textContent).join('')).toContain('初五剃胎头孩子会黑');
    r.unmount();
  }, 60_000);
});
