/** 搜「回国」「回老家」：定好出门那天的，直接说那天碰没碰上归忌，不叫人一天天点开看（30 天验收 r08-31-5）。没定、没取到，照原来那句。 */
import { fetchWhy } from '../services/api';
import { nowClock } from '../domain/almanacShared';
import { comingDates } from '../services/picked';
import { useRemote } from './common';
import { tidy } from './tidy';

const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export default function GuiNote({ text }: { text: string }) {
  const today = nowClock().day, day = comingDates(today).find((x) => x.event === 'chuxing')?.date;
  const hit = useRemote(day ? `gui:${day}` : null, () => fetchWhy(day!, { e: 'chuxing' }).then((j) => ({ on: !!j && [...j.cautions, ...(j.zonghe?.why ?? [])].some((x) => x.includes('归忌')) }))).data;
  return <p className="alm-why-note">{tidy(!hit ? text : text.replace(/，点到那天会告诉你/, hit.on ? `，你定的${md(day!)}正好是` : `，你定的${md(day!)}不是`))}</p>;
}
