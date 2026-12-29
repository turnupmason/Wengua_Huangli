import { vi } from 'vitest';
import { deviceTimeZone } from '../src/services/deviceZone';
import { holidayDefault } from '../src/services/holidayRegion';

it('地区和时辰同一轮读取一次设备时区，下一轮能跟上设备变化', async () => {
  await Promise.resolve();
  const opts = new Intl.DateTimeFormat().resolvedOptions();
  const spy = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions');
  try {
    spy.mockReturnValueOnce({ ...opts, timeZone: 'America/New_York' })
      .mockReturnValueOnce({ ...opts, timeZone: 'Asia/Taipei' });
    expect(holidayDefault()).toBe('us');
    expect(deviceTimeZone()).toBe('America/New_York');
    expect(spy).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(deviceTimeZone()).toBe('Asia/Taipei');
    expect(spy).toHaveBeenCalledTimes(2);
    await Promise.resolve();
    spy.mockImplementationOnce(() => { throw new Error('unavailable'); });
    expect(deviceTimeZone()).toBeNull();
    expect(deviceTimeZone()).toBe(opts.timeZone);
  } finally { spy.mockRestore(); }
});
