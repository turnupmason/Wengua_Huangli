// @vitest-environment jsdom
/** 加到主屏幕时资料一起带过去（D-0042 第九节，N11-新1）。真的加一次在 e2e/ios-keep（云端 iPhone 模拟器）。 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { carry, manifestWith, takeCarried } from '../src/services/carry';

const set = (k: string, v: unknown) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
const JIA = { cur: 0, sets: [{ name: '我', birth: '1998-03-15', single: true, where: 'local' }] };
const seed = () => { set('huangli.jia.v2', JIA); set('huangli.picked.v1', { banjia: '2027-01-03' }); set('huangli.fs', '特大'); };
const got = (k: string) => JSON.parse(localStorage.getItem(k) ?? 'null');
beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('加到主屏幕，存的一起带过去', () => {
  it('什么都没存就不带', async () => { expect(await carry()).toEqual({ z: '', left: '' }); });
  it('生日、定好的日子、字号都到；网址只有字母数字横线', async () => {
    seed();
    const { z, left } = await carry();
    expect(left).toBe(''); expect(z).toMatch(/^[\w-]+$/);
    localStorage.clear(); await takeCarried(z);
    expect(got('huangli.jia.v2').sets[0]).toMatchObject({ birth: '1998-03-15', single: true });
    expect(got('huangli.picked.v1')).toEqual({ banjia: '2027-01-03' });
    expect(localStorage.getItem('huangli.fs')).toBe('特大');
  });
  it('每次点图标都是同一个网址：删掉的不会又冒出来，已有的不动；整个被清掉才再放一次', async () => {
    seed();
    const { z } = await carry();
    localStorage.clear(); await takeCarried(z);
    localStorage.removeItem('huangli.picked.v1'); set('huangli.fs', '大'); await takeCarried(z);
    expect([got('huangli.picked.v1'), localStorage.getItem('huangli.fs')]).toEqual([null, '大']);
    localStorage.clear(); await takeCarried(z);
    expect(got('huangli.picked.v1')).toEqual({ banjia: '2027-01-03' });
  });
  it('太长：先不带问过的事和梦，再装不下就说要存文件', async () => {
    seed();
    const small = (await carry()).z.length;
    set('huangli.asks', Array.from({ length: 50 }, (_, i) => ({ date: '2026-12-01', time: `${i}`, q: `第${i}件：${Math.random()}` })));
    const x = await carry(small + 40);
    expect(x.left).toBe('some'); expect(x.z.length).toBeLessThanOrEqual(small + 40);
    expect(await carry(10)).toEqual({ z: '', left: 'all' });
  });
  it('坏的网址不放东西，也不记成放过了', async () => {
    await expect(takeCarried('1abcd')).rejects.toThrow();
    expect(localStorage.length).toBe(0);
  });
  it('manifest 里的网址都写完整，开的是今日页', () => {
    const at = 'https://wengualabs.com/huangli/app/manifest.webmanifest';
    const m = JSON.parse(decodeURIComponent(manifestWith({ start_url: './#/today', scope: './', icons: [{ src: 'icon-192.png' }] }, at, '1ab').split(',').slice(1).join(',')));
    expect([m.start_url, m.scope, m.icons[0].src]).toEqual(['https://wengualabs.com/huangli/app/#/today?z=1ab', 'https://wengualabs.com/huangli/app/', 'https://wengualabs.com/huangli/app/icon-192.png']);
  });
});
