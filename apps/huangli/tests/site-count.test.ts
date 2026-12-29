/**
 * 官网介绍页 site/huangli/index.html 里写的「N 件事」要和 App 选日子能选的件数（PICK_COUNT）一致：
 * 1.28.0 加了入殓、出殡、百日宴后，页首和描述还写 105，下面写 108（2026-12-13 自查发现）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { PICK_COUNT } from '../src/domain/almanacShared';

it('介绍页每处「N 件事」都等于 App 能选的件数', () => {
  const html = readFileSync(resolve('../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');
  const ns = [...html.matchAll(/(\d+) 件事/g)].map((m) => Number(m[1]));
  expect(ns.length).toBeGreaterThan(0);
  expect(new Set(ns)).toEqual(new Set([PICK_COUNT]));
});

/** 2026-12-15 全面检查：介绍页「N 部典籍」与各门类部数、古籍／当代部数，按典籍书目（dianjiBooks）现算（原写五十二部，书目已 57 部）。 */
it('介绍页典籍部数与书目一致', async () => {
  const { BOOKS } = await import('../src/domain/dianjiBooks');
  const html = readFileSync(resolve('../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');
  const all = Object.values(BOOKS);
  const n = (fields: string[]) => all.filter((b) => fields.includes(b.field)).length;
  const CN = '零一二三四五六七八九';
  const cn = (x: number) => (x >= 20 ? CN[Math.floor(x / 10)] : '') + (x >= 10 ? '十' : '') + (x % 10 ? CN[x % 10] : '');
  expect(html).toContain(`<span class="nw">${cn(all.length)}部典籍，</span>`); // 2026-12-24 典籍单独成一节，标题里写
  expect(html).toContain(`App 的「典籍」里收了${cn(all.length)}部`);
  expect(html).toContain(`${all.length} 部典籍可读`);
  expect(html).toContain(`择日通书 ${n(['zeri'])} 部`);
  expect(html).toContain(`天文历算 ${n(['tianwen'])} 部`);
  expect(html).toContain(`六壬、奇门 ${n(['liuren', 'qimen'])} 部`);
  expect(html).toContain(`运气、岁时、民俗、解梦 ${n(['yunqi', 'suishi', 'minsu'])} 部`);
  expect(html).toContain(`起名 ${n(['qiming'])} 部`);
  expect(html).toContain(`八字、合婚、风水等 ${n(['bazi', 'fengshui', 'qinxing', 'xiangshu', 'daojiao', 'riben'])} 部`);
  const modern = all.filter((b) => b.era.startsWith('当代')).length;
  expect(html).toContain(`其中古籍 ${all.length - modern} 部、当代著作 ${modern} 部`);
  // 门类都算进去了（新加门类要在介绍页归一类）
  expect(new Set(all.map((b) => b.field))).toEqual(new Set(['zeri', 'tianwen', 'liuren', 'qimen', 'yunqi', 'suishi', 'minsu', 'qiming', 'bazi', 'fengshui', 'qinxing', 'xiangshu', 'daojiao', 'riben']));
});
