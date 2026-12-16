/** 古书论年补充：书例（《择吉通书》年页的龙治水、得辛）、春牛三书异说、运气年按大寒换年、《淮南子》民食两读、《臞仙》误刻改正。 */
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { chunNiu, suishou, yearMore, yearSpans, yunqiYearOf, YEAR_MORE_TABLES } from '../src/domain/yearMore';

const tables = Object.fromEntries(YEAR_MORE_TABLES.map((p) => [basename(p), JSON.parse(readFileSync(resolve('../../docs', p), 'utf8'))]));
const LEAK = /\$|undefined|NaN|null|\[object|[{}]/;

it('几龙治水、几日得辛与《择吉通书》年页相合（B084-择吉通书.md 年表）', () => {
  // 年: [龙, 辛]
  const book: Record<number, [number, number]> = { 1984: [3, 6], 1985: [3, 2], 1986: [9, 8], 1990: [1, 10], 2000: [12, 9], 2003: [12, 7], 2004: [5, 2] };
  for (const [y, [l, x]] of Object.entries(book)) expect([suishou(+y).long, suishou(+y).xin], y).toEqual([l, x]);
  // 《臞仙》书例：正月初一辰日为一龙治水；2027 年正月初一丙辰
  expect(suishou(2027)).toMatchObject({ gz: '丙辰', long: 1 });
});

it('五运六气年按大寒换年，不按正月初一（2027 年大寒 1 月 20 日，正月初一 2 月 6 日）', () => {
  expect(yearSpans(2027)).toEqual({ daHan: '2027-01-20', nextDaHan: '2028-01-19', lichun: '2027-02-04' });
  expect(yunqiYearOf('2027-01-19')).toBe(2026);
  expect(yunqiYearOf('2027-01-20')).toBe(2027);
  expect(yunqiYearOf('2027-02-05')).toBe(2027); // 按正月初一会错成 2026
});

it('春牛：默认《协纪》按年定头身腹，《臞仙》按立春日；芒神左右两书相反', () => {
  const c = chunNiu(2027); // 丁未年（天河水），立春 2 月 4 日甲寅（大溪水）
  const row = (p: string) => c.diff.find((r) => r.part === p)!;
  expect(row('牛头')).toMatchObject({ xieji: '红（年干）', quxian: '青（立春日干）', yuxia: '红（年干）' });
  expect(row('牛身')).toMatchObject({ xieji: '黄（年支）', quxian: '青（立春日支）' });
  expect(row('芒神站左右')).toMatchObject({ xieji: '牛的右边', quxian: '牛的左边' }); // 阴年
  expect(row('芒神身高')).toMatchObject({ xieji: '三尺六寸五分', quxian: '三尺六寸' });
  expect(c.plain).toContain('孩童'); // 未年童子
  expect(c.same.find(([k]) => k === '芒神衣、腰带')![1]).toMatch(/^白衣、红腰带/); // 寅卯日白衣红腰带
  expect(c.same.find(([k]) => k === '芒神站前后')![1]).toContain('并排'); // 立春早于初一 2 天
});

it('《淮南子》子年民食「三斗」「三升」两读并列；《臞仙》戊申年五运按同干改火运并注明', () => {
  const zi = yearMore(2032, tables).find((e) => e.book === '《淮南子·天文训》')!; // 壬子
  expect(zi.plain).toMatch(/三斗.*三升/);
  const wushen = yearMore(2028, tables).find((e) => e.book === '《臞仙肘后神枢》')!;
  expect(wushen.lines.find((l) => l.label === '五运')!.text).toMatch(/^火运?（书里刻作「土」/);
});

it('1901–2099 每年都出五项，文字无漏值', () => {
  for (let y = 1901; y <= 2099; y++) {
    const es = yearMore(y, tables);
    expect(es.length, String(y)).toBe(4);
    const c = chunNiu(y);
    const all = JSON.stringify([es, c.plain, c.same, c.diff]).replace(/"[a-z]+":/g, '').replace(/^[[{]|[}\]]$/g, '');
    expect(all.replace(/[{}[\]]/g, ''), String(y)).not.toMatch(LEAK);
    expect(all).not.toMatch(/B0\d\d|\.json|\.md/);
  }
});
