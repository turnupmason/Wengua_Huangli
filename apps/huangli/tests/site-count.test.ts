/**
 * 官网介绍页 site/huangli/index.html 里写的「N 件事」要和 App 选日子能选的件数（PICK_COUNT）一致：
 * 1.28.0 加了入殓、出殡、百日宴后，页首和描述还写 105，下面写 108（2026-12-13 自查发现）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { PICK_COUNT } from '../src/domain/almanacShared';

it('介绍页每处「N 件事」都等于 App 能选的件数', () => {
  const html = readFileSync(resolve('../../site/huangli/index.html'), 'utf8');
  const ns = [...html.matchAll(/(\d+) 件事/g)].map((m) => Number(m[1]));
  expect(ns.length).toBeGreaterThan(0);
  expect(new Set(ns)).toEqual(new Set([PICK_COUNT]));
});
