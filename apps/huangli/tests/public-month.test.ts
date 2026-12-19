import { RULESET_TAG } from '../src/domain/almanacShared';
import { monthCells } from '../server/almanac';
import { fetchMonth } from '../src/services/api';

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
