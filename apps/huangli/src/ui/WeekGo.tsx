/** 今日页往后看的两行去处（D-0043）：这一周；快过年了再加过年安排。单独一块：过年要翻农历，不拖慢首屏。 */
import { guonian, guonianNext } from '../domain/guonian';
import { useRemind } from '../services/remind';
import { withGo } from './tidy';
import './shun.css';

/** 腊月初一到元宵，今日页、选日子、「我的」都有这一行（N05-3）。 */
export function GuonianGo({ today }: { today: string }) {
  const { zao } = useRemind();
  return guonian(today).open ? <a className="week-go" href="#/guonian">{withGo(`过年安排：${guonianNext(today, zao)}`)}</a> : null;
}
export function WeekGo({ today }: { today: string }) {
  const sun = new Date(`${today}T00:00:00Z`).getUTCDay() === 0;
  return <a className="week-go" href="#/zhou">{sun ? '下周怎么安排' : '这一周怎么安排'}<span className="go" aria-hidden="true"> ›</span></a>;
}
