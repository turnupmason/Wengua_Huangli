// @vitest-environment jsdom
/** 两位 30 天走查（r12j、r17j）留下的，照原路再走一遍。资料全是虚构的。 */
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import type { Jia } from '../src/services/jia';
import { see, setup } from './one-voice/kit';

beforeAll(async () => { await setup(); }, 60_000);
beforeEach(() => { vi.setSystemTime(new Date(2026, 11, 22, 9, 20)); });
afterEach(() => { location.hash = ''; });
const plain = (s: string) => s.replace(/[\u2060\u200b\u00a0\s]/g, '');

const HOMES: Record<string, Jia | undefined> = {
  没填: undefined,
  一个人: { single: true, birth: '1991-06-15' } as Jia,
  两口子: { birth: '1995-06-18', nvBirth: '1997-11-02' } as Jia,
  一家四口: { birth: '1996-08-14', nvBirth: '1998-03-25', shan: '子', kids: [{ name: '小宝', birth: '2026-12-10' }, { name: '大宝', birth: '2020-05-01' }] } as Jia,
};
it('j-1 理发几点好，首页只有一个答案：首句、下面那行、时辰盘逐日扫一个月', async () => {
  const bad: string[] = []; let cuts = 0, others = 0;
  for (const [who, jia] of Object.entries(HOMES)) for (let i = 0; i < 31; i++) {
    const h = [9, 12, 16][i % 3], t = new Date(2026, 11, 23 + i, h, 10), d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    vi.setSystemTime(t);
    const p = await see('#/today', { ...(jia ? { jia } : {}), tag: `${d}T${h}` }), at = `${who} ${d} ${h}点`;
    const cut = /理发[^。；]*?挑(\d+)–(\d+)点/.exec(plain(p.el.querySelector('.leaf-sum')?.textContent ?? ''));
    if (!cut) continue;
    cuts++;
    const zhi = '子丑寅卯辰巳午未申酉戌亥'[(Number(cut[1]) + 1) / 2], line = plain(p.el.querySelector('.leaf-hours')?.textContent ?? ''), cell = [...p.el.querySelectorAll('.zl-clock li')].find((x) => plain(x.textContent!).includes(`${zhi}时`));
    // 那行的钟点里没有理发这一段的，要说清是「别的事」
    if (!line.includes(`${zhi}时`) && line && !/^(别的事|理发)/.test(line)) bad.push(`${at}：首句挑 ${cut[1]}–${cut[2]}，下面写「${line}」`);
    if (/^别的事/.test(line)) others++;
    const face = plain(cell?.textContent ?? '');
    if (cell && /避开|凶|不推荐/.test(face) && !face.includes('可理发')) bad.push(`${at}：时辰盘${zhi}时写「${face}」`);
    if (cell && !plain(p.el.querySelector('.today-hours')!.textContent!).includes(`理发挑${zhi}时（${cut[1]}–${cut[2]}点`)) bad.push(`${at}：时辰盘下面没写理发那几点`);
  }
  expect(cuts).toBeGreaterThan(10); expect(others).toBeGreaterThan(2);
  expect(bad).toEqual([]);
}, 900_000);
