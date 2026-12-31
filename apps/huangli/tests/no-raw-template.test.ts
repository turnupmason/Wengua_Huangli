import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// 反引号写成单引号，屏上就印出「${…}」（盲审七收尾：YearResults 丧事那句）
it('单引号里不许有 ${…}', () => {
  const files = readdirSync('src', { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f));
  const bad = files.flatMap((f) => readFileSync(join('src', f), 'utf8').split('\n').flatMap((l, i) => (/[?:(,=+] ?'[^'`\n]*\$\{[^'`\n]*'/.test(l) ? [`${f}:${i + 1}`] : [])));
  expect(files.length).toBeGreaterThan(100);
  expect(bad).toEqual([]);
});
