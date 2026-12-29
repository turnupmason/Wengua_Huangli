// 服务器闪了一下（502、503、52x）：自动再取一次，会员不被说成「先按免费的算」；真坏了只再试一次，4xx、500 不再试
import { fetchEntitlement, fetchLeaf } from '../src/services/api';
import { fetchDianjiIndex } from '../src/services/knowledge';

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });
const answers = (...xs: [number, object][]) => { const f = vi.fn(); xs.forEach(([status, x]) => f.mockResolvedValueOnce(Response.json(x, { status }))); vi.stubGlobal('fetch', f); return f; };

it.each([502, 503, 504, 522])('会员资格头一次回 %s，第二次答了：照第二次的', async (bad) => {
  const f = answers([bad, {}], [200, { status: 'member', signedIn: true }]);
  expect((await fetchEntitlement()).status).toBe('member'); expect(f).toHaveBeenCalledTimes(2);
});
it('日签、书目也再取一次', async () => {
  let f = answers([502, {}], [200, { date: '2029-05-06' }]);
  expect((await fetchLeaf('2029-05-06')).date).toBe('2029-05-06'); expect(f).toHaveBeenCalledTimes(2);
  f = answers([503, {}], [200, { books: [] }]);
  await fetchDianjiIndex(); expect(f).toHaveBeenCalledTimes(2);
});
it('两次都坏就照实报，不没完没了；500、403 不再试', async () => {
  let f = answers([502, {}], [502, {}]);
  await expect(fetchEntitlement()).rejects.toThrow('502'); expect(f).toHaveBeenCalledTimes(2);
  f = answers([500, {}]); await expect(fetchEntitlement()).rejects.toThrow('500'); expect(f).toHaveBeenCalledTimes(1);
  f = answers([403, {}]); await expect(fetchEntitlement()).rejects.toThrow('403'); expect(f).toHaveBeenCalledTimes(1);
});
