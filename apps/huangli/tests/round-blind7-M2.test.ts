// @vitest-environment jsdom
/** 盲审七 y59f：几部说宜、几部说忌和逐本列的数对得上，免费和会员同一个数；日子名单列全，不叫「原文」。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eventMonth, quoteFor } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { EVENTS } from '../server/yuxiaji';
import { EVENT_LIST, ruleOf, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { bookNos, bookOnly, bookRows, bookTally, noSay, voteSay } from '../src/domain/booksSay';
import { dayReason } from '../src/domain/decisive';
import { kzShort, offSlot, plainBooks, plainCaution } from '../src/domain/plain';
import { listSummary } from '../src/ui/PickView';
import { toJian } from '../src/domain/fanti';
import { hourShort, shareImageContent, withClock } from '../src/domain/shareImage';

const num = (t: string, w: string) => Number(new RegExp(`(\\d+) 部${w}`).exec(t)?.[1] ?? 0);
const DAYS = ['2026-12-30', '2027-02-21', '2027-05-06', '2027-08-11', '2027-10-19'];

describe('几部说宜、几部说忌', () => {
  it('每件事抽五天：总数和逐本列的对得上，免费那句和会员同一个数，没列进名单的不说成说忌', () => {
    let off = 0;
    for (const { id } of EVENT_LIST) for (const date of DAYS) {
      const j = (eventMonth(date.slice(0, 7), id, id === 'jiaqu' ? { groom: '申', bride: '子' } : undefined).days as AlmanacJudgedData[]).find((d) => d.date === date)!, at = `${id} ${date}`;
      if (!j.zonghe) continue;
      const rows = bookRows(duizhaoOf(date, ruleOf(id)), j, id, '办这件事'), t = bookTally(rows, j), v = voteSay(j), nos = bookNos(rows);
      expect(bookTally(bookRows(duizhaoOf(date, ruleOf(id)), bookOnly(j), id, '办这件事'), j), at).toBe(t); // 免费那一份只带各书的话
      const yes = rows.filter((r) => r.says === 'yes').length, no = rows.filter((r) => r.says === 'no'), list = no.filter((r) => r.what.startsWith('没把这天列进'));
      if (no.length) {
        expect([num(t, '说宜'), num(t, '说忌'), num(t, '没把这天列进')], at).toEqual([yes, no.length - list.length, list.length]);
        expect(nos.split('说忌的是')[1]?.match(/(?:^|；)《/g)?.length ?? 0, `${at} ${nos}`).toBe(no.length - list.length);
      }
      if (v) expect([num(v, '说宜'), num(v, '说忌'), num(v, '没把这天列进')], `${at} ${v}`).toEqual([yes, no.length - list.length, list.length]);
      if (!list.length) continue;
      off++;
      expect(offSlot(j), at).toBe(true);
      expect(noSay(j), at).toMatch(/《[^》]+》(专门名单)?的吉日名单里没有这天$/);
      if (no.length === 1) expect(`${dayReason(j)}${plainBooks(j.zonghe, j.zonghe.tier, true)}`, at).not.toMatch(/说不宜的书|都说不宜|古书说不宜/);
    }
    expect(off).toBeGreaterThan(50);
  }, 120_000);
});

describe('名单和书名', () => {
  it('每件事的名单列全，没有「……」，不写「N 日」代替', () => {
    for (const e of EVENTS) {
      if (!e.listQuote) continue;
      const q = quoteFor(e, e.id);
      expect(q, e.id).not.toMatch(/……|书页|主日、外日|\d+ 日/);
      for (const x of e.list ?? []) expect(q, `${e.id} ${x}`).toContain(x);
      for (const [m, s] of Object.entries(e.byMonth ?? {})) for (const x of s) expect(q.split('月：')[Number(m)], `${e.id} ${m} ${x}`).toContain(x);
    }
    expect(quoteFor(EVENTS.find((e) => e.id === 'muyu')!, 'muyu')).toContain('列出的 16 天：甲子，丁卯');
    for (const s of ['《玉匣记》', '《鳌头通书》']) expect(listSummary(s, '洗头沐浴', '洗头')).not.toContain('原文');
  });
  it('补全的六条逐句对得上入库的那一份：《玉匣记》五条在同名那几篇里，拆屋在《鳌头通书》书页 237', () => {
    const wiki = readFileSync('../../sources/text/yuxiaji.wikisource-r2637999.wiki', 'utf8');
    // 繁简照 fanti，再加入库本的形近字：醜→丑、已亥→己亥；蓬→篷是我们改的
    const norm = (t: string) => toJian(t).replace(/醜/g, '丑').replace(/已(?=[丑卯巳未酉亥])/g, '己').replace(/蓬/g, '篷').replace(/[^\u4e00-\u9fff]/g, '');
    const part = (t: string) => { const i = wiki.indexOf(`== 民俗吉凶日篇　${t} ==`); expect(i, t).toBeGreaterThan(0); return norm(wiki.slice(i, wiki.indexOf('\n== ', i + 5))); };
    const PIAN: Record<string, string[]> = { xiezhen: ['寫真畫像吉日'], ranbu: ['起缸作染吉日'], zaochuan: ['修造舟揖吉日'], yangcan: ['養浴蠶吉日 附出蠶吉日'], pingji: ['平基吉日', '動土開基吉日'] };
    const q = (id: string) => quoteFor(EVENTS.find((e) => e.id === id)!, id as never);
    for (const [id, ts] of Object.entries(PIAN)) {
      const src = ts.map(part).join('｜');
      for (const x of q(id).split(/[，。；：、（）《》]/).map(norm)) expect(src, `${id} ${x}`).toContain(x);
    }
    const b = JSON.parse(readFileSync('../../docs/sources/data/B013-v4-jiri.json', 'utf8')) as Record<string, unknown>, find = (o: unknown): { 页: number; 日: string[]; 宜: string[] | string; 忌: string[] | string } | undefined => (o && typeof o === 'object' ? (o as Record<string, never>)['拆屋吉日'] ?? Object.values(o).map(find).find(Boolean) : undefined);
    const chai = find(b)!;
    expect(chai.页).toBe(237);
    expect(q('chaiwu').split('天：')[1]).toBe(`${chai.日.join('，')}。`);
    expect(String(chai.宜)).toMatch(/除、破日/);
    expect(norm(String(chai.忌))).toContain('忌正四废赤口天贼日');
  });
  it('归忌写出四部书名；短星不说诸事难成', () => {
    expect(plainCaution(eventMonth('2026-12', 'banjia').days.find((d) => d.date === '2026-12-30')!.cautions.find((c) => c.startsWith('归忌日'))!).match(/《[^》]+》/g)).toHaveLength(4);
    expect(kzShort('《剋择讲义》：这天逢短星（俗忌勿用，《鳌头通书》也这么说），不宜')).toBe('老通书说这天逢「短星」，这件事不宜用，不宜');
  });
});

describe('发出去的图（y58m-2、3、7、8、10）', () => {
  const at = '好时辰：午时（11–13 点，中午）';
  it('写了几点的那句跟上是哪边的钟点，只写一次；没写钟点的不写', () => {
    expect(withClock(['改期了：原来说1月23日，改到这天', at, '接亲挑午时（11–13 点，中午）'], '时辰按北京时间')).toEqual(['改期了：原来说1月23日，改到这天', '好时辰：午时（北京时间 11–13 点，中午）', '接亲挑午时（11–13 点，中午）']);
    expect(withClock(['接亲挑午时（11–13 点，中午）'], '时辰按办事当地的钟点')).toEqual(['接亲挑午时（11–13 点，中午），时辰按办事当地的钟点']);
    expect(withClock(['这天冲龙'], '时辰按北京时间')).toEqual(['这天冲龙']);
    expect(withClock(['接亲挑午时（北京时间 11–13 点，中午）'], '时辰按北京时间')).toEqual(['接亲挑午时（北京时间 11–13 点，中午）']);
  });
  it('大字图的长钟点句收短，钟点和哪边的时间都在', () => {
    const x = '5–21 点的好时辰都和新人相破、相害，实在要用这天，可退一步用午时（11–13 点，中午；也和新人相破），介意的另挑一天，时辰按办事当地的钟点';
    expect(hourShort(x)).toBe('好时辰都和新人不太合，可退一步用午时（11–13 点），时辰按办事当地的钟点'); // 底下只排得下两行，「中午」省掉
    expect(hourShort(at)).toBe(at);
  });
  it('改期排头一条；只剩「另有几条」的不写要留意；定了的不叫人另挑', () => {
    const j = (eventMonth('2027-02', 'jiaqu', { groom: '申', bride: '寅' }).days as AlmanacJudgedData[]).find((d) => d.date === '2027-02-21')!;
    const c = shareImageContent({ date: '2027-02-21', ev: 'jiaqu', eventLabel: '婚礼（已定）', fixed: '婚礼', judged: j, notes: ['改期了：原来说1月23日，改到这天'] });
    expect(c.lines[0]).toMatch(/^改期了/);
    for (const l of c.lines) expect(l).not.toMatch(/^要留意：另有 \d+ 条|，介意的另挑一天/);
  });
});
