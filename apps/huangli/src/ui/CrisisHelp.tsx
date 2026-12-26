/** 轻生一类的话：只给关心的话和求助电话（第十一轮 r28-3）。命中与否用 domain/qiuzhu 的 isCrisis 判。r28-1：看病、受伤、被打、借钱去赌的也用它（kind，用 helpKind 判）；lead 是这一页自己的一句。 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { crisisText, helpRegion, mindLine, quickTel, type HelpKind } from '../domain/qiuzhu';
import { deviceTimeZone } from '../services/deviceZone';
import { tidy } from './tidy';

/** 电话做成大按钮，一眼能按到（第三十三批：原来是几行带下划线的字）。样式写在这里：哪一页都用得到，又不进首屏样式。 */
const btn = (main: boolean, wide = main): CSSProperties => ({ display: 'flex', flexWrap: 'wrap', columnGap: '0.35em', flex: wide ? '1 1 100%' : '1 1 40%', boxSizing: 'border-box', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '4px 12px', border: '1px solid var(--zhu-bg)', borderRadius: 10, background: main ? 'var(--zhu-bg)' : 'none', color: main ? 'var(--on-zhu)' : 'var(--mo)', font: '600 var(--fs-md)/1.4 var(--sn)', textAlign: 'center', textDecoration: 'none' });

/** 一个逗号前后各自不拆：窄屏、超大字不把「，」折到行首。 */
const whole = (s: string) => s.split('，').map((x, i, a) => <span key={x} className="alm-nw">{i < a.length - 1 ? `${x}，` : x}</span>);
const here = () => helpRegion(deviceTimeZone(true) ?? '');
/** 名字加号码半行放不下的（「心理援助热线 12356」、带区号的）自己占一行，不断成两截（r28j-9）。 */
const Call = ({ x, main }: { x: { label: string; tel: string }; main: boolean }) => <a href={`tel:${x.tel.replace(/-/g, '')}`} style={btn(main, x.label.length + x.tel.length * 0.55 > 6)}><span className="alm-nw">{x.label}</span>{' '}<span className="alm-nw">{x.tel}</span></a>;

export function CrisisHelp({ kind = 'life', lead = '', head, onGo, go = '是工作、写稿的事，接着查', goNote }: { /** 按钮底下一句：点了会拿这几个字去做什么 */ goNote?: string; /** 是工作、写稿的事（qiuzhu aboutWork），或在查书的：给一条接着查的路 */ onGo?: false | (() => void); go?: string; kind?: HelpKind | 'all'; lead?: string; /** 先问一声的那种，换个开头 */ head?: string }) {
  const t = crisisText(here(), kind);
  return (
    <div className="alm-found" role="alert" style={{ gap: 10, margin: '12px 0', padding: 16, border: '1px solid var(--rule-2)', borderRadius: 16, background: 'var(--card)' }}>
      <p style={{ margin: 0, font: '600 var(--fs-xl)/1.5 var(--hd)' }}>{whole(head ?? t.head)}</p>
      {t.tel.length > 0 && <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>{t.tel.map((x, i) => <Call key={x.tel} x={x} main={!i && kind !== 'doctor'} />)}</p> /* 电话紧跟着头一句：超大字也不用往下翻 */}
      <p style={{ margin: 0 }}>{tidy(lead + t.near)}</p>
      {t.danger && <p style={{ margin: 0 }}>{tidy(t.danger)}</p>}
      {onGo && <button type="button" style={btn(false, true)} onClick={onGo}><span>{whole(go)}</span></button>}
      {onGo && goNote && <p style={{ margin: 0 }}><small>{tidy(goNote)}</small></p>}
    </div>
  );
}
/** 卡比那句问话长，换上来以后从头看起。写成固定的一个，重画时不会再滚。 */
const toTop = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'start' });
/** 没认出来的那屏最前头：电话不用再点（mang3）。没核到号码的地方照实说一句。 */
export function Phones() {
  const t = quickTel(here());
  return t.length > 0
    ? <><p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>{t.map((x) => <Call key={x.tel} x={x} main={false} />)}</p>{!mindLine(here()) && <p style={{ margin: 0 }}><small>{tidy('想找人说说话，可以打当地的心理援助热线。')}</small></p>}</>
    : <p style={{ margin: 0 }}>{tidy('有危险、有急病，打当地的报警、急救电话；心里撑不住，打当地的心理援助热线。')}</p>;
}
const STUCK: [HelpKind, string][] = [['harm', '有人伤害我，逼我，不让我走'], ['life', '我很难受，撑不住'], ['ill', '病了、伤了'], ['scam', '被骗了钱']];
/**
 * 没认出来的先问一声（r28i-1、r28j-2，mang3 改）：电话一打开就在；前两颗并排是「有人伤害我」「我很难受」，再是「病了、伤了」「被骗了钱」，平常的几样在后面（children）。
 * 不念他写的原话，不问「是事情多还是人难受」。换了一句话要重新问，用的地方给 key。
 */
export function AskFirst({ ask = '先问一声，是哪一样？', children }: { ask?: string; children?: ReactNode }) {
  const [is, setIs] = useState<HelpKind | null>(null);
  if (is) return <div ref={toTop} style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}><CrisisHelp kind={is} head={is === 'life' ? '别一个人扛着。' : undefined} /></div>;
  return (
    <div role="status" style={{ display: 'grid', gap: 10, margin: '12px 0' }}>
      <p style={{ margin: 0 }}><b>{tidy(ask)}</b></p>
      <Phones />
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>
        {STUCK.map(([k, l]) => <button key={k} type="button" style={{ ...btn(false, true), flex: '1 1 max(40%, 8.5em)' /* 窄屏超大字各占一行，不把「伤害我」拆开 */ }} onClick={() => setIs(k)}><span>{whole(l)}</span></button>)}
      </p>
      {children}
    </div>
  );
}
/** 那屏上接着的一颗（「我在查书」「从下面挑一件事」）。 */
export const Other = ({ children, onClick }: { children: string; onClick: () => void }) => <button type="button" style={btn(false, true)} onClick={onClick}><span>{whole(children)}</span></button>;
/** 小六壬没认出问的是哪类事：点了类，再列几句现成的，点哪句只答哪句，原话不配吉凶（mang3）。 */
export function AskKind({ ready, onPick, onEdit, at = null }: { ready: [string, string[]][]; onPick: (q: string) => void; onEdit: () => void; /** 一上来就停在哪一类 */ at?: string | null }) {
  const [on, setOn] = useState(at), [body, setBody] = useState(false);
  if (body) return <div ref={toTop} style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}><CrisisHelp kind="doctor" /><Phones /></div>;
  const list = ready.find(([l]) => l === on)?.[1];
  const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(7.5em, calc(50% - 5px)), 1fr))', gap: 10, margin: 0 };
  return (
    <AskFirst>
      <p style={{ margin: 0 }}><small>{tidy(list ? '想问的是不是这样的？点一句，只答这一句。' : '平常的事，点一样：')}</small></p>
      {list
        ? <p style={{ display: 'grid', gap: 10, margin: 0 }}>{list.map((x) => <button key={x} type="button" style={btn(false, true)} onClick={() => onPick(x)}>{x}</button>)}</p>
        : <p style={grid}>{[...ready.map(([l]) => l), '身体、看病'].map((l) => <button key={l} type="button" style={btn(false)} onClick={() => (l === '身体、看病' ? setBody(true) : setOn(l))}>{l}</button>)}</p>}
      <p style={grid}>{list && <button type="button" style={btn(false)} onClick={() => setOn(null)}>换一类</button>}<button type="button" style={btn(false)} onClick={onEdit}>改一改再问</button></p>
    </AskFirst>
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
      {on ? <CrisisHelp kind="all" /> : loud && <Phones />}
    </div>
  );
}
