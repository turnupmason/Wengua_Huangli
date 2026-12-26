// @vitest-environment node
/** 复制出处说「引号里是原书字句」的九部：讲解篇里的长引文，每一小句都真在收录的原书里（r28k-1）。 */
import { expect, it } from 'vitest';
import { docsFiles } from '../scripts/docsFiles';
import { ORIGINAL_BOOKS } from '../src/domain/dianji';
import { toJian } from '../src/domain/fanti';

const han = (s: string) => toJian(s).replace(/[^\p{Script=Han}]/gu, '');
it.each(Object.keys(ORIGINAL_BOOKS))('%s', async (id) => {
  const own = (await docsFiles.list()).map((f) => f.path).filter((p) => p.includes(id) && p !== `dianji/${id}.md`), all = han((await Promise.all(own.map((p) => docsFiles.read(p)))).join('\n'));
  const long = [...(await docsFiles.read(`dianji/${id}.md`)).matchAll(/「((?:[^「」\n]|「[^「」\n]*」)*)」/g)].map((m) => m[1]).filter((x) => han(x).length > 7);
  expect(long.flatMap((x) => x.split(/[^\p{Script=Han}]+/u)).filter((x) => x && !all.includes(han(x)))).toEqual([]);
}, 60000);
