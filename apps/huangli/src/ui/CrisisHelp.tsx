/** 轻生一类的话：只给关心的话和求助电话（第十一轮 r28-3）。命中与否用 domain/qiuzhu 的 isCrisis 判。r28-1：看病、受伤、被打、借钱去赌的也用它（kind，用 helpKind 判）；lead 是这一页自己的一句。 */
import { useState, type CSSProperties } from 'react';
import { crisisText, type HelpKind } from '../domain/qiuzhu';
import { holidayDefault } from '../services/holidayRegion';
import { tidy, tidyUser, tidyWords } from './tidy';

/** 电话做成大按钮，一眼能按到（第三十三批：原来是几行带下划线的字）。样式写在这里：哪一页都用得到，又不进首屏样式。 */
const btn = (main: boolean): CSSProperties => ({ display: 'flex', flex: main ? '1 1 100%' : '1 1 40%', boxSizing: 'border-box', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '4px 12px', border: '1px solid var(--zhu-bg)', borderRadius: 10, background: main ? 'var(--zhu-bg)' : 'none', color: main ? 'var(--on-zhu)' : 'var(--mo)', font: '600 var(--fs-md)/1.4 var(--sn)', textAlign: 'center', textDecoration: 'none' });

export function CrisisHelp({ kind = 'life', lead = '', head }: { kind?: HelpKind | 'all'; lead?: string; /** 先问一声的那种，换个开头 */ head?: string }) {
  const t = crisisText(holidayDefault(), kind);
  return (
    <div className="alm-found" role="alert" style={{ gap: 10, margin: '12px 0', padding: 16, border: '1px solid var(--rule-2)', borderRadius: 16, background: 'var(--card)' }}>
      <p style={{ margin: 0, font: '600 var(--fs-xl)/1.5 var(--hd)' }}>{tidyWords(head ?? t.head)}</p>
      <p style={{ margin: 0 }}>{tidy(lead + t.near)}</p>
      {t.danger && <p style={{ margin: 0 }}>{tidy(t.danger)}</p>}
      {t.tel.length > 0 && <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '4px 0 0' }}>{t.tel.map((x, i) => <a key={x.tel} href={`tel:${x.tel.replace(/-/g, '')}`} style={btn(!i && kind !== 'doctor')}>{x.label} {x.tel}</a>)}</p>}
    </div>
  );
}
/** 卡比那句问话长，换上来以后从头看起。写成固定的一个，重画时不会再滚。 */
const toTop = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'start' });
/** 说不准的先轻轻问一句（r28i-1）：选「人很难受」出求助的话，选另一样照常走。不管是哪种先问，热线都先写一行小的。换了一句话要重新问，用的地方给 key。 */
export function AskFirst({ said, other, onOther }: { said: string; other: string; onOther: () => void }) {
  const [hard, setHard] = useState(false);
  if (hard) return <div ref={toTop} style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}><CrisisHelp head="别一个人扛着。" /></div>;
  const line = crisisText(holidayDefault()).tel[0];
  return (
    <div role="status" style={{ display: 'grid', gap: 10, margin: '12px 0' }}>
      <p style={{ margin: 0 }}><b>{tidyUser(`你说的「${said}」，是事情太多，还是人很难受？`)}</b></p>
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>
        <button type="button" style={btn(false)} onClick={() => setHard(true)}>人很难受</button>
        <button type="button" style={btn(false)} onClick={onOther}><span>{other.split('，').map((x, i, a) => <span key={x} className="alm-nw">{i < a.length - 1 ? `${x}，` : x}</span>)}</span></button>
      </p>
      <p style={{ margin: 0 }}><small>{line ? <>{tidyWords('想找人说说话，可以打')}<a href={`tel:${line.tel}`} style={{ whiteSpace: 'nowrap' }}>{line.label} {line.tel}</a></> : tidy('想找人说说话，可以打当地的心理援助热线。')}</small></p>
    </div>
  );
}
/** 认词总会漏：能随手写字、会回结论的四处，底下常年留这一行，写什么都在，不让人觉得是被判断出来的（r28i 第二轮）。 */
export function HelpLine() {
  const [on, setOn] = useState(false);
  return (
    <div className="no-print" style={{ margin: '12px 0' }}>
      <button type="button" aria-expanded={on} onClick={() => setOn(!on)} style={{ minHeight: 44, padding: 0, border: 0, background: 'none', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.6 var(--sn)', textAlign: 'left', cursor: 'pointer' }}>
        <span className="alm-nw">心里撑不住，</span><span className="alm-nw">或者正有危险：</span><span className="alm-nw" style={{ textDecoration: 'underline', textUnderlineOffset: 4 }}>找人帮忙</span><span aria-hidden="true"> {on ? '⌃' : '›'}</span>
      </button>
      {on && <CrisisHelp kind="all" />}
    </div>
  );
}
