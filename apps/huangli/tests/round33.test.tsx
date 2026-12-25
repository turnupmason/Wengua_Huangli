/** 第二十九批「好了一半」的几条（N02f-3、N24-8、N26f-4、N37-5、N37-8）。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { kzShort } from '../src/domain/plain';
import { fireEvent } from '@testing-library/react';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
const jia = JSON.stringify({ cur: 0, sets: [{ name: '', birth: '1996-05-20', single: true, shan: '', noHouse: true }] });

describe('第二十九批收尾', () => {
  it('签约当天傍晚说办好了，晚上不再叫人照时间来、挑晚上的钟点', async () => {
    const ls = { 'huangli.jia.v2': jia, 'huangli.picked.v1': JSON.stringify({ qiyue: ['2026-12-26'] }) };
    at('2026-12-26T17:10'); expect((await see('#/today', { ls, tag: '17' })).txt).toContain('今天是签约的日子，办好了，点上面那行记一笔');
    at('2026-12-26T20:10'); const t = (await see('#/today', { ls, tag: '20' })).txt; expect(t).toContain('办好了，点上面那行记一笔'); expect(t).not.toMatch(/好时辰已经过了|照定好的时间来/);
  }, 60000);
  it('往后几天那行点开，头一条就是「这一周」', async () => {
    at('2026-12-24T10:05'); const { el } = await see('#/today', { ls: { 'huangli.jia.v2': jia }, tag: 'w' });
    fireEvent.click(el.querySelector('.fm-ahead .fm-more')!);
    expect(el.querySelector('.fm-ahead a')?.getAttribute('href')).toBe('#/zhou');
  }, 60000);
  it('App 里从做七排期点进头七：没记下的先记，记了才说会提醒', async () => {
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    at('2026-12-24T10:05'); const hash = '#/pick?e=jisi&m=2026-12&d=2026-12-26&zq=头七', zq = { 'huangli.zuoqi': JSON.stringify('2026-12-20') };
    const a = (await see(hash, { ls: zq, tag: 'q1' })).txt; expect(a).toContain('记下这些日子，到时说一声'); expect(a).not.toContain('到时提醒我');
    const b = (await see(hash, { ls: { ...zq, 'huangli.family.v1': JSON.stringify([{ id: 'j', kind: 'ji', name: '外婆', m: 11, d: 12, from: '2026-12-20' }]) }, tag: 'q2' })).txt; expect(b).toContain('外婆的头七到七七、百日、每年的忌日都记下了'); expect(b).toContain('到日子提醒我');
    vi.unstubAllGlobals();
  }, 60000);
  it('周堂写明是怎么来的', () => {
    expect(kzShort('《剋择讲义》：这天逢安门周堂值「争讼」，降一等')).toContain('「安门周堂的凶位」（按农历日子八天轮一回，这天轮到不好的一格），稍有不利');
  });
});
