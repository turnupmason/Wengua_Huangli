// @vitest-environment node
/** 第十一轮第 12 组：节气、节日的古书原话（src/domain/jieQuotes.ts）——每一句真有、落得到、各处用的是同一句。 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { docsFiles, docsRoot } from '../scripts/docsFiles';
import { cleanDoc } from '../src/domain/dianjiClean';
import { bookSays } from '../src/domain/bookNames';
import { toJian } from '../src/domain/fanti';
import { plus } from '../src/domain/familyDays';
import { seasons } from '../src/domain/season';
import { lineOf } from '../src/ui/dianji/DianjiBook';
import { calendarOf } from '../server/ical';
import { JIE, SHU, jieDates, jieHash, jieKey, jieNext, jieNote, jieOf, jieSoon, jieText, jieWu, quoteHref, quoted, srcOf, type Quote } from '../src/domain/jieQuotes';

const han = (s: string) => toJian(s).replace(/[^\p{Script=Han}]/gu, '');
/** 各段照次序都在，别的字不管。 */
const has = (text: string, yuan: string) => { let at = 0; return yuan.split('……').every((p) => { const k = han(p), i = text.indexOf(k, at); at = i + k.length; return i >= 0; }); };
const all = Object.entries(JIE).flatMap(([k, qs]) => qs.map((q) => [k, q] as [string, Quote]));
const raw = (p: string) => readFileSync(path.join(docsRoot, p), 'utf8');
const pages = new Map<string, string[]>();
/** 页面上看到的那一篇（去掉整理用的话以后），一行一条。 */
const page = async (p: string) => pages.get(p) ?? (pages.set(p, cleanDoc(await docsFiles.read(p), {}, p).split(/\r?\n/)), pages.get(p)!);

/** 《四民月令》按原书次序；第二份连小注。 */
const YUE = JSON.parse(raw('sources/data/B020-yueling.json')).items as { yue: string; yuanwen: string; zhu: boolean }[];
const yue = (m: string, zhu: boolean) => han(YUE.filter((x) => x.yue === m && (zhu || !x.zhu)).map((x) => x.yuanwen).join(''));
/** 《玉匣记》底本是机器转的繁体，几个字转错了；对刻本录文（B018-huikan-wen.txt）与整理本改正。 */
const YXJ = [['小署', '小暑'], ['建醜', '建丑'], ['冬幹', '冬乾'], ['有而是豐年', '有雨是豐年'], ['釋達', '釋迦']].reduce((s, [a, b]) => s.replaceAll(a, b), readFileSync(path.join(docsRoot, '../sources/text/yuxiaji.wikisource-r2637999.wiki'), 'utf8'));
/** 原书那一处的字：同一条（表格的一行、梦书的一条连题目）里找。 */
function source([shu, at, yuan]: Quote): boolean {
  if (shu === '月令') return has(yue(at, false), yuan) || has(yue(at, true), yuan);
  if (shu === '玉匣') return YXJ.split('\n\n').join('\n').split('\n').some((_, i, L) => has(han(L.slice(i, i + 6).join('')), yuan));
  if (shu === '遵生') return raw('sources/data/B053-shiling.txt').split('\n').some((l) => has(han(l), yuan));
  const text = raw(SHU[shu][2] ?? 'knowledge/daojiao/B055-道门定制.md');
  if (shu.startsWith('素')) return has(han([...text.matchAll(/『([^』]+)』/g)].map((m) => m[1]).join('')), yuan);
  return text.split(/\r?\n/).some((_, i, L) => has(han(L.slice(i, i + 4).join('')), yuan));
}

describe('原话逐字有', () => {
  it.each(all)('%s %s：原书、底本里有这句', (_, q) => expect(source(q)).toBe(true));
  it.each(all)('%s %s：免费的讲解篇里也有', async (_, q) => {
    const L = await page(`dianji/${SHU[q[0]][0]}.md`);
    expect(L.some((_l, i) => has(han(L.slice(i, i + 2).join('')), q[2]))).toBe(true);
  });
  it('书名是全站那个叫法；长短、用词守得住', () => {
    for (const [id, name] of Object.values(SHU)) expect(bookSays(id)).toContain(`《${name}》`);
    for (const [k, q] of all) {
      expect(han(q[2]).length, `${k} ${q[2]}`).toBeLessThanOrEqual(40);
      expect(q[3], k).toMatch(/[。？！]$/);
      // 吓人的、求子避忌的、讲治病的不收；不露版本、内部的话
      expect(q[2] + q[3], k).not.toMatch(/死|鬼|孕|胎|夫婦|夫妇|療|疗|藥|药|凶|大吉|OCR|整理本|底本|〔|□/);
    }
    for (const [k, [q]] of Object.entries(JIE)) expect(q[3].length, k).toBeLessThanOrEqual(38); // 首页那句两行放得下
  });
});

describe('点了落到那一行', () => {
  it.each([true, false])('会员 %s：每一句的地址都停在写着它的那一行', async (member) => {
    for (const [k, q] of all) {
      const p = new URLSearchParams(quoteHref(q, member).split('?')[1]), d = p.get('d')!;
      const L = await page(d), n = lineOf(L.join('\n'), p.get('h')!.split(' '));
      expect(n, `${k} ${d}`).toBeGreaterThan(0);
      // 停的那一行就写着这句的头一段；《四民月令》原篇一句拆成几条，只看停在那个月里。讲解篇整句都在那一行
      const line = han(L.slice(n! - 1, n! + (member ? 2 : 0)).join(''));
      if (member && q[0] === '月令') expect(L.slice(0, n!).filter((x) => /^#+ /.test(x)).at(-1), `${k}:${n}`).toContain(q[1]);
      else expect(has(line, member ? q[2].split('……').find((x) => x.length > 4)!.split(/[，；。]/)[0] : q[2]), `${k} ${d}:${n} ${L[n! - 1].slice(0, 60)}`).toBe(true);
    }
  });
});

describe('名字和日子', () => {
  it('过年安排、首页倒数里的名字都认得；元旦、没写到的不硬凑', () => {
    const none = seasons('2026-12-24', true).filter((s) => !jieKey(s.name)).map((s) => s.name);
    expect(none).toEqual(['年廿八', '正月初二', '正月初三', '正月初五', '正月初八']);
    expect(['元旦', '开业', '梦见灶'].map(jieKey)).toEqual([undefined, undefined, undefined]);
    expect(['小年', '祭灶', '腊八节', '过年', '粽子', '寒食', '数九', '三伏'].map(jieKey)).toEqual(['小年', '小年', '腊八', '春节', '端午', '清明', '冬至', '入伏']);
  });
  it('一年里四十四个都轮得到，日子和「最近一次」对得上', () => {
    const seen = new Set<string>();
    for (let d = '2026-12-24'; d < '2029-02-01'; d = plus(d, 1)) { const k = jieOf(d); if (k) { seen.add(k); expect(jieDates(k, d), `${d} ${k}`).toContain(d); } }
    expect(Object.keys(JIE).filter((k) => !seen.has(k))).toEqual(['社日']);
  });
  it('花朝碰上春分、惊蛰，先说节气', () => expect(['2027-03-22', '2038-03-20', '2023-03-06'].map(jieOf)).toEqual(['花朝', '春分', '惊蛰']));
  it('闰月不算：2028 年闰五月初五不是端午', () => expect(jieOf('2028-06-27')).toBeUndefined());
  it('首页：当天和前两天是这句，再往前不是', () => {
    expect(['2027-01-12', '2027-01-13', '2027-01-15'].map((d) => jieSoon(d))).toEqual([undefined, '腊八', '腊八']);
    expect(jieWu('2027-01-13')).toEqual({ k: '腊八', say: `再过两天腊八，《玉匣记》说：${JIE.腊八[0][3]}` });
  });
});

describe('抄走的字、日历里的字', () => {
  it('简体、繁体各按屏上那句', () => {
    const t = jieText('小年', '2026-12-24');
    expect(t.split('\n').slice(0, 2)).toEqual(['小年', '2027年1月30日（周六），农历腊月廿三；南方多在第二天，腊月廿四']);
    expect(t).toContain('\n「廿四日：司命灶君上天朝玉帝，奏人善恶；二十三日夜，天下人民焚香祀送」——《玉匣记·三元五腊圣诞日期》，');
    expect(t.split('\n')).toHaveLength(3 /* 节名、日子、「定不下来的」那一行 */ + JIE.小年.length);
    expect(jieText('七夕', '2026-12-24', true)).toContain('「七夕夜，陳香筵祈于織女……曰：『願工巧耳。』乃遺一金針」——《梦林玄解·卷五·神鬼类》');
    for (const [, q] of all) expect(quoted(q)).not.toMatch(/[複製薑罈弔綵厠脩懃煖乾爲]/u);
  });
  it('手机日历：原话、出处、白话、网址', () => expect(jieNote('小寒', 'https://a.test/')).toBe(`「遂合耦田器，养耕牛，选任田者，以俟农事之起」${srcOf(JIE.小寒[0])}\n${JIE.小寒[0][3]}原书写的是十二月，没单说小寒。\n古书里的小寒：https://a.test/#/dianji/jie?k=%E5%B0%8F%E5%AF%92`));
  it('订阅：节气、节日、过年要备的都带这一句；同一天并成一条不说两遍，每天一句的网址不顶掉', () => {
    const ev = (q: string) => Object.fromEntries(calendarOf(new URLSearchParams(q), new Date('2026-12-24T02:00:00Z'))!.replace(/\r\n /g, '').split('BEGIN:VEVENT').slice(1).map((x) => [/DTSTART;VALUE=DATE:(\d+)/.exec(x)?.[1] ?? /DTSTART:(\d+)/.exec(x)![1], x]));
    for (const q of ['k=jie', 'k=nian', 'k=jie,nian,moon']) for (const [d, k] of [['20270115', '腊八'], ['20270130', '小年'], ['20270205', '除夕'], ['20270204', '立春']]) {
      const x = ev(q)[d];
      if (q === 'k=nian' && /腊八|立春/.test(k)) { expect(x, k).toBeUndefined(); continue; }
      expect(x.split(quoted(JIE[k][0])).length, `${q} ${k}`).toBe(2);
      expect(x).toContain(srcOf(JIE[k][0]));
      expect(x).toContain(`https://wengualabs.com/huangli/app/${jieHash(k)}`);
    }
    expect(ev('k=jie,day')['20270105']).toMatch(/URL:https:\/\/wengualabs\.com\/huangli\/app\/#\/today\?d=2027-01-05/);
    expect(ev('k=jie&lang=zh-Hant')['20270115']).toContain('釋迦如來成佛');
  });
});
it('典籍首页：十天以内有节日的先说节日，不被中间的节气挡住（r28i）', () => {
  const days = Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10));
  for (const d of days) { const [k, n] = jieNext(d); expect(n, d).toBeLessThanOrEqual(16); expect(jieDates(k, d).some((x) => x >= d), `${d}${k}`).toBe(true); }
  expect(jieNext('2027-01-25')).toEqual(['小年', 5]);
  expect(jieNext('2027-02-01')[0]).toBe('除夕'); // 中间隔着立春（2月4日）
});
