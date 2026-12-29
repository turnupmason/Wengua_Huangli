import { fetchLeaf, fetchOften, fetchTeaser, fetchZiliao, prefetchDays, setZone } from '../src/services/api';

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  setZone('');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

const date = '2028-03-14';
const pending = () => new Promise<never>(() => {});

it('收到日签响应头但正文不结束：同日只重取一次，迟到的旧正文不能覆盖结果', async () => {
  let late!: (data: object) => void;
  const stalled = new Promise(resolve => { late = resolve; });
  const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: () => stalled })
    .mockResolvedValueOnce(Response.json({ date, source: 'second' }));
  vi.stubGlobal('fetch', fetch);
  const first = fetchLeaf(date);
  expect(fetchLeaf(date)).toBe(first);
  await vi.advanceTimersByTimeAsync(5401);
  await expect(first).resolves.toEqual({ date, source: 'second' });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  expect(fetch.mock.calls[1][1].cache).toBe('reload');
  late({ date, source: 'late' });
  await vi.advanceTimersByTimeAsync(0);
  expect(localStorage.getItem('huangli.days.v2')).not.toContain('late');
  expect(vi.getTimerCount()).toBe(0);
});

it('时辰两次无响应后释放请求，手动重试能成功', async () => {
  const fetch = vi.fn().mockImplementationOnce(pending).mockImplementationOnce(pending)
    .mockResolvedValueOnce(Response.json({ date }));
  vi.stubGlobal('fetch', fetch);
  const done = expect(fetchZiliao(date)).rejects.toThrow('calendar timeout');
  await vi.advanceTimersByTimeAsync(10401);
  await done;
  expect(fetch).toHaveBeenCalledTimes(2);
  await expect(fetchZiliao(date)).resolves.toEqual({ date });
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('预告 JSON 截断时只重试原来的 POST，资料仍放在请求体里', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response('{')).mockResolvedValueOnce(Response.json({ count: 3 }));
  vi.stubGlobal('fetch', fetch);
  const data = fetchTeaser('2028-03', 'jiaqu', date, { bride: '午', groom: '子' });
  await vi.advanceTimersByTimeAsync(401);
  await expect(data).resolves.toEqual({ count: 3 });
  expect(fetch).toHaveBeenCalledTimes(2);
  for (const [url, init] of fetch.mock.calls) {
    expect(url.endsWith('/api/almanac/teaser')).toBe(true);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toMatchObject({ b: '午', g: '子' });
  }
});

it('常看事项的请求在离线后不再发第二次', async () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  const fetch = vi.fn().mockRejectedValue(new Error('reset'));
  vi.stubGlobal('fetch', fetch);
  const done = expect(fetchOften(date, 1, [{ e: 'banjia' }])).rejects.toThrow();
  await vi.advanceTimersByTimeAsync(10);
  online.mockReturnValue(false);
  await vi.advanceTimersByTimeAsync(410);
  await done;
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('切换办事地后旧的失败不清除新请求，HTTP 400 不重试', async () => {
  let finish!: (v: Response) => void;
  const fetch = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }))
    .mockImplementation(pending);
  vi.stubGlobal('fetch', fetch);
  const old = fetchLeaf(date);
  setZone('Asia/Tokyo');
  const fresh = fetchLeaf(date);
  finish(Response.json({ error: 'bad' }, { status: 400 }));
  await expect(old).rejects.toThrow('almanac 400');
  expect(fetchLeaf(date)).toBe(fresh);
  expect(fetch).toHaveBeenCalledTimes(2);
  const done = expect(fresh).rejects.toThrow('calendar timeout');
  await vi.advanceTimersByTimeAsync(10401);
  await done;
});

it.each(['slow-2g', '2g', '3g', 'saveData'])('受限连接 %s 不在切页时抢取其他日期，离页取消排队', async type => {
  const saved = Object.getOwnPropertyDescriptor(navigator, 'connection');
  Object.defineProperty(navigator, 'connection', { configurable: true, value: { effectiveType: type, saveData: type === 'saveData' } });
  try {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const stop = prefetchDays([date]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).not.toHaveBeenCalled();
    stop?.();
    await vi.advanceTimersByTimeAsync(15000);
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    if (saved) Object.defineProperty(navigator, 'connection', saved);
    else Reflect.deleteProperty(navigator, 'connection');
  }
});
