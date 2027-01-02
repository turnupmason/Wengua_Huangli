/**
 * fix14 pk5 K1、K18（第七轮 x7 x13 x18；k8 x17）。K1 1.28.0 起改为记票（D-0024 第 2 点，基线测试另管）。
 * K1：《董公》干支细判点名不宜（或诸事不利）却没算票的日子，选日子不再说「没说到」「其余几部没有提到」。
 * K18：新安葬逢年克山家是不选（D-0019 第 7 条，封顶凶）：顶上、日历上方、详情同一叫法、同一后果；阴府太岁才是降一等。
 */
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { duizhaoOf, dongXi } from '../server/duizhao';
import { zongheOf } from '../server/zonghe';
import { dayFacts, judge } from '../server/yuxiaji';
import { eventMonth } from '../server/almanac';
import { plainVotes, plainXz } from '../src/domain/plain';
import { BOOK_DAY_TABLES, bookDay } from '../src/domain/bookDay';
import { zangRunsSay, zangYearRuns } from '../src/ui/PickView';
import type { EventId } from '../src/domain/almanacShared';

const zOf = (date: string, ev: EventId) => {
  const f = dayFacts(date);
  return zongheOf(date, ev, judge(ev, date, undefined, f).level, f, duizhaoOf(date, ev, f));
};

describe('K1 董公干支细判', () => {
  // 1.28.0（D-0024 第 2 点）起细判点名的事、「诸事」「百事」忌记票（原来只如实写出、不算票）
  it('2027-01-14 搬家：细判「入宅不宜」，1.28.0 起记一票说不宜，次吉→平', () => {
    const dong = duizhaoOf('2027-01-14', 'banjia').books.find((b) => b.id === 'dong')!;
    expect(dong.verdict).toBe('忌');
    expect(dong.xi).toBeUndefined();
    expect(dong.hits[0]).toMatch(/^干支细判：/);
    expect(dong.note).toContain('入宅、定磉拴架不宜');
    expect(dong.note).toContain('所以算不宜');
    const z = zOf('2027-01-14', 'banjia');
    expect(z.tier).toBe('平'); // 1.43.0：「天宁」算一票宜，二宜一忌（原来一宜一忌是凶）
    expect(z.no).toEqual(['董公选择日要览']);
    const s = plainVotes(z);
    expect(s).not.toContain('没有提到');
    expect(s).not.toContain('没算票');
  });
  it('2026-12-23 签约：细判「诸事不利」记一票说不宜', () => {
    const dong = duizhaoOf('2026-12-23', 'qiyue').books.find((b) => b.id === 'dong')!;
    expect(dong.verdict).toBe('忌');
    expect(dong.note).toContain('「诸事不利」');
    expect(zOf('2026-12-23', 'qiyue').no).toContain('董公选择日要览');
  });
  it('细判逐句判宜忌：宜的那句算宜、不宜的那句算忌；凶类细判不算宜', () => {
    const d = { xi: '天德、福星盖照；宜安葬、还福愿、出行、开张、参官见贵；不宜起造、婚姻嫁娶', xl: '吉' };
    expect(dongXi('anzang', d)).toEqual({ v: '宜', named: true });
    expect(dongXi('chuxing', d)).toEqual({ v: '宜', named: true });
    expect(dongXi('jiaqu', d)).toEqual({ v: '忌', named: true });
    expect(dongXi('qiyue', d)).toBeNull();
    expect(dongXi('anzang', { xi: '比和之日，只宜埋葬，然月建上凶', xl: '不可用' })).toBeNull();
    expect(dongXi('qiyue', { xi: '煞入中宫，百事大凶', xl: '大凶' })).toEqual({ v: '忌', named: true });
  });
  it('细判和逐日表一致、或这件事没说到的，不加说明', () => {
    const dong = duizhaoOf('2027-01-14', 'qiyue').books.find((b) => b.id === 'dong')!;
    expect(dong.xi).toBeUndefined();
    expect(zOf('2027-01-14', 'qiyue').unvoted).toBeUndefined();
  });
  it('古书论日：董公说不好时用「书里还说」，不用「不过」（x18 文字 6）', () => {
    const tables = Object.fromEntries(BOOK_DAY_TABLES.map((p) => [basename(p), JSON.parse(readFileSync(resolve('../../docs', p), 'utf8'))]));
    const dong = bookDay(2026, 12, 23, tables).find((e) => e.book === '《董公选择日要览》')!;
    expect(dong.plain).toContain('董公说这天不好，书里还说「诸事不利」');
  });
});

describe('K18 葬事坐山整年的讲究', () => {
  const zhu = { fen: '癸', wang: '戊寅' };
  it('坟坐癸山 2027-02-23：年克山家新安葬不选（等级照旧为凶），详情不说「降一等」', () => {
    const m = eventMonth('2027-02', 'anzang', undefined, zhu);
    const d = m.days.find((x) => x.date === '2027-02-23')!;
    expect(d.zonghe!.tier).toBe('凶');
    const v = d.zonghe!.xz!.veto.find((x) => x.includes('年克山家'))!;
    expect(v).toBe('房子坐向（癸山）今年逢年克山家（丁未年）：新安葬不选');
    const t = plainXz(v, false, true);
    expect(t).toContain('碰上「年克山家」不做新安葬，在这处坟地安葬，哪天都是「凶」或更差');
    expect(t).not.toContain('降一等');
    // 立春前（丙午年）只有阴府太岁是降一等：说明只写阴府，不把年克说成「稍有不利」
    const n = m.days.find((x) => x.date === '2027-02-01')!.zonghe!.xz!.notes.find((x) => x.includes('稍有不利'))!;
    expect(n.startsWith('阴府太岁：')).toBe(true);
    expect(plainXz(n, false, true)).toMatch(/^「阴府太岁」各书说法不一/);
    // 顶上、日历上方同一句：按立春分两年、各写后果
    expect(zangRunsSay(zangYearRuns(m.days))).toBe('（丙午年，2月1日到2月3日）犯三煞（不选，再好也只算凶）、阴府太岁（降一等）；（丁未年，2月4日起）犯年克山家（新安葬不选，再好也只算凶）');
  });
  it('坟坐子山 2027 整年挑不出：页面说出原因（丁未年年克山家，新安葬不选）', () => {
    const m = eventMonth('2027-03', 'anzang', undefined, { fen: '子', wang: '戊寅' });
    expect(m.days.every((x) => x.zonghe!.tier === '凶' || x.zonghe!.tier === '大凶')).toBe(true);
    expect(zangRunsSay(zangYearRuns(m.days))).toBe('丁未年犯年克山家（新安葬不选，再好也只算凶）');
  });
  it('修坟改葬逢年克仍是降一等（D-0019 第 7 条只管新安葬）', () => {
    const m = eventMonth('2027-03', 'gaizang', undefined, { fen: '子', wang: '戊寅' });
    expect(zangRunsSay(zangYearRuns(m.days))).toBe('丁未年犯年克山家（降一等）');
    const minor = m.days[0].zonghe!.xz!.minor.find((x) => x.includes('年克'))!;
    expect(minor).toBe('房子坐向（子山）今年逢年克山家（丁未年）');
    expect(plainXz(minor, false, true)).toContain('在这处坟地安葬、修坟的事都降一等');
  });
});
