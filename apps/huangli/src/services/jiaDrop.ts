/** 删掉一套「我家」时跟着删的（盲审七 y22f-4：资料删了，婚嫁里两位新人的生肖还在，还照着算日子）。只动照这一套填出来的，别人的不动。 */
import { dropSaved, toolSaved } from '../domain/dianji';
import { yearGz, zhuOf, type Jia, type JiaStore } from './jia';
import { HUN_GZ_KEY, readLocal } from './pickArgs';
import { EVT, INFO, infos } from './picked';

const COUPLE = 'huangli.couple', PLACE = 'huangli.place', SUYAO = 'huangli.suyao.last', GUANSHA = 'huangli.guansha.last';
const birthsOf = (j: Jia) => [j.birth, j.nvBirth, ...(j.kids ?? []).map((k) => k.birth)].filter((x): x is string => !!x);

/** 删第 i 套要一起去掉的：say 是删之前说给人听的几样；run 真的去掉。只剩这一套的，新人的生肖、合婚的出生年不管是不是照它填的都去掉。 */
export function dropWith(s: JiaStore, i: number): { say: string[]; run: () => void } {
  const j = s.sets[i] ?? {}, rest = s.sets.filter((_, k) => k !== i), z = zhuOf(j), births = birthsOf(j).filter((b) => !rest.some((x) => birthsOf(x).includes(b)));
  const gz = [z?.gz, z?.nv, ...births.map((b) => yearGz(b))].filter((x): x is string => !!x);
  const own = (key: string, hit: (v: string) => boolean) => { const v = readLocal<Record<string, unknown>>(key), xs = [v?.bride, v?.groom].filter((x): x is string => typeof x === 'string' && !!x); return xs.length > 0 && (!rest.length || xs.every(hit)); };
  const couple = own(COUPLE, (v) => gz.some((g) => g[1] === v)), hun = own(HUN_GZ_KEY, (v) => gz.includes(v));
  const has = (v: unknown) => v != null && births.some((b) => JSON.stringify(v).includes(b));
  const suyao = (() => { try { return births.includes(localStorage.getItem(SUYAO) ?? ''); } catch { return false; } })(), guansha = has(readLocal(GUANSHA)), tools = ['hehun', 'qiming'].filter((id) => has(toolSaved(id)));
  return {
    say: [couple && '婚嫁里选的两人生肖', hun && '合婚记的两人出生年', (suyao || guansha || tools.length > 0) && '推算里上次填的生日'].filter((x): x is string => !!x),
    run: () => { try {
      if (couple) localStorage.removeItem(COUPLE);
      if (hun) localStorage.removeItem(HUN_GZ_KEY);
      if (suyao) localStorage.removeItem(SUYAO);
      if (guansha) localStorage.removeItem(GUANSHA);
      for (const id of tools) dropSaved(id);
      if (!rest.length) localStorage.removeItem('huangli.jia.v1'); // 最早那一版存的一份：不留在底下，新的读不出时又冒回来
      const name = j.name ?? '';
      if (rest.some((x) => (x.name ?? '') === name)) return;
      // 照这一套定的几天，「给谁办的」记着孩子生肖、第几位长辈，「按哪处房子」记着那处的名字：跟着去掉，日子留着
      const days = Object.entries(infos());
      if (days.some(([, x]) => (x.by || x.at !== undefined) && (!rest.length || x.j === name))) { localStorage.setItem(INFO, JSON.stringify(Object.fromEntries(days.map(([k, x]) => [k, !rest.length || x.j === name ? { ...x, by: undefined, at: undefined } : x])))); window.dispatchEvent(new Event(EVT)); }
      // 替谁办、按哪一处挑，都是按套名记的
      for (const k of Object.keys(localStorage)) if (k.startsWith(`huangli.who:${name}:`)) localStorage.removeItem(k);
      const place = readLocal<unknown>(PLACE);
      if (place && typeof place === 'object') { const left = Object.fromEntries(Object.entries(place).filter(([k]) => !k.startsWith(`${name}|`))); if (Object.keys(left).length) localStorage.setItem(PLACE, JSON.stringify(left)); else localStorage.removeItem(PLACE); }
    } catch { /* 存不了的本来也没留下 */ } },
  };
}
