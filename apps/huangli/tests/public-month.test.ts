import { RULESET_TAG } from '../src/domain/almanacShared';
import { monthCells } from '../server/almanac';
import { fetchMonth, peekMonth } from '../src/services/api';

afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });
it('复用已预取的月历，不再请求接口，保留规则版本和完整周', async () => {
  const month = '2028-02';
  const cells = monthCells(month);
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('__huangliMonthFiles', { [month]: 'month.json' });
  vi.stubGlobal('__huangliMonth', { month, data: Promise.resolve({ month, rules: RULESET_TAG, cells }) });
  expect(await fetchMonth(month)).toEqual(cells);
  expect(fetch).not.toHaveBeenCalled();
  expect(localStorage.getItem('huangli.month.v1')).toContain('2028-02-29');
});
it.each(['2027-01','2027-02','2027-03','2027-04','2027-05'])('月份 %s 的静态文件异常时只取一次原接口', async month => {
  const cells = monthCells(month);
  const bad = { month, rules: RULESET_TAG, cells };
  if (month === '2027-01') bad.month = '2026-01';
  if (month === '2027-02') bad.rules = 'old';
  if (month === '2027-03') bad.cells = cells.slice(7);
  if (month === '2027-04') bad.cells = cells.map((c, i) => i === 4 ? { ...c, date: '2026-02-01' } : c);
  vi.stubGlobal('__huangliMonthFiles', { [month]: 'month.json' });
  const fetch = vi.fn().mockResolvedValueOnce(month === '2027-05' ? new Response('unavailable', { status: 503 }) : Response.json(bad))
    .mockResolvedValueOnce(Response.json({ cells }));
  vi.stubGlobal('fetch', fetch);
  expect(await fetchMonth(month)).toEqual(cells);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[1][0]).toContain('/api/almanac/month?m=' + month);
});
it('没有预载时切换到新月份，从对应静态文件读取，忽略前一个月的未完成请求', async () => {
  const month = '2027-06';
  const cells = monthCells(month);
  const fetch = vi.fn(async () => Response.json({ month, cells, rules: RULESET_TAG }));
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('__huangliMonthFiles', { [month]: 'june.json' });
  vi.stubGlobal('__huangliMonth', { month: '2027-05', data: new Promise(() => {}) });
  expect(await fetchMonth(month)).toEqual(cells);
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledWith('june.json', expect.any(Object));
});

it('月历首帧只读同规则同月份的完整预载，不能把旧月当新月', () => {
  const month = '2027-07';
  const cells = monthCells(month);
  const value = { month, rules: RULESET_TAG, cells };
  vi.stubGlobal('__huangliMonth', { month, value });
  expect(peekMonth(month)).toEqual(cells);
  expect(peekMonth('2027-08')).toBeNull();
  value.rules = 'previous';
  expect(peekMonth(month)).toBeNull();
});

it('损坏的月历缓存不进入首帧，成功重取后可离线读取', async () => {
  const month = '2027-08';
  const cells = monthCells(month);
  const key = 'rules=' + encodeURIComponent(RULESET_TAG) + '|' + month;
  const fetch = vi.fn().mockResolvedValue(Response.json({ cells }));
  vi.stubGlobal('fetch', fetch);
  localStorage.setItem('huangli.month.v1', JSON.stringify({ [key]: cells.slice(7) }));
  expect(peekMonth(month)).toBeNull();
  expect(await fetchMonth(month)).toEqual(cells);
  expect(peekMonth(month)).toEqual(cells);
  expect(await fetchMonth(month)).toEqual(cells);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('月历接口超时后允许重新查询，不永久复用挂起的请求', async () => {
  const month = '2027-09';
  const cells = monthCells(month);
  vi.useFakeTimers();
  try {
    const fetch = vi.fn().mockImplementationOnce((_: string, init: RequestInit) => new Promise((_, reject) => {
      init.signal!.addEventListener('abort', () => reject(new Error('timeout')));
    })).mockResolvedValueOnce(Response.json({ cells }));
    vi.stubGlobal('fetch', fetch);
    const failed = expect(fetchMonth(month)).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(10001);
    await failed;
    expect(await fetchMonth(month)).toEqual(cells);
    expect(fetch).toHaveBeenCalledTimes(2);
  } finally { vi.useRealTimers(); }
});
