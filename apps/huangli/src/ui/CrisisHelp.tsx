/** 轻生一类的话：只给关心的话和求助电话（第十一轮 r28-3）。命中与否用 domain/qiuzhu 的 isCrisis 判。r28-1：看病、受伤、被打、借钱去赌的也用它（kind，用 helpKind 判）；lead 是这一页自己的一句。 */
import { useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { crisisText, helpRegion, mindLine, quickTel, type HelpKind } from '../domain/qiuzhu';
import { deviceTimeZone } from '../services/deviceZone';
import { tidy, tidyUser } from './tidy';

/** 电话做成大按钮，一眼能按到（第三十三批：原来是几行带下划线的字）。样式写在这里：哪一页都用得到，又不进首屏样式。 */
const btn = (main: boolean, wide = main): CSSProperties => ({ display: 'flex', flexWrap: 'wrap', columnGap: '0.35em', flex: wide ? '1 1 100%' : '1 1 40%', boxSizing: 'border-box', alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: '4px 12px', border: '1px solid var(--zhu-bg)', borderRadius: 10, background: main ? 'var(--zhu-bg)' : 'none', color: main ? 'var(--on-zhu)' : 'var(--mo)', font: '600 var(--fs-md)/1.4 var(--sn)', textAlign: 'center', textDecoration: 'none' });

/** 滚到眼前时，上下让开顶栏和底栏。 */
const ROOM = 'calc(var(--app-safe-top, 0px) + 72px) 0 calc(env(safe-area-inset-bottom, 0px) + 84px)';
/** 一个逗号前后各自不拆：窄屏、超大字不把「，」折到行首。 */
const whole = (s: string) => s.split('，').map((x, i, a) => <span key={x} className="alm-nw">{i < a.length - 1 ? `${x}，` : x}</span>);
const here = () => helpRegion(deviceTimeZone(true) ?? '');
/** 名字加号码半行放不下的（「心理援助热线 12356」、带区号的）自己占一行，不断成两截（r28j-9）。 */
const Call = ({ x, main, three }: { x: { label: string; tel: string }; main: boolean; /** 三个短的排一行，超大字自己折 */ three?: boolean }) => <a href={`tel:${x.tel.replace(/-/g, '')}`} style={{ ...btn(main, x.label.length + x.tel.length * 0.55 > 6), ...(three && x.label.length + x.tel.length * 0.55 <= 6 ? { flex: '1 1 max(28%, 5.5em)' } : {}) }}><span className="alm-nw">{x.label}</span>{' '}<span className="alm-nw">{x.tel}</span></a>;

/** 总卡底下直达的四样：点了换成那一张。 */
const FOUR: [HelpKind, string][] = [['lost', '孩子不见了'], ['ill', '有人受伤'], ['harm', '有人打我'], ['life', '不想活了']];
export function CrisisHelp({ kind: kind0 = 'life', lead = '', head, last, onGo, go = '是工作、写稿的事，接着查', goNote }: { /** 按钮底下一句：点了会拿这几个字去做什么 */ goNote?: string; /** 是工作、写稿的事（qiuzhu aboutWork），或在查书的：给一条接着查的路 */ onGo?: false | (() => void); go?: string; kind?: HelpKind | 'all'; lead?: string; /** 不急的：先回他的话，电话放最后 */ last?: boolean; /** 先问一声的那种，换个开头 */ head?: string }) {
  const [is, setIs] = useState<HelpKind | null>(null), kind = kind0 === 'danger' && is ? is : kind0;
  // 低烧、睡不好、猫狗拉肚子：说一句看医生、问兽医，号码一行小字，不弹整张卡（盲测十一甲）
  if (kind === 'doctor' || kind === 'vet') return ((t) => <div role="status" style={{ display: 'grid', gap: 8, margin: '12px 0' }}>
    <p style={{ margin: 0 }}><b>{tidy(head ?? t.head)}</b></p>
    <p style={{ margin: 0 }}>{tidy(lead + t.near)}</p>
    <p style={{ margin: 0 }}>{tidy(t.danger)}</p>
    {kind === 'doctor' && <PhoneLine lead="忽然加重了别等" only={/急救/} />}
  </div>)(crisisText(here(), kind));
  const t = crisisText(here(), kind), tel = t.tel.length > 0 && <p style={{ scrollMargin: ROOM, display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>{t.tel.map((x, i) => <Call key={x.tel} x={x} main={(kind === 'danger' || !i) && !last && kind !== 'money'} />)}</p>;
  return (
    <div className="alm-found" role="alert" style={{ display: 'grid' /* 选日子页收起搜索时 .alm-found 整个藏掉，格子底下的电话跟着没了（盲测七乙） */, scrollMargin: ROOM, gap: 10, margin: '12px 0', padding: 16, border: '1px solid var(--rule-2)', borderRadius: 16, background: 'var(--card)' }}>
      <p style={{ margin: 0, font: '600 var(--fs-xl)/1.5 var(--hd)' }}>{whole(head ?? t.head)}</p>
      {!last && tel /* 电话紧跟着头一句：超大字也不用往下翻 */}
      <p style={{ margin: 0 }}>{tidy(lead + t.near)}</p>
      {t.danger && <p style={{ margin: 0 }}>{tidy(t.danger)}</p>}
      {kind === 'danger' && <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>{FOUR.map(([k, l]) => <button key={k} type="button" style={btn(false)} onClick={() => setIs(k)}><span>{whole(l)}</span></button>)}</p>}
      {last && tel}
      {onGo && <button type="button" style={btn(false, true)} onClick={onGo}><span>{whole(go)}</span></button>}
      {onGo && goNote && <p style={{ margin: 0 }}><small>{tidy(goNote)}</small></p>}
    </div>
  );
}
/** 卡比那句问话长，换上来以后从头看起。写成固定的一个，重画时不会再滚。 */
const toTop = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'start' });
/** 格子收起、跳走以后还留着的那张（Say.tsx useCardStays 递来，App 摆在页面最上头）：自己点「收起」才走。 */
export const CARD_LEFT = 'huangli:cardleft';
export interface Left { kind: HelpKind | 'ask'; /** 那句存没存 */ note?: string }
export function LeftCard({ kind, note, onClose }: Left & { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { toTop(box.current); const t = setTimeout(() => toTop(box.current), 700); return () => clearTimeout(t); }, []); // 再来一次：有的页存完自己会滚走（今日页）、换页会回到原来的位置
  // 口气像的多半是平常话，不一直跟着人：存完自己跳的那一页留着，再换一页就收
  useEffect(() => { if (kind !== 'ask') return; let n = 0; const on = () => { if (++n > 1) onClose(); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  // 口气像的：一行，贴在顶栏底下，滚到哪都看得见，也不把人拉回页首
  if (kind === 'ask') return <div className="no-print" role="status" style={{ position: 'sticky', top: 'calc(var(--app-safe-top, 0px) + var(--head-h, 61px))', zIndex: 9, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, margin: '-16px -16px 12px', padding: '0 16px', borderBottom: '1px solid var(--rule-2)', background: 'var(--card)' }}><PhoneLine lead={REAL} /><button type="button" className="dj-inline" style={{ flex: 'none', minHeight: 44 }} onClick={onClose}>收起</button></div>;
  return <div ref={box} id="left-card" className="no-print" style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}><CrisisHelp kind={kind} />{note && <p style={{ margin: 0 }}><small>{tidy(note)}</small></p>}<button type="button" className="dj-inline" style={{ minHeight: 44 }} onClick={onClose}>收起</button></div>;
}
/** 没认出来的那屏最前头：电话不用再点（mang3）。没核到号码的地方先说打当地的，再给领事保护热线。 */
export function Phones() {
  const t = quickTel(here());
  return <>{!here() && <p style={{ margin: 0 }}>{tidy('有危险、有急病，先打当地的报警、急救电话。拿中国护照的，也可以打：')}</p>}<p style={{ scrollMargin: ROOM, display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>{t.map((x) => <Call key={x.tel} x={x} main={false} three />)}</p>{!mindLine(here()) && <p style={{ margin: 0 }}><small>{tidy('想找人说说话，可以打当地的心理援助热线。')}</small></p>}</>;
}
/** 口气像求助的，答案最上头那一行的开头（D-0047 第 267 条起）。 */
export const REAL = '要是真的在发生：';
/** 电话收成一行小字（当地两三个）：看得见、按得到，又不像在疑心人出事。only：只摆哪几样（病着的不摆报警；梦见着火、地震的要摆火警）。 */
export function PhoneLine({ lead = '急事', only = /^(?!火警)/ }: { lead?: string | ReactElement; only?: RegExp }) {
  const t = quickTel(here()).filter((x) => only.test(x.label)).slice(0, 4);
  return (
    <p className="no-print" role="group" aria-label="急事打的电话" style={{ scrollMargin: ROOM, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '0.7em', margin: 0, font: '400 var(--fs-sm)/1.4 var(--sn)', color: 'var(--mo-2)' }}>
      {typeof lead !== 'string' && <span>{lead}</span>}
      {(typeof lead === 'string' || !here()) && <span>{tidy(here() && typeof lead === 'string' ? lead : '有危险先打当地的报警、急救电话')}</span>}
      {/* 两颗两颗一起折：一行四颗，放不下就两两排齐，不剩一颗单独在底下 */}
      <span style={{ display: 'flex', flexWrap: 'wrap', columnGap: '0.7em' }}>{[t.slice(0, 2), t.slice(2)].map((two, i) => <span key={i} style={{ display: 'flex', columnGap: '0.7em' }}>{two.map((x) => <a key={x.tel} href={`tel:${x.tel.replace(/-/g, '')}`} className="alm-nw" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--mo)', textUnderlineOffset: 4 }}>{`${x.label.replace(/(?:援助|危机|通)?(?:热线|专线)$/, '')} ${x.tel}`}</a>)}</span>)}</span>
    </p>
  );
}
const SOFT: [HelpKind, string][] = [['life', '我很难受'], ['harm', '有人伤害我'], ['ill', '病了、伤了'], ['lost', '人走丢了'], ['scam', '被骗了钱'], ['trap', '着火、落水、被困住']];
/**
 * 没认出问的是哪类事：顶上写他的原话，平常的几样在前（children），电话收成一行，求助收在后面。near：口气像求助的，那行号码提到最上头。
 * near 以外的，求助那排收起来。这一屏没有吉凶。换了一句话要重新问，用的地方给 key。
 */
export function AskFirst({ q, near, ask = '想看哪一样？', children }: { q: string; near?: boolean; ask?: string; children?: ReactNode }) {
  const [is, setIs] = useState<HelpKind | null>(null);
  if (is) return <div ref={toTop} style={{ scrollMarginTop: 'calc(var(--app-safe-top, 0px) + 84px)' }}><CrisisHelp kind={is} lead={is === 'harm' ? '被人碰了身子的，先别洗澡，72 小时内去医院检查。' : ''} head={is === 'life' ? '别一个人扛着。' : undefined} /></div>;
  const soft = <p style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: 0 }}>
    {SOFT.map(([k, l]) => <button key={k} type="button" style={{ ...btn(false, true), flex: '1 1 max(28%, 5.5em)', padding: '4px 6px', borderColor: 'var(--rule-2)', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.4 var(--sn)' }} onClick={() => setIs(k)}><span>{whole(l)}</span></button>)}
  </p>;
  return (
    <div role="status" style={{ display: 'grid', gap: 10, margin: '12px 0' }}>
      {near && <PhoneLine lead={REAL} only={/./} />}
      <p style={{ margin: 0 }}><b>{tidyUser(`你问「${q}」。`)}{tidy(ask)}</b></p>
      {children}
      {!near && <PhoneLine only={/./} />}
      {near ? soft : <details><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.6 var(--sn)', textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer' }}>心里难受，或有人出事</summary>{soft}</details>}
    </div>
  );
}
/** 那屏上接着的一颗（「我在查书」「从下面挑一件事」）。 */
export const Other = ({ children, onClick }: { children: string; onClick: () => void }) => <button type="button" style={btn(false, true)} onClick={onClick}><span>{whole(children)}</span></button>;
/** 小六壬没认出问的是哪类事：点一句现成的就出结果。q 同 AskFirst；ready 猜得最像的在头一个；onBody：身体的事另有去处，不起课。 */
export function AskKind({ q, near, ready, onPick, onBody, onEdit }: { q: string; near?: boolean; ready: string[]; onPick: (q: string) => void; onBody: (who: 'self' | 'test') => void; onEdit: () => void }) {
  const grid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(7.5em, calc(50% - 5px)), 1fr))', gap: 10, margin: 0 };
  return (
    <AskFirst q={q} near={near} ask="问的是哪类事？">
      <p style={grid}>
        {ready.map((x, i) => <button key={x} type="button" style={{ ...btn(!near && !i, false), textWrap: 'balance' }} onClick={() => onPick(x)}>{x}</button>)}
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
/** bare：没找到的那屏，多是平常话，不说「心里撑不住」；也不只摆「找人帮忙」四个字，要看得出是求助。 */
/** loud：写的认不出、又不像平常话，电话直接摆出一行，不用点开（r28j-2）。没找到、还在等结果的不算。 */
/** from：趁他不在才搬家的，那行写给不方便让他知道的人，点开是有人伤害我那张卡。 */
export function HelpLine({ loud, from, bare }: { loud?: boolean; from?: string; bare?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <div className="no-print" style={{ margin: '12px 0' }}>
      <button type="button" aria-expanded={on} onClick={() => setOn(!on)} style={{ minHeight: 44, padding: 0, border: 0, background: 'none', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.6 var(--sn)', textAlign: 'left', cursor: 'pointer' }}>
        {from ? <span className="alm-nw">不方便让{from}知道的，</span> : bare ? <span className="alm-nw">遇到急事、难事：</span> : <><span className="alm-nw">心里撑不住，</span><span className="alm-nw">或者正有危险：</span></>}<span className="alm-nw" style={{ textDecoration: 'underline', textUnderlineOffset: 4 }}>{from ? '先看这里' : '找人帮忙'}</span><span aria-hidden="true"> {on ? '⌃' : '›'}</span>
      </button>
      {on ? <CrisisHelp kind={from ? 'harm' : 'all'} /> : loud && <PhoneLine />}
    </div>
  );
}
