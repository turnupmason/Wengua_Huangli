/** 典籍 › 古书里的××（#/dianji/jie?k=小年）：一个节日或节气，几部书各怎么写，一屏看全、一次抄走（r28：写稿子的要的）。免费，字都在本机。 */
import { useState, type ReactNode } from 'react';
import { nowClock } from '../../domain/almanacShared';
import { currentLang, toJian } from '../../domain/fanti';
import { HOW } from '../../domain/guonian';
import { mdOf } from '../../domain/familyDays';
import { daysTo } from '../../services/picked';
import { shareBase } from '../../domain/shareBase';
import { CalendarButton } from '../AddToCalendar';
import { JIE, SHU, jieDates, jieHash, jieKey, jieNexts, jieNote, jieText, jieWhen, quoteHref, quoted, srcOf } from '../../domain/jieQuotes';
import { BOOKS } from '../../domain/dianjiBooks';
import { tidy, tidyUser, withGo } from '../tidy';
import { phrases } from './answer';
import { JIAN_KEY } from './Markdown';
import { copyWords } from './toolShareLazy';

const NAMES = Object.keys(JIE), LISTS: [string, string[]][] = [['节日', NAMES.slice(24)], ['二十四节气', NAMES.slice(0, 24)]];
/** 成书先后（年代照书目 dianjiBooks.ts）。《玉匣记》传为东晋、历代增补，《鳌头》只知明代：定不下来，不排。 */
const AGE = ['B051', 'B020', 'B031', 'B055', 'B079', 'B053', 'B102', 'B008', 'B007', 'B078'];
const stored = () => { try { return localStorage.getItem(JIAN_KEY) !== '0'; } catch { return true; } };

export function JieView({ k: asked, member, back }: { k: string; member: boolean; back: ReactNode }) {
  const today = nowClock().day, k = jieKey(asked), qs = k ? JIE[k] : [];
  const day = k && jieDates(k, today).find((d) => d >= today) /* 小年两天，头一天过了放第二天 */, far = !!day && daysTo(day, today) > 10; // 社日两部书算法不同，没有日子可放
  const [jian, setJian] = useState(stored), [said, setSaid] = useState('');
  const ids = [...new Set(qs.map((q) => SHU[q[0]][0]))], dated = AGE.filter((x) => ids.includes(x)), first = dated.length > 1 ? qs.find((q) => SHU[q[0]][0] === dated[0]) : undefined; // 哪条说法成书最早（r28j）
  const turns = currentLang() === 'jian' && qs.some((q) => toJian(q[2]) !== q[2]), fan = currentLang() === 'fan' || (turns && !jian);
  return (
    <div className="dj-page dj-jie">
      {back}
      <header className="dj-head">
        <h1>古书里的{k ?? '节日'}</h1>
        <p className="pro-intro">{k ? phrases(jieWhen(k, today)) : tidy(asked ? '这个日子，收的书里没有写到。看看别的：' : '过节、交节气那天，古人做什么，书里怎么写。')}</p>
        {k === '小年' && <p className="pro-intro">{tidy(`怎么过：送灶君、扫尘，傍晚以后送就好。${HOW.xiaonian}`)}<a href="#/guonian">看过年安排<span className="go" aria-hidden="true"> ›</span></a></p>}
      </header>
      {k && (
        <section className="pro-card" aria-label={`${k}的原话`}>
          <ol className="jie-list">
            {qs.map((q) => (
              <li key={q[2]}>
                {q === first && <small className="jie-first">{tidy(`${dated.length < ids.length ? '年代查得到的几部里' : '这几部书里'}，它成书最早`)}</small>}
                <p>{tidy(q[3])}</p>
                <blockquote>{tidyUser(quoted(q, fan))}</blockquote>
                <a href={quoteHref(q, member)}><small>{withGo(srcOf(q).replace(/·/g, '\u2060·')) /* 折行时「·」留在上一行 */}</small></a>
                <small className="jie-era">{tidy(`成书：${BOOKS[SHU[q[0]][0]].era}`)}</small>
              </li>
            ))}
          </ol>
          <p className="jie-kind">{tidy(qs.length > 1 ? '上面都是原书的字句，点书名停在写着它的那一行。' : '这是原书的字句，点书名停在写着它的那一行。')}</p>
          {/* 转述：原书第 193 页「家家户户祭灶君」（r26i-5） */}
          {k === '小年' && <p className="jie-kind">{tidy('今人写的')}<a className="dj-inline" href="#/dianji/book?b=B081&d=dianji%2FB081.md&h=%E5%B0%8F%E5%B9%B4">《中华择吉》</a>{tidy('也说：腊月廿四叫小年，那一夜家家祭灶神，送灶君上天。这是转述，不是原书字句。')}</p>}
          <div className="jie-acts">
            <button type="button" className="is-main" onClick={() => void copyWords(jieText(k, today, fan)).then(setSaid)}>{qs.length > 1 ? '全部抄走' : '抄走这一条'}</button>
            {turns && <button type="button" onClick={() => { setJian(!jian); setSaid(''); try { localStorage.setItem(JIAN_KEY, jian ? '0' : '1'); } catch { /* 存不了：只管这一次 */ } }}>{jian ? '看繁体原文' : '换成简体看'}</button>}
            <span role="status">{said}</span>
            {day && <CalendarButton label={far ? '放进手机日历，提前 10 天说' : '放进手机日历'} name={k} days={() => [{ title: k, date: day, note: `${qs.length} 条古书原话，头一条：${jieNote(k, shareBase(), fan)}`, ...(far ? { ahead: 10 } : {}) }]} />}
          </div>
        </section>
      )}
      <nav className="pro-card jie-all" aria-label="别的节日、节气">
        {LISTS.map(([name, xs]) => <div key={name}><h2>{name}</h2><ul>{xs.map((x) => <li key={x}><a href={jieHash(x)} aria-current={x === k ? 'page' : undefined}>{x}</a></li>)}</ul></div>)}
      </nav>
    </div>
  );
}

/** 典籍首页那几行：往后十天里的节日、节气，头一个带一句原话，点开就是那一屏。 */
export function JieToday() {
  const [[k, n], ...more] = jieNexts(nowClock().day), [q] = JIE[k];
  return (<div>
    <a className="jie-today" href={jieHash(k)}>
      <b>今天翻到这一页</b><small>{n ? `${k}还有 ${n} 天` : `今天${k}`}<span className="go" aria-hidden="true"> ›</span></small>
      <div>{tidyUser(`${quoted(q)}《${SHU[q[0]][1]}》`)}</div>
    </a>
    {more.map(([x, d]) => <a key={x} className="jie-today" href={jieHash(x)}><b>古书里的{x}</b><small>{d ? `还有 ${d} 天` : '就是今天'}<span className="go" aria-hidden="true"> ›</span></small></a>)}
  </div>);
}

/** 检索的是节日、节气：结果上面先给那一屏。 */
export function JieFound({ q }: { q: string }) {
  const k = jieKey(q);
  // 搜「祀灶」「灶神」的，要的是哪天、怎么过（第四轮补件 2）
  const zao = k === '小年' ? `北方 ${jieDates(k, nowClock().day).map(mdOf).join('，南方 ')}。怎么过、` : '';
  return k ? <a className="dj-continue" href={jieHash(k)}><b>{zao ? '祭灶、小年' : `古书里的${k}`}</b><span>{tidy(`${zao}${new Set(JIE[k].map((x) => SHU[x[0]][0])).size} 部书、${JIE[k].length} 条原话，一屏看全`)}</span><small>›</small></a> : null;
}
