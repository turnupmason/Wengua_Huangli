/** 推算每一项各自成包，打开哪一项只下哪一项；免费那次的说明和那次的结果也在这里管。 */
import { useEffect, useState, type ComponentType } from 'react';
import { KEEP_LAST, dropSaved, keepLast, markToolTried, toolLeft, toolSaved, toolTried, trialNote } from '../../domain/dianji';
import { CALENDAR_ONLY } from '../../domain/flags';
import { useJiaStore } from '../../services/jia';
import { afterFirstView } from '../../services/startup';
import { lazyRetry } from '../shell';
import { tidy } from '../tidy';
import { KeepCtx, SaveTa, TrialCtx, forgetTyped, zxOtherSet, type Trial } from './toolKit';
import { SetPick, readyLate } from './toolBase';
import { readyShare } from './toolShareLazy';
import './toolResults.css';

const one = (load: () => Promise<ComponentType>) => lazyRetry(load, undefined, <p className="alm-state dj-wait" role="status">{tidy('正在打开工具，第一次要几秒。')}</p>);
export const ONES: Record<string, ReturnType<typeof one>> = {
  qiming: one(() => import('./tools/QimingTool').then((m) => m.default)),
  wojia: one(() => import('./tools/WojiaTool').then((m) => m.default)),
  ...(CALENDAR_ONLY ? null : { xiaoliuren: one(() => import('./tools/XiaoliurenTool').then((m) => m.default)) }),
  ...(CALENDAR_ONLY ? null : { zhanyan: one(() => import('./tools/ZhanyanTool').then((m) => m.default)) }),
  shendan: one(() => import('./tools/ShendanTool').then((m) => m.default)),
  chuxing: one(() => import('./tools/ChuxingTool').then((m) => m.default)),
  yingqin: one(() => import('./tools/YingqinTool').then((m) => m.default)),
  wenchang: one(() => import('./tools/WenchangTool').then((m) => m.default)),
  suyao: one(() => import('./tools/SuyaoTool').then((m) => m.default)),
  guansha: one(() => import('./tools/GuanshaTool').then((m) => m.default)),
  anzao: one(() => import('./tools/AnzaoTool').then((m) => m.default)),
  xiufang: one(() => import('./tools/XiufangTool').then((m) => m.default)),
  donggong: one(() => import('./tools/DonggongTool').then((m) => m.default)),
  benming: one(() => import('./tools/BenmingTool').then((m) => m.default)),
  hehun: one(() => import('./tools/HehunTool').then((m) => m.default)),
  ...(CALENDAR_ONLY ? null : { jiemeng: one(() => import('./tools/DreamTool').then((m) => m.DreamTool)) }),
  riqi: one(() => import('./tools/DayTool').then((m) => m.DayTool)),
  nianjing: one(() => import('./tools/YearTool').then((m) => m.YearTool)),
  zuoqi: one(() => import('./tools/ZuoqiTool').then((m) => m.ZuoqiTool)),
  zuoxiang: one(() => import('./tools/ZuoxiangTool').then((m) => m.ZuoxiangTool)),
  menshui: one(() => import('./tools/MenshuiTool').then((m) => m.MenshuiTool)),
};
/** 全部先取好：测试里一画就要有。 */
export const readyTools = () => Promise.all([...Object.values(ONES), SaveTa, SetPick].map((x) => x.preload())).then(() => Promise.all([readyLate(), readyShare()]));

/** trial：免费用户用可试的一项（D-0021 第 26 点）；spent：进页面时已经试过。 */
export default function Tools({ id, trial, spent }: { id: string; trial?: boolean; spent?: boolean }) {
  const [used, setUsed] = useState(!!spent);
  const [tail, setTail] = useState<HTMLElement | null>(null);
  const [turn, setTurn] = useState(0); // 清掉以后从头画一遍
  const [saved, setSaved] = useState(() => (spent || toolLeft(id) !== null ? toolSaved(id) : undefined));
  // 第十轮 I-30：同页刚用掉的那次也记下（按哪一套算的），同页切到别的一套时才说得出结果在哪一套
  const [store] = useJiaStore();
  // 第六轮 I-30：坐向那次是按别的一套算的，结果不在下面，页顶不说「下面是你那次算的结果」
  const below = !!trial && used && saved !== undefined && !(id === 'zuoxiang' && zxOtherSet(saved, store.sets[store.cur] ?? {}));
  const ctx: Trial = { spent: used, saved, tail: below ? tail : null, note: trialNote(id, used, below), spend: (input) => (markToolTried(id, input), setUsed(toolTried(id)), setSaved(input)) };
  const [keep] = useState(() => (KEEP_LAST.has(id) ? (input: unknown) => { keepLast(id, input); setSaved(input); } : null));
  const clear = <button type="button" className="dj-inline" onClick={() => { dropSaved(id); forgetTyped(); setSaved(undefined); setTurn((n) => n + 1); }}>清掉填的和结果</button>;
  // 会员状态是开页以后才核到的：trial 那一刻由有变无，工具要还在树上原来的位置，不然整个重挂，刚打的字、刚出的求助卡都没了（mang5a）
  return (
    <TrialCtx.Provider value={trial ? ctx : null}>
      {trial && used && !below && <p className="alm-state" role="note">{tidy(ctx.note)}</p>}
      <KeepCtx.Provider value={trial ? null : keep}><ToolOf key={turn} id={id} /></KeepCtx.Provider>
      {/* 有结果可看的，头一屏先是结果，「用过了」跟开通按钮放在结果后面 */}
      {trial && below && <p className="alm-state" role="note">{tidy(ctx.note)}{!toolLeft(id) && <>{' '}{clear}</> /* 免费用完后锁住了，两个人的生日也要清得掉（盲审五 w60m-1） */}</p>}
      {!trial && keep && saved !== undefined && <p className="alm-state no-print" role="note">{tidy('填的和结果留在这台设备上，下次打开还在。')} {clear}</p>}
      {trial && <div ref={setTail} />}
    </TrialCtx.Provider>
  );
}
function ToolOf({ id }: { id: string }) {
  const [store] = useJiaStore();
  const One = ONES[id] ?? ONES.hehun;
  const [, got] = useState(false);
  // 表单画出来以后，出结果、分享要用的在后台下好；到了再画一次，表单里要排节气、立春的小字补上
  useEffect(() => afterFirstView(() => { void readyLate().then(() => got(true)); void readyShare().catch(() => {}); }), []);
  // 坐向工具换一套「我家」就重新带入（朝向、生日都按新的一套）；起名只用孩子生日按钮，不必重来
  return <One key={id === 'zuoxiang' || id === 'wojia' ? store.cur : id} />;
}
