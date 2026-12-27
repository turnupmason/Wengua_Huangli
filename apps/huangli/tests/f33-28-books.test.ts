/** iPhone 首版不列讲梦的书（D-0038「首版不含解梦」）：书单、链接、节气出处、检索都一样；网页照旧。 */
import type { DianjiIndex } from '../src/domain/dianji';
import { afterEach, describe, expect, it, vi } from 'vitest';

const load = async (app: string) => {
  vi.stubEnv('VITE_CALENDAR_ONLY', app); vi.resetModules();
  return { d: await import('../src/domain/dianji'), f: await import('../src/domain/flags'), j: await import('../src/domain/jieQuotes') };
};
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
const INDEX = { fields: [{ id: 'zeri', books: [{ id: 'B001' }, { id: 'B097' }] }, { id: 'minsu', books: [{ id: 'B101' }] }] } as unknown as DianjiIndex;

describe('首版不列梦书', () => {
  it('App：书单、「N 部」、书名链接、出处里都没有；没有哪个节是空的', async () => {
    const { d, f, j } = await load('1');
    expect([...f.HIDDEN_BOOKS].sort()).toEqual(['B086', 'B097', 'B101', 'B102']);
    expect(d.withoutBooks(INDEX, f.HIDDEN_BOOKS).fields.flatMap((x) => x.books).map((b) => b.id)).toEqual(['B001']);
    for (const n of ['《周公解梦》', '《梦林玄解》']) expect(d.bookHref(n)).toBeFalsy();
    expect(Object.entries(j.JIE).filter(([, q]) => !q.length)).toEqual([]);
  });
  it('网页：一部不少', async () => {
    const { d, f } = await load('');
    expect(f.HIDDEN_BOOKS).toEqual([]);
    expect(d.withoutBooks(INDEX, f.HIDDEN_BOOKS)).toEqual(INDEX);
    expect(d.bookHref('《周公解梦》')).toBeTruthy();
  });
});
