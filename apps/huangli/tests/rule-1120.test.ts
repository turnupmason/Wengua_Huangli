/**
 * yuxiaji-compat@1.12.0（ZHENGLI 11.3，24 个新入口，日表出《鳌头通书》；规则记录 docs/rules/R-YXJ-1C0-001.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dayFacts, judge } from '../server/yuxiaji';
import { EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS } from '../src/domain/almanacShared';

const has = (xs: string[], s: string) => xs.some((x) => x.includes(s));
const days = (y: number) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10));
const find = (pred: (d: string) => boolean, y = 2027) => days(y).find(pred)!;
const NEW = ['jisi', 'saomu', 'chuhuo', 'chaiwu', 'muyu', 'yanke', 'chengfu', 'gaizang', 'yangzi', 'jiebai', 'susong', 'xiuqiao', 'nibi', 'zhuanglian', 'kezhang', 'zuolan', 'zaochuang', 'shezhai', 'jiaoniu', 'chuanniu', 'jiaomaju', 'yangzhan', 'shixin', 'zaihua'] as const;

describe('数据副本与 docs/sources/data 一致', () => {
  for (const f of ['B013-v3-jiri.json', 'B013-v4-jiri.json', 'B013-v5-jiri.json'])
    it(f, () => expect(readFileSync(resolve('server/data', f), 'utf8')).toBe(readFileSync(resolve('../../docs/sources/data', f), 'utf8')));
});

describe('24 个新入口', () => {
  it('都在入口表与分组里，且 2027 年各有可用日', () => {
    const grouped = new Set([...EVENT_GROUPS.flatMap((g) => g.ids), ...HIDDEN_EVENTS]); // 牛马羊四项不显示（创始人 2026-12-07）
    for (const id of NEW) {
      expect(EVENT_LIST.some((e) => e.id === id), id).toBe(true);
      expect(grouped.has(id), id).toBe(true);
      expect(days(2027).some((d) => judge(id, d).level !== '忌'), id).toBe(true);
    }
  });
  it('拆屋：表内除日为上吉；正四废为忌', () => {
    const d = find((x) => dayFacts(x).jianchu === '除' && judge('chaiwu', x).level !== '忌');
    expect(judge('chaiwu', d).level).toBe('上吉');
    const sf = find((x) => judge('chaiwu', x).ji.some((j) => j.startsWith('正四废日')));
    expect(judge('chaiwu', sf).level).toBe('忌');
  });
  it('诉讼：制日注明上讼下；癸日忌；带民俗参考声明', () => {
    const d = find((x) => has(judge('susong', x).reasons, '制日'));
    expect(has(judge('susong', d).cautions, '仅作民俗参考')).toBe(true);
    expect(judge('susong', find((x) => dayFacts(x).gan === '癸')).level).toBe('忌');
  });
  it('教马驹：书中正月注「无吉日」，正月全为忌并提示', () => {
    const d = find((x) => dayFacts(x).monthNo === 1);
    expect(judge('jiaomaju', d).level).toBe('忌');
    expect(has(judge('jiaomaju', d).cautions, '本月无教马驹吉日')).toBe(true);
  });
  it('收养：人隔日为忌', () => {
    const d = find((x) => judge('yangzi', x).ji.some((j) => j.startsWith('人隔日')));
    expect(judge('yangzi', d).level).toBe('忌');
  });
});
