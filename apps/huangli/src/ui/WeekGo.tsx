/** 今日页往后看的两行去处（D-0043）：这一周；快过年了再加过年安排。单独一块：过年要翻农历，不拖慢首屏。 */
import { guonian, guonianNext } from '../domain/guonian';
import { tidy } from './tidy';
import './shun.css';

/** 腊月初一到元宵，今日页、选日子、「我的」都有这一行（N05-3）。 */
export function GuonianGo({ today }: { today: string }) {
  return guonian(today).open ? <a className="week-go" href="#/guonian">{tidy(`过年安排：${guonianNext(today)}`)}<span className="go" aria-hidden="true"> ›</span></a> : null;
}

export function WeekGo({ today }: { today: string }) {
  const sun = new Date(`${today}T00:00:00Z`).getUTCDay() === 0;
  return (
    <>
      <GuonianGo today={today} />
      <a className="week-go" href="#/zhou">{sun ? '下周怎么安排' : '这一周怎么安排'}<span className="go" aria-hidden="true"> ›</span></a>
    </>
  );
}
