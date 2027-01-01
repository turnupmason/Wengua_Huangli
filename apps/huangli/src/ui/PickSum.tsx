import type { ReactNode } from 'react';
import { MINNAN_ONLY } from '../domain/plain';
import { tidy, withGo } from './tidy';

/** 只有闽南、台湾通书才避的：行里不写，这里点开说清（N04-6、r14-G）。 */
export const LocalSay = ({ day, name }: { day: string; name: string }) => <details><summary>{withGo(`${day}有的地方有讲究`)}</summary><p>{tidy(`这天书上叫「${name}」，${MINNAN_ONLY}。`)}</p></details>;
export interface SumRow { date: string; pre?: string; day: string; tier: string; say: string }
/** 选日子免费结论卡（第十一轮）：标题一句，头两行整行能点，第一行字最大；第三天起、为什么、几部书怎么说收进一行。恒两格一行，和等待时一样高，月历不跳（e2e/pick-stable.cjs）。 */
export function PickSum({ title, note, good, rows, more, wait, say, list, go, next, foot, tail, children }: { title: string; /** 标题旁边的小字 */ note?: string; good: boolean; rows: SumRow[]; more: SumRow[]; /** 第一行还在往后找，先占着位置 */ wait?: ReactNode; /** 只有一天可说时，第二格写这句 */ say: string; /** 能用的几天，一颗一天 */ list?: ReactNode; go: (d: string) => void; next?: ReactNode; foot: ReactNode; /** 小字下面另起一行的入口（国庆这几天挨个比） */ tail?: ReactNode; children: ReactNode }) {
  const row = (r: SumRow, first = false, [day, wk] = r.day.split('（')) => (
    <button key={r.date} type="button" className={`pick-sum-row${first ? ' is-first' : ''}`} onClick={() => go(r.date)}>
      {/* 带年份的在 320 超大字号里一行放不下，括号前可以折；等级跟着「（周四）」走，不单剩一个「平」 */}
      <span>{r.pre}<b className="alm-nw">{day}</b>{wk && <span className="zw zh" />}<span className="alm-nw">{wk && <b><span className="pq-l">（</span>{wk}</b>} <em className={`seal${r.tier === '上吉' ? ' is-top' : ''}`} data-lv={r.tier}>{r.tier}</em></span></span>
      <small>{tidy(r.say)}</small>
    </button>
  );
  const says = /^(为什么[^：]*)：(.+)$/.exec(say) ?? [], head = says[1] ?? (/部书/.test(say) ? '书上怎么说' : '');
  return (
    <div className={`alm-teaser pick-sum${good ? '' : ' is-flat'}`} role="status">
      <p className="pick-sum-title">{tidy(title)}{note && <small>{tidy(note)}</small>}</p>
      {wait && <p className="pick-sum-wait">{wait}</p>}
      {rows.map((r, i) => row(r, !i && !wait))}
      {list}
      {!!say && rows.length + (wait ? 1 : 0) < 2 && <p className="pick-sum-say">{head && <b>{head}</b>}{tidy(head && says[2] ? says[2] : say)}</p>}
      <div className="pick-sum-foot">
        <details><summary onClick={(e) => [...e.currentTarget.closest('.pick-sum')!.querySelectorAll<HTMLElement>(':scope > .pick-sum-row')].map((x) => [x, x.getBoundingClientRect().height] as const).forEach(([x, h]) => { x.style.minHeight = `${h}px`; }) /* 占位撑高的那几行别因为展开缩回去，这颗钮会往上跳；收着的那几行不量，量出来的是假高（r31j 排版-2） */}><span>{withGo(more.length ? ((w) => (w ? `${w.day}也行，为什么` : `为什么还推荐${more.length > 1 ? `这 ${more.length} 天` : '这天'}` /* 不写「还有 N 天」：和标题的好日子天数对不上 */))(more.find((r) => /周末/.test(r.say) && !r.day.includes('年') /* 隔年的不提 */)) /* p16-L2；周末的直接写哪天（r05h-2） */ : '为什么，几部书怎么说')}</span></summary>{more.map((r) => row(r))}{children}</details>
        {next}
      </div>
      {foot && <small>{typeof foot === 'string' ? tidy(foot) : foot}</small>}
      {tail}
    </div>
  );
}
