/** 底下常留的那一行号码：头一眼就在包里，断了网、别的还没到也看得见。点开的整张卡在 CrisisHelp.tsx，到以前先摆号码。 */
import { useState, type ReactElement } from 'react';
import { helpRegion, quickTel } from '../domain/helpTel';
import { deviceTimeZone } from '../services/deviceZone';
import { lazyRetry } from './shell';
import { tidy } from './tidy';
import type { CrisisHelp } from './CrisisHelp';

/** 滚到眼前时，上下让开顶栏和底栏。 */
export const ROOM = 'calc(var(--app-safe-top, 0px) + 72px) 0 calc(env(safe-area-inset-bottom, 0px) + 84px)';
export const here = () => helpRegion(deviceTimeZone(true) ?? '');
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
type Card = typeof CrisisHelp;
const LazyCard = lazyRetry(() => import('./CrisisHelp').then((m) => m.CrisisHelp), '电话', <PhoneLine />);
let card: Card | undefined;
export const plugCard = (c: Card) => { card = c; };
export const preloadCard = () => LazyCard.preload();
/** 整张求助卡；还没取到的先给号码。 */
export const HelpCard: (p: Parameters<Card>[0]) => ReactElement = (p) => { const C = card ?? LazyCard; return <C {...p} />; };
/** 认词总会漏：能随手写字、会回结论的四处，底下常年留这一行，写什么都在，不让人觉得是被判断出来的（r28i 第二轮）。 */
/** bare：没找到的那屏，多是平常话，不说「心里撑不住」；也不只摆「找人帮忙」四个字，要看得出是求助。 */
/** loud：写的认不出、又不像平常话，电话直接摆出一行，不用点开（r28j-2）。没找到、还在等结果的不算。 */
/** from：趁他不在才搬家的，那行写给不方便让他知道的人，点开是有人伤害我那张卡。 */
export function HelpLine({ loud, from, bare }: { loud?: boolean; from?: string; bare?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <div className="no-print" style={{ margin: '12px 0' }}>
      <button type="button" aria-expanded={on} onClick={() => setOn(!on)} style={{ minHeight: 44, padding: 0, border: 0, background: 'none', color: 'var(--mo-2)', font: '400 var(--fs-sm)/1.6 var(--sn)', textAlign: 'left', cursor: 'pointer' }}>
        {from ? <span className="alm-nw">不方便让{from}知道的，</span> : bare ? <span className="alm-nw">遇到急事、难事：</span> : <><span className="alm-nw">心里撑不住，</span><span className="alm-nw">或者正有危险：</span></>}<span className="alm-nw"><span style={{ textDecoration: 'underline', textUnderlineOffset: 4 }}>{from ? '先看这里' : '找人帮忙'}</span><span aria-hidden="true"> {on ? '⌃' : '›'}</span></span>
      </button>
      {on ? <HelpCard kind={from ? 'harm' : 'all'} /> : loud && <PhoneLine />}
    </div>
  );
}
