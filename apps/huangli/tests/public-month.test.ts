import { RULESET_TAG } from '../src/domain/almanacShared';
import { monthCells } from '../server/almanac';
import { fetchMonth, peekMonth, fetchYear, fetchEvent, fetchBasis, fetchLeafZhu } from '../src/services/api';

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

it('月历正文截断后绕过损坏缓存重取一次，完整日期才入库', async () => {
  const month = '2028-03';
  const cells = monthCells(month);
  const fetch = vi.fn().mockResolvedValueOnce(new Response('{"cells":[')).mockResolvedValueOnce(Response.json({ cells }));
  vi.stubGlobal('fetch', fetch);
  expect(await fetchMonth(month)).toEqual(cells);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[1][1].cache).toBe('reload');
  expect(peekMonth(month)).toEqual(cells);
});

it('串月及缺一周的接口数据都不入库，用户能再试，400 不自动重试', async () => {
  const month = '2028-04';
  const cells = monthCells(month);
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ cells: monthCells('2028-03') }))
    .mockResolvedValueOnce(Response.json({ cells: cells.slice(7) }))
    .mockResolvedValueOnce(new Response('', { status: 400 }))
    .mockResolvedValueOnce(Response.json({ cells }));
  vi.stubGlobal('fetch', fetch);
  await expect(fetchMonth(month)).rejects.toThrow('invalid month data');
  expect(localStorage.getItem('huangli.month.v1')).toBeNull();
  await expect(fetchMonth(month)).rejects.toThrow('almanac 400');
  expect(await fetchMonth(month)).toEqual(cells);
  expect(fetch).toHaveBeenCalledTimes(4);
});

it('月历预取不响应取消时，3.5 秒后仍可回退接口且不接收迟到的旧月', async () => {
  vi.useFakeTimers();
  try {
    const month = '2028-07';
    const cells = monthCells(month);
    let resolve!: (data: object) => void;
    const data = new Promise(done => { resolve = done; });
    vi.stubGlobal('__huangliMonthFiles', { [month]: 'month.json' });
    vi.stubGlobal('__huangliMonth', { month, data });
    const fetch = vi.fn().mockResolvedValue(Response.json({ cells }));
    vi.stubGlobal('fetch', fetch);
    const ready = fetchMonth(month);
    await vi.advanceTimersByTimeAsync(3501);
    expect(await ready).toEqual(cells);
    resolve({ month, rules: RULESET_TAG, cells: [] });
    await vi.advanceTimersByTimeAsync(1);
    expect(peekMonth(month)).toEqual(cells);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
});

it('月历接口收到响应头后正文一直挂起：超时释放，手动重试可用', async () => {
  vi.useFakeTimers();
  try {
    const month = '2028-08';
    const cells = monthCells(month);
    const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: () => new Promise(() => {}) })
      .mockResolvedValueOnce(Response.json({ cells }));
    vi.stubGlobal('fetch', fetch);
    const first = fetchMonth(month);
    expect(fetchMonth(month)).toBe(first);
    const failed = expect(first).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(10001);
    await failed;
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    expect(await fetchMonth(month)).toEqual(cells);
    expect(fetch).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(vi.getTimerCount()).toBe(0);
  } finally { vi.useRealTimers(); }
});

it('会员月历、全年、依据和家庭日签正文挂起，释放后能重新取数', async () => {
  vi.useFakeTimers();
  try {
    const queries = [
      () => fetchYear('2030-04', 'anzang'),
      () => fetchEvent('2030-04', 'banjia'),
      () => fetchBasis('2030-04-20', 'banjia'),
      () => fetchLeafZhu('2030-04-20', { gz: '甲子' }),
    ];
    for (const query of queries) {
      const request = vi.fn().mockResolvedValueOnce({ ok: true, json: () => new Promise(() => {}) })
        .mockResolvedValueOnce(Response.json({ fresh: true }));
      vi.stubGlobal('fetch', request);
      const first = query();
      const failed = expect(first).rejects.toThrow('timeout');
      await vi.advanceTimersByTimeAsync(20001);
      await failed;
      expect(request.mock.calls[0][1].signal.aborted).toBe(true);
      expect(await query()).toEqual({ fresh: true });
      expect(request).toHaveBeenCalledTimes(2);
    }
  } finally { vi.useRealTimers(); }
});

it('本月随入口到达，首帧和正式读取复用同一份已核对的日期格，断网也能翻到下月', async () => {
  const files = ['2032-01', '2032-02'].map(month => ({ month, rules: RULESET_TAG, cells: monthCells(month) }));
  vi.stubGlobal('__huangliInitialMonths', Object.fromEntries(files.map(file => [file.month, file])));
  const network = vi.fn();
  vi.stubGlobal('fetch', network);
  for (const { month, cells } of files) {
    expect(peekMonth(month)).toBe(cells);
    expect(await fetchMonth(month)).toBe(cells);
  }
  expect(network).not.toHaveBeenCalled();
});

it.each(['2032-03', '2032-04', '2032-05'])('入口月历 %s 规则过期、错月或缺天时回退静态文件', async month => {
  const file = { month, rules: RULESET_TAG, cells: monthCells(month) };
  const bad = month === '2032-03' ? { ...file, rules: 'old' } : month === '2032-04'
    ? { ...file, month: '2032-05' } : { ...file, cells: file.cells.slice(1) };
  vi.stubGlobal('__huangliInitialMonths', { [month]: bad });
  vi.stubGlobal('__huangliMonthFiles', { [month]: 'month.json' });
  const network = vi.fn().mockResolvedValue(Response.json(file));
  vi.stubGlobal('fetch', network);
  expect(peekMonth(month)).toBeNull();
  expect(await fetchMonth(month)).toEqual(file.cells);
  expect(network).toHaveBeenCalledTimes(1);
  expect(network.mock.calls[0][0]).toBe('month.json');
});
