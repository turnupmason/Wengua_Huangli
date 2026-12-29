/** 第三十三批第 8 组（起名页慢网）：打进页面的历法库是瘦过的，算出来的要和原样的逐日一样；外壳不许又把大块带回来。 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as full from 'lunar-javascript';
import { slimLunar } from '../scripts/slimLunar';

const root = resolve(__dirname, '..');
const raw = readFileSync(join(root, 'node_modules/lunar-javascript/lunar.js'), 'utf8');

describe('瘦过的历法库', () => {
  const code = slimLunar(raw), mod = { exports: {} as typeof full };
  new Function('module', 'exports', code)(mod, mod.exports);
  const slim = mod.exports;
  it('确实小了四分之一以上', () => { expect(code.length).toBeLessThan(raw.replace(/\r\n/g, '\n').length * 0.75); });
  it('页面用到的每一样，1901–2099 年抽一千多天，和原样的一字不差', () => {
    const say = (L: typeof full, y: number, m: number, d: number) => {
      const s = L.Solar.fromYmdHms(y, m, d, 9, 30, 0), l = s.getLunar(), any = l as unknown as Record<string, () => unknown>, e = l.getEightChar();
      return [l.toString(), ...['getMonthInChinese', 'getDayInChinese', 'getDayInGanZhi', 'getDayInGanZhiExact', 'getMonthInGanZhi', 'getMonthInGanZhiExact', 'getYearInGanZhiExact', 'getYearInGanZhiByLiChun', 'getTimeInGanZhi', 'getYearShengXiaoByLiChun', 'getYearNaYin', 'getJieQi', 'getXiu', 'getZhiXing', 'getDayTianShen', 'getDaySha', 'getDayChong', 'getDayChongGan', 'getDayPositionCaiDesc'].map((k) => String(any[k]())),
        [e.getYear(), e.getMonth(), e.getDay(), e.getTime()].join(), l.getPrevJieQi(true).getSolar().toYmdHms(), l.getNextJie(true).getName(), JSON.stringify(Object.keys(l.getJieQiTable())), (s as unknown as { getWeek(): number }).getWeek()].join('|');
    };
    for (let i = 0; i < 72_000; i += 61) {
      const t = new Date(Date.UTC(1901, 1, 20) + i * 864e5), at = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()] as const;
      expect(say(slim, ...at)).toBe(say(full, ...at));
    }
    for (let y = 1901; y < 2100; y += 7) expect(String(slim.LunarYear.fromYear(y).getMonthsInYear())).toBe(String(full.LunarYear.fromYear(y).getMonthsInYear()));
  }, 60_000);
  it('页面没有用到拿掉的那几样', () => {
    const bad = /\.(getDayYi|getDayJi|getTimeYi|getTimeJi|getDayJiShen|getDayXiongSha|getXiuSong|getFoto|getTao)\(|\b(HolidayUtil|FotoUtil|TaoUtil|Foto|Tao)\b\.|I18n/;
    for (const f of files('src/main.tsx', true)) if (/\.tsx?$/.test(f)) expect(bad.test(readFileSync(join(root, f), 'utf8')), f).toBe(false);
  });
});

/** 从一个文件起，照 import 一路找下去（只算写在顶上的；dyn：连点开才下的也算）。 */
function files(from: string, dyn = false): Set<string> {
  const seen = new Set<string>(), todo = [from];
  while (todo.length) {
    const f = todo.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.tsx?$/.test(f)) continue;
    const s = readFileSync(join(root, f), 'utf8');
    const up = [...s.matchAll(/^(?:import|export)\s(?!type\b)(?:[^'";]*?\sfrom\s)?'([^']+)'/gm), ...(dyn ? s.matchAll(/import\('([^']+)'\)/g) : [])].map((m) => m[1]);
    for (const x of up) {
      if (!x.startsWith('.')) { seen.add(x); continue; }
      const p = join(dirname(f), x).replace(/\\/g, '/'), hit = [p, `${p}.ts`, `${p}.tsx`].find((q) => /\.\w+$/.test(q) && existsSync(join(root, q)));
      if (hit) todo.push(hit);
    }
  }
  return seen;
}
const HEAVY = ['lunar-javascript', 'src/domain/plain.ts', 'src/domain/rank.ts', 'src/ui/common.tsx', 'src/services/picked.ts', 'src/domain/shareImage.ts', 'src/services/remind.ts', 'src/ui/JiaCard.tsx'];
describe('头一屏不带大块（顶上 import 一路找下去）', () => {
  it.each([['外壳', 'src/main.tsx'], ['推算一项的外框', 'src/ui/dianji/ToolPage.tsx'], ['起名', 'src/ui/dianji/tools/QimingTool.tsx']])('%s', (_n, f) => {
    const all = files(f);
    expect(HEAVY.filter((x) => all.has(x))).toEqual([]);
  });
  // 推算各样、典籍、日课单：表单先出来，历法库等出结果再下（3G 上差三四秒）
  it('推算每一样、典籍首页、日课单列表都不先带历法库', () => {
    const tools = readdirSync(join(root, 'src/ui/dianji/tools')).filter((f) => f.endsWith('Tool.tsx')).map((f) => `src/ui/dianji/tools/${f}`);
    expect(tools.length).toBeGreaterThan(18);
    expect([...tools, 'src/ui/dianji/DianjiView.tsx', 'src/ui/ProHome.tsx'].filter((f) => files(f).has('lunar-javascript'))).toEqual([]);
  });
});
