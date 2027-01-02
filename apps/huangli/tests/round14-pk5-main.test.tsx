/**
 * fix14 pk5 主会话自己改的几条（第七轮）：K3 安葬「破土」一票如实说、K4 只在清早夜里能用的日子、K9 免费预告与合婚说法、
 * K11 为谁办与未出生的孩子、K15 百日、K16 多套我家收成下拉。都不改等级。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { duizhaoOf } from '../server/duizhao';
import { judgeAs } from '../server/almanac';
import { plainZonghe } from '../src/domain/plain';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { babyDays } from '../src/domain/pro';
import { FOR_WHO, KID_EVENTS, kidsFor, readWhoOf, shiftDay } from '../src/services/pickArgs';
import type { Jia } from '../src/services/jia';
import { SetSwitch } from '../src/ui/JiaCard';
import type { AlmanacZonghe } from '../src/domain/almanacShared';
import { toolsSrc } from './toolsSrc';

const json = (f: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));
const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');

describe('K3 安葬：靠「破土」记的一票如实写', () => {
  // 1.28.0（D-0024 第 3 点）：只写破土的不再算说可以安葬
  it('2027-01-15 安葬：书里只写宜破土的，注明没写「安葬」、不算说可以', () => {
    const books = duizhaoOf('2027-01-15', 'anzang').books;
    expect(books.filter((b) => b.verdict === '宜' && b.hits.every((h) => !h.includes('安葬')))).toEqual([]);
    const bs = books.filter((b) => b.note?.includes('没写「安葬」'));
    expect(bs.length).toBeGreaterThan(0);
    for (const b of bs) expect([b.verdict, b.note]).toEqual(['未提', expect.stringMatching(/没写「安葬」，不能算它说可以安葬$/)]);
  });
  it('真写了安葬的书不加这句；斩草破土本身不加', () => {
    for (const d of ['2027-01-15', '2027-03-06']) {
      for (const b of duizhaoOf(d, 'anzang').books) if (b.hits.some((h) => h.includes('安葬'))) expect(b.note ?? '').not.toMatch(/没写「安葬」/);
      for (const b of duizhaoOf(d, 'pochou').books) expect(b.note ?? '').not.toMatch(/没写「安葬」/);
    }
  });
});

describe('K4 时段里没有能用时辰的「平」', () => {
  const z = (why: string[]): AlmanacZonghe => ({ tier: '平', key: [], yes: ['玉匣记'], no: [], dengdi: '上次', why, base: '上吉', mapped: true } as unknown as AlmanacZonghe);
  it('排序参考不再接「照常可以办」（k6 1/23）', () => {
    const a = plainZonghe(z(['说宜：玉匣记；说忌：无', '协纪宜忌等第：上次（劫煞）', '这件事的时段里没有能用的时辰，最多算「平」'])).lines.join('\n');
    expect(a).toMatch(/排序参考/);
    expect(a).not.toMatch(/照常可以办/);
    const b = plainZonghe(z(['说宜：玉匣记；说忌：无', '协纪宜忌等第：上次（劫煞）'])).lines.join('\n');
    expect(b).not.toMatch(/照常可以办/); // fix16 B3-02：能办的日子也不说
  });
  it('选日子：日历上标平、不列进候选的日子，手机上也说一句（不用手机上隐藏的 alm-calnote-ping）', () => {
    const s = pickSource;
    expect(s).toMatch(/className="alm-calnote-nohour"/);
    expect(src('src/app.css')).not.toMatch(/alm-calnote-nohour/);
  });
  it('宜栏标的「不太合适」和下面「按某处另算」一样，不再把从哪件事进来的那件列进去', () => {
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/mineLess\([^)]*\)\)(, fineYi)?\)\.filter\(\(x\) => !jt \|\| x !== eventLabel\(event\)\)/); // 合并 jt4 J9：mineLess 多一个 fineYi 参数
  });
});

describe('K9 免费预告、合婚', () => {
  it('免费预告不说「七部古书」', () => {
    expect(pickSource).not.toMatch(/七部古书合看/);
    expect(toolsSrc()).not.toMatch(/七部古书合看/);
  });
  it('手填两人生日（没说已婚）也不写「中下」这类等级字眼', () => {
    const r = hehun({ y: 1993, m: 3, d: 2 }, { y: 1995, m: 6, d: 18 }, tables, 2026, '2026-12-11');
    expect(r.summary).toContain('合起来看：');
    expect(r.summary).not.toMatch(/合起来看：(上等|中上|中等|中下|下等)/);
  });
});

describe('K11 为谁办', () => {
  beforeEach(() => localStorage.clear());
  const today = '2026-12-11';
  const jia: Jia = { name: '我们家', single: true, birth: '1990-01-01', kids: [{ name: '二宝', birth: '2027-03-01' }, { name: '糯米', birth: '2026-11-14' }] } as Jia;
  it('穿耳洞改成可选自己或已出生的孩子；还没出生的孩子不拿来挑（满月酒、剃胎头照旧按预产期）', () => {
    expect(KID_EVENTS.has('chuaner')).toBe(false);
    expect(FOR_WHO.has('chuaner')).toBe(true);
    expect(kidsFor(jia, 'chuaner', today).map((k) => k.name)).toEqual(['糯米']);
    expect(kidsFor(jia, 'duanru', today).map((k) => k.name)).toEqual(['糯米']);
    expect(kidsFor(jia, 'manyue', today).map((k) => k.name)).toEqual(['二宝', '糯米']);
  });
  it('看病选了孩子，换到理发不跟过去；选的是自己照样跟过去', () => {
    localStorage.setItem('huangli.who:我们家:*', JSON.stringify('午'));
    expect(readWhoOf(jia, 'titou')).toBeNull();
    localStorage.setItem('huangli.who:我们家:*', JSON.stringify('self'));
    expect(readWhoOf(jia, 'titou')).toBe('self');
  });
  it('大人理发 12-13（初五）不出「初五剃胎头」提醒；剃胎头照旧不宜', () => {
    expect(judgeAs('titou', '2026-12-13').cautions.join('|')).not.toMatch(/剃胎头/);
    expect(judgeAs('titai', '2026-12-13').ji[0]).toMatch(/^初五日剃胎头/);
  });
});

describe('K15 百日', () => {
  it('满月酒日历上的百日和日课单同一天（出生第 100 天）', () => {
    expect(shiftDay('2026-11-14', 99)).toBe(babyDays({ zhuBirth: '2026-11-14', zhuTime: '', zhuTz: '' } as never)!.bairi);
    expect(shiftDay('2026-11-14', 99)).toBe('2027-02-21');
    expect(pickSource).toMatch(/c\.date === bairi \? '百日'/);
  });
});

describe('K16 多套我家', () => {
  beforeEach(() => localStorage.clear());
  const put = (n: number) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: Array.from({ length: n }, (_, i) => ({ name: `第${i + 1}套`, single: true, birth: '2000-08-15' })) }));
  it('两套仍是两个按钮；三套以上是一个下拉，不再一排按钮', () => {
    put(2);
    const { unmount } = render(<SetSwitch onAdd={() => undefined} />);
    expect(screen.getByRole('button', { name: '第2套' })).toBeTruthy();
    unmount();
    put(5);
    render(<SetSwitch onAdd={() => undefined} />);
    const sel = screen.getByRole('combobox') as HTMLSelectElement;
    expect(sel.options.length).toBe(5);
    expect(screen.queryByRole('button', { name: '第2套' })).toBeNull();
    fireEvent.change(sel, { target: { value: '2' } });
    expect(JSON.parse(localStorage.getItem('huangli.jia.v2')!).cur).toBe(2);
  });
});

