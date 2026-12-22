/**
 * 第六轮回归后（BRIEF2）jt 组：regress6 FAILS 里 A、O、H 区「不过」与 rA、rH「新发现」，每条一个测试。
 * 同一结论只说一次：点名「说两遍」的配次数断言；两个互斥说法不同时出现。
 */
import { render, waitFor } from '@testing-library/react';
import { eventMonth, handleAlmanacRequest, leafOf } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { bjLocal, type AlmanacJudgedData, type AlmanacZonghe } from '../src/domain/almanacShared';
import { BLACK_OK, dayScope, downWhy, leafSummary, leafTags, plainXz, plainZonghe, smallBad, smallSay, xzOwners } from '../src/domain/plain';
import { bestCaution, leadWhy, rankMonth } from '../src/domain/rank';
import { setWhereCn, tzOf, whereCn } from '../src/services/api';
import { zhuFor, type Jia } from '../src/services/jia';
import { pickArgs } from '../src/services/pickArgs';
import { verdictOf } from '../src/ui/common';
import { fullSum } from './leafSum';
import { TodayView } from '../src/ui/TodayView';

let member = true;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
async function page(d: string, o: { jia?: Jia; free?: boolean } = {}) {
  member = !o.free;
  if (o.jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [o.jia] }));
  const [y, m, dd] = d.split('-').map(Number);
  vi.setSystemTime(new Date(y, m - 1, dd, 10, 0));
  const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member={!o.free} free={!!o.free} />);
  await waitFor(() => expect(r.container.querySelector('.today-hero button.is-often b')).not.toBeNull(), { timeout: 5000 });
  await waitFor(() => expect(r.container.querySelector('.leaf-sum')).not.toBeNull(), { timeout: 5000 });
  return r;
}
const T = (r: { container: HTMLElement }, sel = 'body') => (sel === 'body' ? r.container.textContent ?? '' : [...r.container.querySelectorAll(sel)].map((e) => e.textContent ?? '').join(' | '));
const count = (s: string, w: string) => s.split(w).length - 1;

describe('A-03、A-06、H-03（今日侧）：理发、看病这天不宜的，不说「日常小事照常」', () => {
  it('12/10、12/22、12/28、12/31：小事按选日子合看不宜，总评、宜栏、忌栏都不写「日常小事照常」', async () => {
    for (const d of ['2026-12-10', '2026-12-22', '2026-12-28', '2026-12-31']) {
      const f = leafOf(d);
      const s = leafSummary(f.huangHei, f.yi, f.ji, '这天', f.tiers).text;
      if (smallBad(f.tiers).length) expect(s).not.toMatch(/小事、日常出门照常/);
      else expect(s).toMatch(/小事、日常出门照常/);
      const r = await page(d);
      if (smallBad(f.tiers).length) expect(T(r)).not.toMatch(/日常小事照常|小事、日常出门照常/);
      r.unmount();
    }
  });
  it('按逐事等级说哪件照常、哪件不宜（规则组 gz2 表：12/13 理发平，洗浴、求医、考试凶；1/30 只有考试凶）', async () => {
    expect(smallSay(leafOf('2026-12-13').tiers)).toBe('理发照常；洗澡这天不宜，不急的改天；看病、考试照常去'); // 第十一轮 D-0039：看病、考试日子改不了，不说「不宜」，写照常去
    // 1.31.0（D-0027 第 1 条）：1/30 是受死日，理发按《剋择讲义》整容剃头表（《鳌头》同说）不能用
    expect(smallSay(leafOf('2027-01-30').tiers)).toBe('洗澡、看病照常；理发这天不宜，不急的改天；考试照常去');
    expect(smallSay(leafOf('2026-12-22').tiers)).toBe('理发、洗澡这类小事也都不宜；真有病照常看医生');
    const r = await page('2026-12-13');
    expect(T(r, '.leaf-yiji .is-ji')).not.toContain('理发照常');
    const sum = fullSum(r); // 第十一轮 r01-9：整句点「为什么」看
    expect(sum).toContain('理发照常'); // 2026-12-17：宜忌说明不再把总评说一遍
    expect(sum).toContain('看病、考试照常去');
    // 第七轮 J1：月忌不管理发、洗澡、看病，这几件不宜另有原因，分开说
    expect(sum).toMatch(/理发照常；洗澡逢「河魁」凶日，老书说不宜（不是月忌），不急的改天；看病、考试照常去/ /* 回归 rg3 z8-B2：分开说 */ /* 第八轮 D7；第八轮三 today#6：说出逢哪个凶日 */); // 2026-12-17：宜忌说明不再把总评说一遍
    expect(T(r, '.leaf-ji-note')).not.toMatch(/书上这天另把洗头沐浴/);
    r.unmount();
  });
});

describe('A-07、新发现 6（rA）、新发现 2（rH）：总评说「宜某事」，同屏这件事合看不吉', () => {
  it('2027-01-05、12-19、2027-02-04：总评不再「宜祈福还愿」，标签不挂「吉利」', async () => {
    for (const d of ['2027-01-05', '2026-12-19', '2027-02-04']) {
      const f = leafOf(d);
      const s = leafSummary(f.huangHei, f.yi, f.ji, '这天', f.tiers).text;
      if (f.tiers?.qifu && !/吉/.test(f.tiers.qifu)) expect(s).not.toMatch(/宜祈福还愿/);
      expect(leafTags(f)[0].text === '黄道日：吉利' && f.yi.every((l) => l === '祈福还愿') && !/吉/.test(f.tiers?.qifu ?? '吉')).toBe(false);
    }
    const r = await page('2027-01-05');
    expect(T(r, '.leaf-sum')).not.toMatch(/吉利的一天，宜祈福还愿/);
  });
});

describe('新发现 1（rH）、H-32、H-34、新发现 4（rH）：按你家另算', () => {
  const N1: Jia = { name: '我自己', single: true, sex: '男', nanName: '小周', birth: '2006-08-15' };
  it('新发现 1：宜栏标了「按这件事合看：凶」的，下面不再说它「也合适」', async () => {
    const r = await page('2026-12-12', { jia: { name: '我', single: true, sex: '男', nanName: '阿凯', birth: '1998-03-15' } });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 5000 });
    // 宜栏里旁标「按这件事合看」不吉的那几项（逐项标或合成一句）
    const tagged = [...r.container.querySelectorAll('.leaf-yiji .is-yi li')].filter((li) => li.querySelector('.leaf-yi-tier')).map((li) => (li.firstChild?.textContent ?? '').trim());
    const combo = [...r.container.querySelectorAll('.leaf-yiji .is-yi .leaf-yi-tier')].map((b) => (b.textContent ?? '').replace(/（.*$/, ''));
    const mineTxt = T(r, '.leaf-mine');
    for (const x of [...tagged, ...combo].filter((x) => x && !x.startsWith('按这件事'))) expect(mineTxt).not.toMatch(new RegExp(`${x}[^。；]*也合适|另外适合[^。；]*${x}`));
  });
  it('H-32：「古书说最要避开」一页只说一次；「按 X 另算」只一处开头', async () => {
    const r = await page('2027-01-01', { jia: N1 });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 5000 });
    const t = T(r);
    expect(count(t, '最要避开')).toBeLessThanOrEqual(1);
    expect((t.match(/按[^，；。（）]{1,10}另算：/g) ?? []).length).toBeLessThanOrEqual(1);
  });
  it('新发现 4：一个人时同一句里不出两种叫法（「对小周（属狗）」与「对你」）', async () => {
    const r = await page('2027-01-01', { jia: N1 });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 5000 });
    expect(/对小周（属狗）不太合适/.test(T(r)) && /对你不太合适/.test(T(r))).toBe(false);
  });
  it('H-34：宜栏下一句举例先挑常见的事', async () => {
    const r = await page('2026-12-12', { jia: { name: '爸妈家', birth: '1974-05-02', nvBirth: '1976-08-09', lead: '丈夫', shan: '子' } });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull(), { timeout: 5000 });
    expect(T(r)).not.toMatch(/上面宜栏里，定磉立柱础/);
  });
});

describe('A-04、新发现 3（rH）：出远门一行', () => {
  it('12/26 往亡：说不宜出远门并点出往亡；12/18 归忌：说回家、回程另挑；「只管出远门」只一次', async () => {
    let r = await page('2026-12-26');
    await waitFor(() => expect(T(r, '.today-hours')).toMatch(/不宜出远门（[^）]*往亡/), { timeout: 5000 });
    expect(count(T(r, '.today-hours'), '只管出远门')).toBeLessThanOrEqual(1);
    r.unmount();
    r = await page('2026-12-18');
    await waitFor(() => expect(T(r, '.today-hours')).toMatch(/归忌，回家、回程的另挑/), { timeout: 5000 });
    r.unmount();
    r = await page('2026-12-09');
    await waitFor(() => expect(T(r, '.today-hours')).toMatch(/出远门/), { timeout: 5000 });
    expect(count(T(r, '.today-hours'), '只管出远门')).toBeLessThanOrEqual(1);
  });
});

describe('H-01、H-26', () => {
  it('H-01：免费版冲不冲一行直接写为什么冲，不挂会员提示（第十一轮 r09-4、r39-3，D-0039：坏消息的原因免费给）', async () => {
    const r = await page('2026-12-22', { free: true, jia: { name: '我们家', birth: '1987-06-12', nvBirth: '1996-08-09', pregnant: true, shan: '子', kids: [{ name: '小宝', birth: '2014-07-01' }] } });
    expect(T(r, '.leaf-chong-top')).toMatch(/正冲妻子（属鼠，丙子年碰上庚午日，干支都相冲）/);
    expect(T(r, '.leaf-chong-top')).not.toMatch(/会员/);
    expect(T(r, '.leaf-chong-top')).not.toMatch(/另算的宜忌和时辰，会员可看/);
  });
  it('H-26：有满月前后的宝宝，「宝宝满月」是这一排第一个', async () => {
    const r = await page('2026-12-09', { jia: { name: '我们家', birth: '1990-05-02', nvBirth: '1992-08-09', lead: '丈夫', kids: [{ name: '宝宝', birth: '2026-11-29' }] } });
    // 第七轮 J7：宝宝满月也带等级
    // fix16 A02：12/09 宝宝还没满月（满月 12/27），标「未满月」不标等级（选日子写「还没满月…这天不办」）；首颗写「满月」
    expect(r.container.querySelector('.today-hero .today-quick > div > button')?.textContent).toBe('满月28日'); // 第十轮复测 p15-N1：写哪天满月
  });
});

describe('O-02、新发现 7（rA）：海外', () => {
  it('选了「在国内办事」：时辰按北京时间排，交节时刻不再注当地时间', () => {
    setWhereCn(true);
    expect(whereCn()).toBe(true);
    expect(tzOf('2027-01-05')).toBeNull();
    expect(bjLocal('北京时间 22:10 交小寒', '2027-01-05')).toBe('北京时间 22:10 交小寒');
    setWhereCn(false);
    expect(whereCn()).toBe(false);
  });
  it('看的不是今天：时辰注「当地这天」「北京时间次日」', () => {
    const z = shichenOf('2026-12-06', undefined, undefined, undefined, -960);
    expect(z.hours.find((h) => h.zhi === '戌')!.notes.join('')).toMatch(/当地这天 18:53（北京时间次日）/);
  });
});

describe('A 区选日子、日课单', () => {
  it('A-05、新发现 1（rA）：以妻子为主，冲到的是阿杰（属猴），不写成 Jessica', () => {
    const jia: Jia = { name: '我们家', nanName: '阿杰', nvName: 'Jessica', birth: '1992-09-10', nvBirth: '1994-05-06', lead: '妻子', shan: '乾' };
    const z = zhuFor(jia, 'banjia')!;
    expect(plainXz('只提醒：日支寅冲女主人本命申', false, false, xzOwners(z))).toMatch(/^这天冲阿杰（属猴），当天留意即可/); // 第八轮 R5（组 D 转）：不说「X不主事」（原断言「：阿杰不主事」）；点名阿杰不点 Jessica 照旧
    const z2 = zhuFor({ name: '我们家', birth: '1990-03-02', nvBirth: '1993-08-09', lead: '妻子' })!;
    expect(plainXz('日支卯冲事主本命酉', false, false, xzOwners(z2))).toMatch(/和妻子的生肖（属鸡）相冲/);
  });
  it('新发现 2（rA）：看病逢杨公忌不降等，日卡不说「已按老规矩降一等」', () => {
    expect(dayScope('黄道', '除', ['杨公忌日'], '', false)).toMatch(/这件事是小事，不降等/); // 规则组第二轮的说法
    expect(dayScope('黄道', '除', ['杨公忌日'], '', false)).not.toMatch(/已按老规矩降一等/);
  });
  it('A-08（k4）：同一天往亡、气往亡只说一次降一等', () => {
    const z = zhuFor({ name: '爸妈家', birth: '1962-03-15', nvBirth: '1964-08-20', lead: '丈夫', shan: '酉' }, 'banjia')!;
    const d = eventMonth('2026-12', 'banjia', undefined, z).days.find((x) => x.date === '2026-12-26')!;
    const c = bestCaution(d as AlmanacJudgedData);
    expect(count(c, '已降一等')).toBeLessThanOrEqual(1);
  });
  it('A-09：「排序参考」不再说「排后一点」', () => {
    const z = { tier: '上吉', key: [], yes: ['玉匣记'], no: [], why: ['综合', '协纪宜忌等第：上次（劫煞）'] } as unknown as AlmanacZonghe;
    expect(plainZonghe(z).bad.join('')).not.toMatch(/排后一点/);
  });
  it('A-13（k1）：订婚定亲按新人生年、新郎为主，和婚嫁日课的纳采同一等级', () => {
    const jia: Jia = { name: '我们俩', engaged: true, nanName: '阿宏', nvName: '小雯', birth: '1993-03-02', nvBirth: '1995-06-18', lead: '妻子', shan: '卯' };
    const a = pickArgs({ event: 'dinghun', jia, today: '2026-12-09', bride: '亥', groom: '酉', whoSel: null });
    expect(a.zhu).toMatchObject({ gz: '癸酉', nv: '乙亥' });
    const pick = eventMonth('2027-01', 'dinghun', a.couple, a.zhu).days.find((x) => x.date === '2027-01-23')!;
    const pro = eventMonth('2027-01', 'dinghun', { bride: '亥', groom: '酉', brideGz: '乙亥', groomGz: '癸酉' }, { gz: '癸酉', nv: '乙亥', shan: '卯' }).days.find((x) => x.date === '2027-01-23')!;
    expect(pick.zonghe!.tier).toBe(pro.zonghe!.tier);
  });
  it('A-29：「凶」配降等原因时写明降了一等', () => {
    const z = { tier: '凶', base: '平', key: [], yes: ['a', 'b'], no: ['c'], why: ['综合'], xz: { cls: '命重', veto: [], minor: ['本命羊刃日（丙命刃在午）'], good: [], notes: [] } } as unknown as AlmanacZonghe;
    expect(downWhy(z)).toMatch(/降了一等/);
  });
  it('A-33：交节当天没有能用时辰的「平」不叫「可考虑」', () => {
    expect(verdictOf({ level: '吉', zonghe: { tier: '平', no: [], yes: ['a'], why: [], key: [] } as unknown as AlmanacZonghe, cautions: ['这天没有能用的时辰：北京时间 22:10 才交小寒'] })).not.toMatch(/可考虑/);
  });
  it('A-45：交节说明说「会落到」，不说「只到」', () => {
    const d = eventMonth('2027-01', 'zhuangxiu').days.find((x) => x.date === '2027-01-05')!;
    expect(d.cautions.join('')).not.toMatch(/只到「/);
  });
  it('A-02（第五轮）：合看不凶的黑道日不算「不利」，说对这件事不碍事', () => {
    const z = { tier: '上吉', key: [], yes: ['a', 'b', 'c'], no: [], why: ['综合', '黑道'] } as unknown as AlmanacZonghe;
    expect(plainZonghe(z).bad).not.toContain('这天是黑道日（不太吉利）');
    expect(plainZonghe(z).lines).toContain(BLACK_OK);
  });
  it('A-03（第五轮）：室内装修排前的理由不说「门的朝向」', () => {
    const z = (k: number[]) => ({ tier: '上吉', key: k, yes: ['a'], no: [], why: ['综合'], xz: { cls: '命重', veto: [], minor: [], good: ['日支子与本命申三合'], notes: [] } }) as unknown as AlmanacZonghe;
    const a = { date: '2026-12-18', level: '吉', zonghe: z([0, 0, 2]) } as unknown as AlmanacJudgedData;
    const b = { date: '2026-12-19', level: '吉', zonghe: z([0, 0, 1]) } as unknown as AlmanacJudgedData;
    expect(leadWhy(a, [a, b])).toMatch(/和出生年配合更好/);
  });
  it('新发现 4（rA）：剃胎头「最近能用」卡不写「丧事不能等」（只有丧葬类才写）', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../src/ui/common.tsx'), 'utf8') as string;
    expect(src).toMatch(/离今天最近、能用的一天（\$\{gentle \? '丧事不能等，' : ''\}按日子先后排/);
    const r = rankMonth(eventMonth('2026-12', 'titai', undefined, { gz: '丙午' }).days as AlmanacJudgedData[], false, undefined, { byDate: true });
    expect(r.byDate).toBe(true);
  });
});
