/** 开庭、仲裁、调解的日子是定好的：搜到、选日子页、首页、日历说同一句，不挑、不评；写诉状、立案这类自己挑的照旧列日子。另查一行末尾的箭头（›）都用 withGo，不掉到下一行。 */
import { readFileSync, readdirSync } from 'node:fs';
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { appPage } from '../server/sharePage';
import { goAnyway } from '../src/domain/calendarShare';
import { nameWith } from '../src/domain/countdown';
import { byCourt } from '../src/domain/errand';
import { searchEvents } from '../src/domain/eventSearch';
import { hourSay } from '../src/services/homePlan';
import { PickView } from '../src/ui/PickView';
import { withGo } from '../src/ui/tidy';

const COURT = [['开庭', '开庭'], ['出庭', '开庭'], ['应诉', '开庭'], ['仲裁', '仲裁'], ['劳动仲裁', '仲裁'], ['调解', '调解']];
const SELF = ['打官司', '起诉', '律师', '立案', '上诉', '写诉状', '起诉状', '申请仲裁', '申请劳动仲裁'];
const plain = (e: Element | null) => (e?.textContent ?? '').replace(/[\u200b\u2060]/g, '');

describe('开庭的日子是定好的', () => {
  it('搜得到，叫法带进去，说照定好的时间去；自己能挑的照旧', () => {
    for (const [q, said] of COURT) { const h = searchEvents(q).hits[0]; expect([h.id, h.said], q).toEqual(['susong', said]); expect(h.note, q).toMatch(/照.*时间去，不用另外挑/); expect(byCourt('susong', h.said)).toBe(true); }
    for (const q of SELF) { const h = searchEvents(q).hits[0]; expect(h.id, q).toBe('susong'); expect(byCourt('susong', h.said ?? q), q).toBe(false); expect(h.note ?? '', q).not.toContain('不用'); }
    expect(byCourt('qiyue', '开庭')).toBe(false);
  });
  it('改了名字（「张三案开庭」）还认得；钟点不挑；链接卡片上写的是哪一种', async () => {
    expect(nameWith('susong', '开庭', '张三案')).toBe('张三案开庭');
    expect(goAnyway('susong', '', '张三案开庭')).toBe('张三案开庭的日子是定的，照定好的时间去');
    expect(goAnyway('susong', '', '打官司')).toBe('');
    expect(await hourSay({ event: 'susong', name: '开庭', date: '2027-01-12' })).toBe('');
    for (const [k, w] of [['t', '开庭'], ['z', '仲裁'], ['j', '调解']]) { const h = appPage(new URL(`https://x.y/s/susong/2027-01-12?go=${k}`))!.html; expect(h).toContain(w); expect(h).toContain('照定好的时间去'); }
  });
});

describe('选日子页', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-25T02:00:00Z')); });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); history.replaceState(null, '', '#/'); });
  const open = (said: string, member = true) => {
    vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => { const url = new URL(u, 'http://test');
      const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
      return new Response(JSON.stringify(res.body), { status: res.status }); });
    if (said) localStorage.setItem('huangli.said', JSON.stringify({ e: 'susong', w: said }));
    history.replaceState(null, '', '#/pick?e=susong&m=2026-12');
    return render(<PickView initial={{ event: 'susong', month: '2026-12', date: null, bride: '', groom: '' }} entitlement={member ? 'member' : 'free'} onRetryEntitlement={() => {}} onRoute={() => {}} />).container;
  };
  it('开庭、仲裁：会员、免费都先问哪天，不列好日子、不盖吉凶', async () => {
    for (const [w, member] of [['开庭', true], ['开庭', false], ['仲裁', true]] as const) {
      const c = open(w, member); await waitFor(() => expect(c.querySelector('.pick-exam')).not.toBeNull(), { timeout: 8000 });
      await new Promise((r) => setTimeout(r, 300));
      expect(plain(c.querySelector('.pick-exam')), w).toContain(`${w}的日子是定的，照定好的时间去`);
      expect(plain(c), w).toContain(`哪天${w}？`); expect(plain(c), w).not.toMatch(/好日子|最好的一天|考试还是面试/);
      expect(c.querySelector('.alm-grid')).not.toBeNull(); expect(plain(c.querySelector('.alm-grid')), w).not.toMatch(/吉|凶/);
      document.body.innerHTML = ''; localStorage.clear();
    }
  }, 30_000);
  it('打官司、立案：照旧列好日子', async () => {
    for (const w of ['', '立案']) { const c = open(w); await waitFor(() => expect(plain(c)).toContain('最好的一天'), { timeout: 8000 }); expect(c.querySelector('.pick-exam')).toBeNull(); document.body.innerHTML = ''; localStorage.clear(); }
  }, 30_000);
});

it('句子自己带了箭头的，withGo 不再印第二个', () => {
  const { container: c } = render(<p>{withGo('觉得不对，告诉我们 ›')}</p>);
  expect(c.textContent!.match(/›/g)).toHaveLength(1);
});
it('一行末尾的箭头都用 withGo：分开写「{tidy(…)}<span className="go"」会让箭头单独掉到下一行', () => {
  // 这几行的箭头钉在行的最右边（.go-rows、.fm-daily、首页财神那行），不跟着字走，不会掉行
  const OWN = ['这天另外拜神、祈福的，看这天的宜忌', '填上生日，冲你的那天替你去掉', '年后哪天开工，也先看好', '新店头一次开张，另外挑'].map((t) => `OwnDays.tsx：tidy('${t}')`).concat('common.tsx：tidy(l.label)', "common.tsx：tidy(EVENT_PLAIN[id].replace(/（[^）]*）/g, '').split(/[。；]/)[0])", "common.tsx：tidy('去民政局登记，只列工作日')" /* 目录里的行，同 .go-rows */, "TodayExtras.tsx：tidy('每天早上或晚上，提醒我看一句')", 'TodayView.tsx：tidy(cai)');
  const src = `${process.cwd()}/src/`, bad: string[] = [];
  for (const f of readdirSync(src, { recursive: true }) as string[]) if (f.endsWith('.tsx') && f !== 'ui/tidy.tsx' && f !== 'ui\\tidy.tsx' /* withGo 自己 */) for (const m of readFileSync(src + f, 'utf8').matchAll(/\{(tidy\((?:(?!\)\}).)*\))\}<span className="go"/g)) {
    const at = `${f.replace(/^.*[\\/]/, '')}：${m[1]}`; if (!OWN.includes(at)) bad.push(at);
  }
  expect(bad).toEqual([]);
});
