/**
 * 第六轮 D-0023 第 1 点今日侧（A-02、A-03、A-04）的一致性测试：今日「常看的几件」每件的标记 = 选日子该事该日的结论。
 * 2026-12、2027-01 两个月逐日；会员、免费、填了我家三种。走服务器真实的处理函数（answerOften 与会员接口 answerMember），
 * 按谁判由今日页与选日子页共用的 pickDefaults／pickArgs 给——不另写一份规则；规则组改了等级，这套照样要过。
 * 另有组件测试：真的渲染今日页（fetch 接到同一个服务器处理函数），读首行按钮上的字，和选日子的等级逐件比。
 */
import { render, screen, waitFor } from '@testing-library/react';
import { answerFree, answerMember, answerOften, answerTeaser, handleAlmanacRequest } from '../server/almanac';
import { EVENT_LIST, showLabel, tierOf, tierWord, type AlmanacEventAnswer, type EventId } from '../src/domain/almanacShared';
import { zhuWire } from '../src/services/api';
import { pickArgs, pickDefaults } from '../src/services/pickArgs';
import type { Jia } from '../src/services/jia';
import { TodayView } from '../src/ui/TodayView';

const DAYS = ['2026-12', '2027-01'].flatMap((m) => Array.from({ length: 31 }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`));
const EVENTS: EventId[] = ['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi', 'qiuyi'];
// 虚构「我家」：以妻子为主的一对（妻子属鸡，冲鸡的日子主事人被冲），带一个孩子、一位长辈
const JIA: Jia = { name: '甲家（虚构）', birth: '1990-03-02', nvBirth: '1993-08-09', lead: '妻子', shan: '子', kids: [{ name: '小甲', birth: '2019-06-01' }], elders: [{ name: '奶奶', year: 1950 }] };
const TODAY = '2026-12-09';

const month = new Map<string, AlmanacEventAnswer>();
const pickTier = (e: EventId, d: string, jia: Jia | null) => {
  // 选日子页不带网址参数时按谁判（与 PickView 同一个 pickArgs）
  const a = pickArgs({ event: e, jia: jia ?? {}, today: TODAY, bride: '', groom: '', whoSel: null });
  const k = `${d.slice(0, 7)}:${e}:${JSON.stringify(a.zhu ?? null)}`;
  if (!month.has(k)) {
    const r = answerMember({ kind: 'event', month: d.slice(0, 7), event: e, ...(a.zhu ? { zhu: zhuWire(a.zhu) } : {}) });
    expect(r.status).toBe(200);
    month.set(k, r.body as AlmanacEventAnswer);
  }
  return tierOf(month.get(k)!.days.find((x) => x.date === d)!);
};
const chipTiers = (d: string, jia: Jia | null) => {
  const items = EVENTS.map((e) => { const a = pickDefaults(e, jia ?? {}, TODAY); return { e, ...(a.couple ? { couple: a.couple } : {}), ...(zhuWire(a.zhu) ? { zhu: zhuWire(a.zhu) } : {}) }; });
  // 和浏览器一样把请求体过一遍 JSON
  const r = answerOften(JSON.parse(JSON.stringify({ d, n: 1, items })));
  expect(r.status).toBe(200);
  return (r.body as { days: { tiers: { tier: string }[] }[] }).days[0].tiers.map((t) => t.tier);
};

describe('今日常看的几件 = 选日子的结论（2026-12、2027-01 逐日）', () => {
  beforeEach(() => localStorage.clear());
  for (const [mode, jia] of [['会员（没填我家）', null], ['免费（没填我家）', null], ['填了我家', JIA]] as const) {
    it(mode, () => {
      const off: string[] = [];
      for (const d of DAYS) {
        const chips = chipTiers(d, jia);
        EVENTS.forEach((e, i) => {
          const t = pickTier(e, d, jia);
          if (chips[i] !== t) off.push(`${d} ${e} 今日${chips[i]} 选日子${t}`);
        });
      }
      expect(off).toEqual([]);
    });
  }
  it('规则组的撕页 leaf.tiers（通用、不按我家）与选日子、今日首行三处同一等级', () => {
    const off: string[] = [];
    for (const d of DAYS) {
      const leaf = answerFree('/api/almanac/day', new URLSearchParams({ d })).body as { tiers?: Record<string, string> };
      const chips = chipTiers(d, null);
      EVENTS.forEach((e, i) => {
        const t = pickTier(e, d, null);
        if (leaf.tiers?.[e] !== t || chips[i] !== t) off.push(`${d} ${e} 撕页${leaf.tiers?.[e]} 今日${chips[i]} 选日子${t}`);
      });
    }
    expect(off).toEqual([]);
  });
  it('免费：选日子的免费预告「本月最好的一天」与今日那天的标记同一等级', () => {
    for (const e of ['titou', 'chuxing'] as EventId[]) {
      const t = answerTeaser((k) => ({ m: '2026-12', e, from: TODAY } as Record<string, string>)[k] ?? null, new Date(`${TODAY}T10:00:00+08:00`));
      const best = (t.body as { best?: { date: string; tier: string } }).best;
      if (best) expect(chipTiers(best.date, null)[EVENTS.indexOf(e)]).toBe(best.tier);
    }
  });
  it('填了我家：冲主事人的日子，今日不再标「宜」（A-02：12/12 冲虎、2027-02-05 冲鸡）', () => {
    const tiger: Jia = { name: '我', single: true, sex: '男', birth: '1998-05-16' };
    const t = chipTiers('2026-12-12', tiger);
    EVENTS.forEach((e, i) => expect(t[i]).toBe(pickTier(e, '2026-12-12', tiger)));
    expect(t[EVENTS.indexOf('titou')]).not.toMatch(/吉/);
  });
  // 第二次回归（jt3）：撕页宜栏前 12 件＋理发、洗澡、看病、考试 4 件一次取，上限由 12 改 16
  it('参数校验：多于 16 件、超过 8 天、婚嫁没有新人、坏的干支都 400', () => {
    // 第七轮 J9：只取一天（今日、选日子撕页宜栏每一项）时件数上限是全部事项；取多天时仍最多 16 件
    expect(answerOften({ d: '2026-12-01', n: 8, items: Array.from({ length: 17 }, () => ({ e: 'titou' })) }).status).toBe(400);
    expect(answerOften({ d: '2026-12-01', n: 8, items: Array.from({ length: 16 }, () => ({ e: 'titou' })) }).status).toBe(200);
    expect(answerOften({ d: '2026-12-01', items: Array.from({ length: 40 }, () => ({ e: 'titou' })) }).status).toBe(200);
    expect(answerOften({ d: '2026-12-01', items: Array.from({ length: 200 }, () => ({ e: 'titou' })) }).status).toBe(400);
    expect(answerOften({ d: '2026-12-01', n: 9, items: [{ e: 'titou' }] }).status).toBe(400);
    expect(answerOften({ d: '2026-12-01', items: [{ e: 'jiaqu' }] }).status).toBe(400);
    expect(answerOften({ d: '2026-12-01', items: [{ e: 'titou', zhu: { gz: '甲甲' } }] }).status).toBe(400);
    expect(answerOften({ d: '2026-12-32', items: [{ e: 'titou' }] }).status).toBe(400);
  });
});

/** 组件：真的渲染今日页，按钮上的等级和选日子逐件比。 */
describe('今日页首行按钮上的字 = 选日子的等级（组件）', () => {
  const SAMPLE = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-22', '2026-12-31', '2027-01-05', '2027-01-16'];
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${TODAY}T10:00:00+08:00`));
    // 按北京时间比：本机在海外时今日页会带时区按当地钟点判（O-06），上面 pickTier 不带，测的就不是同一件事了
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-480);
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest(
        { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
        { supabaseUrl: '', supabaseAnonKey: '', member: async () => true },
      );
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
    void answerFree;
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers(), vi.restoreAllMocks()));
  for (const jia of [null, JIA]) {
    it(jia ? '填了我家' : '没填我家', async () => {
      localStorage.setItem('huangli.often', JSON.stringify(EVENTS.slice(0, 5)));
      if (jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
      for (const d of SAMPLE) {
        const { unmount } = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member />);
        const row = await screen.findByRole('region', { name: /常看的几件/ });
        for (const e of EVENTS.slice(0, 5)) {
          const want = tierWord(pickTier(e, d, jia), e); // 第十一轮 r02-5：理发这类小事凶日写「不宜」
          const label = showLabel(EVENT_LIST.find((x) => x.id === e)!.label); // 第十轮复测 p10-N3：显示名
          await waitFor(() => expect(row.querySelector(`button[aria-description^="${label}："]`)?.getAttribute('aria-description') ?? '').toMatch(new RegExp(`(?:按这件事合看是|办这件事算)${want}(，|$)`)), { timeout: 4000 });
        }
        unmount();
      }
    }, 120_000);
  }
});
