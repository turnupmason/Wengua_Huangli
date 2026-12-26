/** 轻生一类的话：只给关心的话和求助电话（第十一轮 r28-3）。命中与否用 domain/qiuzhu 的 isCrisis 判。r28-1：看病、受伤、被打、借钱去赌的也用它（kind，用 helpKind 判）；lead 是这一页自己的一句。 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { crisisText, helpRegion, mindLine, nameHelp, noteKind, quickTel, type HelpKind } from '../domain/qiuzhu';
import { deviceTimeZone } from '../services/deviceZone';
import { tidy, tidyUser } from './tidy';

/** 电话做成大按钮，一眼能按到（第三十三批：原来是几行带下划线的字）。样式写在这里：哪一页都用得到，又不进首屏样式。 */
const btn = (main: boolean, wide = main): CSSProperties => ({ display: 'flex', flexWrap: 'wrap', columnGap: '0.35em', flex: wide ? '1 1 100%' : '1 1 40%', boxSizing: 'border-box', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '4px 12px', border: '1px solid var(--zhu-bg)', borderRadius: 10, background: main ? 'var(--zhu-bg)' : 'none', color: main ? 'var(--on-zhu)' : 'var(--mo)', font: '600 var(--fs-md)/1.4 var(--sn)', textAlign: 'center', textDecoration: 'none' });

/** 一个逗号前后各自不拆：窄屏、超大字不把「，」折到行首。 */
const whole = (s: string) => s.split('，').map((x, i, a) => <span key={x} className="alm-nw">{i < a.length - 1 ? `${x}，` : x}</span>);
const here = () => helpRegion(deviceTimeZone(true) ?? '');
/** 名字加号码半行放不下的（「心理援助热线 12356」、带区号的）自己占一行，不断成两截（r28j-9）。 */
const Call = ({ x, main, three }: { x: { label: string; tel: string }; main: boolean; /** 三个短的排一行，超大字自己折 */ three?: boolean }) => <a href={`tel:${x.tel.replace(/-/g, '')}`} style={{ ...btn(main, x.label.length + x.tel.length * 0.55 > 6), ...(three && x.label.length + x.tel.length * 0.55 <= 6 ? { flex: '1 1 max(28%, 5.5em)' } : {}) }}><span className="alm-nw">{x.label}</span>{' '}<span className="alm-nw">{x.tel}</span></a>;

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
/** 没认出来的那屏最前头：电话不用再点（mang3）。没核到号码的地方先说打当地的，再给领事保护热线。 */
export function Phones() {
  const t = quickTel(here());
  return <>{!here() && <p style={{ margin: 0 }}>{tidy('有危险、有急病，先打当地的报警、急救电话。拿中国护照的，也可以打：')}</p>}<p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>{t.map((x) => <Call key={x.tel} x={x} main={false} three />)}</p>{!mindLine(here()) && <p style={{ margin: 0 }}><small>{tidy('想找人说说话，可以打当地的心理援助热线。')}</small></p>}</>;
}
/** 电话收成一行小字（当地两三个）：看得见、按得到，又不像在疑心人出事。stick：滚到哪都贴在屏底，让开底下的导航。only：只摆哪几样（病着的不摆报警；梦见着火、地震的要摆火警）。 */
export function PhoneLine({ lead = '急事', stick, only = /^(?!火警)/ }: { lead?: string; stick?: boolean; only?: RegExp }) {
  const t = quickTel(here()).filter((x) => only.test(x.label)).slice(0, 3);
  return (
    <p className="no-print" role="group" aria-label="急事打的电话" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: stick ? '0.5em' : '0.7em', margin: 0, font: '400 var(--fs-sm)/1.4 var(--sn)', color: 'var(--mo-2)', ...(stick && { fontSize: 'min(var(--fs-sm), 5vw)' /* 320 超大字也排得成一行，不盖住上面的几项 */, position: 'sticky', bottom: 'calc(env(safe-area-inset-bottom, 0px) + 76px)', zIndex: 2, padding: '0 8px', border: '1px solid var(--rule)', borderRadius: 12, background: 'var(--card)' }) }}>
      <span>{tidy(here() ? lead : '有危险先打当地的报警、急救电话')}</span>
      {t.map((x) => <a key={x.tel} href={`tel:${x.tel.replace(/-/g, '')}`} className="alm-nw" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--mo)', textUnderlineOffset: 4 }}>{`${x.label.replace(/(?:援助|危机|通)?(?:热线|专线)$/, '')} ${x.tel}`}</a>)}
    </p>
  );
}
const STUCK: [HelpKind, string][] = [['harm', '有人伤害我，逼我，不让我走'], ['life', '我很难受，撑不住'], ['ill', '病了、伤了'], ['scam', '被骗了钱'], ['lost', '人走丢了'], ['trap', '被困住了']];
const SOFT: typeof STUCK = [['life', '我很难受'], ['harm', '有人伤害我'], ['scam', '被骗了钱']];
/**
 * 没认全的先问一声。q：不像求助、只是有字不认得的（askKind cool），顶上写他的原话，平常的几样在前（children），求助收成一排，电话收成一行贴在屏底；
 * 没给 q 的是像求助的：不念原话，电话和求助在最前。这一屏没有吉凶。换了一句话要重新问，用的地方给 key。
 */
export function AskFirst({ q, said = '你问', ask = '想看哪一样？', children }: { q?: string; said?: string; ask?: string; children?: ReactNode }) {
  const [is, setIs] = useState<HelpKind | null>(null);
  if (is) return <div ref={toTop} style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}><CrisisHelp kind={is} head={is === 'life' ? '别一个人扛着。' : undefined} /></div>;
  return (
    <div role="status" style={{ display: 'grid', gap: 10, margin: '12px 0' }}>
      <p style={{ margin: 0 }}><b>{q ? <>{tidyUser(`${said}「${q}」。`)}{tidy(ask)}</> : tidy('先问一声，是哪一样？')}</b></p>
      {q ? children : <Phones />}
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>
        {(q ? SOFT : STUCK).map(([k, l]) => <button key={k} type="button" style={{ ...btn(false, true), flex: q ? '1 1 max(28%, 5.5em)' : '1 1 max(40%, 8.5em)' /* 窄屏超大字各占一行，不把「伤害我」拆开 */, ...(q && { padding: '4px 6px', borderColor: 'var(--rule-2)', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.4 var(--sn)' }) }} onClick={() => setIs(k)}><span>{whole(l)}</span></button>)}
      </p>
      {q ? <PhoneLine stick /> : children}
    </div>
  );
}
/** 自己写的一句像求助的（叫法、顺不顺、办过的事、家里的日子、反馈）：说得出是哪一样的给那张，拿不准的先问（mang5b）。没认出来的，底下留一行「找人帮忙」：认词总会漏，写了一句的都有路走。 */
/** person：称呼格，平常的名字底下什么都不加。 */
export function NoteHelp({ text, person }: { text: string; person?: true }) {
  const k = person ? nameHelp(text) : noteKind(text);
  return !k ? !person && text.trim().length > 3 && <HelpLine /> : (k === 'ask' ? <AskFirst key={text} /> : <CrisisHelp kind={k} />);
}
/** 那屏上接着的一颗（「我在查书」「从下面挑一件事」）。 */
export const Other = ({ children, onClick }: { children: string; onClick: () => void }) => <button type="button" style={btn(false, true)} onClick={onClick}><span>{whole(children)}</span></button>;
/** 小六壬没认出问的是哪类事：点一句现成的就出结果。q 同 AskFirst；ready 猜得最像的在头一个；onBody：身体的事另有去处，不起课。 */
export function AskKind({ q, ready, onPick, onBody, onEdit }: { q?: string; ready: string[]; onPick: (q: string) => void; onBody: (who: 'self' | 'test') => void; onEdit: () => void }) {
  const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(7.5em, calc(50% - 5px)), 1fr))', gap: 10, margin: 0 };
  return (
    <AskFirst q={q}>
      {!q && <p style={{ margin: 0 }}><small>{tidy('平常的事，点一句就看这一句的结果：')}</small></p>}
      <p style={grid}>
        {ready.map((x, i) => <button key={x} type="button" style={{ ...btn(!!q && !i, false), textWrap: 'balance' }} onClick={() => onPick(x)}>{x}</button>)}
        <button type="button" style={btn(false)} onClick={() => onBody('test')}>有没有怀上</button>
        <button type="button" style={btn(false)} onClick={() => onBody('self')}>身体、看病</button>
        <button type="button" style={{ gridColumn: '1 / -1', minHeight: 44, padding: 0, border: 0, background: 'none', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.6 var(--sn)', textAlign: 'left', textDecoration: 'underline', textUnderlineOffset: 4 }} onClick={onEdit}>改一改再问</button>
      </p>
    </AskFirst>
  );
}
/** 今天的免费次数用完了，写的又认不出是哪样：说清为什么没有结果、电话是给谁的（mang5a）。 */
export const Spent = ({ soft }: { /** 不像求助的：电话只留一行 */ soft?: boolean }) => soft ? <div role="status"><p style={{ margin: 0 }}>{tidy('今天的免费次数用完了，这句没有结果，明天再来问。')}</p><PhoneLine /></div> : <div role="status" style={{ display: 'grid', gap: 10, margin: '12px 0' }}><p style={{ margin: 0 }}>{tidy('今天的免费次数用完了，所以这句没有结果。要是有人出事、有危险，或者心里撑不住，现在就打：')}</p><Phones /></div>;
/** 等人、等信的结果底下：真联系不上的，不等一课（mang5a）。 */
export const Missing = () => <div className="no-print" style={{ display: 'grid', gap: 10, margin: '12px 0' }}><p style={{ margin: 0 }}>{tidy('人联系不上、担心出事的，先报警。')}</p><Phones /></div>;
/** 认词总会漏：能随手写字、会回结论的四处，底下常年留这一行，写什么都在，不让人觉得是被判断出来的（r28i 第二轮）。 */
/** loud：写的认不出、又不像平常话，电话直接摆出一行，不用点开（r28j-2）。没找到、还在等结果的不算。 */
export function HelpLine({ loud }: { loud?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <div className="no-print" style={{ margin: '12px 0' }}>
      <button type="button" aria-expanded={on} onClick={() => setOn(!on)} style={{ minHeight: 44, padding: 0, border: 0, background: 'none', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.6 var(--sn)', textAlign: 'left', cursor: 'pointer' }}>
        <span className="alm-nw">心里撑不住，</span><span className="alm-nw">或者正有危险：</span><span className="alm-nw" style={{ textDecoration: 'underline', textUnderlineOffset: 4 }}>找人帮忙</span><span aria-hidden="true"> {on ? '⌃' : '›'}</span>
      </button>
      {on ? <CrisisHelp kind="all" /> : loud && <PhoneLine />}
    </div>
  );
}
