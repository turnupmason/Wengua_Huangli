/** 今天对你（D-0040 第二节第 1 条、第六节）：原文逐条对回《宿曜经》数据、黄历忌的不说顺、连着看不重复、不写书外的话。生日全是虚构的。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { leafOf, oftenOf } from '../server/almanac';
import { toJian } from '../src/domain/fanti';
import { FOR_ME_EVENTS, KINDS, POS_SAY, XIU_SAY, YAO_SAY, forMe, forMeLine, sayOn, shortSay, weekLine, weekPicks, weekday, wordsLine, type ForMe, type Say, type Tiers } from '../src/domain/forMe';

const data = (f: string) => JSON.parse(readFileSync(resolve(__dirname, `../../../docs/sources/data/${f}.json`), 'utf8'));
const jian = (x: unknown) => toJian([x].flat(9).filter(Boolean).join('、')).replace(/昇/g, '升');
const says = (r: Partial<Record<string, Say>>) => Object.values(r) as Say[];
const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

describe('原文对得上是哪一卷、宜还是忌', () => {
  const T = data('B056-tables'), X = data('B056-27xiu').xiu as Record<string, string[] & string>[], Q = data('B056-qilei');
  const has = (z: Say, src: string, where: string) => { for (const q of z.q.split('、')) expect(src, `${where}「${q}」`).toContain(q); };
  it('三九各位', () => {
    const up = T.sanjiu_P11_P12_P26_P27.zhiri_juanshang_P12, dn = T.sanjiu_P11_P12_P26_P27.zhiri_juanxia_P27;
    for (const [pos, row] of Object.entries(POS_SAY)) for (const z of says(row)) {
      const t: Record<string, string> = z.vol === '卷上' ? up : dn;
      has(z, jian(Object.entries(t).filter(([k]) => toJian(k).includes(pos) || (k === '又一說' && '命胎危坏'.includes(pos))).map(([, v]) => v)), `${pos}${z.vol}`);
    }
  });
  it('二十七宿：宜的在宜里，忌的在忌里（七类、禁闭方向也算）', () => {
    expect(Object.keys(XIU_SAY).length).toBeGreaterThan(24);
    for (const [xiu, row] of Object.entries(XIU_SAY)) for (const z of says(row)) {
      const x = X.find((e) => toJian(e.xiu) === xiu)!, v = z.vol === '卷上' ? 'juanshang' : 'juanxia';
      const lei = Object.values(Q[z.vol === '卷上' ? 'juanshang_P11_P12' : 'juanxia_P25_P26'] as Record<string, Record<string, string>>).find((l) => toJian(l.xiu).includes(xiu));
      const bi = Object.entries(T.xingdong_jinbi_P26.jinbi as Record<string, string>).find(([k]) => toJian(k) === xiu)?.[1];
      has(z, jian(z.w > 0 ? [x[`${v}_yi`], lei?.yi] : z.w < 0 ? [x[`${v}_ji`], lei?.ji] : [x[`${v}_yi`], x[`${v}_ji`], bi]), `${xiu}${z.vol}`);
      if (z.but) expect(jian(bi)).toContain(z.but);
    }
  });
  it('七曜', () => {
    const Y = T.qiyao_P12_P14_P27_P30;
    YAO_SAY.forEach((row, i) => { for (const z of says(row)) { const y = Y[z.vol === '卷上' ? 'juanshang_P12_P14' : 'juanxia_P27_P30'][Y.order[i]]; has(z, jian(z.w > 0 ? y.yi : y.ji), `${Y.order[i]}曜${z.vol}`); } });
  });
});

const FROM = '2026-12-22', N = 67;
const BIRTHS = ['2003-07-09', '1995-03-15', '1998-04-09', '1990-11-30', '2000-01-01', '1987-06-18', '2005-09-23', '1993-02-07'];
const TIERS: Tiers[] = Array.from({ length: N }, (_, i) => Object.fromEntries(oftenOf(plus(FROM, i), 1, FOR_ME_EVENTS.map((e) => ({ e }))).days[0].tiers.map((t, k) => [FOR_ME_EVENTS[k], t.tier])));
const ALL = BIRTHS.map((b) => TIERS.map((t, i) => forMe(b, plus(FROM, i), t)!));
const bad = (t?: string) => /凶/.test(t ?? '');
const sheet = (f: ForMe) => f.items.map((x) => `${x.name}${x.word}${x.say}`).join('|');

describe('八个生日连看 60 天', () => {
  it('同一整张 7 天内不重复，首屏的短句也不和前一天全一样', () => {
    for (const days of ALL) days.forEach((f, i) => {
      for (let n = 1; n < 7 && i - n >= 0; n++) expect(sheet(f), `${f.birth} ${f.date}`).not.toBe(sheet(days[i - n]));
      if (i) expect(f.items.map((x) => x.word + shortSay(x.say)).join(), f.date).not.toBe(days[i - 1].items.map((x) => x.word + shortSay(x.say)).join());
      if (i) expect(forMeLine(f), f.date).not.toBe(forMeLine(days[i - 1]));
    });
  });
  it('黄历忌的不说顺；诸事不宜的日子一件顺都没有', () => {
    for (const days of ALL) for (const [i, f] of days.entries()) {
      const [ren, shi, qian, men] = f.items, t = TIERS[i];
      if (bad(t.chuxing)) expect(men.word, f.date).not.toBe('顺');
      // N17f-7：格子的名字天天一样（和人、办事、花钱、出门），只指平常事的另记一笔，出处里写明
      expect(f.items.map((x) => x.name)).toEqual(['和人', '办事', '花钱', '出门']);
      if (ren.word === '顺' && bad(t.yanke)) expect(ren.small).toBe(true);
      if (qian.word === '顺' && bad(t.qiyue)) expect(qian.small).toBe(true);
      if ([t.qiyue, t.kaiye, t.banjia].some(bad)) { expect(shi.small).toBe(true); expect(shi.why).toMatch(/这里只说平常的事/); }
      if (FOR_ME_EVENTS.every((e) => t[e] === '大凶')) expect(f.items.map((x) => x.word), f.date).not.toContain('顺');
      expect(forMeLine(f)).toBe(forMeLine(forMe(f.birth, f.date, t)!));
    }
    // 门槛（12 件里 10 件大凶）盖得住今日页写「诸事不宜」的每一天
    for (const [i, t] of TIERS.entries()) if ((leafOf(plus(FROM, i)) as unknown as { ji: string[] }).ji.includes('诸事不宜')) expect(FOR_ME_EVENTS.filter((e) => t[e] === '大凶').length).toBeGreaterThanOrEqual(10);
  });
  it('四件全缓的给出路；每件都写出处；不写书外的话；短句放得下', () => {
    let slow = 0;
    for (const f of ALL.flat()) {
      if (f.items.every((x) => x.word === '缓一缓')) { slow++; expect(forMeLine(f)).toMatch(/照常|照平常过/); expect(wordsLine(f)).toMatch(/照常|照平常过/); }
      for (const x of f.items) {
        expect(x.why).toMatch(/《宿曜经》卷上|《宿曜经》卷下/);
        expect(shortSay(x.say).length, x.say).toBeLessThanOrEqual(11);
        expect(`${x.name}${x.say}${x.why}`).not.toMatch(/运|桃花|分数|排名|大凶日|必死|——/);
        if (x.say.startsWith('两')) expect(x.word).toBe('照常');
      }
    }
    expect(slow).toBeGreaterThan(0);
  });
  it('四件的词都用得上，不是天天一个样', () => {
    for (const days of ALL) for (const k of KINDS) expect(new Set(days.map((f) => f.items.find((x) => x.kind === k)!.word)).size, `${days[0].birth} ${k}`).toBeGreaterThan(1);
  });
});

describe('一句话、往后几天', () => {
  it('换到明天、那天说', () => {
    expect(sayOn('约老朋友，今天正好', '明天')).toBe('约老朋友，明天正好');
    expect(forMeLine(ALL[0][1], '明天')).toMatch(/^明天/);
    expect(forMeLine(ALL[0][1], '明天')).not.toContain('今天');
  });
  it('周几：明天、本周、下周', () => {
    expect([weekday('2026-12-23', FROM), weekday('2026-12-27', FROM), weekday('2026-12-28', FROM)]).toEqual(['明天', '周日', '下周一']);
  });
  it('挑的那天和那天四件对得上，同一天并着说', () => {
    for (const days of ALL) for (let i = 0; i + 7 < N; i++) {
      const next = days.slice(i + 1, i + 8);
      for (const p of weekPicks(next)) {
        const f = next.find((x) => x.date === p.date)!;
        if (p.name === '理发') expect(f.tiers.titou).toMatch(/吉/);
        else expect(f.items[{ 约人: 0, 买东西: 2, 出门: 3 }[p.name]!].word).not.toBe('缓一缓');
      }
    }
    expect(weekLine([{ name: '约人', date: '2026-12-25' }, { name: '出门', date: '2026-12-28' }, { name: '理发', date: '2026-12-25' }], FROM)).toBe('约人、理发挑周五，出门挑下周一');
    expect(weekLine([], FROM)).toBe('');
  });
  it('生日在这天之后、格式不对：不给', () => {
    expect(forMe('2027-01-01', FROM, {})).toBeNull();
    expect(forMe('', FROM, {})).toBeNull();
  });
});
