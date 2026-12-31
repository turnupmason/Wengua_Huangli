/**
 * 往后 14 天胎神在哪、卧室能不能动（第十轮 p14-6：要约师傅打孔、装床，只看今天一天没用）。
 * 数据同今日页「胎神」（《剋择讲义》逐日胎神占方）；只作提醒，不影响宜忌、等级。
 */
import { dayGz } from '../domain/ganzhi';
import { day as DAY, month as MONTH } from '../../server/data/B050-taishen.json';
import { lunarOf } from '../domain/lunarLite';
import { taishenFang } from '../domain/taishen';
import { jiaDue, useJia } from '../services/jia';
import { Nw, tidy } from './tidy';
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
export function taishenRoom(date: string): { place: string; bed: boolean; inside: string; month: boolean } {
  const t = (DAY as Record<string, { zhan: string; fang: string }>)[dayGz(date)];
  const inside = /^房内(.+)$/.exec(t.fang)?.[1] ?? '', at = Object.values(MONTH)[Math.abs(lunarOf(date).m) - 1]; // 正月到十二月排着，闰月照本月
  const old = placeOf(t.zhan), now = old.filter((x) => !/石磨|鸡窝|仓库/.test(x)); // 如今家里没有的不列，和今日页一样写屋里哪边（盲审 s12）；只剩这几样的写「屋外」，和安床详情、今日页同一说法（盲审五 w56m-8）
  return { place: [...now, ...(inside ? [taishenFang(t.fang)] : [])].join('、') || '屋外', bed: t.zhan.includes('床'), inside, month: at.includes('床') };
}
const WEEK = '日一二三四五六';
export default function TaishenDays({ from }: { from?: string }) {
  const base = Date.parse(`${from ?? nowClock().day}T00:00:00Z`);
  const days = Array.from({ length: 14 }, (_, i) => new Date(base + i * 864e5).toISOString().slice(0, 10));
  // 第十轮回归 p14：两周里没有一天「可以动」的，直接给往后最近的一天，不叫人在表里找
  const free = (d: string) => ((r) => !r.bed && !r.inside)(taishenRoom(d));
  // 这个月胎神在床的，床要等到哪天（老黄历按农历月看，和「这个月床别动」同一条）
  const days2 = Array.from({ length: 75 }, (_, i) => new Date(base + i * 864e5).toISOString().slice(0, 10)), md = (d: string) => `${+d.slice(5, 7)}月${+d.slice(8)}日`;
  const bed = days.some((d) => taishenRoom(d).month) ? days2.find((d) => d > days.find((x) => taishenRoom(x).month)! && !taishenRoom(d).month && !taishenRoom(d).bed) : undefined;
  const next = days.some(free) ? undefined : Array.from({ length: 60 }, (_, i) => new Date(base + (i + 14) * 864e5).toISOString().slice(0, 10)).find(free);
  // 过了预产期就不按孕妇说了（和安床详情同一条，第八轮 R4-2）：要等的日子不排到预产期以后（盲审五 w56m-9）
  const [j] = useJia(), due = j.pregnant ? jiaDue(j, days[0]) : undefined, past = due ? `过了${md(due)}（预产期）` : '';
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
                <th scope="row"><span className="alm-nw">{`${+d.slice(5, 7)}月${+d.slice(8)}日`}</span><small><Nw>{`（周${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}）`}</Nw></small></th>
                <td>{r.place}</td>
                <td>{r.bed ? <b>先别动</b> : r.inside ? `避开${r.inside}边` : r.month ? '可以动，床除外' : '可以动'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="alm-why-note">{tidy(`${next ? `这两周卧室每天都有讲究：能等的，${due && next > due ? past : `${md(next)}起`}卧室可以动；等不了的，打孔、钉钉子避开写着的那一边` : '约师傅打孔、钉钉子、挪家具，挑卧室「可以动」的日子'}。${bed ? `${((d) => (d === days[0] ? '这个月' : `${md(d)}起`))(days.find((d) => taishenRoom(d).month)!)}胎神也在床，拆床、挪床等到${due && bed > due ? `预产期（${md(due)}）以后` : md(bed)}。` : ''}旧时说法，没有医学依据，孕期身体上的事听医生的。`)}</p>
    </div>
  );
}
