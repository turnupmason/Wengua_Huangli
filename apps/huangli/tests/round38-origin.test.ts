/** 发出去的地址（复制文字、分享图二维码、日历）一律走 shareBase()：App 里 location.origin 是 capacitor://localhost，别人点不开（D-0047，第 1 组第三轮）。 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));

it('src 里只有登录回跳那一处用 location.origin', () => {
  const hit = walk('src').filter((f) => /location\.origin/.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))).map((f) => f.replace(/\\/g, '/'));
  expect(hit).toEqual(['src/services/accounts.ts']);
});
