import { describe, expect, it } from 'vitest';
import { countsAsMember } from '../src/services/store';

// 创始人 2026-12-15：正式网站点「恢复购买」说「已恢复会员」，服务器却仍是免费——12-07 测试卡（沙盒）买的被网页算成会员。
describe('恢复购买与服务器同一口径', () => {
  it('正式网站：测试卡买的不算，真买的算', () => {
    expect(countsAsMember({ isSandbox: true }, false)).toBe(false);
    expect(countsAsMember({ isSandbox: false }, false)).toBe(true);
    expect(countsAsMember(undefined, false)).toBe(false);
  });
  it('开发服务器：测试卡买的也算', () => {
    expect(countsAsMember({ isSandbox: true }, true)).toBe(true);
  });
});
