/** 加到日历的每一条，网址后面带上点回来用得着的：日历里写着的那句、属相、按生日算出来的等级（服务器签过名）。为什么带、哪些不带，见 domain/calLink.ts 开头。 */
import { EVENT_LIST, nowClock, RULESET, workOffset, type Couple, type EventId, type Zhu } from '../domain/almanacShared';
import { goAnyway, ZANG_EV } from '../domain/calendarShare';
import { calCarry, pack } from '../domain/calLink';
import type { IcsDay } from '../domain/ics';
import { short } from '../domain/shareLink';
import { toldOf, toldSay } from '../domain/told';
import { fetchOften, signLink } from './api';
import { gzFor, jiaNames, loadStore, meBirth, meSide, needsHouse, withAlias, zhuOf } from './jia';
import { COUPLE_EVENTS, pickDefaults } from './pickArgs';
import { toldAt } from './picked';

/**
 * 按生日算出来的等级、那一段钟点，和发给对方的链接同一种签过名的参数（D-0047 第 99 条）：网页里存的清掉了，从日历点回来还是「次吉」，不变成粗看的「平」（12i-1）。
 * 只带等级和签名，不带生日。没按谁算的、凶日、日子由不得自己的、丧事不带；断网、签不下来的照旧只带属相。
 */
async function toldBits(e: EventId, d: string, name: string, w: string | undefined, couple?: Couple, zhu?: Zhu): Promise<Record<string, string>> {
  const told = toldAt(e, d);
  if (told) return Object.fromEntries(['b', 'g', ...KEYS].flatMap((k) => ((v) => (v ? [[k, v]] : []))(new URLSearchParams(told.q).get(k)))); // 对方算好的，原样带着
  if ((!couple && !zhu) || d < nowClock().day || name === '领证' || ZANG_EV.has(e) || (e !== 'chuxing' && goAnyway(e, '', name))) return {};
  const v = (await fetchOften(d, 1, [{ e, couple, zhu }])).days.find((x) => x.date === d)?.tiers[0]?.tier;
  if (!v || /凶/.test(v)) return {};
  const hs = /挑(\S)时/.exec(await import('./homePlan').then((m) => m.hourSay({ event: e, name, date: d })))?.[1];
  const born = couple ? couple.brideGz && couple.groomGz : loadJia().single && zhu?.gz;
  const q = new URLSearchParams({ e, d, v, off: String(workOffset(d)), r: RULESET.version, f: '1', fx: '1' });
  for (const [k, x] of Object.entries({ b: couple?.bride, g: couple?.groom, w, hs, wg: couple?.noWengGu && '1', fm: couple?.noFumu && '1', bd: born && '1', j: !COUPLE_EVENTS.has(e) && !w && zhu && (zhu.shan && needsHouse(e) ? '2' : '1') })) if (x) q.set(k, x);
  q.set('s', await signLink(q.toString(), couple, zhu, true));
  return Object.fromEntries(q);
}
const KEYS = ['v', 'hs', 'off', 'wg', 'fm', 'bd', 'j', 'r', 'f', 'fx', 's'];
/** 发给另一半的那张单子，链接也带上等级、钟点（r12j-3：TA 那边定下来，卡上没有钟点）。和日历那条同一份、同一个签名；签不下来给空，照旧只带日子。 */
export const tickBits = (e: EventId, d: string, name: string): Promise<Record<string, string>> => toldBits(e, d, name, undefined, pickDefaults(e, loadJia(), nowClock().day, d).couple).catch(() => ({}));
const loadJia = () => { const s = loadStore(); return withAlias(s, s.cur) ?? {}; };

export async function withBits(d: IcsDay): Promise<IcsDay> {
  if (!d.url || !/[?&]from=cal/.test(d.url)) return d;
  const jia = loadJia(), ev = EVENT_LIST.find((x) => x.id === new URLSearchParams(/#\/pick\?(.*)$/.exec(d.url!)?.[1] ?? '').get('e'))?.id;
  const zi = pack([d.title, ev ? d.hours : d.note].filter(Boolean).join('\n')), one = (gz = '', who = '你') => (gz ? { sx: gz[1], ren: who === '你' ? '' : who } : {});
  if (!ev) return { ...d, url: calCarry(d.url, { zi, ...(/[?&]sx=/.test(d.url) ? {} /* 本命页替谁看的，已经写着 */ : one(gzFor(jia, meBirth(jia)), jiaNames(jia)[meSide(jia)])) }) };
  // 选日子的：和放进去时按谁算的同一个人；婚礼、安床这类两个人的，两个属相都带（r12-N5）
  const { couple, kidGz, zhu } = pickDefaults(ev, jia, nowClock().day, new URLSearchParams(d.url.split('?')[1]).get('d') ?? '');
  const z = zhuOf(jia), [g, b] = couple ? [couple.groom, couple.bride] : zhu?.gz && zhu.nv && !jia.single ? [z?.gz?.[1], z?.nv?.[1]] : [];
  const at = new URLSearchParams(d.url.split('?')[1]), w = !(g || b) && kidGz ? kidGz[1] : undefined;
  const bits = await Promise.race([toldBits(ev, at.get('d') ?? '', at.get('lz') ? '领证' : at.get('n') || d.title.replace(/（.*$/, ''), w, couple, zhu).catch((): Record<string, string> => ({})), new Promise<Record<string, string>>((r) => { setTimeout(r, 4000, {}); })]); // 网慢不叫人等：iPhone 上点了以后隔太久，系统不让弹分享
  // 等级写在那条自己的头一句，不用点回来才看得到（r12l-5）；凶的、没按生日算的本来就不带
  const told = bits.v ? toldOf(String(new URLSearchParams(bits))) : null, say = told && /吉/.test(told.tier) ? `${toldSay({ ...told, hour: '' })}。` : '';
  return { ...d, ...(say ? { note: [say, d.note].filter(Boolean).join('\n') } : {}), url: calCarry(d.url, { zi, ...(g || b ? { g, b } : w ? { w } : one(zhu?.gz, zhu?.who?.[0])), ...Object.fromEntries(KEYS.flatMap((k) => (bits[k] ? [[k, short(k, bits[k])]] : []))) }) };
}
