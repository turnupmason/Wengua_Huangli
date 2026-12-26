// @vitest-environment jsdom
/** 第三十三批第 28 组：考研（r06j）、伦敦（r08j）两位 30 天走查。资料全是虚构的。 */
import { createElement } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from './round13-M-walk';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); localStorage.clear(); location.hash = ''; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); delete process.env.TZ; localStorage.clear(); });
const go = (tz: string, at: string, ls: Record<string, unknown> = {}) => {
  process.env.TZ = tz;
  vi.setSystemTime(new Date(at));
  localStorage.clear();
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
};
const text = () => (document.body.textContent ?? '').replace(/[\u2060\u200b\u00a0]/g, '');
const btn = (t: string) => [...document.querySelectorAll<HTMLElement>('button, a')].find((x) => (x.textContent ?? '').replace(/[\u2060\u200b\u00a0]/g, '') === t)!;
const CN = 'Asia/Shanghai', UK = 'Europe/London';
const ME = { 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', single: true, birth: '2004-05-10' }] } };
const exam = async () => { const { fixDay } = await import('../src/services/homeLine'); fixDay('kaoshi', '2026-12-27', '考研'); };

describe('06j-1 过了的日子不说「就是明天、就是今天」', () => {
  it('倒数的几处', async () => {
    const { leftSay } = await import('../src/domain/countdown'), { leftDays } = await import('../src/services/homeYear');
    expect([-57, 0, 1, 2].map((n) => leftSay('考研', n))).toEqual(['考研已经过了', '今天考研', '明天考研', '考研还有 2 天']);
    expect(['2026-12-27', '2027-02-22', '2027-02-23'].map((d) => leftDays(d, '2027-02-22'))).toEqual(['已经过了', '就是今天', '明天']);
  });
  it('复试定好以后从日历点考研那条：还是考研那张卡，头里写复试定在哪天', async () => {
    server();
    go(CN, '2027-02-23T10:00:00', { ...ME, 'huangli.nextask.v1': { '考研|2026-12-27': 'x', '出了|考研|2026-12-27': '2027-02-22' } });
    const { fixDay } = await import('../src/services/homeLine'); fixDay('kaoshi', '2027-03-20', '某某大学复试面试');
    location.hash = '#/pick?e=kaoshi&m=2026-12&d=2026-12-27&n=%E8%80%83%E7%A0%94&from=cal';
    const { PickView } = await import('../src/ui/PickView');
    render(createElement(PickView, { entitlement: 'free', onRetryEntitlement: () => {}, initial: { event: 'kaoshi', month: '2026-12', date: '2026-12-27' }, onRoute: () => {} } as never));
    await waitFor(() => expect(text()).toContain('考研，12月27日（周日）。'), { timeout: 60_000 });
    expect(text()).toMatch(/某某大学复试面试已定 ?3月20日（周六）/);
    expect(text()).toContain('考研成绩出了。');
    expect(text()).not.toMatch(/就是明天|哪天面试/);
  });
});

describe('06j-2、06j-3 没填完的留得住', () => {
  it('点过「出了」：一个月里还认得，过了一个月收', async () => {
    const { isOut, putAsk, outKey } = await import('../src/services/homeLine'), x = { name: '考研', date: '2026-12-27' };
    go(CN, '2027-02-22T10:00:00', ME); putAsk(outKey(x), '2027-02-22');
    expect(['2027-02-22', '2027-03-24', '2027-03-25'].map((d) => isOut(x, d))).toEqual([true, true, false]);
  });
  it('到家那张没填开学的，留到第二天；点了「不用」、填了就收', async () => {
    const { fixDay, lineItems, putAsk, setAnswer, termKey } = await import('../src/services/homeLine'), { keepDates } = await import('../src/services/picked');
    const ask = (d: string) => lineItems(d).filter((x) => x.name === '开学哪天？').length, home = { name: '回家', date: '2027-01-08' };
    const start = async () => { go(CN, '2027-01-09T10:00:00', ME); await exam(); fixDay('chuxing', '2027-01-08', '回家'); setAnswer(home, 'ok'); };
    await start(); expect(ask('2027-01-09')).toBe(0); // 那张卡没出来过，不凭空问
    putAsk(termKey(home), '2027-01-09');
    expect(['2027-01-09', '2027-01-10', '2027-01-11'].map(ask)).toEqual([1, 1, 0]);
    putAsk('考完开学', 'x'); expect(ask('2027-01-09')).toBe(0);
    await start(); putAsk(termKey(home), '2027-01-09'); keepDates('next', [{ name: '开学', date: '2027-02-28', hash: '#/today' }]); expect(ask('2027-01-09')).toBe(0);
  });
});

describe('考研复试的清单不照找工作的写', () => {
  it('叫法、清单、前一晚；找工作的照旧', async () => {
    const { FU, nameWith, whatIn } = await import('../src/domain/countdown'), { prepOf } = await import('../src/domain/nextThing'), { errandOf } = await import('../src/domain/errand');
    expect(['', '山大', '某某大学', '某某大学面试', '某某大学复试', '某某公司'].map((w) => nameWith('kaoshi', FU, w))).toEqual(['复试面试', '山大复试面试', '某某大学复试面试', '某某大学复试面试', '某某大学复试面试', '某某公司面试']);
    expect(['山大复试面试', '某某大学面试', '面试', FU].map((n) => whatIn(n, FU))).toEqual(['山大', '某某大学', '', '']);
    for (const n of [FU, '山大复试面试', '某某大学面试' /* 早先定下的 */]) {
      const p = JSON.stringify(prepOf(n, 'kaoshi'));
      for (const w of ['准考证', '成绩单', '学生证', '自我介绍', '导师', '调剂']) expect(p, n).toContain(w);
      expect(p + errandOf(n, 'kaoshi').eve).not.toMatch(/简历/);
    }
    expect(JSON.stringify(prepOf('某某公司面试', 'kaoshi'))).toContain('简历');
  });
});

describe('r08j 每周给妈妈打电话', () => {
  const MOM = { ...ME, 'huangli.ta.v1': { name: '妈妈', birth: '1974-05-08', wd: 0 } };
  const trip = async () => { const { fixDay } = await import('../src/services/homeLine'); fixDay('chuxing', '2026-12-28', '回国'); fixDay('chuxing', '2027-01-16', '返程'); };
  it('约好的那个钟头说「现在打正好」，下回写下一周，一屏不打架', async () => {
    go(UK, '2027-01-17T12:01:00', MOM);
    const { callElder } = await import('../src/services/meet'), { weekCall } = await import('../src/ui/CallWeek'), ta = { name: '妈妈', birth: '1974-05-08' };
    const say = (h: number) => callElder('妈妈', '2027-01-17', '今天', false, h).say.split('：')[1];
    expect([11, 12, 13, 14].map(say)).toEqual(['你中午 12 点，那边晚上 8 点', '现在打正好，那边晚上 8 点', '现在打还来得及，那边晚上 9 点', '你中午 12 点，那边晚上 8 点']);
    expect([11, 12, 13].map((h) => weekCall(ta, 0, '2027-01-17', h)?.date)).toEqual(['2027-01-17', '2027-01-24', '2027-01-24']);
  });
  it('一个月里每个周日都带一句问什么，挨着的两周不一样；缓一缓那天也带', async () => {
    go(UK, '2026-12-23T12:00:00', MOM);
    const { callElder } = await import('../src/services/meet');
    const xs = ['2026-12-27', '2027-01-17', '2027-01-24', '2027-01-31'].map((d) => callElder('妈妈', d, '今天', true, 12));
    for (const x of xs) { expect(x.say).toMatch(/问问/); expect(x.more).toBe('话说软一点，要紧事隔天再商量'); }
    expect(new Set(xs.map((x) => x.say)).size).toBe(4);
  });
  it('回国在家那几个周日不响：日历文件跳过，早先放的说清要再放一次', async () => {
    go(UK, '2026-12-23T21:10:00', MOM); await trip();
    const { CallOwed, CallWeek, weekCall } = await import('../src/ui/CallWeek'), { icsCalendar } = await import('../src/domain/ics'), { putAsk } = await import('../src/services/homeLine');
    const ta = { name: '妈妈', birth: '1974-05-08', wd: 0 }, day = weekCall(ta, 0, '2026-12-23')!;
    expect([day.date, day.skip]).toEqual(['2026-12-27', ['2027-01-03', '2027-01-10']]);
    expect(icsCalendar([day])).toMatch(/RRULE:FREQ=WEEKLY\r\nEXDATE:20270103T120000\r\nEXDATE:20270110T120000\r\n/);
    expect(weekCall(ta, 0, '2026-12-30')!.date).toBe('2027-01-17'); // 头一回不落在在家那几周
    const show = () => { cleanup(); render(createElement('div', null, createElement(CallOwed, { today: '2026-12-23' }), createElement(CallWeek, { ta, today: '2026-12-23' }))); return text(); };
    expect(show()).toContain('在家那两周（1月3日、1月10日）不响。');
    expect(text()).not.toContain('还会响'); // 没放过的不提
    putAsk('历|每周打电话|妈妈|0', '2026-12-23');
    expect(show()).toMatch(/1月3日、1月10日你在家，日历里给妈妈打电话那条还会响，去换.*早先放进日历的那条，1月3日、1月10日还会响，再放一次就不响了/);
    putAsk('历跳|妈妈|0', '2027-01-03,2027-01-10');
    expect(show()).toContain('已放进手机日历，每周响一回。'); expect(text()).not.toContain('还会响');
    const { dropPicked } = await import('../src/services/picked'); dropPicked('chuxing', '2026-12-28'); dropPicked('chuxing', '2027-01-16');
    expect(show()).toContain('1月3日、1月10日不响，再放一次就补上');
  });
  it('上回记的一行看得到，这回写了就换掉，写了又删空的还是上回那句', async () => {
    go(UK, '2027-01-17T12:01:00', { 'huangli.callnote.v1': '1月20日体检' });
    const { CallNote } = await import('../src/ui/CallNote'); render(createElement(CallNote));
    expect(text()).toContain('上回你记的：1月20日体检');
    const box = document.querySelector('input')!, kept = () => localStorage.getItem('huangli.callnote.v1');
    fireEvent.change(box, { target: { value: '想吃腊肠' } }); expect(kept()).toBe('想吃腊肠');
    fireEvent.change(box, { target: { value: '' } }); expect(kept()).toBe('1月20日体检');
    fireEvent.click(btn('删掉')); expect(kept()).toBeNull();
  });
  it('定了哪天回国：不再问今年回不回；带回去的东西，走以前那一周就提；人走了自己收', async () => {
    go(UK, '2026-12-23T12:00:00', MOM); await trip();
    const { abroad, abroadCalOf, abroadTodo } = await import('../src/services/abroad'), s = abroad('2026-12-23')!, at = s.y.items.map((x) => x.on);
    expect(s.done('回不回')).toBe(true);
    expect([s.y.items[s.at].title, abroadTodo('2026-12-23')]).toEqual(['带回去的东西，先买好', '这周：买好带回去的']);
    expect([...at].sort()).toEqual(at);
    expect(abroadCalOf('2026-12-23').map((x) => x.title)).not.toContain('今年回不回家，先定下来');
    vi.setSystemTime(new Date('2026-12-29T12:00:00')); expect(abroad('2026-12-29')!.done('寄件')).toBe(true);
  });
});

describe('r06h-4 准不准：说得出是哪一类事，不念原话', () => {
  it('考试、工作、钱各说各的；感情、私话、分不出的还是一件事', async () => {
    const { askNameOf } = await import('../src/domain/asks'), { askKindOf } = await import('../src/domain/xiaoliuren'), n = (q: string) => askNameOf(q, askKindOf(q));
    expect(['考研能不能过', '钥匙丢哪了', '会不会下雨'].map(n)).toEqual(['考试', '找东西的事', '担心的事']);
    expect(['我们会不会分手', '他喜不喜欢我', '要不要辞职', '今天怎样'].map(n)).toEqual(['一件事', '一件事', '一件事', '一件事']);
  });
  it('首页那一行不带原话，也不又念一遍顺不顺', async () => {
    go(CN, '2026-12-29T10:30:00', { ...ME, 'huangli.asks': [{ q: '考研能不能过', date: '2026-12-23', time: '22:57', gong: '空亡', at: '2026-12-23', head: '眼下偏不顺，别光盼结果' }] });
    const { AskBack } = await import('../src/ui/TodayExtras'); render(createElement(AskBack, { today: '2026-12-29' }));
    await waitFor(() => expect(text()).toContain('6 天前问的考试，掐到空亡。准不准？'), { timeout: 60_000 });
    expect(text()).not.toMatch(/考研能不能过|偏不顺/);
  });
});
