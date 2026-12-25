/** 取消定日以后接一句（N32）：换个日子，还是不办了。不办了的，给一样对得上的下一步；没有就只收个尾，不硬塞。撤回照旧在底下那一条里。 */
import { useEffect, useRef, useState } from 'react';
import { finWord } from '../domain/after';
import { dayOf, mdOf } from '../domain/familyDays';
import { guonian } from '../domain/guonian';
import { LITTLE } from '../domain/homeSay';
import { daysTo, type Coming } from '../services/picked';
import { tidy, tidyUser, withGo } from './tidy';

export type Gone = Pick<Coming, 'name' | 'date' | 'event' | 'sang'> & { /** 放进过手机日历：那条要自己删 */ cal: boolean };
/** 剪头发说「不剪了」，出门、看病、考试、上班说「不去了」，别的说「不办了」。 */
const noWord = ({ name, event }: Gone) => `不${/^(chuxing|qiuyi|kaoshi|shangren)$/.test(event ?? '') ? '去' : event === 'jiechu' ? '借' : name === '辞职' ? '提' : /^[剪做]/.exec(finWord(name))?.[0] ?? '办'}了`;
const next = (x: Gone, today: string): [string, string] | undefined => {
  const n = daysTo(x.date, today), { eve } = guonian(today);
  if (x.event === 'jiechu') return [`${today < eve && daysTo(eve, today) <= 60 ? '年前' : ''}红包、随礼要不要记一笔`, '#/renqing'];
  if (x.event === 'shangren' || /面试$/.test(x.name)) return ['还有别家的，面试约在哪天，记一下', `#/pick?e=kaoshi&n=${encodeURIComponent('面试')}`];
  if (x.event === 'kaoshi') return ['还有下一场的，记一下哪天', '#/pick?e=kaoshi'];
  if (x.name === '年后开工') return ['过年哪天做什么，都排好了', '#/guonian'];
  if (n <= 14 && (x.event === 'chuxing' || LITTLE.has(x.event!))) return [`${n ? mdOf(x.date) : '今天'}空出来了，看看适合做什么`, n ? `#/today?d=${x.date}` : '#/today'];
};
export function Dropped({ x, today, again }: { x: Gone; today: string; again: () => void }) {
  const [no, setNo] = useState(false), said = useRef<HTMLParagraphElement>(null), go = next(x, today);
  useEffect(() => { if (no) said.current?.focus({ preventScroll: true }); }, [no]); // 按的那颗没了，读屏停到这一句
  return (
    <>
      <h3>{tidyUser(`${x.name} ${dayOf(x.date, today)} 取消了`)}</h3>
      {x.cal && <p>{tidy('手机日历里那条还会响，记得删掉。')}</p>}
      <div className="next-thing">
        {no ? <><p role="status" tabIndex={-1} ref={said}>好，收起来了。</p>{go && <p><a href={go[1]}>{withGo(go[0])}</a></p>}</> : <>
          <p>{tidy(x.sang ? '还要办的，另挑一天。' : `${noWord(x)}，还是换个日子？`)}</p>
          <div className="home-acts"><button type="button" className="is-main" onClick={again}>{x.sang ? '另挑一天' : '换个日子'}</button>{!x.sang && <button type="button" onClick={() => setNo(true)}>{noWord(x)}</button>}</div>
        </>}
      </div>
    </>
  );
}
