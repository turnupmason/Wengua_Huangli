/** 「今天顺不顺」（D-0043 第三节）：两下记完，漏了不催。下午五点以前问昨天，以后问今天。 */
import { useState } from 'react';
import { useAsk } from './TodayExtras';
import { chosenZone, cityName, nowClock, ymd } from '../domain/almanacShared';
import { cutSaid, fieldHelp } from '../domain/fieldHelp';
import { CALENDAR_ONLY } from '../domain/flags';
import { again, askDay, NOTE_MAX, noteHint, sameNote, sameSay, SHUN_WORD, shunSays, shunTitle, type Shun } from '../domain/shun';
import { gap } from '../domain/familyDays';
import { homeNow } from '../services/digest';
import { askSide, gzFor, meBirth, useJia } from '../services/jia';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { askYesterday, dayFacts, putShun, readShuns, useShuns } from '../services/shun';
import { OLD, Say } from './Say';
import { tidy, tidyUser, withGo } from './tidy';
import './shun.css';

/** 记一天：先存下点的那个，再补那天黄历怎么说，断网也不丢。 */
export async function markDay(day: string, v: Shun['v']): Promise<boolean> {
  if (!putShun(day, { ...readShuns()[day], v })) return false;
  const f = await dayFacts(day);
  const now = readShuns()[day];
  return now ? putShun(day, { ...now, ...f }) : true; // 等的时候又去掉了，不写回来
}
export function ShunButtons({ day, name, onErr }: { day: string; name: string; onErr: (s: string) => void }) {
  const x = useShuns()[day];
  return (
    <div className="shun-btns" role="group" aria-label={`${name}过得怎么样`}>
      {([1, 0, -1] as const).map((v) => <button key={v} type="button" data-v={v} aria-pressed={x?.v === v} onClick={() => void markDay(day, v).then((ok) => onErr(ok ? '' : NO_SAVE))}>{SHUN_WORD[v]}</button>)}
    </div>
  );
}
export function ShunNote({ day }: { day: string }) {
  const all = useShuns(), x = all[day];
  // 上回写的那句放在格子上面：写了有人给他看（N31e-2）
  const was = Object.keys(all).filter((d) => d < day && again(all[d].n)).sort().pop();
  const [n, setN] = useState(() => readShuns()[day]?.n ?? ''); // 自己这一格照原样放回，像求助的别处不翻出来（services/shun.ts shown）
  const [said, setSaid] = useState('');
  if (!x) return null;
  const same = n.trim() === (readShuns()[day]?.n ?? ''), like = same && x.n ? sameNote(all, day) : undefined; // 存下以后才说（D-0047 第 172 条）
  const { day: today, h } = nowClock(), now = day === askDay(today, h);
  const keep = () => { if (same) return; const { n: _, ...rest } = x, t = cutSaid(n.trim(), NOTE_MAX); setN(t); setSaid(putShun(day, { ...rest, ...(t ? { n: t } : {}) }) ? (now && day !== today ? '记下了，写在昨天那格' /* 早上记的梦（r21i-2） */ : '记下了') : NO_SAVE); };
  return (<>
    <Say max={NOTE_MAX} value={n} onValue={(v) => { setN(v); setSaid(''); if (!v && !same) putShun(day, (({ n: _, ...rest }) => rest)(x)); /* 等着看口气时先存下的，认出来就去掉 */ }} note={fieldHelp(x.n) ? OLD : '这句不存。平常的话，换个说法就能写。'}>{(box, help) => <><form className="shun-note" onSubmit={(e) => { e.preventDefault(); keep(); }}>
      <input {...box} aria-label="写一句（选填）" placeholder={noteHint(CALENDAR_ONLY && now)} onBlur={() => { box.onBlur(); keep(); }} /* 写完没点「记下」就走开的，替他存下（05h-10） */ />
      {!same && <button type="submit">记下</button>}
      {said && <small role="status">{said}</small>}
      {was && !n.trim() /* 动笔了就收，不拿不相干的旧话夹在中间（r21i-3） */ && <small>{tidyUser(`${Number(was.slice(5, 7))}月${Number(was.slice(8))}日写的：${all[was].n}`)}</small>}
    </form>{help}</>}</Say>
    {like && <a className="shun-same" href={`#/today?d=${like}`}>{((s) => <>{tidyUser(s.slice(0, s.lastIndexOf('那天')))}{withGo(s.slice(s.lastIndexOf('那天')))}</>)(sameSay(all, like, day))}</a>}
  </>);
}

/** 翻到以前那天，最上面放自己写的那句（r21i-1：点「上回记……」过来，整页没有它）。只在屏上，分享、存图里没有。 */
export function WroteThat({ day }: { day: string }) {
  const x = useShuns()[day];
  return x?.n ? <p className="today-note no-print">{tidyUser(`你写的：${x.n.replace(/[。.]$/, '')}，那天${SHUN_WORD[x.v]}`)}</p> : null;
}

/** page：这一页说的是哪天。翻到明天那页问的仍是今天，写上日期，不以为在给明天打分（盲审三 t23f-1、t06f-5）。 */
export function ShunCard({ page }: { page?: string }) {
  const { day: today, h } = nowClock();
  const [day] = useState(() => askDay(today, h)); // 点的时候跨过五点，不换到另一天
  const all = useShuns();
  const [jia] = useJia();
  const birth = meBirth(jia);
  const [err, setErr] = useState('');
  const [ask] = useState(() => day === today || askYesterday(today));
  const [had] = useState(() => day !== today && !!all[day]); // 昨晚答过的，早上不再问（N34-9），只留看规律那行
  const x = all[day], n = Object.keys(all).length;
  const name = `${today === ymd(new Date()) ? '' : cityName(chosenZone('') ?? '') /* 办事地选了别处，屏上不留两个「今天」（盲审四 v19m-4） */}${day === today ? '今天' : '昨天'}${page && page !== today ? `（${Number(day.slice(5, 7))}月${Number(day.slice(8))}日）` : ''}`;
  // 正问着「每晚 9 点说一声」「昨天那一课准不准」的，这句先让着；今天点过的照样能改
  const [sad] = useState(() => { const h = homeNow(today); return !!h.sad?.(today) || !!h.sad?.(day); }); // 做七没完、忌日当天和第二天不问（N26-5）
  const may = useAsk('shun', ask && !sad && !x, ['back', 'daily']);
  if (!ask || (!x && !may)) return null;
  const zhi = birth ? gzFor(jia, birth)?.[1] ?? '' : '', t0 = shunTitle(all, zhi);
  const title = /^满|^看你/.test(t0) ? t0 : shunSays(all, zhi)[0].split('；')[0].replace(/。$/, ''); // 直接把答话写出来，不用点进去才看得到（39h-3）
  return (
    <section className="shun-card" aria-label={had ? '过得顺不顺' : `${name}过得顺不顺`}>
      {!had && <div className="shun-ask"><b>{name}过得顺不顺？</b><ShunButtons day={day} name={name} onErr={setErr} /></div>}
      {err && <p role="alert">{tidy(err)}</p>}
      {x && !had && <ShunNote key={day} day={day} />}
      {x && !had && !CALENDAR_ONLY && <a href="#/tuisuan/jiemeng">{withGo('昨晚做了梦？记一句')}</a>}
      {(x || (n > 0 && gap(today, Object.keys(all).sort().pop()!) <= 7) /* 一周没记的收起来，不天天挂着同一句（39i-5）；「我的」里还能进去 */) && <a href="#/shun">{withGo(`记了 ${n} 天，${!birth && /^满|^看你/.test(title) ? (askSide(jia) ? '上面点一下你是谁，才对得出准不准' : '填上生日才对得出准不准') /* 头一天就说（N03g-1） */ : title}`)}</a>}
      {x && n === 3 && hasNativeBridge() && <a href="#/tixing?to=desk"><span>{withGo('好时辰可以放到桌面，不打开也看得到')}</span></a>}
    </section>
  );
}
