/**
 * 办完一件，接下一件（D-0040 第二节第 3 条）：要准备的事、后面跟着的几件、办完第二天问一句。全部免费，按需加载。
 * NextThing 放在「就定这天」下面；LineMore 是首页倒数那一行点开看到的。
 */
import { useState } from 'react';
import { kidMarks, useJia } from '../services/jia';
import { ANNIV, chainOf, type Chain } from '../domain/after';
import { leftSay } from '../domain/countdown';
import { mdOf, weekOf } from '../domain/familyDays';
import { prepOf, stepsAhead, stepsOf } from '../domain/nextThing';
import { addFamily, readFamily } from '../services/family';
import { setAnswer, setTicked, ticked, type LineItem } from '../services/homeLine';
import { chongSay, deathDay, hourSay, nextSangSay } from '../services/homePlan';
import { hasNativeBridge } from '../services/platform';
import { comingDates, daysTo, dropPicked } from '../services/picked';
import { permission, readRemind, saveRemind } from '../services/remind';
import { CalendarButton } from './AddToCalendar';
import { useRemote } from './common';
import { tidy } from './tidy';
import './next.css';

const when = (d: string, today: string) => `${daysTo(d, today) > 180 && d.slice(0, 4) !== today.slice(0, 4) ? `${d.slice(0, 4)}年` : ''}${mdOf(d)}（${weekOf(d)}）`;

/** 要准备的事，能打勾，存在这台设备。没有清单的事不显示。 */
export function PrepList({ name, date, today }: { name: string; date: string; today: string }) {
  const p = prepOf(name);
  const [done, setDone] = useState(() => ticked({ name, date }));
  if (!p) return null;
  const n = daysTo(date, today);
  const flip = (t: string) => { const next = done.includes(t) ? done.filter((x) => x !== t) : [...done, t]; setDone(next); setTicked({ name, date }, next); };
  const two = [['这几天先备好', p.week], [n === 0 ? '出门前看一眼' : '前一晚', p.eve]] as const;
  return (
    <div className="next-prep">
      {(n <= 1 ? [two[1], two[0]] : two).map(([h, xs]) => (
        <div key={h}><h3>{h}</h3>{xs.map((t) => <label key={t}><input type="checkbox" checked={done.includes(t)} onChange={() => flip(t)} /><span>{tidy(t)}</span></label>)}</div>
      ))}
    </div>
  );
}

/** 后面跟着哪几件：算得出的给哪天，要另挑的给链接，已经定了的给定的那天。 */
export function NextSteps({ name, date, today, chain = chainOf(name) }: { name: string; date: string; today: string; chain?: Chain }) {
  if (!chain) return null;
  const coming = comingDates(today);
  const wedding = chain === 'cert' ? coming.find((x) => x.name === '婚礼')?.date : undefined;
  const death = chain === 'sang' ? deathDay() : undefined;
  const xs = stepsAhead(stepsOf(chain, date, today, { wedding, death }), today).map((s) => ({ ...s, date: s.date ?? (s.e && coming.find((x) => x.event === s.e && x.name !== '领证')?.date) }));
  return (
    <div className={`next-steps${chain === 'sang' ? ' is-sang' : ''}`}>
      <h3>接下来</h3>
      <ul>{xs.map((s) => (
        <li key={s.name}>
          <span><b>{tidy(s.name)}</b><small>{tidy([s.src === '老习俗' ? `老习俗：${s.when}` : s.when, s.note].filter(Boolean).join('。').replace(/。。/g, '。'))}</small></span>
          {s.date ? <time dateTime={s.date}>{tidy(when(s.date, today))}</time>
            // 从领证去挑婚礼：选日子记着「只是去领证」，先放开
            : s.hash && <a href={s.hash} onClick={() => { if (s.e === 'jiaqu') try { localStorage.removeItem('huangli.lingzheng'); } catch { /* 记不下就算了 */ } }}>{s.e ? '去挑' : '去看'}<span aria-hidden="true"> ›</span></a>}
        </li>
      ))}</ul>
      {chain === 'sang' && !death && <p><a href="#/tixing">{tidy('记下过世那天，做七、百日、周年替你排好')}<span aria-hidden="true"> ›</span></a></p>}
    </div>
  );
}

/** 头一次定日子、记家里的日子以后问一次。只问这两样；每天一句不提（D-0040 第六节）。网页发不了提醒，放进手机日历的按钮就在旁边，不问。 */
export function AskRemind() {
  const KEY = 'huangli.askremind.v1';
  const [st, setSt] = useState<'ask' | 'on' | 'off' | ''>(() => {
    try { const r = readRemind(); return hasNativeBridge() && !r.picked && !r.birth && !localStorage.getItem(KEY) ? 'ask' : ''; } catch { return ''; }
  });
  if (!st) return null;
  const keep = () => { try { localStorage.setItem(KEY, '1'); } catch { /* 记不下，下次再问 */ } };
  const yes = async () => {
    keep();
    saveRemind({ ...readRemind(), picked: true, birth: true, kid: true });
    const p = await permission(true).catch(() => 'denied' as const);
    saveRemind(readRemind()); // 刚允许通知，再排一次
    setSt(p === 'granted' ? 'on' : 'off');
  };
  if (st !== 'ask') return <p role="status">{tidy(st === 'on' ? '好了，到日子会说。以后想改，到「提醒」里关。' : '手机没允许通知，现在发不出来。到手机「设置」里找到「问卦•黄历」，打开「通知」就好。')}</p>;
  return (
    <div className="next-ask">
      <p><b>到日子提醒你？</b><br /><small>{tidy('定好的日子提前 7 天、前一晚说；家里的日子提前几天说。没事的日子不响。')}</small></p>
      <div className="home-acts"><button type="button" className="is-main" onClick={() => void yes()}>好，提醒我</button><button type="button" onClick={() => { keep(); setSt(''); }}>先不用</button></div>
    </div>
  );
}

/** 「就定这天」下面这一块：准备、接下来、要不要提醒。 */
export function NextThing({ name, date, today }: { name: string; date: string; today: string }) {
  return <div className="next-thing"><AskRemind /><PrepList key={name + date} name={name} date={date} today={today} /><NextSteps name={name} date={date} today={today} /></div>;
}

/** 办完第二天问一句；丧事不问，只轻轻说一句、给下一个要记的日子。 */
export function AfterAsk({ item, today }: { item: LineItem; today: string }) {
  const real = item.of ?? item.name;
  const [a, setA] = useState<'' | 'ok' | 'bumpy' | 'moved' | 'seen'>('');
  const [saved, setSaved] = useState(false);
  const chain = chainOf(real);
  const ans = (x: 'ok' | 'bumpy' | 'moved' | 'seen') => { setAnswer({ name: real, date: item.date }, x); setA(x); };
  if (item.sang) return (
    <div className="next-thing is-sang">
      <h3>{tidy(`${item.name}。`)}</h3>
      {nextSangSay(today) && <p>{tidy(`${nextSangSay(today)}。`)}</p>}
      <NextSteps name={real} date={item.date} today={today} />
      {a ? null : <p><button type="button" className="is-quiet" onClick={() => ans('seen')}>知道了</button></p>}
    </div>
  );
  if (!a) return (
    <div className="next-thing">
      <h3>{tidy(item.name)}</h3>
      <div className="home-acts"><button type="button" onClick={() => ans('ok')}>顺利</button><button type="button" onClick={() => ans('bumpy')}>有点小插曲</button><button type="button" onClick={() => ans('moved')}>改期了</button></div>
    </div>
  );
  if (a === 'moved') {
    const go = item.event ? `#/pick?e=${item.event}&m=${today.slice(0, 7)}` : item.hash;
    return <div className="next-thing"><p>{tidy('没关系，重新定一天。')}<a href={go} onClick={() => {
      if (!item.event) return;
      dropPicked(item.event, item.date);
      if (real === '领证') try { localStorage.setItem('huangli.lingzheng', 'true'); } catch { /* 记不下就算了 */ }
    }}>{item.event ? `再挑一天${real}` : '去改'}<span aria-hidden="true"> ›</span></a></p></div>;
  }
  const kind = chain && ANNIV[chain];
  const had = !!kind && readFamily().some((x) => x.kind === kind && x.from === item.date);
  return (
    <div className="next-thing">
      <h3>{tidy(a === 'ok' ? '恭喜！' : '过去就好，办成了就是好事。')}</h3>
      {kind && (saved || had ? <p role="status">{tidy('记下了，每年快到这天告诉你。')}<a href="#/tixing">家里的日子<span aria-hidden="true"> ›</span></a></p>
        : <div className="home-acts"><button type="button" className="is-main" onClick={() => setSaved(addFamily([{ kind, name: '', m: Number(item.date.slice(5, 7)), d: Number(item.date.slice(8)), from: item.date }]))}>{`把${real}这天记成纪念日`}</button></div>)}
      <NextSteps name={real} date={item.date} today={today} />
    </div>
  );
}
/** 宝宝从怀着到周岁：满月、剃胎头、百日、周岁串成一条。还没生的按预产期估，不放进手机日历。 */
export function BabyDays({ today }: { today: string }) {
  const [jia] = useJia();
  const xs = (jia.kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && daysTo(k.birth, today) > -366);
  return <>{xs.map((k) => {
    const who = k.name?.trim() || '宝宝';
    const born = k.birth <= today;
    const marks = kidMarks(k.birth).filter(([, d]) => d >= today);
    return (
      <section key={who + k.birth} className="home-days is-card">
        <h2>{tidy(`${who}的日子`)}</h2>
        <p><small>{tidy(born ? `${mdOf(k.birth)}出生。` : `预产期 ${when(k.birth, today)}，还有 ${daysTo(k.birth, today)} 天。`)}</small></p>
        <NextSteps name={who} date={k.birth} today={today} chain="baby" />
        {born && marks.length > 0 && <CalendarButton label="满月、百日、周岁放进手机日历" name={`${who}的日子`} days={() => marks.map(([n, date]) => ({ title: `${who}${n}`, date, ahead: 3 }))} />}
      </section>
    );
  })}</>;
}

/** 过了预产期：生日改没改。 */
function BornAsk({ item }: { item: LineItem }) {
  const x = { name: item.of!, date: item.date };
  const [ok, setOk] = useState(false);
  if (ok) return null;
  const done = () => { setAnswer(x, 'seen'); setOk(true); };
  return (
    <div className="next-thing">
      <h3>宝宝出生了吗？</h3>
      <p><small>{tidy(`现在记的是预产期 ${mdOf(item.date)}。改成真实的生日，满月、百日才算得准。`)}</small></p>
      <div className="home-acts"><button type="button" className="is-main" onClick={() => { location.hash = item.hash; }}>去改生日</button><button type="button" onClick={done}>就是这天</button><button type="button" onClick={done}>先不提</button></div>
    </div>
  );
}

/** 定好的那件：明天、今天的说钟点和冲谁；7 天以内的给准备清单。 */
function PickMore({ item, today }: { item: LineItem; today: string }) {
  const n = daysTo(item.date, today);
  const hour = useRemote<string>(n <= 1 && item.event ? `eve:${item.key}` : null, () => hourSay(item));
  const say = n <= 1 ? [hour.data, chongSay(item.date, today, item.sang)].filter(Boolean).join('。') : '';
  return <>{say && <p>{tidy(`${say}。`)}</p>}{n <= 7 && <PrepList key={item.key} name={item.name} date={item.date} today={today} />}</>;
}

/** 首页倒数那一行点开看到的：每件一行，家里的日子带农历和「周末提前过」，应景的带老习俗。 */
export function LineMore({ items, today }: { items: LineItem[]; today: string }) {
  // 答过的问话还要接着给下一件，不能一答就收走
  const [asked] = useState(() => items.filter((x) => x.ask));
  const rest = items.filter((x) => !x.ask);
  return (
    <ul className="next-more">
      {asked.map((x) => <li key={x.key}>{x.ask === 'born' ? <BornAsk item={x} /> : <AfterAsk item={x} today={today} />}</li>)}
      {rest.map((x) => (
        <li key={x.key} className={`next-thing${x.sang ? ' is-sang' : ''}`}>
          {/* 只有一件的，上面那一行已经说了名字和日期 */}
          <a href={x.hash}>{items.length > 1 ? <><b>{tidy(leftSay(x.name, daysTo(x.date, today), x.sang || x.is))}</b>&nbsp;<small>{tidy(when(x.date, today))}</small></> : x.hash.startsWith('#/tixing') ? '看家里的日子' : '看那一天'}<span aria-hidden="true"> ›</span></a>
          {x.note && <p>{tidy(/。$/.test(x.note) ? x.note : `${x.note}。`)}</p>}
          {(x.event || prepOf(x.name)) && !x.note && <PickMore item={x} today={today} />}
        </li>
      ))}
    </ul>
  );
}
