/** 今日页往后看的两行去处（D-0043）：这一周；快过年了再加过年安排。单独一块：过年要翻农历，不拖慢首屏。 */
import { guonian, guonianNext } from '../domain/guonian';
import { withGo } from './tidy';
import './shun.css';

/** nian：只出过年安排那一行，放在「接着看」的位置（N02-6）。 */
export function WeekGo({ today, nian = false }: { today: string; nian?: boolean }) {
  if (nian) return guonian(today).open ? <a className="week-go" href="#/guonian">{withGo(`过年安排：${guonianNext(today)}`)}</a> : null;
  const sun = new Date(`${today}T00:00:00Z`).getUTCDay() === 0;
  return <a className="week-go" href="#/zhou">{sun ? '下周怎么安排' : '这一周怎么安排'}<span className="go" aria-hidden="true"> ›</span></a>;
}
