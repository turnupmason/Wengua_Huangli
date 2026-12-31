import { Children, type ReactNode } from 'react';
import { MINNAN_ONLY } from '../domain/plain';
import { tidy, withGo } from './tidy';

/** 只有闽南、台湾通书才避的：行里不写，这里点开说清（N04-6、r14-G）。 */
export const LocalSay = ({ day, name }: { day: string; name: string }) => <details><summary>{withGo(`${day}有的地方有讲究`)}</summary><p>{tidy(`这天书上叫「${name}」，${MINNAN_ONLY}。`)}</p></details>;
export interface SumRow { date: string; pre?: string; day: string; tier: string; say: string }
/** 选日子免费结论卡（第十一轮）：标题一句，头两行整行能点，第一行字最大；第三天起、为什么、几部书怎么说收进一行。恒两格一行，和等待时一样高，月历不跳（e2e/pick-stable.cjs）。 */
const RANK = ['上吉', '次吉', '平'];
/** 收着的那几天怎么说：比露着的都好的才叫「更好」，只点那几天的名；别的写「也行」（盲审三 t01f-7、盲审四 v12m-低3）。 */
export function moreSay(rows: SumRow[], more: SumRow[]): string {
  const rk = (r: SumRow) => (RANK.indexOf(r.tier) + 4) % 4 /* 凶的排最后 */, top = Math.min(...rows.map(rk));
  const up = more.filter((r) => rk(r) < top || (rk(r) === top && r.say.includes('最好的'))), xs = up.length ? up : more, mix = !up.length && new Set(xs.slice(0, 2).map((r) => r.tier)).size > 1 /* 上吉和平不混着说「也行」（盲审七 y01f-13） */;
  return `${xs.slice(0, 2).sort((x, y) => x.date.localeCompare(y.date)) /* 念着顺，不倒着排（盲审三 t01f-13、t25f-15） */.map((r) => `${r.day.split('（')[0]}${mix ? `（${r.tier}）` : ''}`).map((d, i, a) =>  (/年/.test(a.join('')) && xs.slice(0, 2).every((r) => r.date.slice(0, 4) === xs[0].date.slice(0, 4)) ? `${i ? '' : /\d+年/.exec(a.join(' '))![0]}${d.replace(/^\d+年/, '')}` : d)) /* 同一年的只写一回，不一个带一个不带（盲审五 w01f-3） */.join('、')}${xs.length > 2 ? `等 ${xs.length} 天` : ''}${up.length ? '更好' : '也行'}，为什么`;
}
export function PickSum({ title, note, good, rows, more, wait, say, list, go, next, foot, tail, none, why, fold, shut, children }: { title: string; /** 标题旁边的小字 */ note?: string; good: boolean; rows: SumRow[]; more: SumRow[]; /** 第一行还在往后找，先占着位置 */ wait?: ReactNode; /** 只有一天可说时，第二格写这句 */ say: string; /** 能用的几天，一颗一天 */ list?: ReactNode; go: (d: string) => void; next?: ReactNode; foot: ReactNode; /** 小字下面另起一行的入口（国庆这几天挨个比） */ tail?: ReactNode; /** 为什么这个月没有：上面那格（say）已写着的，折起来的里头不再说一遍 */ none?: string; /** 卡上那天的理由：点开先说它，再说别的日子（盲审七 y34f-9） */ why?: ReactNode; /** 折起来的里头没有几部书可看时，写实在有的 */ fold?: string; /** 看病的照旧收着：一眼看到「诸事不宜」不合适 */ shut?: boolean; children: ReactNode }) {
  const row = (r: SumRow, first = false, [day, wk] = r.day.split('（')) => (
    <button key={r.date} type="button" className={`pick-sum-row${first ? ' is-first' : ''}`} onClick={() => go(r.date)}>
      {/* 带年份的在 320 超大字号里一行放不下，括号前可以折；等级跟着「（周四）」走，不单剩一个「平」 */}
      <span>{r.pre}<b className="alm-nw">{day}</b>{wk && <span className="zw zh" />}<span className="alm-nw">{wk && <b><span className="pq-l">（</span>{wk}</b>} <em className={`seal${r.tier === '上吉' ? ' is-top' : ''}`} data-lv={r.tier}>{r.tier}</em></span></span>
      <small>{(r.say.match(/[^。]+。?/g) ?? []).map((x, i) => <span key={i} className="pick-sum-line">{tidy(x)}</span>) /* 一句一行，几件事不连成一串（盲审六 x34m-21、x04f-9） */}</small>
    </button>
  );
  const says = /^(为什么[^：]*)：(.+)$/.exec(say) ?? [], head = says[1] ?? (/部书/.test(say) ? '书上怎么说' : '');
  const inner = [!!none && !(say === none && rows.length + (wait ? 1 : 0) < 2) && <p key="none">{tidy(none.replace(/^为什么：/, '')) /* 外面那颗钮就叫「为什么」（盲审六 x23f-2） */}</p>, ...Children.toArray(children).filter((x) => x !== '') /* 空字也算一个：折起来的点开是空的（盲审六 x10f-3） */];
  return (
    <div className={`alm-teaser pick-sum${good ? '' : ' is-flat'}`} role="status">
      <p className="pick-sum-title" role="heading" aria-level={2} /* 读屏按标题跳得到（盲审二 s20f-M5） */>{tidy(title)}{note && <small>{tidy(note)}</small>}</p>
      {wait && <p className="pick-sum-wait">{wait}</p>}
      {rows.map((r, i) => row(r, !i && !wait))}
      {list}
      {!!say && rows.length + (wait ? 1 : 0) < 2 && <p className="pick-sum-say">{head && <b>{head}</b>}{tidy(head && says[2] ? says[2] : say)}</p>}
      <div className="pick-sum-foot">
        {(more.length > 0 || !!why || Children.toArray(inner).length > 0) && <details open={(!rows.length && !wait && !shut) || undefined} /* 一天都没有的：下面几句直接摊开，卡片不留一大块空（盲审二 s04m-13） */><summary onClick={(e) => [...e.currentTarget.closest('.pick-sum')!.querySelectorAll<HTMLElement>(':scope > .pick-sum-row')].map((x) => [x, x.getBoundingClientRect().height] as const).forEach(([x, h]) => { x.style.minHeight = `${h}px`; }) /* 占位撑高的那几行别因为展开缩回去，这颗钮会往上跳；收着的那几行不量，量出来的是假高（r31j 排版-2） */}><span>{withGo(more.length ? moreSay(rows, more) /* 收着的是哪几天直接写出来，别只问「为什么」（盲审二 s02f-6）；不写「还有 N 天」：和标题的好日子天数对不上 */ : fold ?? '为什么，几部书怎么说')}</span></summary>{why}{more.map((r) => row(r))}{inner}</details>}
        {next}
      </div>
      {foot && <small>{typeof foot === 'string' ? tidy(foot) : foot}</small>}
      {tail}
    </div>
  );
}
