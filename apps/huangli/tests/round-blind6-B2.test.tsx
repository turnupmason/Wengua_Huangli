// @vitest-environment jsdom
/** 盲审第六轮，选日子（B2）。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { answerTeaser } from '../server/almanac';
import { prepOf } from '../src/domain/nextThing';
import { bookNos, bookRows, bookTally } from '../src/domain/booksSay';
import { cardBase, cardRows, cutBefore } from '../src/domain/pickCard';
import { dayGz } from '../src/domain/ganzhi';
import { skipDays } from '../src/services/ahead';
import { AlmanacLeaf } from '../src/ui/AlmanacLeaf';
import { plainLine } from '../src/domain/plain';
import { niceWith } from '../src/domain/share';
import { lateNow, behindSay, orderOf, orderSay } from '../src/services/order';
import { MineView } from '../src/ui/MineView';
import { setup } from './one-voice/kit';

const clean = (t: string) => t.replace(/[\u200b\u2060\u00a0]/g, ''), put = (v: object) => localStorage.setItem('huangli.picked.v1', JSON.stringify(v));
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('丧事先后（x51m-1）', () => {
  const T = '2027-07-08';
  it('安葬从出殡那天列起，出殡只给到安葬那天，除灵在后面', () => {
    vi.useFakeTimers({ now: new Date('2027-07-08T06:20:00+08:00'), toFake: ['Date'] });
    put({ chubin: ['2027-07-11'] });
    const o = orderOf('anzang', '安葬', '', T);
    expect(o.lo?.from).toBe('2027-07-11'); expect(orderSay(o)).toMatch(/定在7月11日，从那天列起。$/);
    expect(orderOf('rulian', '入殓', '', T).hi?.to).toBe('2027-07-11');
    expect(orderOf('chuling', '除灵', '', T).lo?.from).toBe('2027-07-11');
  });
  it('定反了说得出是哪一件，同一天办的不说', () => {
    vi.useFakeTimers({ now: new Date('2027-07-08T06:20:00+08:00'), toFake: ['Date'] });
    put({ chubin: ['2027-07-11'], anzang: ['2027-07-10'] });
    const me = { name: '安葬', event: 'anzang' as const, date: '2027-07-10' }, xs = lateNow(me, T);
    expect(xs.map((x) => x.event)).toEqual(['chubin']);
    expect(behindSay(me, xs[0]!, T)).toMatch(/^出殡.*还定在7月11日，排到安葬后面了。$/);
    expect(lateNow({ ...me, date: '2027-07-11' }, T)).toEqual([]);
  });
  it('「我的」那一行也提醒', async () => {
    await setup(); vi.setSystemTime(new Date('2027-07-08T06:20:00+08:00'));
    put({ chubin: ['2027-07-11'], anzang: ['2027-07-10'] });
    location.hash = '#/wode';
    const r = render(<MineView user={null} state="free" />);
    expect(clean(r.container.textContent ?? '')).toContain('还定在7月11日，排到安葬后面了');
  });
  it('清早（国际标准时间还是前一天）页顶也从当地今天算起（x51m-2）', () => {
    const q: Record<string, string> = { m: '2027-07', e: 'chubin', from: '2027-07-08', td: '2027-07-08' };
    const at = new Date('2027-07-08T06:20:00+08:00'), a = answerTeaser((k) => q[k] ?? null, at).body as { sang?: string[]; best?: { date: string } };
    const noon = answerTeaser((k) => q[k] ?? null, new Date('2027-07-08T12:20:00+08:00')).body as typeof a;
    expect(a.best?.date).toBe(noon.best?.date);
  });
  it('排在前一件以前的，能用的那几天里也去掉', () => {
    const t = { top: 0, flat: 0, part: null, best: null, sang: ['2027-07-10', '2027-07-17'] };
    expect(cutBefore(t as never, '2027-07-11').sang).toEqual(['2027-07-17']);
  });
});

describe('说法', () => {
  it('x51m-8、9：夏天不叫带厚衣服；女儿也算', () => {
    expect(prepOf('安葬', 'anzang')!.eve.join()).not.toContain('厚');
    expect(plainLine('这天冲属龙的人：过世的人属龙的，出殡降一等（填了过世的人的生日会自动算进去）；属龙的孝子当天留意即可')).toContain('属龙的子女当天留意即可');
  });
  it('x48m-3：相合的都在一位身上才点名', () => {
    const c = { groomGz: '乙亥', brideGz: '丁丑', groom: '亥', bride: '丑' };
    expect(niceWith(['本命乙天乙贵人在子日'], c)).toBe('新郎');
    expect(niceWith(['本命乙天乙贵人在子日', '本命丁禄在午日'], c)).toBe('');
    expect(niceWith([], c)).toBe('');
  });
});

describe('后来的几位（x52f、x26m、x59m）', () => {
  const TWO = { birth: '1997-05-18', nvBirth: '1998-09-03', sex: '男' }; // 牛、虎
  const save = () => localStorage.setItem('huangli.jia.v1', JSON.stringify(TWO));
  it('x52f-Z5：没说谁去的，冲另一半的日子也不推去旅行', () => {
    vi.useFakeTimers({ now: new Date('2026-12-30T10:05:00+08:00'), toFake: ['Date'] });
    save();
    const xs = skipDays('chuxing', '2026-12-30', TWO as never, '2026-12-30', () => false) ?? [];
    expect(dayGz('2027-01-05')[1]).toBe('申'); expect(xs).toContain('2027-01-05');
  });
  it('x52f-G2：只问丈夫，冲到家里别人的照说', async () => {
    await setup(); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')); save();
    const r = render(<AlmanacLeaf date="2027-01-05" event="chuxing" free only={['丈夫']} />);
    await waitFor(() => expect(clean(r.container.textContent!)).toMatch(/这天不冲丈夫，正?冲\S+（属虎）。/), { timeout: 20000 });
    expect(clean(r.container.textContent!)).not.toContain('不冲家里人');
  }, 40000);
  it('x26m-3、4：前头还有好日子的不叫「最早」；一样是平的给上班日', () => {
    const o = (m: string, more: object) => ({ month: m, today: '2026-12-30', weekend: (d: string) => [0, 6].includes(new Date(`${d}T00:00Z`).getUTCDay()), ...more });
    const g = (date: string, tier = '次吉') => ({ date, tier });
    const a = cardRows({ top: 3, flat: 0, lead: g('2027-03-06'), best: g('2027-03-06'), weekend: g('2027-03-06'), passed: g('2027-03-01', '上吉') } as never, o('2027-03', { guest: true }) as never);
    expect(a.flatMap((r) => r.tags).join()).not.toMatch(/也?是?3月最早的好日子/);
    const office = (d: string) => ![0, 6].includes(new Date(`${d}T00:00Z`).getUTCDay());
    const b = cardRows({ top: 0, flat: 2, best: g('2027-01-09', '平'), days: [g('2027-01-09', '平'), g('2027-01-11', '平')], year: { top: 1, flat: 9, near: g('2027-03-29', '上吉') } } as never, o('2027-01', { ...cardBase('qiyue', '2026-12-30'), month: '2027-01', today: '2026-12-30', office }) as never);
    expect(b.map((r) => r.day.date)).toContain('2027-01-11'); expect(b.map((r) => r.day.date)).not.toContain('2027-01-09');
  });
  it('x59m-3、4：书没提的不说成书说忌；另有书说忌的，不接「没有一部说不好」', () => {
    const d = { books: [] } as never, j = (level: '忌' | '吉', ji: string[], cautions: string[] = []) => ({ level, ji, reasons: [], cautions, zonghe: { yes: level === '忌' ? [] : ['玉匣记'], no: level === '忌' ? ['玉匣记'] : [], why: [] } });
    const off = bookNos(bookRows(d, j('忌', ['壬寅日不在《立契交易吉日》之列']), 'qiyue', '签约'));
    expect(off).toBe('《玉匣记》没把这天列进吉日，按不宜算');
    const tip = bookTally(bookRows(d, j('吉', [], ['寅日：《星历考原》说祈福忌寅日，只提醒']), 'qifu', '祈福'));
    expect(tip).toContain('另有《星历考原》说祈福忌寅日，只提醒'); expect(tip).not.toContain('没有一部说不好');
  });
});
