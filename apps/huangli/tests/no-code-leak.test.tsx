/**
 * 页面不露代码残留（第六轮回归后 BRIEF2 第 2 条，各组共用）：分享文字（今日、选日子）、今日页、选日子页、日课单页的文字里
 * 不得出现 `$`、`undefined`、`NaN`、`[object`、`{`、`}`。页面再走一遍用 e2e/no-code-leak.cjs（真浏览器，含推算、典籍、复制文字）。
 * 别组改了说法，把要看的页面、事项加进下面的清单即可。
 */
// 长循环分批把控制权交回 Vitest，避免阻塞测试进度回传（onTaskUpdate）。
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { render, waitFor } from '@testing-library/react';
import { basisOf, eventMonth, handleAlmanacRequest, leafOf } from '../server/almanac';
import type { AlmanacJudgedData, Couple, EventId, Zhu } from '../src/domain/almanacShared';
import { shareText, todayShareText } from '../src/domain/share';
import { todayZiliao } from '../server/today-extra';
import { TodayView } from '../src/ui/TodayView';
import { PickView, type PickRoute } from '../src/ui/PickView';

export const LEAK = /\$|undefined|NaN|\[object|[{}]/;
const bad = (t: string) => t.split('\n').filter((l) => LEAK.test(l.replace(/https?:\/\/\S+/g, '')));

const DAYS = ['2026-12', '2027-01'].flatMap((m) => Array.from({ length: 31 }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`));
const EVENTS: EventId[] = ['titou', 'chuxing', 'banjia', 'kaiye', 'qiyue', 'kaoshi', 'qiuyi', 'dongtu', 'anmen', 'zhuangxiu', 'anchuang', 'manyue', 'titai', 'anzang', 'saomu', 'qifu'];
const ZHU: Zhu = { gz: '甲戌', nv: '壬申', shan: '乾', who: ['乙女士', '甲先生'] };
const COUPLE: Couple = { bride: '亥', groom: '酉', brideGz: '乙亥', groomGz: '癸酉' };

describe('分享文字不露代码残留', () => {
  it('今日分享（两个月逐日）', () => {
    const off: string[] = [];
    for (const d of DAYS) {
      const z = todayZiliao(d);
      const t = todayShareText(leafOf(d), z.hours, z.sections.find((s) => s.id === 'taishen')?.now, false, z.sections.find((s) => s.id === 'fangwei')?.now, { jiesu: z.sections.find((s) => s.id === 'jiesu')?.now, url: 'https://example.com/#/today' });
      off.push(...bad(t).map((l) => `${d} ${l}`));
    }
    expect(off).toEqual([]);
  });
  it('选日子分享（各事、填不填我家、婚嫁）', async () => {
    const off: string[] = [];
    for (const m of ['2026-12', '2027-01']) {
      await yieldToRunner();
      for (const ev of EVENTS) for (const zhu of [undefined, ZHU]) for (const j of eventMonth(m, ev, undefined, zhu).days as AlmanacJudgedData[]) {
        const t = shareText({ date: j.date, eventLabel: ev, judged: j, hours: basisOf(j.date, ev, undefined, zhu).hours, ev, shan: zhu?.shan, owners: zhu ? { 甲: '乙女士', 戌: '乙女士', 壬: '甲先生', 申: '甲先生' } : {}, jiaWord: zhu ? '我家' : '我', grave: ev === 'anzang' });
        off.push(...bad(t).map((l) => `${ev} ${j.date} ${l}`));
      }
      for (const j of eventMonth(m, 'jiaqu', COUPLE).days as AlmanacJudgedData[]) {
        const t = shareText({ date: j.date, eventLabel: '婚嫁', judged: j, hours: basisOf(j.date, 'jiaqu', COUPLE).hours, ev: 'jiaqu', couple: COUPLE, owners: {}, jiaWord: '新人' });
        off.push(...bad(t).map((l) => `jiaqu ${j.date} ${l}`));
      }
    }
    expect(off).toEqual([]);
  }, 240_000); // 单跑约 76 秒；整套 4 并行时机器忙会过 120 秒
});

describe('页面不露代码残留（组件）', () => {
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
  const JIA = { name: '我们家', nanName: '甲先生', nvName: '乙女士', birth: '1992-09-10', nvBirth: '1994-05-06', lead: '妻子', shan: '子', pregnant: true, kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }] };
  for (const jia of [null, JIA]) {
    it(`今日页 ${jia ? '填了我家' : '没填我家'}`, async () => {
      if (jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
      for (const d of ['2026-12-10', '2026-12-12', '2026-12-19', '2026-12-22', '2027-01-05', '2027-02-06']) {
        const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member />);
        await waitFor(() => expect(r.container.querySelector('.today-hero button.is-often b')).not.toBeNull(), { timeout: 5000 });
        r.container.querySelectorAll('details').forEach((x) => ((x as HTMLDetailsElement).open = true));
        expect(bad(r.container.textContent ?? '')).toEqual([]);
        r.unmount();
      }
    }, 120_000);
    it(`选日子页 ${jia ? '填了我家' : '没填我家'}`, async () => {
      if (jia) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
      for (const [ev, d] of [['banjia', '2027-01-23'], ['dongtu', '2026-12-18'], ['anmen', '2026-12-18'], ['titai', '2026-12-27'], ['anzang', '2026-12-12'], ['qiuyi', '2026-12-29'], ['saomu', '2027-04-05']] as [EventId, string][]) {
        const route: PickRoute = { event: ev, month: d.slice(0, 7), date: d, bride: '', groom: '' };
        const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={route} onRoute={() => {}} />);
        await waitFor(() => expect(r.container.querySelector('.alm-cal')).not.toBeNull(), { timeout: 8000 });
        await new Promise((res) => setTimeout(res, 300));
        expect(bad(r.container.textContent ?? '')).toEqual([]);
        r.unmount();
      }
    }, 120_000);
  }
});
