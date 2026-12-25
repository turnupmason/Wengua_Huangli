// 界面逐屏（2026-12-23）：分享链接的短代号、二维码不出格子
import { describe, expect, it } from 'vitest';
import { appPage } from '../server/sharePage';
import { full, shareHref } from '../src/domain/shareLink';
import { drawQr } from '../src/domain/shareImage';
import { RULESET } from '../src/domain/almanacShared';

const BASE = 'https://wengualabs.com/huangli/app/';
/** 照落地页那段脚本走一遍，看进 App 的是哪一串 */
const land = (href: string) => {
  const u = new URL(href);
  let to = '';
  const html = appPage(new URL(u.pathname.replace('/huangli/app', '') + u.search, 'https://x.y'))!.html;
  new Function('location', 'navigator', /<script>([\s\S]*?)<\/script>/.exec(html)![1])({ pathname: u.pathname, search: u.search, hash: u.hash, replace: (x: string) => { to = x; } }, { serviceWorker: { controller: {} } }); // 装过外壳的马上走；头一回的等 App 下齐，见 round40-8-first
  return Object.fromEntries(new URLSearchParams(to.split('?')[1]));
};
const P = { v: '上吉', v0: '次吉', off: '480', b: '午', g: '子', hs: '未戌', w: '午2', h: 'T1.Y2', j: '1', r: RULESET.version, s: 'AbCdEfGhIjKlMnOpQrStUv' };

describe('分享链接的短代号', () => {
  it('网址里没有转码的中文，落地后和原来一字不差（签的是原来那一串）', () => {
    const href = shareHref(BASE, 'jiaqu', '2027-03-06', new URLSearchParams(P));
    expect(href).not.toMatch(/%[0-9A-F]{2}/);
    expect(land(href)).toEqual({ e: 'jiaqu', m: '2027-03', d: '2027-03-06', ...P });
    for (const w of ['self', '丈夫', '妻子']) expect(land(shareHref(BASE, 'titou', '2027-03-06', new URLSearchParams({ w }))).w).toBe(w);
  });
  it('以前发出去的旧链接照样认；乱写的不当真', () => {
    const old = `${BASE}s/titou/2026-12-27?v=%E4%B8%8A%E5%90%89&off=480#hs=%E6%9C%AA%E6%88%8C&r=1.41.1&s=x`;
    expect(land(old)).toMatchObject({ v: '上吉', hs: '未戌', r: '1.41.1' });
    expect(full('v', '9')).toBe('9');
    expect(full('n', '1')).toBe('1');
  });
});

describe('二维码', () => {
  const size = (text: string, box: number) => {
    let max = 0, cell = 0;
    const ctx = { fillStyle: '', fillRect: (x: number, y: number, w: number, h: number) => { max = Math.max(max, x + w, y + h); if (!cell || w < cell) cell = w; } } as unknown as CanvasRenderingContext2D;
    drawQr(ctx, text, 0, 0, box);
    return { max, cell };
  };
  it('短版、长版都不出格子；平常的链接每格不小于 6 像素（微信压过也扫得出）', () => {
    const day = shareHref(BASE, 'titou', '2026-12-27', new URLSearchParams({ v: '上吉', off: '480', hs: '未戌', h: 'T1.Y2', j: '1', r: RULESET.version, s: P.s }));
    for (const box of [296, 300]) {
      const a = size(day, box);
      expect(a.max).toBeLessThanOrEqual(box);
      expect(a.cell).toBeGreaterThanOrEqual(6);
      expect(size(shareHref(BASE, 'jiaqu', '2027-03-06', new URLSearchParams({ ...P, h: 'T1.Y2.HcB*k-1.o32.p30.x7.G12.F1' })), box).max).toBeLessThanOrEqual(box);
    }
  });
});
