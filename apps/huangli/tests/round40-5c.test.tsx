// @vitest-environment jsdom
/** 第三十三批第 5 组第二批（D-0047 第 155、158、159 条）：过世一百天以内、头一年的说法；通知一周最多两回说大事、有能办的事一定带好钟点；「我的」没到日子的给「换一天」；过年安排给年后哪天。资料全是虚构的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { oftenOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { mineDays, nice } from '../src/domain/digest';
import { dayGood } from '../src/domain/goodHours';
import { JIE, jieKey } from '../src/domain/jieQuotes';
import { notices } from '../src/domain/remind';
import { noBig, talkOf } from '../src/domain/talk';
import { CHONG } from '../src/domain/ganzhi';
import { add, see, setup, settle, store } from './one-voice/kit';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);

const JIA = { name: '我', single: true, birth: '1995-08-14' } as never;
let k = 0;
const now = (at: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(at)); };
const open = (at: string, hash: string, ls: Record<string, unknown> = {}) => { now(at); return see(hash, { member: true, tag: `r405c${k++}`, jia: JIA, ls }); };
const Z = (s?: string | null) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');

describe('每天那条通知（D-0047 第 155、159 条）', () => {
  it('天天打开、隔天重排都一样：说大事的任七天最多两回，只在冲他的、月忌、杨公忌、诸事不宜那几天；有能办的事一定带好钟点', () => {
    const N = 200, days = mineDays(digestOf('2026-12-26', N + 16), () => undefined, { days: [] });
    for (const who of [[], ['子'], ['子', '卯']] /* 没填生日、一个人、两口子 */) for (const daily of ['08:00', '21:00']) {
      const talks = days.map((x) => { const hit = who.findIndex((z) => CHONG(x.g![1]) === z); return talkOf(x, undefined, { who: hit < 0 ? '' : ['你', '丈夫'][hit] }); });
      const said: string[] = [];
      let good = 0, timed = 0;
      for (let i = 0; i < N; i++) {
        const x = days[i], on = daily === '21:00' ? add(x.d, -1) : x.d;
        // 当天早上六点重排的那一份里，说这天的那条
        const n = notices({ daily }, `${on}T06:00`, { days: days.slice(i, i + 16), picked: [], talks: talks.slice(i, i + 16), past: talks.slice(Math.max(0, i - 8), i) }).find((v) => v.at === `${on}T${daily}`)!;
        const h = dayGood(x, daily === '08:00' ? 8 : undefined).h;
        if (nice(x.yi).length && h && !talks[i].mute && !talks[i].hold) { timed++; expect(n.body, x.d).toContain(h); }
        expect(n.body.length, `${x.d} ${n.body}`).toBeLessThanOrEqual(60);
        if (/吉利|好日子|日子好/.test(n.body)) good++;
        if (!/大事|要紧的事往后放/.test(n.body)) continue;
        said.push(x.d);
        expect(x.bad || /冲/.test(n.body), `${x.d} ${n.body}`).toBeTruthy();
      }
      for (let i = 0; i + 2 < said.length; i++) expect(add(said[i], 7) <= said[i + 2], said.slice(i, i + 3).join('、')).toBe(true);
      if (daily === '08:00' || who.length) expect(said.length, daily).toBeGreaterThan(12);
      expect(good).toBeGreaterThan(20);
      expect(timed).toBeGreaterThan(40);
    }
  }, 300_000);
  it('只去掉大事那半句，冲谁那句、别的话都留着', () => {
    expect(noBig('今天宜理发；大事另挑日子。也适合泡壶茶。')).toBe('今天宜理发。也适合泡壶茶。');
    expect(noBig('今天适合泡壶茶。要紧的大事别排今天。平常办事顺。')).toBe('今天适合泡壶茶。平常办事顺。');
    expect(noBig('今天冲你，大事换一天，平常过日子没影响。')).toBe('今天冲你，大事换一天，平常过日子没影响。');
  });
});

describe('白事的家（D-0047 第 155 条）', () => {
  const SANG = { 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '外婆', m: 11, d: 10, from: '2026-12-18' }] };
  const PUSH = /请客|宴客|理发|新衣|打扮|约人|约个|约朋友|聚|出去吃|见面顺|凑个局|机票|年夜饭的菜|春联|红包|拜年|新年好/;
  it('一百天以内：通知不劝请客、理发、买新衣、聚会，不催年夜饭、机票；每天那句照给；没有白事的照旧', async () => {
    const run = async (ls: Record<string, unknown>) => {
      const all: { d: string; s: string; daily: boolean }[] = [];
      for (const at of ['2026-12-24T10:00', '2027-01-20T10:00', '2027-02-18T10:00']) {
        now(at);
        store({ jia: JIA, ls });
        const [{ myDigest }, { myTalks }, { planned }] = await Promise.all([import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind')]);
        const days = await myDigest(), talks = await myTalks(days);
        all.push(...(await planned({ daily: '08:00', picked: true, birth: true, fest: true, week: true, cut: true }, days, talks)).filter((x) => x.at < '2027-03-27').map((x) => ({ d: x.at.slice(0, 10), s: `${x.at} ${x.title}｜${x.body}`, daily: !!x.daily })));
      }
      return all;
    };
    const sang = await run(SANG), none = await run({});
    expect(sang.filter((x) => PUSH.test(x.s)).map((x) => x.s)).toEqual([]);
    expect(sang.filter((x) => x.daily).length).toBeGreaterThan(40);
    expect(sang.find((x) => x.daily && x.d === '2027-01-01')!.s).toContain('元旦：新年头一天，放假歇一歇。');
    expect(sang.some((x) => /快过年了|过了腊八就是年/.test(x.s))).toBe(false);
    expect(none.find((x) => x.daily && x.d === '2027-01-01')!.s).toContain('说声新年好');
    expect(none.filter((x) => PUSH.test(x.s)).length).toBeGreaterThan(10);
  }, 600_000);
  it('首页跟着：元旦头一句只说放假，和通知同一句', async () => {
    const p = await open('2027-01-01T09:00', '#/today', SANG);
    await settle(p.el);
    const t = Z(p.el.querySelector('.leaf-sum')?.textContent);
    expect(t).toContain('元旦：新年头一天，放假歇一歇');
    expect(Z(p.el.textContent)).not.toContain('新年好');
    expect(t).not.toMatch(PUSH);
  }, 120_000);
});

it('「我的」：没到日子的给「换一天」，点了去换那一天；当天的才是「办完了」；提前办完的在点开的那一页', async () => {
  const p = await open('2026-12-29T10:00', '#/wode', { 'huangli.picked.v1': { kaoshi: ['2027-01-01'], banjia: ['2026-12-29'] }, 'huangli.picked.info.v1': { 'kaoshi|2027-01-01': { n: '高数考试' } } });
  await settle(p.el);
  const row = (n: string) => [...p.el.querySelectorAll('.home-rows li')].find((x) => x.textContent!.includes(n))!, words = (n: string) => [...row(n).querySelectorAll('button')].map((b) => Z(b.textContent));
  expect(words('高数考试')).toEqual(['换一天', '去掉']);
  expect(words('搬家')).toEqual(['办完了', '去掉']);
  fireEvent.click(row('高数考试').querySelector('button')!);
  expect(location.hash).toBe('#/pick?e=kaoshi&m=2027-01&huan=2027-01-01');
  const q = await open('2026-12-29T10:00', '#/pick?e=kaoshi&m=2027-01&d=2027-01-01', { 'huangli.picked.v1': { kaoshi: ['2027-01-01'] }, 'huangli.picked.info.v1': { 'kaoshi|2027-01-01': { n: '高数考试' } } });
  await settle(q.el);
  expect(Z(q.el.textContent)).toContain('高数考试：已经办完了');
}, 180_000);

it('过年安排：除夕以前没有好日子的，给年后最近那天，点得到', async () => {
  const p = await open('2027-02-02T10:00', '#/guonian');
  await settle(p.el);
  const li = [...p.el.querySelectorAll('.home-rows li')].find((x) => /^搬家/.test(x.textContent!))!;
  expect(Z(li.textContent)).toMatch(/^搬家除夕以前没有好日子，已定好的照常搬。年后最近的是\d+月\d+日（周.）›$/);
  const d = /d=(\d{4}-\d{2}-\d{2})/.exec(li.querySelector('a')!.getAttribute('href')!)![1];
  expect(d > '2027-02-08').toBe(true); // 除夕到初三不推
  expect(oftenOf(d, 1, [{ e: 'banjia', zhu: { gz: '乙亥', one: '1' } }]).days[0].tiers[0].tier).toMatch(/吉/); // 1995 年的是乙亥
}, 120_000);

it('除夕只引「除旧布新」；喜庆的节，头一句原话和白话都没有伤感、丧事的字', () => {
  expect(JIE.除夕[0].slice(2)).toEqual(['除者，除舊布新也', '除夕的「除」，是把旧的收走，换上新的。']);
  for (const n of ['春节', '元宵', '龙抬头', '七夕', '中秋', '重阳', '腊八', '小年', '除夕', '立春', '冬至']) for (const [, , yuan, say] of JIE[jieKey(n)!]) expect(yuan + say, n).not.toMatch(/[傷伤悲哭愁歎叹喪丧死亡鬼]|景促/);
});
