/** 分享链接打开时最上面那张大卡：分享时的结论、按什么算的、和这里算的对不对得上。没带分享来的用不着，单独取（PickView.tsx SnapCard）。 */
import type { verifyLink } from '../services/api';
import { cutAfter } from '../domain/cutAfter';
import { elseSay, folkElse, folkGo, goAnyway } from '../domain/calendarShare';
import { hourLabel } from '../domain/hourLabels';
import { FEN_ZUO, xingPoHai } from '../domain/plain';
import { tierOf, workOffset, type AlmanacJudgedData, type Zhu } from '../domain/almanacShared';
import { chongFamily, needsHouse, type Jia } from '../services/jia';
import { COUPLE_EVENTS, FOR_WHO } from '../services/pickArgs';
import { chongSay, eventLabel, leadOfJia, minorOf } from './common';
import { bestWhy, snapChongLine, verdictOf } from './pickRules';
import { animalOf, md, SANG, TIERS5, ZHI12, type PickRoute, type SnapLink } from './PickView';
import { SnapMore } from './SnapMore';
import { tidy } from './tidy';

const hourRange = (zhi: string) => { const a = (ZHI12.indexOf(zhi) * 2 + 23) % 24; return `${a}–${(a + 2) % 24} 点`; };
type P = {
  snap: SnapLink; snapState: 'old' | 'checking' | 'ok' | 'bad' | 'error'; snapVerify: { data?: Awaited<ReturnType<typeof verifyLink>> | null; retry: () => void };
  snapFolk?: { day: string; open?: string }; snapSet: boolean; snapLeaf?: { date: string; ji: string[]; jianchu: string; chong: string; chongGanzhi?: string; ganzhi?: string } | null; snapMine?: AlmanacJudgedData; mineShown: boolean;
  certOff: string; /** 正看着分享的那天那件事 */ isSnap: boolean; open: boolean; initial: PickRoute; linkWho: string | null; /** 下面已有「填我家」一行 */ askJia: boolean;
  member: boolean; todayStr: string; jia: Jia; zhu?: Zhu; owners: Record<string, string>; jiaWord: string;
  setOpen: (v: boolean) => void; goDown: () => void; back: () => void;
};
export function SnapCard({ snap, snapState, snapVerify, snapFolk, snapSet, snapLeaf, snapMine, mineShown, certOff, isSnap, open, initial, linkWho, askJia, member, todayStr, jia, zhu, owners, jiaWord, setOpen, goDown, back }: P) {
  const snapOk = snapState === 'ok';
  const snapBad = snap && snapLeaf?.date === snap.date && ['上吉', '次吉'].includes(snap.tier) ? [snapLeaf.jianchu === '破' && '破日', snapLeaf.ji.includes('诸事不宜') && '诸事不宜'].filter(Boolean).join('、') : '';
  // D-0035 F04 D：链接签进的规则集版本 r 和现在的不一样（/verify 回 ruleChanged），结论对不上时如实说规则更新过；不显示版本号
  const ruleMoved = !!snapVerify.data?.ruleChanged;
  // 这天怎么变的（change.say）下面详情结论旁已说一次，这里不再说第二遍
  const RULE_MOVED = `这条链接是规则更新之前分享的，之后择日的说法改过，所以和分享时不一样${snapVerify.data?.change?.say ? '（这天怎么变的，下面「这天和以前不一样？」里写着）' : ''}；以现在的说法为准，有疑问可以问分享的人。`;
  const snapCheck = snapMine
      ? tierOf(snapMine) === snap.tier
        ? mineShown ? null : { warn: false, text: `按你这里算也是「${snap.tier}」。` }
        : snapBad
          ? { warn: true, text: `这天黄历上是「${snapBad}」，按你这里算是「${tierOf(snapMine)}」，不论谁家一般都不会是「${snap.tier}」，请向分享人核对一下。` }
          : mineShown
            // 没填我家、你这里的等级正是分享人「不看家里情况」的那一等：下面一句已说清是分享人家里的情况升降的
            ? !zhu && snap.base === tierOf(snapMine) ? null : { warn: true, text: ruleMoved ? RULE_MOVED : `两边的办事地或家庭设置不同，结论就可能不同；替分享人家里办，以分享人那边为准。` }
            : { warn: true, text: `${zhu ? '按我家的情况' : '按通用结论（不看谁家的情况）'}算，这天是「${tierOf(snapMine)}」，和分享时的「${snap.tier}」不同：${ruleMoved ? RULE_MOVED : '两边的办事地或家庭设置不同，结论就可能不同；替分享人家里办，以分享人那边为准。'}` }
      : member
        ? null
        // 第八轮第二轮 share#2（F04）：免费收件人看不到下面的详情，旧链接这天的等级改过的，这里把怎么变的说出来
        : ruleMoved && snapVerify.data?.change?.say
          ? { warn: true, text: `这条链接是规则更新之前分享的：${snapVerify.data.change.say}。以现在的说法为准，有疑问可以问分享的人。` }
        : snapBad
          ? { warn: true, text: `这天黄历上是「${snapBad}」，一般不会是「${snap.tier}」，请向分享人核对一下。` }
          // 第六轮 E-07：「分享人那边算好的」已在上面一句说过，这里只说想按自己家看怎么办；丧事不在这里推会员（E-35）
          : SANG.has(snap.event) ? null : askJia ? null /* 下面已有「填我家」一行 */ : { warn: false, text: '想看你自己家哪天合适，在「我家」填上生日，就有免费预告。' } /* 第十轮 p38-7：朋友第一次打开，先看结论和怎么接着看，开通会员只在月历前那一处 */;
  // 分享的人按什么算的（第六轮 E-13：婚嫁按双方生肖、丧事按过世的人和坟的坐山、孩子按孩子的生肖，不一律说「家里人的出生年、房子朝向」）
  const snapKid = !!linkWho && ZHI12.includes(linkWho[0]);
  const snapBasis = !snap ? '' : COUPLE_EVENTS.has(snap.event) && snap.born ? '这是分享的人按两人的生日算的（不看房子朝向）' : COUPLE_EVENTS.has(snap.event) && (initial.bride || initial.groom) ? `这是分享的人按${[initial.groom && `男方属${animalOf(initial.groom)}`, initial.bride && `女方属${animalOf(initial.bride)}`].filter(Boolean).join('、')}算的（不看房子朝向）`
    // fix16 B2-06c（r6·w6）：分享人没选坟的坐山时不说按坐山算（链接带 fz=1 才说）
    : SANG.has(snap.event) ? `这是分享的人按过世的人（或主祭的人）的出生年${snap.fz ? `和${FEN_ZUO}` : ''}算的`
    : snapKid ? `这是分享的人按孩子（属${animalOf(linkWho![0])}）的生肖算的`
    // 第八轮 S1：链接带 j（分享人按「我家」算了）就照说；不带的（旧链接、没填我家）不由等级倒推对方填了什么，也不说「链接没有注明……」这种技术话
    : snap.base || snap.j ? `这是分享的人按自己家里的情况（家里人的出生年${(snap.j ? snap.j === '2' : needsHouse(snap.event)) ? '、房子朝向' : ''}）算的`
    : '这是分享的人那边算好的结论';
  // fix16 B2-05c（r2·x8）：分享文字写了「午时和新娘相破，只作提醒」，落地页按链接里的新人生肖照写（和服务器时辰「刑破害注意」同一认法：婚嫁的相害另算降等，不在这里）
  const snapClock = !!snap && (!snap.offset || Number(snap.offset) === workOffset(snap.date)); // 两地钟点不同的，几点好写在下面那一行，注明是哪边的
  const snapHsHeed = snap && COUPLE_EVENTS.has(snap.event) ? snap.hs.flatMap((z) => { const r = xingPoHai(z, ([['新娘', initial.bride], ['新郎', initial.groom]] as [string, string][]).filter(([, x]) => x && ZHI12.includes(x)), snap.event === 'jiaqu' ? ['害'] : []).map((x) => x.replace(/既六合又(相.)，.*$/, '$1')); return r.length ? [`${z}时${r.join('、')}`] : []; }).join('；') : '';
  const snapSteps = snap?.base ? TIERS5.indexOf(snap.base) - TIERS5.indexOf(snap.tier) : 0;
  // 上一句已说按什么算的，这里只说升降了几等、不看那一条时是哪一等；婚嫁说的是新人生肖，升降来自家里的另说一句
  const snapMove = !snap || !snapSteps ? ''
    : `${COUPLE_EVENTS.has(snap.event) ? '，按分享人家里的情况' : '，'}${snapSteps > 0 ? '好' : '差'}了一些：不看${snapKid ? '孩子的生肖' : SANG.has(snap.event) ? (snap.fz ? '过世的人和坟背靠的方向' : '过世的人的出生年') : '家里的情况'}时是「${snap.base}」`;
  return (
    <div className="alm-snap" role="note">
      {/* 第四轮 E-03：发给朋友、合伙人、师傅的也有，不写「家里人」 */}
      <p className="alm-snap-head">{tidy("有人分享给你的日子")}</p>
      {/* 2026-12-17 创始人「分享的东西 UI 不太好看，而且很空」：和分享图同一个样子——事项、大号日子、等级章在右，结论一句在下 */}
      <div className="alm-snap-hero">
        <div>
          <p className="alm-snap-ev">{tidy(initial.cert && snap.event === 'jiaqu' ? '领证' /* 和发出来的图同一个名字（盲审七 y17f-1） */ : eventLabel(snap.event))}</p>
          {(([, d, wk]) => <p className="alm-snap-day"><b className="alm-nw">{d}</b><span>{tidy([Number(snap.date.slice(0, 4)), "年", wk && `，${wk}`])}</span></p>)(/^(.*?日)（(.*)）$/.exec(md(snap.date)) ?? ['', md(snap.date), ''])}
        </div>
        {snapOk && !snapSet && <em className={`seal ${snap.tier === '上吉' ? 'is-top' : ''}`} data-lv={snap.tier}>{snap.tier}</em>}
      </div>
      {/* fix16 F-10：结论头一小句（「可以办，」）、后一小句（「比上吉差一点」）各自不拆开，不剩「可」「点」单独一个字 */}
      {snapOk && <p className="alm-snap-say">{cutAfter(snapFolk ? `${folkGo(snap.event, snapFolk.day)}${snapClock ? `，${snapFolk.open}` : ''}` : snapSet ? goAnyway(snap.event, snap.tier) /* 和复制文字第一行同一句 */ : verdictOf({ level: '吉', zonghe: { tier: snap.tier, no: ['x'] } } as never), '，').map((x, k) => <span key={k} className="alm-nw">{x}</span>)}</p>}
      {snapOk && certOff && <p className="alm-snap-say">{tidy(certOff)}</p>}
      {/* fix16 B2-05d（r6·y1）：去掉签名的（复制时少了末尾）和旧版链接分不出，两种都说 */}
      {snapState === 'old' && <p className="alm-src">{tidy('这个链接缺了核对用的末尾一段（可能是旧版链接，或复制时少了一截），不显示分享时的结论；可以请分享人再发一次完整的链接，或在下面自己查这一天。')}</p>}
      {snapState === 'checking' && <p className="alm-src" role="status">{tidy("正在核对分享的内容…")}</p>}
      {snapState === 'bad' && <p className="alm-state is-error" role="alert">{tidy("分享内容未通过核对，暂不显示原结论。请向分享人索取完整链接，或在下方自行查询。")}</p>}
      {snapState === 'error' && <p className="alm-state is-error" role="alert">暂时没能核对分享的内容（网络不通），稍后再打开看看；下面可以自己查这一天。<button type="button" onClick={snapVerify.retry}>重试</button></p>}
      {/* 第五轮 O-06：分享的日子已经过去（按这里或北京的日期）就说一声 */}
      {/* 第六轮根因⑥：按打开的人这里的日期算（和今日页同一个「今天」），海外打开当天的链接不说已经过去 */}
      {snap.date < todayStr && <p className="alm-state is-error" role="alert">{tidy("这一天已经过去了；要办的话请另挑日子。")}</p>}
      {open && (
        <>
          {snapOk && snap.hs.length > 0 && !(snapFolk && snapClock && !snapHsHeed) && <p>{tidy([snap.hf ? '时辰都一般，挑次吉的' : '好时辰', !snap.offset || Number(snap.offset) === workOffset(snap.date) ? '' : Number(snap.offset) === 480 ? '（北京时间）' : '（分享的人当地的钟点）' /* 第十一轮 r12-5：两地钟点不同时写明是哪边的 */, '：', snap.hs.map((z) => hourLabel({ zhi: z, range: hourRange(z) })).join('、'), snapHsHeed ? `；${snapHsHeed}，只作提醒，不影响推荐` : ''])}</p>}
          {snapOk && snap.yes && <p>{tidy(`古书：说到这件事的 ${snap.yes} 部都说可以。`)}</p>}
          {/* D-0022 第 34 点（E-12、E-19）：分享时的「要留意」也带上，长辈看得到 */}
          {snapOk && snap.heed && <p>{tidy([/^另有 \d+ 条[^；]*$/.test(snap.heed) ? '' : '要留意：' /* 和分享文字同一个说法 */, snap.heed])}</p>}
          {snapOk && <SnapMore more={snapVerify.data?.more} fold={!snapSet ? undefined : snapFolk ? folkElse(snap.event, snap.tier) : elseSay(snap.tier, snap.event) || '古书怎么说'} />}
          {/* 第五轮 E-24：第一屏就说冲谁、为什么（为什么按你这里算，是会员内容） */}
          {/* 第二次回归 s4 新发现 4：安葬、上梁的冲和分享文字的冲煞一句同一说法（share.ts chongRule） */}
            {snapLeaf?.date === snap.date && snapLeaf.chong && ((t) => <p>{t.slice(0, -5)}<span className="alm-nw">{t.slice(-5)}</span></p>)(snapChongLine(snap.event, snapLeaf.chong, FOR_WHO.has(snap.event) || snap.event === 'chuxing', snapLeaf.chongGanzhi, snapLeaf.ganzhi, snapLeaf.chongGanzhi ? ((fam) => chongSay(fam, snapLeaf.chong!, '', minorOf(jia, fam, leadOfJia(jia)), true))(chongFamily(jia, snapLeaf.chongGanzhi, todayStr, snapLeaf.ganzhi)) : '' /* 第八轮 S5③：收件人家里属这个生肖的人；第九轮 S2：和今日页同一句（正冲不说轻） */)) /* 第十轮回归 g1：句尾「留意即可。」不剩「可。」单独一行 */}
          {snapOk && snapMine && mineShown && <p className="alm-src">{tidy([tierOf(snapMine) === snap.tier ? `为什么（按你这里算也是「${snap.tier}」）：` : `${zhu ? '为什么按你这里算' : '按通用结论（不看谁家的情况）'}是「${tierOf(snapMine)}」，分享的人那边算是「${snap.tier}」：` /* 第九轮 X11（x6-T1）：括号读不通 */, bestWhy(snapMine, { owners, single: jia.single, jiaWord }).replace(/^「[^」]+」：/, '')])}</p>}
          {/* 第四轮 E-01：写明是按分享人家里的情况算的，升降了几等 */}
          {/* 第五轮 E-08：分享人不一定是男的，不说「他」 */}
          {/* 第六轮 E-07、E-12、E-13、E-14：落地页说明只这一句——按什么算的（分事项）、升降是不是因为家里、为什么看那段文字 */}
          {/* fix16 B2-05a（r1·x11）：写明升降了几等、是什么让它升降，再说不看那一条时是哪一等；B2-05b：上面已有「为什么」的，不再叫人去看分享文字 */}
          {snapOk && <p className="alm-src">{tidy([snapBasis, snapMove, mineShown || !member ? '。' : '；为什么是这一天，往下看。' /* 第十一轮 r38-1：免费的往下看不到各书理由，不许诺 */])}</p>}
          {/* 第四轮 E-01、E-13：打开时按你这里重算对照，不一样就说为什么 */}
          {snapOk && snapCheck && <p className={snapCheck.warn ? 'alm-state is-error' : 'alm-src'} role={snapCheck.warn ? 'alert' : undefined}>{tidy(snapCheck.text)}</p>}
        </>
      )}
      <div className="alm-snap-acts">
        {open && (isSnap
          ? <button type="button" className="is-go" onClick={goDown}>看这一天的黄历 ↓</button>
          : <button type="button" className="is-go" onClick={back}>回到分享的那天</button>)}
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? '收起' : '看说明'}</button>
      </div>
    </div>
  );
}
