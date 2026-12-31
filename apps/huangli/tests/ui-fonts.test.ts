/** 自带宋体：iPhone 的 WebKit 碰到这一档缺的字，会从同一家族别的粗细里借，一句里忽粗忽细（2026-12-24：「吃饭」的「吃」、「看病」的「病」）。 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { EVENTS } from '../server/yuxiaji';
import { toFanFor } from '../src/domain/fanti';

const css = ['src/app.css', 'src/redesign.css', 'src/almanac.css', 'src/dianji.css', 'src/account.css', 'src/ui/pick.css', 'src/ui/next.css', 'src/ui/pro.css', 'src/ui/feel.css', 'src/ui/AccountContent.css', 'src/ui/day-detail.css'].map((f) => [f, readFileSync(f, 'utf8')] as const);

describe('宋体', () => {
  it('正文和标题两档收一样的字；首页走一遍收来的字、头一句那几份文件里写到的字都在（改了头一句的话，要重跑 scripts/build-ui-fonts.py）', () => {
    const run = (py: string) => execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-X', 'utf8', '-c', py], { encoding: 'utf8' });
    let out = '';
    try { out = run("from fontTools.ttLib import TTFont\nprint('|'.join(''.join(map(chr,sorted(TTFont(f'src/fonts/ui-{w}.woff2').getBestCmap()))) for w in (400,600)))"); } catch { return; } // 没装 fonttools 的机器（云端）跳过，本机重建字体时必跑
    const [a, b] = out.replace(/\r?\n$/, '').split('|');
    expect(a).toBe(b);
    const walked: string = JSON.parse(readFileSync('scripts/ui-font-chars.json', 'utf8'));
    expect([...walked].filter((c) => !a.includes(c)).join('')).toBe('');
    const files = /for f in \(([^)]+)\)/.exec(readFileSync('scripts/build-ui-fonts.py', 'utf8'))![1].match(/\w+/g)!;
    const lead = files.flatMap((f) => readFileSync(`src/domain/${f}.ts`, 'utf8').replace(/\/\*[\s\S]*?\*\/|(?:^|\s)\/\/.*$/gm, '').match(/[\u4e00-\u9fff]/g) ?? []);
    expect([...new Set(lead)].filter((c) => !a.includes(c)).join('')).toBe('');
  });

  it('繁体标题一行都是宋体：事名、推算名、典籍各级标题转成繁体，每个字都在自带的字体里（改了字表照 scripts/fan-rare-chars.ts 头上那行重建）', () => {
    let out = '';
    try { out = execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-X', 'utf8', '-c', "from glob import glob\nfrom fontTools.ttLib import TTFont\nfor g in ('public/assets/fan-400-*.woff2','public/assets/fan-600-*.woff2','src/fonts/fan-book.woff2','node_modules/@fontsource/noto-serif-sc/files/*-600-normal.woff2'): print(''.join(sorted({chr(c) for f in glob(g) for c in TTFont(f).getBestCmap() if 0x3400<=c<=0x9fff})))"], { encoding: 'utf8', maxBuffer: 1e7 }); } catch { return; }
    const [a, b, book, sc] = out.split(/\r?\n/);
    expect(a).toBe(b);
    const han = (xs: string[]) => [...new Set((['tw', 'hk'] as const).flatMap((r) => xs.flatMap((x) => [...toFanFor(r)(x)])))].filter((c) => /[\u3400-\u4dbf\u4e00-\u9fff]/.test(c));
    expect(han([...EVENTS.map((e) => e.label), ...[...readFileSync('src/ui/dianji/toolList.ts', 'utf8').matchAll(/label: '([^']+)'/g)].map((m) => m[1])]).filter((c) => !a.includes(c)).join('')).toBe('');
    const heads = readdirSync('../../docs/dianji').filter((f) => f.endsWith('.md')).flatMap((f) => readFileSync(`../../docs/dianji/${f}`, 'utf8').match(/^#+ .*$/gm) ?? []);
    expect(han(heads).filter((c) => !(a + book + sc).includes(c)).join('')).toBe('');
    expect(readFileSync('src/app.css', 'utf8')).toMatch(/:lang\(zh-Hant\)[^{]*\{\s*--hd: [^;]*'Songti TC'[^;]*'WG Fan', 'Noto Serif SC', 'WG Fan Book'/);
  }, 60_000);

  it('宋体的字不写 700 以上：特粗那份只有数字和宜忌', () => {
    const bad = css.flatMap(([f, s]) => [...s.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, , b]) => /font: *(7|8|9)00[^;]*var\(--hd\)/.test(b) || (/font-family: *var\(--hd\)/.test(b) && /font-weight: *(7|8|9)00/.test(b))).map(([, sel]) => `${f} ${sel.trim().slice(-60)}`));
    expect(bad).toEqual([]);
  });
});
/** 字体重做一次就改一次名：样式里写了新名、文件没提交，线上标题会退回黑体（2026-12-31 漏过一次）。 */
it('页面和样式里点名的字体文件都在', () => {
  const names = ['src/serif-fan.css', 'server/zeri.ts', '../../site/huangli/index.html'].flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/(?:fan-[46]00|topic|heading|dot)-[0-9a-f]{8,10}\.woff2/g)].map((m) => m[0]));
  expect(new Set(names).size).toBeGreaterThan(3);
  expect([...new Set(names)].filter((n) => !existsSync(`public/assets/${n}`) && !existsSync(`../../site/huangli/${n}`))).toEqual([]);
});
