import type { ComponentProps } from 'react';
import { nowClock, type EventId } from '../domain/almanacShared';
import { useJia, zhuFor, type Jia } from '../services/jia';
import { pickDefaults } from '../services/pickArgs';
import { writeTold } from './toldJia';

/** 推算页去选日子的链接（和 toldJia.tsx 分开：那份跟着外壳先下，这份带着取资料的一大串）。told：这页按谁、哪处房子算的；和选日子自己会用的一样就不带。 */
export function PickLink({ id, from, told, href, ...a }: { id: string; from: string; told: Jia; href: string } & ComponentProps<'a'>) {
  const [jia] = useJia(), today = nowClock().day, e = /[?&]e=(\w+)/.exec(href)?.[1] as EventId | undefined;
  const by = (j: Jia) => { const z = e ? pickDefaults(e, j, today).zhu : zhuFor(j); return [z?.gz, z?.nv, z?.shan].join(); };
  if (by(told) === by(jia)) return <a href={href} {...a} />;
  return <a href={`${href}${href.includes('?') ? '&' : '?'}tf=${id}`} {...a} onClick={() => writeTold(id, { from, jia: told })} />;
}
