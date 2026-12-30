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
  expect(html).toContain(`古籍 ${all.length - modern} 部逐卷整理`);
  expect(html).toContain(`当代著作 ${modern} 部只转述要点`);
  const { ORIGINAL_BOOKS } = await import('../src/domain/dianji');
  expect(html).toContain(`其中 ${Object.keys(ORIGINAL_BOOKS).length} 部能读原书字句`);
  // 门类都算进去了（新加门类要在介绍页归一类）
  expect(new Set(all.map((b) => b.field))).toEqual(new Set(['zeri', 'tianwen', 'liuren', 'qimen', 'yunqi', 'suishi', 'minsu', 'qiming', 'bazi', 'fengshui', 'qinxing', 'xiangshu', 'daojiao', 'riben']));
});

/** 2026-12-29：介绍页「平常不容易见到的几部」写的底本，照书目的 era、edition，不许写得比书目多。 */
it('介绍页列的稀见底本与书目一致', async () => {
  const { BOOKS } = await import('../src/domain/dianjiBooks');
  const html = readFileSync(resolve('../../site/huangli/index.html'), 'utf8');
  const rows = [.../<div class="tools rare">([\s\S]*?)<\/div>/.exec(html)![1].matchAll(/\?b=(B\d+)"><b>(《[^》]+》)[^<]*<\/b>([^<]*)</g)];
  expect(rows).toHaveLength(6);
  const must: Record<string, string[]> = { B102: ['崇祯', '1636', '三十四卷'], B079: ['成化八年（1472）', '残', '朱权'], B098: ['崇祯十年（1637）', '国家图书馆藏', '第一册'], B066: ['线装刻本', '咸丰十年（1860）', '编', '速查本'], B072: ['日本刻本', '上册', '安倍晴明'], B101: ['清', '京都大学', '七言'] };
  for (const [, id, title, say] of rows) {
    const b = BOOKS[id];
    expect(b.title).toBe(title);
    for (const w of must[id]) { expect(say, `${id} 介绍页`).toContain(w); expect(b.era + b.edition + b.author + b.about, `${id} 书目`).toContain(w); }
  }
  expect(html.replace(/<!--[\s\S]*?-->/g, '')).not.toMatch(/手抄/);
});
