// 典籍搜索：普通人会问的民俗、黄历总目录（tests/fixtures/dianji-mulu.tsv：类、题、问法、要点）逐条问一遍，答得上、答到要点。
// 平时按题隔着抽，ALL=1 全跑。要点：空格隔开的都要有，「/」有一样就行，「!」不许有。
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { DianjiBook } from '../src/domain/dianji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { commonAsk } from '../src/domain/commonAsk';
import { sheDays, sanfu, meiDays } from '../src/domain/dayMore';
import { fillDay, muluAsk } from '../src/domain/muluAsk';
import { MULU } from '../src/domain/muluTable';
import { helpKind } from '../src/domain/qiuzhu';
import { ymdSay } from '../src/domain/searchDays';
import { readAsk } from '../src/ui/dianji/DianjiBook';

const ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[], NOW = new Date('2026-12-28T10:00:00');
const ROWS = readFileSync('tests/fixtures/dianji-mulu.tsv', 'utf8').split(/\r?\n/).filter(Boolean).slice(1).map((l) => l.split('\t'));
/** 求助那一道先挡住的（宁可多挡，不在这里放开）：话里有「讨债、打人、继父、红包给多少、断了、打破」 */
const HELD = ['堵门红包给多少', '大年三十能讨债吗', '手上红绳断了好不好', '碗打破了是什么兆头', '扫把为什么不能打人', '继父家的孩子怎么叫'];
const say = (q: string): string => { const r = readAsk(q, ALL, NOW); return r.hold ? '' : r.lib?.say ?? commonAsk(r.q, NOW, true)?.say /* 页面上也是这个次序 */ ?? (r.named.length === 1 ? `${r.named[0].title}${r.named[0].about}` : ''); };
const ok = (a: string, k: string): boolean => k.split(' ').every((w) => (w[0] === '!' ? !new RegExp(w.slice(1).replace(/\//g, '|')).test(a) : new RegExp(w.replace(/\//g, '|')).test(a)));

it('目录：一千三百多题，不重复，列都齐', () => {
  expect(ROWS.length).toBeGreaterThan(1300);
  expect(ROWS.filter((r) => r.length !== 4 || r.some((c) => !c))).toEqual([]);
  const qs = ROWS.flatMap((r) => r[2].split('｜')); expect(qs.length - new Set(qs).size).toBe(0);
});
it('目录里的每一句都答得上，答到要点', () => {
  const bad: string[] = [];
  ROWS.forEach(([, , qs, k], i) => { if (process.env.ALL || i % 4 === 1) for (const q of qs.split('｜')) { if (HELD.includes(q)) continue; const a = say(q); if (!a || /^(?:你问的这个没有|没有一条)/.test(a) || !ok(a, k)) bad.push(`${q} → ${a.slice(0, 40)}`); } });
  expect(bad).toEqual([]);
}, 600_000);
it('答话里没有内部的话、书上的记号；日子都填上了', () => {
  expect(MULU.match(/审定|规则集|底本|docs\/|[●◎○□]|yuxiaji/g)).toBeNull();
  // 数字前后不留空格（全站写法）
  expect(MULU.split('\n').flatMap((l) => l.split(' | ').slice(1).map((x) => x.replace(/^\S+ /, ''))).filter((x) => /[一-龥，。、：；（）「」] \d|\d [一-龥，。、：；（）「」]/.test(x))).toEqual([]);
  const now = new Date('2027-05-01T09:00:00');
  for (const m of new Set(MULU.match(/\{=?(?:[一-龥]+|\d+\.\d+)\}/g))) if (m !== '{腊月小}') expect(fillDay(m, now), m).toMatch(/\d月\d+日|今天就是/);
});
it('翻到书里的去处，书里真有那一节', () => {
  const at = [...MULU.matchAll(/>(B\d{3}(?:-表)?):(\S+)/g)]; expect(at.length).toBeGreaterThan(20);
  expect(at.filter(([, f, s]) => !new RegExp(`^#+ .*${s}`, 'm').test(readFileSync(`../../docs/dianji/${f}.md`, 'utf8'))).map((m) => m[0])).toEqual([]);
});
it('社日、三伏、入梅出梅和历法那边算的一样（2024–2050）', () => {
  for (let y = 2024; y <= 2050; y++) {
    const n = new Date(`${y}-01-01T12:00:00`), s = sheDays(y).quxian as Record<string, string>, f = sanfu(y), m = meiDays(y).shenshu;
    for (const [k, d] of [['春社', s['春社']], ['秋社', s['秋社']], ['初伏', f.chu], ['中伏', f.zhong], ['末伏', f.mo], ['入梅', m[0]], ['出梅', m[1]]]) expect(`${y}${k}${fillDay(`{=${k}}`, n)}`).toBe(`${y}${k}${ymdSay(d)}`);
  }
});
it('说难处的、自己手上一件事的，不拿老话去答', () => {
  for (const q of ['活着没意思想跟奶奶一起走', '孩子发烧了要不要叫魂', '戒指放哪儿了', '明天搬家会下雨吗']) expect(muluAsk(q, NOW), q).toBeNull();
  expect(helpKind('我想死了头七怎么过')).toBeTruthy();
});
