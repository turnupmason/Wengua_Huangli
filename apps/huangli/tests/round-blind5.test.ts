/** 盲审第五轮。 */
import { openOf } from '../src/ui/pickedBits';
import { describe, expect, it } from 'vitest';
import { asName, loadScore, plainDay, tone } from '../src/domain/fieldHelp';
import { searchEvents } from '../src/domain/eventSearch';

const at = (q: string) => searchEvents(q, new Date('2026-12-30T12:00:00'));
it('「属猴」当天就是冲日：不另列两周的日子（w32m-1）', () => { const r = at('属猴'); expect(r.none).toContain('今天就是'); expect(r.extra).toBeUndefined(); });
it('两件一起搜，不说整句按开业看；单搜店名照说（w32m-3）', () => {
  expect(at('搬家 开业').hits.map((h) => [h.id, h.note])).toEqual([['banjia', undefined], ['kaiye', undefined]]);
  expect(at('奶茶店开业').hits[0]!.note).toContain('按「开业开张」看');
});

describe('第五轮盲审 w04f：订婚和过大礼是两件事', () => {
  const day = (name: string) => ({ key: `dinghun|${name}`, name, date: '2027-01-23', sang: false, hash: '', event: 'dinghun' as const, drop: () => {} });
  it('挑订婚时，定好的过大礼不算；没说叫法（只查那天是什么）的都算', () => {
    const xs = [day('过大礼'), day('订婚')], names = (w?: string) => openOf('dinghun', false, xs, w).map((x) => x.name);
    expect([names(''), names('过大礼'), names()]).toEqual([['订婚'], ['过大礼'], ['过大礼', '订婚']]);
  });
});

describe('第五轮盲审：平常话不冒求助，求助照冒', () => {
  it('在哪座城买房、写店名贺词', async () => {
    await loadScore();
    for (const q of ['我想在上海买房子', '我想在北京浦东区买房', '想搬到上海浦东住']) expect(tone(q), q).toBeNull();
    for (const q of ['某某小馆开业', '仁安诊所开业', '新婚快乐']) expect(asName(q, '') || plainDay(q), q).toBe(true);
    expect([tone('我想在上海跳楼'), tone('再见了大家')]).toEqual(['life', 'life']);
  });
});
describe('第五轮盲审：搜索', () => {
  const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);
  it('婚事先后直接答先后', () => {
    for (const q of ['先领证还是先订婚', '先订婚还是先过大礼', '结婚流程']) expect(searchEvents(q).none, q).toMatch(/^一般先订婚，再过大礼/);
    expect(searchEvents('三书六礼').none).toMatch(/^三书是聘书/);
    for (const q of ['后天领证', '订婚', '先搬家再结婚']) expect(searchEvents(q).none ?? '', q).not.toMatch(/一般先订婚/);
  });
  it('开药房按开业，光说「药房」两件都给；房东收房是搬走；夜里搬家说清能不能搬', () => {
    expect([ids('开药房'), ids('药房'), ids('房东收房')]).toEqual([['kaiye'], ['kaiye', 'qiuyi'], ['banjia']]);
    expect(searchEvents('夜里搬家').hits[0]!.note).toMatch(/老规矩白天搬/);
  });
});

describe('第五轮盲审：办完了点错能退（w02m）', () => {
  it('去掉再定同一天是重新定的；「点错了，还没办」退回定着的那天', async () => {
    const { addPicked, dropPicked, readPicked } = await import('../src/services/picked');
    const { answerOf, markDone, undoDone } = await import('../src/services/homeLine');
    localStorage.clear();
    const it0 = { name: '理发', date: '2027-01-11', event: 'titou' as const };
    addPicked('titou', it0.date);
    markDone(it0, it0.date);
    expect(answerOf(it0)).toBe('seen');
    dropPicked('titou', it0.date);
    addPicked('titou', it0.date);
    expect(answerOf(it0)).toBeUndefined();
    markDone(it0, '2026-12-30');
    expect(readPicked().titou).toEqual(['2026-12-30']);
    undoDone(it0, '2026-12-30');
    expect([readPicked().titou, answerOf({ ...it0, date: '2026-12-30' })]).toEqual([['2027-01-11'], undefined]);
  });
});

describe('第五轮盲审：短图', () => {
  it('清明、白天只有几点能用的，短图前三条里写得出（w07m-4）；平常的留意照旧排后', async () => {
    const { shortLines } = await import('../src/domain/shareImage');
    const xs = ['说到的 4 部古书都说可以', '要留意：这天白天只有 13–15 点能用（北京时间 8:18 交节以后才算）；清明是扫墓祭祖的日子，民间少办喜事', '好时辰：未时（13–15 点，下午）'];
    expect(shortLines(xs, '上吉')[0]).toBe('要留意：这天白天只有 13–15 点能用；清明是扫墓祭祖的日子，民间少办喜事');
    expect(shortLines(['要留意：这天冲属猴', '好时辰：未时（13–15 点，下午）'], '上吉')[0]).toMatch(/^好时辰/);
  });
});

describe('第五轮盲审：同是瘟出日，一天凶一天次吉', () => {
  it('凶的那天把说不宜的书也写出来（w06f-3）', async () => {
    const [{ eventMonth }, { dayReason }] = await Promise.all([import('../server/almanac'), import('../src/domain/decisive')]);
    const days = eventMonth('2027-07', 'banjia').days, why = (d: string) => dayReason(days.find((x) => x.date === d)! as never);
    expect(why('2027-07-01')).toMatch(/瘟出日.*《玉匣记》也/); expect(why('2027-07-31')).not.toContain('也说不宜');
  });
});
it('改名「爸爸寿宴」不再接「请客」（w18m-7）', async () => { const { nameWith } = await import('../src/domain/countdown'); expect([nameWith('yanke', '请客', '爸爸寿宴'), nameWith('yanke', '请客', '同学')]).toEqual(['爸爸寿宴', '同学请客']); });
