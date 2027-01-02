/** 盲测九乙解梦半对的八句：重点那半句也要解到；老书没说到的不写「算好还是不好」那一行。 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { dreamText } from '../src/domain/dream';
import { dreamThemes, dreamTitle, oldOf } from '../src/domain/dreamPlain';
import { mlClean, type MenglinData } from '../src/domain/menglin';

const D = (f: string) => JSON.parse(readFileSync(`../../docs/sources/data/${f}`, 'utf8'));
const ML = mlClean(D('B102-menglin-jiemeng.json') as MenglinData).entries, ZG = D('B097-zhougong.json').entries, BH = D('B097-zhougong-baihua.json').baihua;
const dream = (s: string) => { const q = dreamText(s), t = dreamThemes(q); return { title: dreamTitle(q, t, s), head: t[0]?.t.head ?? '', old: oldOf(q, t, ML, ZG, BH).old }; };

it.each([
  ['梦见一只黑猫盯着我看', /留意你/], ['梦到结婚了但是新郎不认识', /没底/], ['梦见有人敲门不敢开', /找上来/], ['梦见坐船过河', /下一段/],
  ['梦见鞋子少了一只', /差一样/], ['梦见杀鸡', /下不了手/], ['梦见桥断了', /走不过去/], ['梦见电脑蓝屏 论文没了', /白干/],
])('%s', (q, head) => { const r = dream(q); expect(r.head).toMatch(head); if (!/过河/.test(q) /* 老书真有这一条 */) expect(r.old.good).toBe(''); });
it('同一样东西、没有那个情形的，照旧', () => {
  for (const [q, h] of [['梦见一只黑猫', /自在/], ['梦见结婚', /往后的日子/], ['梦见过桥', /下一段/], ['梦见新鞋子', /合不合适/], ['梦见手机', /断了联系/], ['梦见桥塌了', /./]] as const) expect(dream(q).head, q).toMatch(h);
});
it('老书没说到的，那一行空着', () => { expect(dream('梦见电脑蓝屏').old.good).toBe(''); for (const q of ['梦见蛇', '梦见掉牙', '梦见抬棺材']) expect(dream(q).old.good, q).not.toMatch(/只写「[^」]*」，。|^$/); });
