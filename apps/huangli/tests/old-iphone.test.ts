/** App 支持到 iOS 15：iOS 16.4 以前的 Safari 不认「(?<=」「(?<!」，正则里写了它的文件整个打不开（首页也在内，2026-12-24 查出 30 处）。 */
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { cutAfter } from '../src/domain/cutAfter';

const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? files(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []));
/** 只在构建典籍资料、服务器上用的两个。 */
const SERVER = /dianji(Clean|Draft)\.ts$/;
const code = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/rx\(String\.raw`[^`]*`\)/g, '');

it('页面用的代码里没有老 iPhone 不认的正则', () => {
  const src = files('src').filter((f) => !SERVER.test(f));
  expect(src.length).toBeGreaterThan(150);
  // const QIN 是给 rx() 拼的一段字
  expect(src.filter((f) => /\(\?<[=!]/.test(code(f).replace(/^const (QIN|rx) = .*$/gm, ''))), '改用 domain/cutAfter.ts，或把前一个字一起认出来').toEqual([]);
  expect(src.filter((f) => /from '[^']*dianji(Clean|Draft)'/.test(code(f)))).toEqual([]);
});

it('cutAfter 和「(?<=。)」断得一样', () => {
  for (const s of ['', '。', '甲。', '甲。乙', '甲，乙；丙。', '。。甲', '甲乙']) for (const m of ['。', '，；']) expect(cutAfter(s, m), `${s}|${m}`).toEqual(s.split(new RegExp(`(?<=[${m}])`)));
});

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
it('老 iPhone 上解梦照样能查：认不得的规则去掉「前面不能是…」再用', async () => {
  const Real = RegExp;
  vi.stubGlobal('RegExp', new Proxy(Real, { construct(T, [p, f]: [string, string?]) { if (/\(\?<[!=]/.test(String(p))) throw new SyntaxError('invalid group specifier name'); return new T(p, f); } }));
  vi.resetModules();
  const { dreamHead, dreamThemes, knownGone, themeSay } = await import('../src/domain/dreamPlain');
  const top = (q: string) => dreamThemes(q)[0]?.word;
  expect([top('梦见牙掉了'), top('梦见自己飞起来了'), top('梦见外婆去世'), top('梦见找到了钥匙'), top('梦见一只猫')]).toEqual(['掉牙', '飞起来', '外婆去世', '找到了', '猫']);
  for (const q of ['梦见妈妈和爸爸吵架', '梦见朋友结婚', '梦见着火', '梦见爷爷对我笑']) { const l = dreamThemes(q); expect(dreamHead(q, l), q).toMatch(/^梦见/); themeSay(l); knownGone(q, ['梦见去世的爷爷']); }
});
