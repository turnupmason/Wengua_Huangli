/**
 * 数据去向（2026-12-15 全面检查）：录进来的数据都有去处，没有「录了没人用」的。
 * - server/data 每个文件都有代码 import（判定、今日资料、时辰等）。
 * - docs/sources/data 顶层的机读表：B编号、qiming- 开头的进典籍页「数据」（server/knowledge.ts 收），
 *   其余文件必须在下面 NOT_IN_APP 写明为什么不进 App（底稿、生成脚本、只作估算）。新加一份既不进 App 又没写原因的，这里报出来。
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const code = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? code(path.join(d, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [readFileSync(path.join(d, e.name), 'utf8')] : []));
const SRC = [...code('server'), ...code('src'), ...code('worker'), ...code('scripts')].join('\n');

const NOT_IN_APP: Record<string, string> = {
  'duizhao-720.json': 'server/data/duizhao-720.json 的底稿副本（tests/duizhao.test.ts 核两份逐字节相同）',
  'duizhao_build.py': '生成 duizhao-720 的脚本',
  'kuochong-720.json': '综合评级扩充候选，文件头写明「只作估算，不进 App」',
  't2s_terms.py': '繁简对照的整理脚本',
};

describe('数据去向', () => {
  it('server/data 每个文件都有代码在用', () => {
    const unused = readdirSync('server/data').filter((f) => !SRC.includes(`data/${f}`));
    expect(unused).toEqual([]);
  });
  it('docs/sources/data 顶层文件：进典籍页数据，或写明不进 App 的原因', () => {
    const dir = path.resolve('../../docs/sources/data');
    const top = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
    const served = (f: string) => /^(B\d{3}|qiming-)/.test(f);
    const orphan = top.filter((f) => !served(f) && !(f in NOT_IN_APP));
    expect(orphan).toEqual([]);
    // 写了原因的文件要还在（删了就把这条也删掉）
    for (const f of Object.keys(NOT_IN_APP)) expect(top, f).toContain(f);
  });
});
