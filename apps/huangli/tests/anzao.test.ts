/**
 * 推算「安灶方位」：各表逐格对照 B050-q7-fangwei.json、B050-q7-jili.json；食神按五虎遁、正冲按天克地冲复算；坐向按年支阴阳。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHU_STAR, SHISHEN, SHISHEN_LU, SHISHEN_REN_PRINTED, TAIWEI, ZAO_FANG, ZHENG_WX, anzao, daysOf } from '../src/domain/anzao';
import { GAN, ZHI, dayGz } from '../src/domain/ganzhi';

const load = (n: string) => JSON.parse(readFileSync(path.resolve('../../docs/sources/data', n), 'utf8'));
const F = load('B050-q7-fangwei.json');
const SH = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥';

describe('安灶方位', () => {
  it('作灶方位吉凶十四方逐格与数据相同', () => {
    const t = F['作灶方位吉凶'].table;
    expect(ZAO_FANG.map((r) => r[0])).toEqual(Object.keys(t));
    for (const [name, good, cells] of ZAO_FANG) {
      expect(good).toBe(t[name].grade === '○');
      expect(cells.split(' ')).toEqual([...'木火土金水'].map((w) => t[name].fang[w]));
    }
  });
  it('坐山正五行与同书碓磨表的长生相合（阳山、四维、地支山）', () => {
    const CS: Record<string, string> = { 木: '亥', 火: '寅', 金: '巳', 水: '申', 土: '申' };
    for (const s of SH) if (!'乙丁辛癸'.includes(s)) expect(F['安碓磨吉方'].table[s]['长生'], s).toBe(CS[ZHENG_WX[s]]);
    expect(Object.keys(ZHENG_WX).sort().join('')).toBe([...SH].sort().join(''));
  });
  it('主馈遁真食神：九干与原印相同，壬干按推法改，并留原印；食神禄合禄位', () => {
    const t = F['主馈遁真食神'];
    const LU = '寅卯巳午巳午申酉亥子';
    for (const g of GAN) {
      const [dun, chong] = SHISHEN[g];
      const sg = GAN[(GAN.indexOf(g) + 2) % 10]; // 食神：我生、同阴阳
      expect(dun[0]).toBe(sg);
      // 五虎遁：甲己丙寅起
      const yin = GAN[((GAN.indexOf(g) % 5) * 2 + 2) % 10];
      expect(dun[1]).toBe(ZHI[(2 + (GAN.indexOf(sg) - GAN.indexOf(yin) + 10) % 10) % 12]);
      // 正冲：天克地冲
      expect(chong[1]).toBe(ZHI[(ZHI.indexOf(dun[1]) + 6) % 12]);
      expect((GAN.indexOf(chong[0]) + 4) % 10 === GAN.indexOf(dun[0]) || (GAN.indexOf(chong[0]) + 6) % 10 === GAN.indexOf(dun[0])).toBe(true);
      if (g !== '壬') expect([dun, chong]).toEqual([t['遁真食神'][g], t['正冲食神'][g]]);
      expect(SHISHEN_LU[g]).toBe(LU[GAN.indexOf(sg)]);
    }
    expect(SHISHEN_REN_PRINTED).toEqual([t['遁真食神']['壬'], t['正冲食神']['壬']]);
  });
  it('作灶忌五日两书同：太微宫戊戌至壬寅', () => {
    const z = load('B050-q7-jili.json').events['作灶'].items.find((x: { name: string }) => x.name === '太微宫');
    expect(z.months[0]).toEqual(TAIWEI);
  });
  it('开厕、造仓库、安六畜方逐山与数据相同', () => {
    for (const s of SH) {
      const a = anzao(s, 2026);
      expect(a.ce).toBe(F['开厕吉方'].table[s].filter((x: string) => x !== '○').join(''));
      const srt = (t: string) => [...t].sort().join('');
      expect([a.cang[0], srt(a.cang[1])]).toEqual([F['造仓库吉方'].table[s]['干禄'].replace('○', ''), srt(F['造仓库吉方'].table[s]['吉方'].filter((x: string) => x !== '○').join(''))]);
      const g = Object.values(F['安六畜方'].groups as Record<string, { shan: string; fang: string[] }>).find((x) => x.shan.includes(s))!;
      expect(a.chu.map((x) => x.shans)).toEqual(g.fang);
    }
    expect(CHU_STAR.map((x) => x[0])).toEqual(Object.keys(F['安六畜方'].stars));
    CHU_STAR.forEach(([k, use]) => expect(!!use).toBe(F['安六畜方'].stars[k].startsWith('○')));
  });
  it('坐向：2026 丙午阳年坐东向西，2027 丁未阴年坐北向南', () => {
    expect(anzao('子', 2026)).toMatchObject({ yearGz: '丙午', yang: true, wx: '水' });
    expect(anzao('子', 2027)).toMatchObject({ yearGz: '丁未', yang: false });
    expect(() => anzao('东', 2026)).toThrow();
  });
  it('女主人甲子年生：食神丙寅，壬申日勿用；冲生肖的是午；壬年生的两说都给日子', () => {
    const a = anzao('午', 2026, '甲子');
    expect(a.zhu).toMatchObject({ dun: '丙寅', chong: '壬申', lu: '巳', zhiChong: '午' });
    expect(a.zhu!.chongDays.length).toBeGreaterThanOrEqual(6);
    for (const d of a.zhu!.chongDays) expect(dayGz(d)).toBe('壬申');
    const r = anzao('午', 2026, '壬戌').zhu!;
    expect([r.chong, r.printed?.[1]]).toEqual(['庚戌', '庚申']);
    expect(r.printedDays!.every((d) => dayGz(d) === '庚申')).toBe(true);
  });
  it('某年某干支的日子：整年、相隔 60 天', () => {
    const ds = daysOf(2025, '甲子');
    expect(ds.every((d) => d.startsWith('2025') && dayGz(d) === '甲子')).toBe(true);
    expect(ds.length).toBe(6);
  });
});
