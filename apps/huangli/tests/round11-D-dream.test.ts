// @vitest-environment node
/**
 * 解梦提速（第十一轮，新用户第一次解梦等太久）：《梦林玄解》拆成小份发（server/menglinPack.ts），答案要和拿整份算的逐条一样。
 * 梦的样子取自现有解梦测试里写的每一句，外加书里的检索词每 40 个抽一个。
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { MENGLIN_PART, packMenglin } from '../server/menglinPack';
import { handleKnowledgeRequest, resetKnowledgeIndex } from '../server/knowledge';
import { docsFiles } from '../scripts/docsFiles';
import { ML_PER, matchGande, matchMenglin, mlClean, mlEntries, mlFit, mlHitKeys, mlOrder, mlPartIds, mlPartOf, mlZheng, type DreamDay, type MenglinData, type MenglinEntry, type MlIdx, type MlMore, type MlPart } from '../src/domain/menglin';
import { dreamThemes, mlShow, mlSoft, mlWord, oldBooks } from '../src/domain/dreamPlain';
import { dreamText, matchZhougong, notChinese, type ZhougongEntry } from '../src/domain/dream';

const D = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const raw = D('B102-menglin-jiemeng.json') as MenglinData;
const whole = mlClean(raw);
const pack = JSON.parse(JSON.stringify(packMenglin(raw))) as Record<string, unknown>;
const idx = pack.idx as MlIdx, more = pack.more as MlMore, soft = pack.soft as string[];
const lite: MenglinEntry[] = mlEntries(idx).map((e, i) => ({ ...e, soft: soft[i] }));
const zheng = mlZheng(more.zheng);
const full = Object.fromEntries(Object.entries(pack).filter(([n]) => /^[ez]\d/.test(n)).flatMap(([n, l]) => mlPartIds(n, l as MlPart[])));
const zg = (D('B097-zhougong.json') as { entries: ZhougongEntry[] }).entries;
const baihua = (D('B097-zhougong-baihua.json') as { baihua: Record<string, string> }).baihua;
/** 写到解梦的测试里，引号里的每一句都当一个梦。 */
const dreams = [...new Set(readdirSync(__dirname).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(resolve(__dirname, f), 'utf8')).filter((t) => /matchMenglin|matchZhougong|dreamThemes|oldBooks|梦见……|matchDream/.test(t))
  .flatMap((t) => [...t.matchAll(/'([^'\n\\]{1,60})'/g)].map((m) => m[1])).filter((s) => /[一-鿿]/.test(s) && !/[<>{}$=]/.test(s) && !notChinese(s)))];
const words = [...new Set(raw.entries.flatMap((e) => e.k))].filter((_, i) => i % 40 === 0);
const days: DreamDay[] = [{ season: '冬', term: '冬至', gan: '甲', zhi: '子' }, { season: '春', term: '', gan: '丙', zhi: '寅' }, { season: '夏', term: '夏至', gan: '己', zhi: '酉' }, { season: '秋', term: '', gan: '壬', zhi: '辰' }];

describe('拆小前后逐条一样', () => {
  it('写了两样的，老书那行先说头一样（蛇在水里，说蛇，不说过河）', () => {
    const q = dreamText('梦见一条蛇在水里，我坐船过河');
    const say = oldBooks(q, dreamThemes(q), mlOrder(matchMenglin(whole.entries, q, 30), q).hits, matchZhougong(zg, q), baihua).say;
    expect(say).toContain('梦见蛇'); expect(say).not.toContain('过河');
  });
  it('每条梦象、梦徵、化解法、甘德图、自查：补齐以后和整份一个字不差', () => {
    const at = new Map(whole.entries.map((e, i) => [e, i]));
    expect(at.size).toBe(lite.length);
    whole.entries.forEach((e, i) => expect({ ...lite[i], ...full[`e${i}`], id: e.id, soft: mlSoft(e) }).toEqual({ ...e, soft: mlSoft(e) }));
    whole.zheng.forEach((z, i) => expect({ ...zheng[i], ...full[`z${i}`], id: z.id }).toEqual(z));
    expect({ rang: more.rang, zhun: more.zhun, gande: more.gande, check: idx.check }).toEqual({ rang: whole.rang, zhun: whole.zhun, gande: whole.gande, check: whole.check });
    expect(Object.keys(pack).every((n) => MENGLIN_PART.test(n))).toBe(true);
    expect(mlPartOf(`e${ML_PER}`)).toBe('e1');
  });
  it(`${dreams.length} 句梦、${words.length} 个检索词：对上哪几条、先后、摆哪两条、老书怎么说、甘德图都一样`, async () => {
    expect(dreams.length).toBeGreaterThan(300);
    const pos = new Map<object, number>([...whole.entries.map((e, i) => [e, i] as const), ...lite.map((e, i) => [e, i] as const), ...whole.zheng.map((e, i) => [e, i] as const), ...zheng.map((e, i) => [e, i] as const)]);
    const ids = (l: object[]) => l.map((e) => pos.get(e));
    let hit = 0, n = 0;
    for (const s of [...dreams, ...words]) {
      if (++n % 50 === 0) await new Promise((r) => setTimeout(r)); // 松一下手：几十秒不让出来，机器忙时 vitest 报「Timeout calling "onTaskUpdate"」
      const q = dreamText(s), seen = dreamThemes(q), zgHits = matchZhougong(zg, q);
      const run = (all: MenglinEntry[], zs: typeof zheng) => {
        const found = matchMenglin(all, q, 30), { hits, head } = mlOrder(found, q);
        return {
          found: ids(found), keys: found.map((e) => mlHitKeys(e, q)), hits: ids(hits), head: head && [pos.get(head), mlWord(head, q), head.jx],
          show: ids(mlShow(q, seen, hits)), soft: hits.map(mlSoft), old: oldBooks(q, seen, hits, zgHits, baihua), zheng: ids(matchMenglin(zs, q, 6).filter((z) => mlFit(z, q))),
        };
      };
      const a = run(whole.entries, whole.zheng);
      expect(run(lite, zheng), s).toEqual(a);
      for (const d of days) expect(matchGande(more.gande, q, d), s).toEqual(matchGande(whole.gande!, q, d));
      if (a.hits.length) hit++;
    }
    expect(hit).toBeGreaterThan(200);
  }, 240_000);
});

it('梦见猫头鹰，不当梦见猫（走查时撞见）', () => {
  for (const q of ['一只猫头鹰飞进房间', '被猫头鹰追']) expect(dreamThemes(q).map((x) => x.word).join(), q).not.toContain('猫');
  expect(dreamThemes('一只猫进了房间').map((x) => x.word)).toContain('猫');
});

describe('发多少', () => {
  it('出结论要的一份压缩后不超过 115 KB；原文一份不超过 60 KB', () => {
    const gz = (n: string) => gzipSync(JSON.stringify(pack[n])).length;
    expect(gz('idx')).toBeLessThan(115_000);
    expect(Math.max(...Object.keys(pack).filter((n) => /^[ez]\d/.test(n)).map(gz))).toBeLessThan(60_000);
  });
});

describe('/api/knowledge/menglin', () => {
  beforeAll(resetKnowledgeIndex);
  const call = (n: string) => handleKnowledgeRequest({ method: 'GET', path: '/api/knowledge/menglin', params: new URLSearchParams({ n }), authorization: null }, { files: docsFiles } as never);
  it('没登录也能取（解梦免费试 1 次）；只认这几个名字', async () => {
    expect((await call('idx')).body).toEqual(pack.idx);
    expect((await call('z0')).status).toBe(200);
    for (const n of ['', 'e999', '../built', 'idx.json']) expect((await call(n)).status, n).toBe(404);
  });
  it('线上读构建时拆好的 kb/menglin/', async () => {
    resetKnowledgeIndex();
    const pre = { built: async () => ({ index: { fields: [], docCount: 0 }, docs: [], data: [], titles: {}, bookOf: {} }), menglin: async (n: string) => ({ n }) };
    const a = await handleKnowledgeRequest({ method: 'GET', path: '/api/knowledge/menglin', params: new URLSearchParams({ n: 'soft' }), authorization: null }, { files: docsFiles, pre } as never);
    expect(a).toMatchObject({ status: 200, body: { n: 'soft' } });
    resetKnowledgeIndex();
  });
});
