// @vitest-environment jsdom
/** 盲审第三轮「婚嫁、领证、合婚」改过的几处（t03m、t04f、t16m）。资料虚构；只改说法，等级、排序不动。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { basisOf, handleAlmanacRequest, judgeAs, teaserOf } from '../server/almanac';
import type { AlmanacJudgedData, Couple } from '../src/domain/almanacShared';
import { bookNos, bookRows, bookTally, kzRow, type BookJudged } from '../src/domain/booksSay';
import { slowSay } from '../src/domain/calendarShare';
import { searchEvents } from '../src/domain/eventSearch';
import { lightest } from '../src/domain/fewDays';
import { ownDaySay } from '../src/domain/hunSay';
import { nhSay, rowSay, type CardOpts } from '../src/domain/pickCard';
import { aheadDay } from '../src/services/ahead';
import { rankRuleFor } from '../src/ui/common';
import { plainLead } from '../src/domain/plain';
import { PrepList } from '../src/ui/NextThing';
import { PickView } from '../src/ui/PickView';

const flat = (t?: string | null) => (t ?? '').replace(/[\u200b\u2060\ufeff\u00a0 ]/g, '');
const TIGER: Couple = { groom: '寅', bride: '卯' };
const row = (d: string) => kzRow(judgeAs('jiaqu', d, TIGER) as unknown as BookJudged, '婚嫁');

describe('话说对', () => {
  it('新娘本命日挑的时候就说，只选了生肖的认不出不说（t03m-1）', () => {
    expect(ownDaySay('丙子', { brideGz: '丙子', groomGz: '乙亥' }, {})).toContain('是新娘的本命日');
    expect(ownDaySay('丙子', { brideGz: '丁丑', groomGz: '丙子' }, {})).toContain('是新郎的本命日');
    expect(ownDaySay('丙子', {}, {})).toBe('');
  });
  it('立春前的日子写「新人宜缓」，说明还算哪一年（t03m-8）', () => {
    const c = { groom: '寅', bride: '子', groomGz: '丙寅', brideGz: '丙子' } as Couple;
    expect(slowSay('2027-01-14', c)).toMatch(/2026年/);
    expect(slowSay('2027-01-14', c)).toContain('立春前');
  });
  it('冲新人的日子不当「相对轻一点」荐出来（t04f-3）', () => {
    const d = (date: string, why: string[]) => ({ date, level: '忌', cautions: [], ji: [], reasons: [], zonghe: { tier: '凶', yes: [], no: [], why } }) as unknown as AlmanacJudgedData;
    expect(lightest([d('2027-03-25', ['这天冲新郎（属鸡）的生肖，婚嫁不选这天']), d('2027-03-16', [])])?.date).toBe('2027-03-16');
  });
  it('有书不赞成的，后半句用「不过」接（t03m-13）；5–7 点都叫清早（t03m-16）', () => {
    const z = { yes: ['甲', '乙', '丙'], no: ['丁'], why: [] } as unknown as Parameters<typeof plainLead>[0];
    expect(plainLead(z, '次吉', { up: '你出生年的「禄」日，所以更好' })).toContain('也有书不太赞成；不过逢你出生年的「禄」日，更好');
    expect(nhSay('5–7 点')).toContain('清早');
  });
  it('搜「摆酒」也给婚嫁（t16m-12），寿酒不给', () => {
    for (const q of ['摆酒', '擺酒']) expect(searchEvents(q).hits.map((h) => h.id), q).toEqual(['yanke', 'jiaqu']);
    expect(searchEvents('寿酒').hits.map((h) => h.id)).toEqual(['yanke']);
  }, 90_000);
});

it('婚礼还有 58 天：首页先列「现在就能办的」酒店，眼下这一段也在（t03m-11）', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-30T10:00:00+08:00'));
  const t = flat(render(<PrepList name="婚礼" date="2027-02-26" today="2026-12-30" event="jiaqu" brief />).container.textContent);
  expect(t).toContain('酒店或场地先订下来');
  expect(t).toContain('婚纱照');
  cleanup(); vi.useRealTimers();
});

describe('几处说法对得上（t24m）', () => {
  const PIG: Couple = { groom: '戌', bride: '亥', groomGz: '甲戌', brideGz: '乙亥' };
  it('退一步那句自成一句，不一逗到底（23）', () => {
    const s = rowSay({ day: { date: '2027-08-25', tier: '次吉' }, tags: ['8月最好的一天'] } as unknown as Parameters<typeof rowSay>[0], { month: '2027-08', today: '2026-12-30', weekend: () => false } as unknown as CardOpts, [nhSay('13–15 点'), '逢鬼月，不讲究的照用']);
    expect(flat(s)).toBe('8月最好的一天，还有238天。好钟点都和新人不太合，非用这天的退一步挑13–15点。逢鬼月，不讲究的照用');
  });
  it('规则里写明好时辰只是和新人不合的照列，别的事不写（5）', () => {
    const t = '这件事一般办的时段里一个能用的时辰都没有的（不限交节当天），最多算「平」，不当最好的一天，也不列进「可考虑」。';
    expect(rankRuleFor(t, '婚嫁')).toContain('照列');
    expect(rankRuleFor(t, '搬家')).not.toContain('新人');
  });
  it('首页「接着看结婚」：中间让开的上吉也带着（3）', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{}] }));
    const ask = (async (m: string, _e: string, from: string, _c: unknown, _z: unknown, _p: unknown, _d: unknown, scope: 'now' | 'year') => teaserOf(m, 'jiaqu', PIG, from, undefined, undefined, false, '2026-12-30', undefined, scope)) as unknown as Parameters<typeof aheadDay>[4];
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ days: [] })));
    const x = await aheadDay('2026-12-30', 'jiaqu', { birth: '1994-05-01', nvBirth: '1995-05-01', engaged: true } as Parameters<typeof aheadDay>[2], '2026-12-30', ask);
    vi.unstubAllGlobals(); localStorage.clear();
    expect(x, JSON.stringify(x)).toBeTruthy();
    expect(x?.over, JSON.stringify(x)).toMatchObject({ d: '2027-05-24', t: '上吉' });
  }, 60_000);
});

describe('每部书怎么说（t16m-4、t03m-12）', () => {
  it('披麻、拦路虎：《剋择讲义》那行照实说有忌，总句不说「没有一部说不好」', () => {
    const r = row('2027-05-24');
    expect(r).toMatchObject({ says: 'mute', what: '列为嫁娶忌（披麻日、拦路虎日），只算提醒' });
    const s = bookTally([{ name: '《玉匣记》', says: 'yes', what: '' }, r]);
    expect(s).toContain('《剋择讲义》列为嫁娶忌');
    expect(s).not.toContain('没有一部');
    expect(bookNos([r])).toBe(''); // 不算票的不当「说忌的」
  });
  it('只领证的不点披麻的名（创始人早定的领证首屏），也不说「没有一部说不好」', () => {
    const s = bookTally([{ name: '《玉匣记》', says: 'yes', what: '' }, row('2027-05-24')], true);
    expect(s).not.toMatch(/披麻|拦路虎|没有一部说不好/);
    expect(s).toContain('小提醒');
  });
  it('同一部书宜栏、忌栏都写了的，带上宜栏那几个字好说明；算票照旧（t24m-7）', () => {
    const b = basisOf('2027-03-01', 'jiaqu', TIGER).duizhao!.books.find((x) => x.id === 'aotou')!;
    expect(b.verdict).toBe('忌');
    expect(b.both!.join()).toMatch(/嫁娶/);
    expect(basisOf('2027-05-24', 'jiaqu', TIGER).duizhao!.books.every((x) => !x.both)).toBe(true);
  });
  it('引文截开的，前后引号成对', () => {
    for (const m of ['2027-01', '2027-02', '2027-03']) for (let i = 1; i <= 28; i++) {
      const b = basisOf(`${m}-${String(i).padStart(2, '0')}`, 'jiaqu', TIGER);
      for (const r of bookRows(b.duizhao!, b.judged as unknown as BookJudged, 'jiaqu', '婚嫁')) expect([...r.what].filter((c) => c === '「').length, r.what).toBe([...r.what].filter((c) => c === '」').length);
    }
  }, 60_000);
});

describe('香港人挑登记的日子（t16m-1～3）', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('huangli.holiday', '"hk"');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-30T17:30:00+08:00'));
    vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
      const url = new URL(String(u), 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(a.body), { status: a.status });
    });
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });
  const open = (month: string) => render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={{ event: 'jiaqu', cert: true, month, date: null, groom: '寅', bride: '卯' }} onRoute={() => {}} />).container;
  const wk = (c: HTMLElement) => [...c.querySelectorAll('button')].find((b) => flat(b.textContent).endsWith('只看周末和假日'))!;

  it('往后翻的那句写明「工作日里」，周末最近的好日子另说一声，办不办叫人先问', async () => {
    const c = open('2026-12');
    await waitFor(() => { const t = flat(c.textContent); expect(t).toMatch(/的工作日里都没有更?合适的/); expect(t).toMatch(/周末最近的好日子：.{0,8}1月23日（周六），上吉/); }, { timeout: 60_000 });
    expect(flat(c.textContent)).toContain('周末能不能办先问当地登记处');
  }, 90_000);
  it('这个月全是「平」的，下面不叫好日子；点「只看周末」，「只是去领证」还勾着', async () => {
    const c = open('2027-01');
    await waitFor(() => expect(flat(c.querySelector('#candidates h3')?.textContent)).toMatch(/能考虑的日子，工作日里有\d天/), { timeout: 60_000 });
    fireEvent.click(wk(c));
    await waitFor(() => expect(flat(c.querySelector('#candidates')?.textContent)).toContain('23周六'), { timeout: 60_000 });
    expect(flat(c.querySelector('.pick-cert')?.textContent)).toContain('✓只是去领证');
    expect(flat(c.querySelector('#candidates h3')?.textContent)).toContain('领证');
    expect(flat(c.textContent)).not.toContain('接亲');
    fireEvent.click(wk(c));
    await waitFor(() => expect(flat(c.querySelector('#candidates h3')?.textContent)).toMatch(/工作日里/), { timeout: 60_000 });
  }, 180_000);
});
