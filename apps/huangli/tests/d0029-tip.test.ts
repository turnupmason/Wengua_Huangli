import { describe, expect, it } from 'vitest';
import { tipOnly, yearWide } from '../src/domain/almanacShared';

describe('D-0029：只提醒类可折叠，改等级的理由不折', () => {
  it('文字判别', () => {
    expect(tipOnly('这天日游神在屋里（癸巳到戊申十六天）：有的书说这几天屋里不宜办喜事，只提醒')).toBe(true);
    expect(tipOnly('这天的天干在这个月处于「囚」（日干休囚）：有的书说动工、安葬宜日干旺相，只提醒')).toBe(true);
    expect(tipOnly('往亡日：……降一等')).toBe(false);
    expect(tipOnly('这天三丧：《剋择讲义》说大忌，不能用')).toBe(false);
    expect(yearWide('送亲的人：旧通书按今年（午年）说避属……')).toBe(true);
  });
});
