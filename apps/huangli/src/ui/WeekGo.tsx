/** 今日页往后看的两行去处（D-0043）：这一周；快过年了再加过年安排。单独一块：过年要翻农历，不拖慢首屏。 */
import { guonian, guonianNext } from '../domain/guonian';
import { abroadRow } from '../services/abroad';
import { biz } from '../services/picked';
import { useRemind } from '../services/remind';
import { withGo } from './tidy';
import './shun.css';

/** 冬至到元宵，今日页、选日子、「我的」都有这一行（N05-3）。 */
export function GuonianGo({ today }: { today: string }) {
  const { zao, ya } = useRemind(), away = abroadRow(today); // 在国外的：一周做一件（N34）
  return away || guonian(today).open ? <a className="week-go" href="#/guonian"><span><b>过年安排</b><span style={{ display: 'inline-block', verticalAlign: 'top' }}>{/* 一行放不下就整句落到下一行，不拆成「除夕还｜有 43 天」 */}{withGo(away || guonianNext(today, zao, !!ya || biz()))}</span></span></a> : null;
}
export function WeekGo({ today }: { today: string }) {
  const sun = new Date(`${today}T00:00:00Z`).getUTCDay() === 0;
  return <a className="week-go" href="#/zhou"><span><b>{sun ? '下周' : '这一周'}</b>怎么安排<span className="go" aria-hidden="true"> ›</span></span></a>; // 行头加粗，和上下几行一个样
}
