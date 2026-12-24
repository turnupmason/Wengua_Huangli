/** iPhone 版逐屏评（f31）：「只有黄历」的 App 构建里，推算首页每组不止一张卡；不露小六壬、解梦存下的东西。 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubEnv('VITE_CALENDAR_ONLY', '1');
  vi.resetModules();
});
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.resetModules(); });

describe('App 首版（VITE_CALENDAR_ONLY=1）', () => {
  it('推算首页：常用四项，下面每组至少两张卡，没有空组，组名不提「兆头」', async () => {
    const v = await import('../src/ui/dianji/DianjiView');
    expect(v.TOOL_TOP).toEqual(['hehun', 'qiming', 'chuxing', 'wenchang']);
    const { container: c } = render(<v.default hash="#/tuisuan" entitlement="member" onRetryEntitlement={() => {}} />);
    const groups = [...c.querySelectorAll('section.dj-tools')].map((s) => [s.querySelector('h2')!.textContent, s.querySelectorAll('a[href^="#/tuisuan/"]').length] as const);
    expect(groups).toEqual([['常用', 4], ['按生日看', 2], ['日子', 4], ['婚嫁与孩子', 2], ['房子与方位', 5]]);
    for (const t of v.TOOLS) expect(c.querySelectorAll(`a[href="#/tuisuan/${t.id}"]`), t.id).toHaveLength(1);
  }, 30000);

  it('存一份：网页版带过来的占问、梦只报个数，不说是哪两样', async () => {
    const { describe: say } = await import('../src/services/keep');
    const { idOf } = await import('../src/domain/keepList');
    const lines = say([[idOf('asks', '2026-12-20', '10:05', '考试'), { q: '考试', date: '2026-12-20', gong: '大安' }], [idOf('dreams', '2026-12-21', '掉牙'), { q: '掉牙', date: '2026-12-21' }]]);
    expect(lines).toEqual(['其他记下的 2 样']);
    expect(say([])).toEqual([]);
  });
});

describe('网页版照旧', () => {
  it('存一份照旧分开说「问过的事」「我的梦」', async () => {
    vi.unstubAllEnvs();
    vi.resetModules();
    const { describe: say } = await import('../src/services/keep');
    const { idOf } = await import('../src/domain/keepList');
    expect(say([[idOf('asks', '2026-12-20', '10:05', '考试'), { q: '考试' }], [idOf('dreams', '2026-12-21', '掉牙'), { q: '掉牙' }]])).toEqual(['问过的事 1 件', '我的梦 1 个']);
  });
});

describe('壳的配置', () => {
  it('Info.plist 写了存图到相册的用途：分享图预览里「长按图片也能存」，没有这一句 iOS 会直接把 App 关掉', async () => {
    const { readFileSync } = await import('node:fs');
    const plist = readFileSync('ios/App/App/Info.plist', 'utf8');
    expect(plist).toMatch(/<key>NSPhotoLibraryAddUsageDescription<\/key>\s*<string>[^<]{6,}<\/string>/);
    expect(plist).toMatch(/<key>NSCalendarsWriteOnlyAccessUsageDescription<\/key>\s*<string>[^<]{6,}<\/string>/);
  });
});
