/**
 * 推算「迎亲方位」：核《诹吉便览》宝镜图上下轿、安床坐帐、天狗方与太白的书中定例。
 */
import { describe, expect, it } from 'vitest';
import { yingqin, TIANGOU } from '../src/domain/yingqin';

describe('迎亲方位', () => {
  it('上下轿车「宜背本命」：寅卯辰女面西、巳午未女面北、申酉戌女面东、亥子丑女面南', () => {
    expect(yingqin('卯', '2026-10-01').jiao).toBe('正西');
    expect(yingqin('午', '2026-10-01').jiao).toBe('正北');
    expect(yingqin('戌', '2026-10-01').jiao).toBe('正东');
    expect(yingqin('子', '2026-10-01').jiao).toBe('正南');
  });
  it('安床坐帐：寅卯辰女坐丙向壬，亥子丑女坐甲向庚', () => {
    expect(yingqin('辰', '2026-10-01').chuang).toEqual({ rooms: '堂房西间、南房东间', zuo: '丙', xiang: '壬' });
    expect(yingqin('亥', '2026-10-01').chuang).toMatchObject({ zuo: '甲', xiang: '庚' });
  });
  it('天狗：按节气分季，春头在酉、尾在卯；立春当天已是春', () => {
    const chun = yingqin('子', '2026-04-01');
    expect(chun.season).toBe('春');
    expect(chun.tiangou.slice(0, 2).map((x) => x.zhi)).toEqual(['酉', '卯']);
    const dong = yingqin('子', '2026-12-20');
    expect(dong.season).toBe('冬');
    expect(dong.tiangou.slice(0, 2).map((x) => x.zhi)).toEqual(['子', '午']);
    expect(yingqin('子', '2026-02-04').season).toBe('春'); // 2026 立春 2 月 4 日
    expect(yingqin('子', '2026-02-03').season).toBe('冬');
    // 头尾、腹背、前后足各相对；口与头不相邻（BJ-22 存疑处）
    for (let s = 0; s < 4; s++) for (const [a, b] of [[0, 1], [3, 4], [5, 6]]) expect(('子丑寅卯辰巳午未申酉戌亥'.indexOf(TIANGOU[a][1][s]) - '子丑寅卯辰巳午未申酉戌亥'.indexOf(TIANGOU[b][1][s]) + 12) % 12).toBe(6);
  });
  it('太白：婚期农历初一正东，初十在天无忌', () => {
    expect(yingqin('子', '2026-02-17').taibai.a).toBe('正东'); // 正月初一
    expect(yingqin('子', '2026-02-26').taibai).toEqual({ a: '在天', b: '在地' }); // 正月初十
  });
  it('属相不对就报错', () => expect(() => yingqin('龙', '2026-01-01')).toThrow());
});
