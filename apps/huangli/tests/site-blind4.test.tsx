// @vitest-environment jsdom
/** 官网第二十四轮盲审改的：清除我家资料要清干净；上梁、竖柱只剩傍晚能用的，秋冬说天快黑了。资料全是虚构的。 */
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { forgetForms, STORE_KEYS } from '../src/services/keep';
import { duskOnly, onlyNow } from '../src/domain/decisive';
import { dayCard, judged } from '../server/zeriMonth';

const left = () => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].sort();
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

describe('清除我家资料', () => {
  const FORMS = ['huangli.guansha.last', 'huangli.suyao.last', 'huangli.toolTrial.last', 'huangli.jia.draft', 'huangli.jia.v1', 'huangli.leafz.v1', 'huangli.soon.v1'];
  const PEOPLE = ['huangli.couple', 'huangli.hunGz', 'huangli.wang', 'huangli.fen'];
  const KEEP = ['huangli.ent.last', 'huangli.keep.v1', 'huangli.picked.v1', 'huangli.pro.v1', 'huangli.zt', 'wengua.auth.v1'];
  const fill = () => { for (const k of [...FORMS, ...PEOPLE, ...KEEP]) localStorage.setItem(k, '"x"'); sessionStorage.setItem('huangli.sx', '"x"'); };
  it('删一套：推算里填过的跟着清，新人生肖这些还留着；定好的日子、日课单、登录不动', () => { fill(); forgetForms(false); expect(left()).toEqual([...PEOPLE, ...KEEP].sort()); });
  it('一套都不剩：新人生肖、合婚的出生年、过世的人也清', () => { fill(); forgetForms(true); expect(left()).toEqual([...KEEP].sort()); });
  it('认得的键都写在 STORE_KEYS 里', () => { for (const k of [...FORMS, ...PEOPLE]) expect(STORE_KEYS[k], k).toBeTruthy(); });
  it('按钮名和隐私政策写的一样', () => { const s = readFileSync('src/ui/JiaCard.tsx', 'utf8'); expect(s).toContain("'删去这一套' : '清除我家资料'"); });
});

describe('秋冬傍晚天快黑了', () => {
  it('只对户外动工的事、只剩 17 点以后的说', () => {
    expect(duskOnly('shangliang', '2027-01-17', '只有 17–19 点能用')).toBe(true);
    for (const [e, d, o] of [['shangliang', '2027-06-17', '只有 17–19 点能用'], ['shangliang', '2027-01-17', '只有 15–19 点能用'], ['shangliang', '2027-01-17', '只有 9–11 点、17–19 点能用'], ['shangliang', '2027-01-17', ''], ['anchuang', '2027-01-17', '只有 17–19 点能用']]) expect(duskOnly(e, d, o), `${e} ${d} ${o}`).toBe(false);
    expect(onlyNow('shuzhu', { date: '2027-01-17' }, '只有 17–19 点能用')).toBe('只有 17–19 点能用，那时天快黑了的另挑');
  });
  it('上梁、竖柱页的卡另给一个白天能办的日子', () => {
    for (const ev of ['shangliang', 'shuzhu'] as const) { const s = dayCard(ev, judged(ev, '2027-01-17'), '最近的好日子', '/x').replace(/<[^>]+>|\u2060/g, ''); expect(s, ev).toMatch(/这时候天快黑了，要赶白天的，看[23]月\d+日（/); }
  });
});
