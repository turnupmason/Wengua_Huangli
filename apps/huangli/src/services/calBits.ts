/** 放进手机日历的每一条，网址后面带上点回来用得着的：日历里写着的那句、属相。为什么带、哪些不带，见 domain/calLink.ts 开头。 */
import { EVENT_LIST, nowClock } from '../domain/almanacShared';
import { calCarry, pack } from '../domain/calLink';
import type { IcsDay } from '../domain/ics';
import { gzFor, jiaNames, loadStore, meBirth, meSide, withAlias, zhuOf } from './jia';
import { pickDefaults } from './pickArgs';

export function withBits(d: IcsDay): IcsDay {
  if (!d.url || !/[?&]from=cal/.test(d.url)) return d;
  const s = loadStore(), jia = withAlias(s, s.cur) ?? {}, ev = EVENT_LIST.find((x) => x.id === new URLSearchParams(/#\/pick\?(.*)$/.exec(d.url!)?.[1] ?? '').get('e'))?.id;
  const zi = pack([d.title, ev ? d.hours : d.note].filter(Boolean).join('\n')), one = (gz = '', who = '你') => (gz ? { sx: gz[1], ren: who === '你' ? '' : who } : {});
  if (!ev) return { ...d, url: calCarry(d.url, { zi, ...(/[?&]sx=/.test(d.url) ? {} /* 本命页替谁看的，已经写着 */ : one(gzFor(jia, meBirth(jia)), jiaNames(jia)[meSide(jia)])) }) };
  // 选日子的：和放进去时按谁算的同一个人；婚礼、安床这类两个人的，两个属相都带（r12-N5）
  const { couple, kidGz, zhu } = pickDefaults(ev, jia, nowClock().day);
  const z = zhuOf(jia), [g, b] = couple ? [couple.groom, couple.bride] : zhu?.gz && zhu.nv && !jia.single ? [z?.gz?.[1], z?.nv?.[1]] : [];
  return { ...d, url: calCarry(d.url, { zi, ...(g || b ? { g, b } : kidGz ? { w: kidGz[1] } : one(zhu?.gz, zhu?.who?.[0])) }) };
}
