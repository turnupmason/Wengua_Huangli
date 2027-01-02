/** 《周公解梦》疑似错字：原句不改，白话与匹配按校读（D-0019 追加确认；B097.md 第五节）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ZG_JIAO, ZG_UNCLEAR, matchZhougong, zgPlain, type ZhougongEntry } from '../src/domain/dream';

const all = (JSON.parse(readFileSync(resolve('../../docs/sources/data/B097-zhougong.json'), 'utf8')) as { entries: ZhougongEntry[] }).entries;
const byJu = new Map(all.map((e) => [e.ju, e]));

it('30 处都在数据里，原字确在原句中', () => {
  expect(Object.keys(ZG_JIAO).length + ZG_UNCLEAR.size).toBe(36);
  for (const [ju, [from]] of Object.entries(ZG_JIAO)) expect(byJu.get(ju)?.ju).toContain(from);
  for (const ju of ZG_UNCLEAR) expect(byJu.has(ju)).toBe(true);
});
it('白话按校读说，义不明的不解释；匹配认校读字', () => {
  expect(zgPlain(byJu.get('蛇蛟人主得大财')!)).toContain('得大财');
  expect(zgPlain(byJu.get('天愈铙益寿命吉')!)).toBe('这句有几个字意思不明，没法解释。');
  expect(matchZhougong(all, '梦见被蛇咬了').map((e) => e.ju)).toContain('蛇蛟人主得大财');
  expect(byJu.get('蛇蛟人主得大财')!.ju).toBe('蛇蛟人主得大财'); // 原句不改
});

it('J-17 第 216 条：「与人与斫」列义不明，旁注疑读，不写白话', () => {
  const e = { ju: '与人与斫大吉庆', xiang: '与人与斫', duan: '大吉庆' } as ZhougongEntry;
  expect(zgPlain(e)).toMatch(/^这句有几个字意思不明，没法解释（「与人与斫」多半是「与人相斫」/);
});
