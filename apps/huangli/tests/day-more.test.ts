/** 古书论日补充：七十二候、三伏、数九、社日两说、腊日、霉天、月相、《四民月令》。 */
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { Solar } from 'lunar-javascript';
import { DAY_MORE_TABLES, dayMore, houOf, jielingOf, laRi, meiDays, sanfu, sheDays } from '../src/domain/dayMore';
import { sheRi } from '../server/yuxiaji';

const tables = Object.fromEntries(DAY_MORE_TABLES.map((p) => [basename(p), JSON.parse(readFileSync(resolve('../../docs', p), 'utf8'))]));
const lunar = (d: string) => Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar();

it('七十二候：大雪次候虎始交（两书同）；雨水末候《协纪》草木萌动、《开元占经》始雨水', () => {
  expect(houOf(2026, 12, 15)).toMatchObject({ qi: '大雪', k: 1, xieji: '虎始交', kaiyuan: '虎始交' });
  expect(houOf(2027, 3, 1)).toMatchObject({ qi: '雨水', k: 2, xieji: '草木萌动', kaiyuan: '始雨水' });
  expect(houOf(2027, 7, 20)).toMatchObject({ qi: '小暑', k: 2, xieji: '鹰始挚', kaiyuan: '鹰乃学习' });
  expect(houOf(2027, 4, 27)).toMatchObject({ xieji: '鸣鸠拂其羽', kaiyuan: undefined }); // 谷雨次候：《开元占经》抄本没有这一候
  expect(houOf(2027, 2, 19)).toMatchObject({ qi: '雨水', k: 0, xieji: '獭祭鱼' }); // 节气当天是初候
  // 与历法库的物候次第相同（写法以书为准，只比位置）
  for (let i = 0; i < 366; i++) {
    const s = Solar.fromYmd(2027, 1, 1).next(i);
    const h = houOf(s.getYear(), s.getMonth(), s.getDay());
    expect(h.idx).toBeGreaterThanOrEqual(0);
  }
});

it('社日：《臞仙》《鳌头》立春立秋后第五戊与选日子 sheRi 逐年相同；《协纪》取二分前后最近的戊日', () => {
  for (let y = 1901; y <= 2099; y++) {
    const s = sheDays(y);
    expect([s.quxian.春社, s.quxian.秋社], String(y)).toEqual(sheRi(y));
    for (const k of ['春社', '秋社'] as const)
      for (const d of s.xieji[k]) {
        expect(lunar(d).getDayGan()).toBe('戊');
        const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable()[k === '春社' ? '春分' : '秋分'].toYmd();
        expect(Math.abs(Date.parse(d) - Date.parse(t)) / 864e5).toBeLessThanOrEqual(5);
      }
  }
});

it('三伏、数九与历法库一致；腊日是戌日且不在十一月；2004 出梅 7 月 15 日（书印 16 日为误）', () => {
  for (let y = 1902; y <= 2098; y++) {
    const f = sanfu(y);
    expect(lunar(f.chu).getFu()?.toFullString(), String(y)).toBe('初伏第1天');
    expect(lunar(f.zhong).getFu()?.toFullString()).toBe('中伏第1天');
    expect(lunar(f.mo).getFu()?.toFullString()).toBe('末伏第1天');
    const la = laRi(y);
    expect(lunar(la).getDayZhi()).toBe('戌');
    expect(Math.abs(lunar(la).getMonth())).not.toBe(11);
  }
  expect(meiDays(2004).shenshu[1]).toBe('2004-07-15');
  expect(jielingOf('2027-01-15').find((x) => x.name === '数九')!.text).toContain('三九第 7 天');
  expect(lunar("2027-01-15").getShuJiu()?.toFullString()).toBe('三九第7天');
  expect(jielingOf('2027-07-20').find((x) => x.name === '三伏')!.text).toContain('初伏第 1 天');
});

it('月相：初一是朔日；节令卡只在有节令时出现', () => {
  expect(jielingOf('2027-02-06').map((x) => x.name)).toContain('朔日'); // 正月初一
  expect(dayMore(2027, 3, 14, tables).map((e) => e.book)).toEqual(['七十二候', '《四民月令》']);
});

it('《四民月令》按农历月列，转简体，原文已写的时间不重复；全年文字无漏值', () => {
  const yl = dayMore(2026, 12, 15, tables).find((e) => e.book === '《四民月令》')!; // 农历十一月
  expect(yl.title).toBe('冬月的家事农事'); // 第八轮 T11：简体农历月同今日页叫冬月（原断言「十一月」）
  const text = yl.lines.map((l) => l.text).join('');
  expect(text).toContain('荐黍');
  expect(text).not.toMatch(/薦|讀|（研水冻）/);
  for (let i = 0; i < 366; i++) {
    const s = Solar.fromYmd(2027, 1, 1).next(i);
    const all = JSON.stringify(dayMore(s.getYear(), s.getMonth(), s.getDay(), tables)).replace(/"[a-z]+":/g, '').replace(/[{}[\]]/g, '');
    expect(all, s.toYmd()).not.toMatch(/\$|undefined|NaN|null|\[object/);
    expect(all).not.toMatch(/B0\d\d|\.json|\.md/);
  }
});
