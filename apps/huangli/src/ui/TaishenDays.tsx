/**
 * 往后 14 天胎神在哪、卧室能不能动（第十轮 p14-6：要约师傅打孔、装床，只看今天一天没用）。
 * 数据同今日页「胎神」（《剋择讲义》逐日胎神占方）；只作提醒，不影响宜忌、等级。
 */
import { dayGz } from '../domain/ganzhi';
import { day as DAY } from '../../server/data/B050-taishen.json';
import { tidy } from './tidy';
import { nowClock } from '../domain/almanacShared';
import './TaishenDays.css';

const PLACE: [string, string][] = [['仓库', '仓库'], ['房床', '卧房的床'], ['碓磨', '石磨'], ['鸡栖', '鸡窝'], ['大门', '大门'], ['门', '门口'], ['床', '床'], ['厨', '厨房'], ['灶', '灶台'], ['炉', '炉子'], ['厕', '厕所'], ['碓', '石磨'], ['栖', '鸡窝']];
export function placeOf(zhan: string): string[] {
  const out: string[] = [];
  for (let s = zhan.replace(/^占/, ''); s; ) {
    const w = PLACE.find(([k]) => s.startsWith(k));
    if (w && !out.includes(w[1])) out.push(w[1]);
    s = s.slice(w ? w[0].length : 1);
  }
  return out;
}
/** 某天胎神占不占卧室（占床，或那一处在屋里）。 */
export function taishenRoom(date: string): { place: string; bed: boolean; inside: string } {
  const t = (DAY as Record<string, { zhan: string; fang: string }>)[dayGz(date)];
  return { place: placeOf(t.zhan).join('、'), bed: t.zhan.includes('床'), inside: /^房内(.+)$/.exec(t.fang)?.[1] ?? '' };
}
const WEEK = '日一二三四五六';
export default function TaishenDays({ from }: { from?: string }) {
  const base = Date.parse(`${from ?? nowClock().day}T00:00:00Z`);
  const days = Array.from({ length: 14 }, (_, i) => new Date(base + i * 864e5).toISOString().slice(0, 10));
  // 第十轮回归 p14：两周里没有一天「可以动」的，直接给往后最近的一天，不叫人在表里找
  const free = (d: string) => ((r) => !r.bed && !r.inside)(taishenRoom(d));
  const next = days.some(free) ? undefined : Array.from({ length: 60 }, (_, i) => new Date(base + (i + 14) * 864e5).toISOString().slice(0, 10)).find(free);
  return (
    <div className="ts-days">
      <table>
        <caption>往后 14 天，胎神在哪</caption>
        <thead><tr><th scope="col">日期</th><th scope="col">胎神在</th><th scope="col">卧室</th></tr></thead>
        <tbody>
          {days.map((d) => {
            const r = taishenRoom(d);
            return (
              <tr key={d} className={r.bed ? 'is-bed' : undefined}>
                <th scope="row">{`${+d.slice(5, 7)}月${+d.slice(8)}日`} <small>周{WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}</small></th>
                <td>{r.place}</td>
                <td>{r.bed ? <b>先别动</b> : r.inside ? `避开${r.inside}边` : '可以动'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="alm-why-note">{tidy(`${next ? `这两周卧室每天都有讲究：能等的，${+next.slice(5, 7)}月${+next.slice(8)}日起卧室可以动；等不了的，打孔、钉钉子避开写着的那一边` : '约师傅打孔、钉钉子、挪家具，挑卧室「可以动」的日子'}。这张表只看每天的胎神。旧时说法，没有医学依据，孕期身体上的事听医生的。`)}</p>
    </div>
  );
}
