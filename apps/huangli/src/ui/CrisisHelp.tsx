/** 轻生一类的话：只给关心的话和求助电话（第十一轮 r28-3）。命中与否用 domain/qiuzhu 的 isCrisis 判。r28-1：看病、受伤、被打、借钱去赌的也用它（kind，用 helpKind 判）；lead 是这一页自己的一句。 */
import { useState, type CSSProperties } from 'react';
import { crisisText, helpRegion, mindLine, type HelpKind } from '../domain/qiuzhu';
import { deviceTimeZone } from '../services/deviceZone';
import { tidy, tidyUser } from './tidy';

/** 电话做成大按钮，一眼能按到（第三十三批：原来是几行带下划线的字）。样式写在这里：哪一页都用得到，又不进首屏样式。 */
const btn = (main: boolean, wide = main): CSSProperties => ({ display: 'flex', flexWrap: 'wrap', columnGap: '0.35em', flex: wide ? '1 1 100%' : '1 1 40%', boxSizing: 'border-box', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '4px 12px', border: '1px solid var(--zhu-bg)', borderRadius: 10, background: main ? 'var(--zhu-bg)' : 'none', color: main ? 'var(--on-zhu)' : 'var(--mo)', font: '600 var(--fs-md)/1.4 var(--sn)', textAlign: 'center', textDecoration: 'none' });

/** 一个逗号前后各自不拆：窄屏、超大字不把「，」折到行首。 */
const whole = (s: string) => s.split('，').map((x, i, a) => <span key={x} className="alm-nw">{i < a.length - 1 ? `${x}，` : x}</span>);
const here = () => helpRegion(deviceTimeZone(true) ?? '');
/** 名字加号码半行放不下的（「心理援助热线 12356」、带区号的）自己占一行，不断成两截（r28j-9）。 */
const Call = ({ x, main }: { x: { label: string; tel: string }; main: boolean }) => <a href={`tel:${x.tel.replace(/-/g, '')}`} style={btn(main, x.label.length + x.tel.length * 0.55 > 6)}><span className="alm-nw">{x.label}</span>{' '}<span className="alm-nw">{x.tel}</span></a>;

export function CrisisHelp({ kind = 'life', lead = '', head, onGo }: { /** 是工作、写稿的事（qiuzhu aboutWork）：给一条接着查的路 */ onGo?: false | (() => void); kind?: HelpKind | 'all'; lead?: string; /** 先问一声的那种，换个开头 */ head?: string }) {
  const t = crisisText(here(), kind);
  return (
    <div className="alm-found" role="alert" style={{ gap: 10, margin: '12px 0', padding: 16, border: '1px solid var(--rule-2)', borderRadius: 16, background: 'var(--card)' }}>
      <p style={{ margin: 0, font: '600 var(--fs-xl)/1.5 var(--hd)' }}>{whole(head ?? t.head)}</p>
      {t.tel.length > 0 && <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>{t.tel.map((x, i) => <Call key={x.tel} x={x} main={!i && kind !== 'doctor'} />)}</p> /* 电话紧跟着头一句：超大字也不用往下翻 */}
      <p style={{ margin: 0 }}>{tidy(lead + t.near)}</p>
      {t.danger && <p style={{ margin: 0 }}>{tidy(t.danger)}</p>}
      {onGo && <button type="button" style={btn(false, true)} onClick={onGo}>{whole('是工作、写稿的事，接着查')}</button>}
    </div>
  );
}
/** 卡比那句问话长，换上来以后从头看起。写成固定的一个，重画时不会再滚。 */
const toTop = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'start' });
/** 说不准的先轻轻问一句（r28i-1）：选「人很难受」出求助的话，选另一样照常走。不管是哪种先问，热线都摆成一颗能点的钮（r28j：原来一行小字，手抖点不中）。换了一句话要重新问，用的地方给 key。ask、hard：解梦问的是「梦见的，还是心里的事」。 */
export function AskFirst({ said, other, onOther, ask = '是事情太多，还是人很难受？', hard: hardSay = '人很难受' }: { said: string; other: string; onOther: () => void; ask?: string; hard?: string }) {
  const [hard, setHard] = useState(false);
  if (hard) return <div ref={toTop} style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}><CrisisHelp head="别一个人扛着。" /></div>;
    return (
    <div role="status" style={{ display: 'grid', gap: 10, margin: '12px 0' }}>
      <p style={{ margin: 0 }}><b>{tidyUser(`你说的「${said}」，${ask}`)}</b></p>
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>
        <button type="button" style={btn(false)} onClick={() => setHard(true)}>{hardSay}</button>
        <button type="button" style={btn(false)} onClick={onOther}><span>{whole(other)}</span></button>
      </p>
      <TalkTo />
    </div>
  );
}
/** 「想找人说说话」和一颗心理热线的钮；没核到号码的地方只说一句。 */
export function TalkTo() {
  const line = mindLine(here());
  return line ? <div><p style={{ margin: '0 0 6px' }}><small>{tidy('想找人说说话，可以打：')}</small></p><Call x={line} main={false} /></div> : <p style={{ margin: 0 }}><small>{tidy('想找人说说话，可以打当地的心理援助热线。')}</small></p>;
}
/** 小六壬没认出问的是哪类事（r28j-2）：不给吉凶，先问一句是哪一类，点了再出，求助那行就在问句下面。 */
export function AskKind({ said, kinds, onPick }: { said: string; kinds: [string, string][]; onPick: (k: string) => void }) {
  const [is, setIs] = useState('');
  if (is) return <div ref={toTop} style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}>{is === 'doctor' ? <CrisisHelp kind="doctor" /> : <CrisisHelp head="别一个人扛着。" />}</div>;
  return (
    <div role="status" style={{ display: 'grid', gap: 10, margin: '12px 0' }}>
      <p style={{ margin: 0 }}><b>{tidy('想问的是哪一类？')}</b></p>
      <p style={{ margin: 0 }}><small>{tidyUser(said)}</small></p>
      <div style={{ margin: '-14px 0 -12px' }}><HelpLine /></div>{/* 放在几颗钮上面：窄屏、超大字也不用往下翻 */}
      <p style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(7.5em, 1fr))', gap: 10, margin: 0 }}>
        {[...kinds, ['doctor', '身体、看病'], ['hard', '人很难受']].map(([k, l]) => <button key={k} type="button" style={btn(false)} onClick={() => (k === 'doctor' || k === 'hard' ? setIs(k) : onPick(k))}>{l}</button>)}
      </p>
    </div>
  );
}
/** 认词总会漏：能随手写字、会回结论的四处，底下常年留这一行，写什么都在，不让人觉得是被判断出来的（r28i 第二轮）。 */
/** loud：搜的是一整句人话（典籍检索），热线直接摆出来，不用点开（r28j-2）。 */
export function HelpLine({ loud }: { loud?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <div className="no-print" style={{ margin: '12px 0' }}>
      <button type="button" aria-expanded={on} onClick={() => setOn(!on)} style={{ minHeight: 44, padding: 0, border: 0, background: 'none', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.6 var(--sn)', textAlign: 'left', cursor: 'pointer' }}>
        <span className="alm-nw">心里撑不住，</span><span className="alm-nw">或者正有危险：</span><span className="alm-nw" style={{ textDecoration: 'underline', textUnderlineOffset: 4 }}>找人帮忙</span><span aria-hidden="true"> {on ? '⌃' : '›'}</span>
      </button>
      {on ? <CrisisHelp kind="all" /> : loud && <TalkTo />}
    </div>
  );
}
