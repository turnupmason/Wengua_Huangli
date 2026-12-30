/** 「顺不顺」（#/shun，D-0043）：最近五周一张图、自己的规律、去年今天、一年一张图。只存本机，按需加载。 */
import { useEffect, useMemo, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { cutAfter } from '../domain/cutAfter';
import { shareBase } from '../domain/calendarShare';
import { dayOf } from '../domain/familyDays';
import { showPreview } from '../domain/shareDelivery';
import { FIRST, sameNotes, shunMonth, shunRows, shunSays, SHUN_WORD, yearsAgo, type ShunMonth, type Shuns } from '../domain/shun';
import { askSide, gzFor, meBirth, useJia } from '../services/jia';
import { fillSaid, putShun, readShuns, useShuns } from '../services/shun';
import { Hushed } from './Say';
import { ShunButtons, ShunNote } from './ShunCard';
import { tidy, tidyUser } from './tidy';
import './next.css';
import './shun.css';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const WEEK = '一二三四五六日';
const wd = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;

export function ShunView() {
  const today = nowClock().day;
  const all = useShuns();
  const [jia] = useJia();
  const birth = meBirth(jia);
  const [own, setAt] = useState(''), at = own || today; // 没点过别的日子的一直是今天（隔天回来也是）
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(true);
  const fill = () => { setBusy(true); void fillSaid(today).catch(() => {}).finally(() => setBusy(false)); };
  useEffect(fill, []); // eslint-disable-line react-hooks/exhaustive-deps
  const from = plus(today, -28 - wd(today));
  const days = Array.from({ length: 35 }, (_, i) => plus(from, i));
  const zhi = birth ? gzFor(jia, birth)?.[1] ?? '' : '', says = shunSays(all, zhi), rows = shunRows(all, zhi);
  const wait = busy && Object.values(all).some((x) => !x.s && x.j === undefined); // 记的时候没连上，正在补：先不下结论
  const miss = !wait && rows.some((r) => !r.huang), again = miss && rows.some((r) => !r.huang && r.d >= plus(today, -34)); // 五周以前的补不了（fillSaid），不给空按的「重试」
  const [calUp] = useState(() => !rows.length); // 进来时一天没记的，格子一直在上面：点了「顺」不插一张卡把它顶下去（盲审五 w46m-L1）
  const old = yearsAgo(all, today);
  const raw = readShuns(), notes = Object.entries(all).filter(([d]) => raw[d]?.n).reverse(); // 像求助的那几句 all 里没有：只写「一句话」，点开才看得到
  const same = useMemo(() => sameNotes(all), [all]);
  const can = at <= today && at >= plus(today, -7);
  const name = at === today ? '今天' : md(at);
  const cal = (
      <section className="home-days is-card">
        <h2>最近五周</h2>
        <p>{tidy(`${md(days[0])}到${md(days[days.length - 1])}。漏了的，点那天补上，往前 7 天都行。`) /* 几月写在这里，格子里只写日，不折行（iPhone 实拍 App-82） */}</p>
        <div className="shun-cal" role="group" aria-label="最近五周，点一天看或补记">
          {[...WEEK].map((w) => <span key={w} aria-hidden="true">{w}</span>)}
          {days.map((d, i) => {
            const week = Math.floor(i / 7) * 7, x = all[d], off = d > today || (!x && d < plus(today, -7)); // 补不了的那几格压暗，不像能点
            return <button key={d} type="button" disabled={off} aria-pressed={d === at} data-v={x?.v} aria-label={`${md(d)}，${x ? SHUN_WORD[x.v] : d > today ? '还没到' : off ? '没记，过了 7 天补不了' : '没记'}`} onClick={() => { setAt(d); setErr(''); }}><b>{Number(d.slice(8))}</b>{days.slice(week, week + 7).some((v) => all[v]) && <small>{x ? SHUN_WORD[x.v] : ''}</small> /* 一整排都没记的，数字在格子正中（盲审五 w38m-L8） */}</button>;
          })}
        </div>
        <div className="shun-ask"><b>{name}{all[at] ? '' : '还没记'}</b>{can ? <ShunButtons day={at} name={name} onErr={setErr} /> : <span>{all[at] ? SHUN_WORD[all[at].v] : tidy('过了 7 天，不补了')}</span>}</div>
        {err && <p role="alert">{tidy(err)}</p>}
        {all[at] && <ShunNote key={at} day={at} />}
        {all[at] && <div className="home-acts"><button type="button" aria-label={`去掉这天，${md(at)}`} onClick={() => putShun(at, null)}>去掉这天</button></div>}
      </section>
  );
  // 首页问「黄历说见面顺的那几天，你过得怎样」点进来的：第一屏先答（L01h-3），格子放后面；一天没记的先给今天那三颗按钮
  return (
    <div className="home-days shun-page">
      <h1>过得顺不顺</h1>
      {rows.length < FIRST && <p>{tidy('每天点一下，看看黄历说的和你过的对不对得上。')}</p>}
      {old && <section className="home-days is-card"><h2>{old.n === 1 ? '去年' : `${old.n} 年前`}今天</h2><p>{tidyUser(old.note)}</p></section>}
      {calUp && cal}
      {rows.length > 0 && <section className="home-days is-card">
        <h2>你的规律</h2>
        {wait && <p role="status">{tidy('正在看那几天黄历怎么说…')}</p>}
        {miss && <p className="alm-state is-error" role="status">{tidy('有几天黄历怎么说，没取到。')}{again && <button type="button" onClick={fill}>重试</button>}</p>}
        {says.filter((s) => !wait || s.startsWith('记了')).map((s, i) => <p key={s} className={i || wait ? undefined : 'shun-say'}>{cutAfter(s, '，；：').map((x, k) => (/（.*、/.test(x) ? tidy(x) /* 括号里一串日子接着排，不另起一块（r21i-8） */ : <span key={k} className="nobr">{tidy(x)}</span>)) /* 一小句一小句折行，不把「不顺 9 天」拆成「不｜顺 9 天」 */}</p>)}
        <h3>黄历那天说的，你过得怎样</h3>
        <ul className="home-rows">{rows.map((r) => <li key={r.d}><span className="shun-row"><b>{md(r.d)}</b><b>{r.me}</b></span>{(wait || r.huang) && <small>{cutAfter(wait && !all[r.d].s ? '正在取…' : r.huang, '，；').map((x, i) => <span key={i} className="nobr">{tidy(x)}</span>) /* 一样一样折行，不拆成「办事｜顺」 */}</small>}</li>)}</ul>
        {!birth && <p>{tidy(`${askSide(jia) ? '点一下你是丈夫还是妻子' : '填上生日'}，每天才有哪样顺、哪样缓，才对得出准不准。`)}<a href={askSide(jia) ? '#/today' : '#/today?jia=1'}>{askSide(jia) ? '去今日页点' : '填生日'}<span className="go" aria-hidden="true"> ›</span></a></p> /* N03g-1 */}
      </section>}
      {!calUp && cal}
      {Object.keys(all).length >= 30 && <Year all={all} today={today} />}
      {notes.length > 0 && <section className="home-days is-card"><h2>写过的</h2>{same.length > 0 && <><h3>差不多的，记过几回</h3><ul className="home-rows">{same.map((g) => <li key={g.days}><span><b>{tidyUser(g.say)}</b><small>{tidy(g.days)}</small></span></li>)}</ul><h3>一天一天的</h3></>}{notes.some(([, x]) => !x.n) && <p><small>{tidy('比较私人的先收起来，怕旁边的人看见；点开就是原话。')}</small></p>}<ul className="home-rows">{notes.slice(0, 60).map(([d, x]) => <li key={d}><span><b>{tidy(`${dayOf(d, today)}，${SHUN_WORD[x.v]}`)}</b>{x.n ? <small>{tidyUser(x.n)}</small> : <Hushed label="一句话" text={raw[d].n!} />}</span></li>)}</ul></section>}
      {((m) => m && <MonthImage m={m} now={today.slice(0, 7)} />)(shunMonth(all, today, zhi))}
      <p><small>{tidy('只存在这台设备上，不发给服务器。换手机')}<span className="alm-nw">先<a href="#/cunfen">存一份</a>。</span></small></p>
    </div>
  );
}

/** 把一个月存成一张图（r35h）：记满 10 天才有这颗钮。自己写的话默认不在图上，预览里点了才带。 */
function MonthImage({ m, now }: { m: ShunMonth; now: string }) {
  const [say, setSay] = useState('');
  const go = async () => {
    setSay('正在画…');
    const file = await import('../domain/shareLooks').then((x) => x.shunFile(m, `${shareBase()}#/shun`)).catch(() => null);
    setSay(file ? '' : navigator.onLine === false ? '网络断了，连上再点一次。' : '没能画出来，再点一次。');
    if (file) await showPreview(file);
  };
  return <div className="home-acts shun-save"><button type="button" onClick={() => void go()}>{m.month === now ? '把这个月存成图片' : `把${Number(m.month.slice(5))}月存成图片`}</button><span role="status">{say && tidy(say)}</span></div>;
}

/** 往前 12 个月，一月一行。 */
function Year({ all, today }: { all: Shuns; today: string }) {
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 12 + i, 1)); return d.toISOString().slice(0, 7); });
  const n = (v: number, m = '') => Object.entries(all).filter(([d, x]) => d >= months[0] && d.startsWith(m) && x.v === v).length;
  return (
    <section className="home-days is-card">
      <h2>这一年</h2>
      <p className="shun-key">{([1, 0, -1] as const).map((v) => <span key={v}><i data-v={v} aria-hidden="true" />{`${SHUN_WORD[v]} ${n(v)} 天`}</span>)}<span><i data-v="none" aria-hidden="true" />没记</span></p>
      <div className="shun-year">{months.map((m) => (
        <div key={m} role="img" aria-label={`${Number(m.slice(5))}月：${([1, 0, -1] as const).map((v) => `${SHUN_WORD[v]} ${n(v, m)} 天`).join('，')}`}>
          <span>{Number(m.slice(5))}月</span>
          {Array.from({ length: new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).getUTCDate() }, (_, i) => <i key={i} data-v={all[`${m}-${String(i + 1).padStart(2, '0')}`]?.v} />)}
        </div>
      ))}</div>
    </section>
  );
}
