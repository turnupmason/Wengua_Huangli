/** 今日页往后看的两行去处（D-0043）：这一周；快过年了再加过年安排。单独一块：过年要翻农历，不拖慢首屏。 */
import { guonian, guonianNext } from '../domain/guonian';
import { tidy } from './tidy';
import './shun.css';

export function WeekGo({ today }: { today: string }) {
  const sun = new Date(`${today}T00:00:00Z`).getUTCDay() === 0;
  return (
    <>
      {guonian(today).open && <a className="week-go" href="#/guonian">{tidy(`过年安排：${guonianNext(today)}`)}<span className="go" aria-hidden="true"> ›</span></a>}
      <a className="week-go" href="#/zhou">{sun ? '下周怎么安排' : '这一周怎么安排'}<span className="go" aria-hidden="true"> ›</span></a>
    </>
  );
}
