// 第十七轮：不办事的人第 14 天以后没有新东西看（N36-B）——首页一句时令，每天那条提醒的标题也带上
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, expect, it, vi } from 'vitest';
import { wuhou } from '../src/domain/dayMore';
import { notices } from '../src/domain/remind';
import { digestOf } from '../server/digest';
import { see, setup } from './one-voice/kit';

beforeAll(setup);

it('数九、三伏、七十二候照书里的算法', () => {
  expect(wuhou('2026-12-22')).toEqual({ n: '一九第 1 天', say: '冬至第一候「蚯蚓结」：蚯蚓在土里蜷成一团。' });
  expect(wuhou('2027-01-03').n).toBe('二九第 4 天');
  expect(wuhou('2027-03-12').n).toBe('九九第 9 天');
  expect(wuhou('2027-03-13').n).toBeUndefined();
  expect(wuhou('2027-03-21')).toEqual({ n: '燕子飞回来了', say: '春分第一候「玄鸟至」：燕子飞回来了。' });
  expect(wuhou('2027-07-25').n).toMatch(/^[初中]伏第 \d+ 天$/);
});

it('提醒标题带时令，节日、节气那天写节日', () => {
  const days = digestOf('2026-12-23', 100);
  for (const x of days) expect(!!x.n && !!x.u, x.d).toBe(false);
  expect(days.find((x) => x.d === '2027-01-03')!.u).toBe('二九第 4 天');
  expect(days.find((x) => x.d === '2027-01-05')!.u).toBeUndefined();
  const title = (d: string) => notices({ daily: '08:00' }, '2027-01-02T09:00', { days: days.filter((x) => x.d < '2027-01-10'), picked: [] }).find((x) => x.at.startsWith(d))!.title;
  expect(title('2027-01-03')).toBe('周日，农历冬月廿六'); // 锁屏一行放不下，不带数九（remind.ts dayTitle）
  expect(title('2027-01-05')).toMatch(/，小寒$/);
});

it('首页看得到，只说一回', async () => {
  vi.setSystemTime(new Date('2027-01-07T09:00:00+08:00'));
  const t = (await see('#/today', { tag: 'w-wu' })).face.join('\n');
  for (const s of ['二九第8天', '雁北乡']) expect(t.replace(/\s/g, '').split(s).length, s).toBe(2);
});

it('家有孕妇：胎神、节俗在今日页都只说一回（模拟器截图 2026-12-23）', async () => {
  vi.setSystemTime(new Date('2026-12-23T09:00:00+08:00'));
  const jia = { pregnant: true, birth: '1990-05-01', nvBirth: '1995-04-09', kids: [{ name: '', birth: '2027-05-05' }] };
  for (const [d, once] of [['2026-12-22', '冬至：做冬'], ['2026-12-31', '胎神在大门']] as const) {
    const t = (await see(`#/today?d=${d}`, { tag: `w-preg-${d}`, jia: jia as never })).face.join('\n').replace(/\s/g, '');
    expect(t.split('分享')[0].split(once).length, `${d} ${t.slice(0, 400)}`).toBe(2);
    expect(t).not.toMatch(/undefined|。。|今天今天/);
  }
});
