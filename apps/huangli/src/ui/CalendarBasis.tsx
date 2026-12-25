import type { ReactNode } from 'react';
import { currentLang } from '../domain/fanti';
import { shareHref } from '../domain/shareLink';
import { shareBase, previewShareText } from '../domain/calendarShare';
import { AlmanacLock, useLeaf, useNetOnce, type useYiTier } from './common';
import { EVENT_LIST } from '../domain/almanacShared';
import { ShareButtons } from './ShareButtons';
import { tidy } from './tidy';
import { openAccount } from './AccountFrame';

type Status = { checking: boolean; entError?: boolean; lockShown?: boolean };

export function PublicBasis({ checking, entError, lockShown, what, sang, children }: Status & { /** 丧事：不在正文里叫人开通，会员入口只在页尾一行小字（D-0039 第 7 条） */ sang?: boolean; /** 选了哪件事：免费说清下面通用宜忌不是按它看的（第十一轮） */ what?: string; children: ReactNode }) {
  const general = what ? `上面的「通用宜忌」是不论办什么事的说法，不是按「${what}」看的。` : '';
  if (sang && !checking && !entError) return <>{general && <p className="alm-why-note">{tidy(general)}</p>}{children}</>;
  return (
    <section className="alm-basis">
      <h3 className="alm-basis-title">这一天的依据</h3>
      {/* 上面已有一张开通卡时不再放第二张（第三轮 D-11：同一页三张一样的卡） */}
      {/* 会员资格查不到时不放开通卡（第四轮 D-25：已是会员的人看了心里一紧） */}
      {checking ? <p className="alm-why-note" role="status">正在确认会员资格…</p> : entError ? <p className="alm-why-note">{tidy('会员资格暂时查不到；查到后，这一天每一条宜忌的依据会在这里列出。')}</p> : lockShown ? <p className="alm-why-note">{tidy(`${general}这天各书怎么说、哪个时辰好、每一条出自哪部书，会员可看。`)}{/* 复审 g1-51（创始人 2026-12-21）：说会员可看就给开通键，不再整张卡 */}<button type="button" className="pick-join" onClick={() => openAccount('join')}>开通会员</button></p> : <AlmanacLock title="为什么宜、为什么忌" text="这一天每一条宜忌的理由，和它出自哪部古书的原话，一条条写明。" />}
      {children}
    </section>
  );
}

// 上面的日历、择日已经说了没连上、给了「重试」的，这里只留半句（D-0046：一页只说一遍）
const quiet = <p className="alm-wait" role="status">连上网后就能复制。</p>;
export function LeafNotice({ day }: { day: ReturnType<typeof useLeaf> }) {
  const say = useNetOnce(day.error, 5);
  if (day.error && !say) return quiet;
  return day.error
    ? <p className="alm-state is-error" role="alert">这天的宜忌暂时没取到，无法复制。<button type="button" onClick={day.retry}>重试</button></p>
    : <p className="alm-wait" role="status">{tidy("正在读取这天的宜忌，稍后可复制。")}</p>;
}

// 日签可能先于本日的家庭等级到达。两种入口共用这道检查，避免把通用宜忌标成按我家调整。
export function FamilyNotice({ tiers }: { tiers: ReturnType<typeof useYiTier> }) {
  const say = useNetOnce(tiers.failed && Error(), 5);
  if (tiers.failed && !say) return quiet;
  return tiers.failed
    ? <p className="alm-state is-error" role="alert">暂时没取到我家的宜忌，核对后才能复制。<button type="button" onClick={tiers.retry}>重试</button></p>
    : <p className="alm-wait" role="status">{tidy("正在核对我家的宜忌，稍后可复制。")}</p>;
}

// 普通月历没有专项判语、图片或签名链接。复用日签与分享格式，不等会员详情分包。
export function CalendarBasis({ date, mine, tiers: yiT, ...status }: Status & { date: string; mine?: boolean; tiers: ReturnType<typeof useYiTier> }) {
  const day = useLeaf(date);
  const leaf0 = day.data?.date === date ? day.data : null;
  // 第九轮 S5、修4：复制的宜忌和页面同一份——并进按我家合看的等级、标「按我家调过」（同 DayDetail 的 leafMine、previewMine），凶的不当宜
  const leaf = leaf0 && { ...leaf0, tiers: { ...leaf0.tiers, ...Object.fromEntries(leaf0.yi.flatMap((l) => { const id = EVENT_LIST.find((e) => e.label === l)?.id; const t = yiT(l)?.tier; return id && t ? [[id, t]] : []; })) } };
  const needsFamily = !!mine && !yiT.matched;
  const text = async () => previewShareText({ date, leaf, previewMine: mine, url: shareHref(shareBase(), 'all', date, undefined, currentLang() === 'fan') });
  return (
    <PublicBasis {...status}>
      {!leaf && <LeafNotice day={day} />}
      {leaf && needsFamily && <FamilyNotice tiers={yiT} />}
      <ShareButtons key={date} disabled={!leaf || needsFamily} text={text} />
    </PublicBasis>
  );
}
