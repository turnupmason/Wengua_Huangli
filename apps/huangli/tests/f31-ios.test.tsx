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
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

describe('App 首版（VITE_CALENDAR_ONLY=1）', () => {
  it('推算首页：常用四项，下面每组至少两张卡，没有空组，组名不提「兆头」', async () => {
    const v = await import('../src/ui/dianji/DianjiView');
    expect(v.TOOL_TOP).toEqual(['hehun', 'qiming', 'chuxing', 'wenchang']);
    const { container: c } = render(<v.default hash="#/tuisuan" entitlement="member" onRetryEntitlement={() => {}} />);
    const groups = [...c.querySelectorAll('section.dj-tools')].map((s) => [s.querySelector('h2')!.textContent, s.querySelectorAll('a[href^="#/tuisuan/"]').length] as const);
    expect(groups).toEqual([['常用', 4], ['按生日看', 2], ['日子', 4], ['婚嫁与孩子', 2], ['房子与方位', 6]]); // 2026-12-25：多了我家九宫格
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

// ------------------------------------------------------------------ 第二轮（D-0047 第 78–82 条、交主线 B1–B3）
const bare = (s: string) => s.replace(/[\s\u2060]/g, '');
const asApp = () => vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
const allSrc = () => import.meta.glob('../src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('试用那一句（D-0047 第 80 条）：App 照苹果的规矩说，网页一个字不动', () => {
  const WEB = '符合条件的账号可先免费试用 7 天，每个账号限一次。要先填付款方式，第 8 天起扣款，在那之前取消不收钱。试用资格与首次扣款日以付款确认页为准。';
  const lock = async () => {
    const { AlmanacLock } = await import('../src/ui/common');
    return bare(render(<AlmanacLock title="看每天的依据" text="能看每天的依据。" />).container.querySelector('.alm-lock-price')!.textContent!);
  };
  it('网页：锁卡还是原来那句', async () => {
    vi.unstubAllEnvs();
    vi.resetModules();
    const p = await import('../src/domain/products');
    expect(p.trialNote(false)).toBe(WEB);
    expect(p.priceLine('CN')).toBe(`会员 ${p.priceText('CN')}。${WEB}`);
    expect(await lock()).toContain(bare(WEB));
  });
  it('App：锁卡、开通卡同一句，写明至少提前 24 小时、在哪取消', async () => {
    asApp();
    const p = await import('../src/domain/products');
    const app = p.trialNote(true);
    expect(app).toContain('试用结束前至少 24 小时取消不收钱，在 iPhone「设置」里苹果账户的「订阅」里取消。');
    expect(app).not.toContain('在那之前取消不收钱');
    expect(p.priceLine(null, true)).toBe(`会员 ${p.priceText(null)}。${app}`);
    expect(await lock()).toContain(bare(app));
    // 开通卡（付款细则那一段）用同一个函数；丧事页脚用短的那句（试过的不提试用），也只从 products 取
    const src = allSrc();
    expect(src['../src/ui/AccountSheet.tsx']).toContain('tidy(trialNote(isNative()))');
    expect(src['../src/ui/PickView.tsx']).toContain('{trialSay(hasNativeBridge())}');
    expect(Object.keys(src).filter((f) => /\bTRIAL_NOTE\b/.test(src[f].replace(/^\s*(\/\/|\/?\*).*$/gm, ''))), '别处不直接用 TRIAL_NOTE').toEqual(['../src/domain/products.ts']);
  });
});

describe('App 里说得通的话（D-0047 交主线 B1、B3）', () => {
  it('存不下来那一句只写在一处：App 不提浏览器、无痕，网页照旧', async () => {
    const WEB = '没能存下来，请检查浏览器是否开了无痕模式。';
    expect((await import('../src/services/platform')).NO_SAVE).toBe(WEB);
    vi.resetModules();
    asApp();
    const app = (await import('../src/services/platform')).NO_SAVE;
    expect(app).toBe('没能存下来，手机存储空间可能满了，清一清再试一次。');
    const src = allSrc();
    expect(Object.keys(src).filter((f) => src[f].includes('是否开了无痕模式'))).toEqual(['../src/services/platform.ts']);
  });
  it('没允许通知：App 里那句话后面有「打开手机设置」，网页没有这颗；那句话也只写在一处', async () => {
    const { NoNotify } = await import('../src/ui/NoNotify');
    expect(render(<p><NoNotify /></p>).container.querySelector('button')).toBeNull();
    cleanup();
    asApp();
    const { container } = render(<p><NoNotify /></p>);
    expect(bare(container.textContent!)).toMatch(/^手机没允许通知.*打开「通知」就好。打开手机设置$/);
    expect(container.querySelector('button')!.className).toBe('dj-inline to-settings');
    const src = allSrc();
    expect(Object.keys(src).filter((f) => src[f].includes("'手机没允许通知"))).toEqual(['../src/services/platform.ts']);
    expect(Object.keys(src).filter((f) => src[f].includes('app-settings:'))).toEqual(['../src/ui/NoNotify.tsx']);
  });
});

describe('点了不允许通知：开关虽然存下了，不写「好，到时候提醒你」（2026-12-24 走查）', () => {
  it('出车「每趟早上叫我」：照实说发不出来，带「打开手机设置」，不写「早上说一声」', async () => {
    asApp();
    vi.doMock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'denied' }), getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => {} } }));
    localStorage.setItem('huangli.drive.v1', JSON.stringify({ on: true, wd: '135' }));
    const { fireEvent, waitFor } = await import('@testing-library/react');
    const { DriveAsk } = await import('../src/ui/DriveAsk');
    const { container: c } = render(<DriveAsk />);
    fireEvent.click([...c.querySelectorAll('button')].find((b) => bare(b.textContent!) === '每趟早上叫我')!);
    await waitFor(() => expect(bare(c.textContent!)).toMatch(/手机没允许通知.*打开手机设置/));
    expect(bare(c.textContent!)).not.toMatch(/早上\d+:\d+说一声/);
    vi.doUnmock('@capacitor/local-notifications');
  });
  it('宝宝的日子「到时提醒我」：点了不允许要说一句，不是没反应', async () => {
    asApp();
    vi.doMock('@capacitor/local-notifications', () => ({ LocalNotifications: { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'denied' }), getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async () => {} } }));
    const { fireEvent, waitFor } = await import('@testing-library/react');
    const { BabyAsk } = await import('../src/ui/Nexts');
    const { container: c } = render(<BabyAsk />);
    fireEvent.click([...c.querySelectorAll('button')].find((b) => bare(b.textContent!) === '到时提醒我')!);
    await waitFor(() => expect(bare(c.textContent!)).toMatch(/手机没允许通知.*打开手机设置/));
    expect(bare(c.textContent!)).not.toMatch(/好，到时候提醒你/);
    vi.doUnmock('@capacitor/local-notifications');
  });
});
