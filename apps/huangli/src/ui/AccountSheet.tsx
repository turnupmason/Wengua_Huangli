/**
 * 账号与会员（迁自 Wengua_Meihua 的登录页与 MembershipSheet.tsx，只留黄历用得到的部分）。
 * 未登录：微信（只在装了微信的 iPhone 上）、Apple、Google、邮箱验证码（已设密码的账号可用密码，如上架审核账号）、手机号（Supabase 开了短信才显示，开发预览也不显示）。
 * 已登录：头像与称呼、会员状态与到期、开通（包年、包月）、恢复购买、管理订阅、退出登录、删除账号。
 * 问卦•黄历与问卦•梅花易数同一个问卦账号；会员分开（D-0009）：黄历会员只开黄历，梅花易数会员也能用黄历。
 *
 * 任何页面要打开它：openAccount('join')（例如会员锁上的「开通会员」）。
 */
import { popLayer } from './layer';
import './AccountContent.css';
import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { EVENT_LIST, PICK_COUNT, SMALL_SOFT, showLabel, ymd } from '../domain/almanacShared';
import { APPROX_NOTE, HUANGLI_PRODUCTS, APPLE_SUBS, PAY_NOTE, REFUND_NOTE, approxLocal, joinLabel, localRegion, noteTrial, trialNote, yearSave, type HuangliProductId } from '../domain/products';
import { accountsReady, LEGAL } from '../services/cloud';
import {
  DEV_ACCOUNTS,
  deleteAccount,
  displayName,
  isEmail,
  phoneLoginReady,
  sendEmailCode,
  sendPhoneCode,
  signInWith,
  signInWithPassword,
  signOutAccount,
  verifyEmailCode,
  verifyPhoneCode,
  type CloudUser,
} from '../services/accounts';
import { isNative, signInWithAppleNative, signInWithGoogleNative, signInWithWechatNative, wechatReady } from '../services/native';
import { TO_BROWSER, inChat } from '../services/platform';
import { purchaseProvider as store, type Offers } from '../services/store';
import { GUEST_ID, usePayWaits, useCheckout } from '../services/checkout';
import { CALENDAR_ONLY, HIDDEN_TOOLS } from '../domain/flags';
import { isSang } from '../domain/eventGroup';
import { REDO_TOOLS, TOOL_FREE } from '../domain/dianji';
import type { IcsDay } from '../domain/ics';
import { CalendarButton } from './AddToCalendar';
import { keptParts, stays } from '../services/stays';
import { TOOLS } from './dianji/toolList';
import { lazyRetry } from './common';
import { tidy } from './tidy';

import { AccountFrame, accountPart, joinFrom, useAccountPart, type AccountProps as Props } from './AccountFrame';

/** 推算页的项数（dianji/DianjiView.tsx TOOLS.length；那边是按需加载的，这里不引它，测试核对两边一致）。 */
export const TOOL_COUNT = 21 - HIDDEN_TOOLS.length;
/** 开通后不限次数的几项：天天免费、随便看的（神诞、古书论日、宿曜、做七……）不算进来。 */
export const TOOL_LOCKED = TOOL_COUNT - [...REDO_TOOLS].filter((x) => !HIDDEN_TOOLS.includes(x)).length;
/** 只写真锁着的；免费就有的在 FREE_NOTE。 */
const PERKS = [
  `选日子：${PICK_COUNT} 件事，每一天的理由、十二个时辰、全年日子，月历一次标全`, // 每天的等级免费就看得到，不当会员的卖（盲审二 s21f-02）
  '日课单：挑候选、比较两天、定稿、打印、存成图片',
  // 第八轮 S8：TOOL_COUNT 和推算页 TOOLS 对数（tests/round8-share），常用的放前面
  `推算 ${TOOL_LOCKED} 项不限次数（天天免费的不算在里面）：八字合婚、起名、${CALENDAR_ONLY ? '' : '解梦、小六壬、'}文昌位与考试、出行看日子、本命与流年等`,
  '只有几天能办的，圈出来排先后；再加一两件事，挑同一天都合适的', // 选日子的会员卡上也有这两条，两处说一样的（w39f-11）
  '「我们家的一年」全年写全：哪天过、几点好、冲到家里谁，能打印', // 免费看最近一两个月（MineView 的 free）
  '每一天为什么宜、为什么忌，逐条列出原文',
  // fix16 E-24b：各书第一篇白话讲解免费试读，不算会员内容
  '典籍各篇、全文检索与数据表；录了原书全文的几部，全文也能读', // 不写「典籍全文」：多数书是逐篇整理，没录全文（盲审四 v21f-4）
];
// 第五轮：定稿要会员（出日课页锁卡、官网同一说法），免费的是先填委托资料、打印已定稿的单子；推算试用一句（D-15）
const FREE_NOTE = [
  '每日宜忌、冲煞、平常办事的十二时辰、月历',
  '选日子里每一天的等级：月历先标几天，别的点到那天就看到', // 和月历下那句一样（盲审七 y21m-2）
  '这个月哪天最好；卡片上排头一行的那天，理由也送你看',
  '日课单的资料可以先填好，已定稿的单子照常能打印',
  `推算里${TOOL_FREE}`,
  '「我们家的一年」最近一两个月',
  '典籍里每本书的第一篇（白话讲解）',
];
const Perks = ({ list }: { list: string[] }) => <ul className="acct-perks">{list.map((p) => <li key={p}>{tidy(p)}</li>)}</ul>;
// 创始人 2026-12-07：黄历页面不出现梅花易数的内容（梅花易数会员照样可用，只是不在这里说）。
// 第六轮 D-11：「我家」、日课委托只存本机（与使用条款、隐私政策一致），只说会员随账号走。
// fix16 E-25：日课委托可以导出、导入带到新设备
// 第八轮 S9：说清在哪导出（「我家」卡片、「日课单」页底下，两处都叫「换手机」；2026-12-20 走查统一叫法；第九轮 U6 w10-T1 的「出日课页→日课单页」已含在内）
// 设计复审 g3-30：登录单开头只留会员随账号走一句，本机存储与导出的提醒（S9 的内容不删）挪到单底小字，不把登录按钮往下推
const SHARED = '会员跟着账号走，换设备登录照样能用。';
// 2026-12-22（D-0040 第三节、D-0041）：「我家」这些改成一个总的「存一份资料」；存在哪由 stays() 说，打开了「存到账号」的不会还说只在这台
const MINE = '「我家」、定好的日子、家里的日子';
/** 存在哪：登录单、我的账号、删账号三处列的是同一份（盲审五）。 */
const whereKept = () => `${keptParts().includes('home') ? `${stays('home', MINE)}，日课单只在这台设备上` : stays('home', `${MINE}和日课单，都`)}。`;
const localNote = () => `${whereKept()}换设备前先存一份：「设置」里点「存一份资料」，日课单在「日课单」页底下存。`;

const LeaveAsk = lazyRetry(() => import('./KeepPanel').then((m) => m.LeaveAsk), '退出登录');

/** 网页上按浏览器地区给「约合」本地货币参考价（第三轮 D-05）；原生 App 由商店直接显示本地价，用不到。 */
const FX_REGION = isNative() ? null : localRegion();

const day = (iso: string) => new Date(iso).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });

export function AccountSheet(props: Props) {
  return <AccountFrame {...props}><AccountContent {...props} /></AccountFrame>;
}

export function AccountContent({ reason, user, entitlement, onClose }: Props) {
  // 登录前挑的那一档，登录后还是它
  const [plan, put] = useState<HuangliProductId>(() => requestedProduct()?.id ?? lastPlan ?? IDS[0]), setPlan = (id: HuangliProductId) => put(lastPlan = id);
  const waits = usePayWaits(), [signing, setSigning] = useState(false), [skip, setSkip] = useState(waits /* 查完没有这笔的，留在这页说清楚，不跳去登录 */);
  // iPhone 上不登录也能开通：为开通来的、这台手机没登录就开通过的、在登录单上点了「不登录」的，直接给开通和会员那一屏
  const guest = isNative() && user === null && !signing && (reason === 'join' || skip || waits || entitlement.state === 'member' /* 「取消续费在这里」点进来就是（盲审三 t02m-4） */);
  const who = guest ? GUEST_USER : user, part = accountPart({ reason, user: who, entitlement }, signing);
  useAccountPart(who ? undefined /* 登录了的由 Account 报，它还要看付款核对到哪 */ : part);
  const turn = (on: boolean) => { setSigning(on); const box = document.querySelector<HTMLElement>('.acct'), body = box?.querySelector('.acct-body'); box?.focus({ preventScroll: true }); if (body) body.scrollTop = 0; };
  return user === undefined ? <p className="acct-muted">正在读取账号…</p>
    : who ? <Account key={who.id} user={who} entitlement={entitlement} onDone={onClose} join={reason === 'join'} plan={plan} pick={setPlan} signIn={() => turn(true)} />
    : part === 'join' ? <Pitch plan={plan} pick={setPlan} go={() => turn(true)} />
    : <>
      {(reason === 'join' || signing) && <button type="button" className="acct-link acct-back" onClick={() => turn(false)}>{reason === 'join' ? '‹ 会员有什么' : '‹ 返回'}</button>}
      {reason === 'join' && !isNative() && <p className="acct-lede">{tidy('先登录，再确认付款；只登录不扣款。')}</p>}
      <SignIn skip={isNative() && reason === 'account' && !signing ? () => { setSkip(true); turn(false); } : undefined} />
    </>;
}

const NO_CODE = () => (navigator.onLine === false ? '没连上网，验证码没发出去，连上再点一次。' : '验证码没发出去，请稍后再试。');
/** 没登录就开通的：会员在这台手机上，界面里不当成一个账号。 */
const GUEST_USER: CloudUser = { id: GUEST_ID, email: null, phone: null, name: '没登录', avatar: null, anonymous: true, provider: 'guest' };
const IDS = ['huangli.member.yearly', 'huangli.member.monthly'] as const;
const planOf = (id: HuangliProductId) => HUANGLI_PRODUCTS.find((x) => x.id === id)!;
const forEvent = [
  '列出全年能办的日子，标好等级、排好先后', // 第十轮 p30-3：月历本来就逐日看得到，会员多的是这张全年单子
  '每一天哪部书说宜、哪部说忌，一部一部列给你看',
  '十二个时辰逐个说哪个好，为什么好',
];
/** 第一行说他刚才想看的那件事，那件事能多得什么也排最前。 */
function asked(mine?: boolean): { head: string; list: string[] } {
  const [path, q] = location.hash.split('?'), query = new URLSearchParams(q);
  if (path === '#/pick') {
    const label = showLabel(EVENT_LIST.find((x) => x.id === query.get('e'))?.label ?? '');
    if (label && query.get('e') !== 'qiuyi' && !isSang(EVENT_LIST.find((x) => x.id === query.get('e'))!.label) /* 不拿病人、丧家挑日子当卖点（盲审六 x10f-5） */ && !SMALL_SOFT.has(query.get('e')!) /* 洗头、剪发天天能办，不拿「洗头全年的日子」当卖点（盲审七 y59f-8） */) { const d = joinFrom.day && /^\d{4}-(\d\d)-(\d\d)$/.exec(query.get('d') ?? ''), all = [PERKS[3], PERKS[1], PERKS[2], PERKS[4], PERKS.at(-1)!]; return d ? { head: `${+d[1]}月${+d[2]}日${label}，理由和时辰逐条看`, list: [forEvent[1], forEvent[2], forEvent[0], ...all] } : { head: `${label}全年的日子，一次看全`, list: [...forEvent, ...all] }; } // 那个月哪几天能用，免费就看得到；PERKS[0] 就是上面三条，不再说一遍
  }
  const tool = path.startsWith('#/tuisuan/') && TOOLS.find((t) => t.id === path.slice(10));
  const first = (i: number) => [PERKS[i], ...PERKS.filter((_, k) => k !== i)];
  if (tool) return { head: tool.id === 'wojia' ? '看我家九宫格往后一年' : `${tool.label}，想看几次看几次`, list: first(2) };
  if (path.startsWith('#/dianji')) return { head: '每一部书，每一篇都能读', list: first(PERKS.length - 1) };
  if (path === '#/pro') return { head: '定稿、打印你的日课单', list: first(1) };
  if (path === '#/wode' && !mine) return { head: '我们家的一年，全年写全', list: first(4).map((x) => x.replace(/^「我们家的一年」全年写全：/, '')) /* 标题说过的不再说（盲审七 y39m-7） */ }; // 「我的」里来开通的只有那张表
  return { head: '哪天好、几\u2060点\u2060办，一次看全', list: PERKS };
}

/** 刚才挑的那一档：关了再开还是它，不悄悄换回年度（盲审七 y46f-17）。 */
let lastPlan: HuangliProductId | undefined;
/** 刚开通试用、账号里还没回到期日的，先照这天提醒（盲审七 y60f-2）。 */
let trialDue = '';
function requestedProduct() {
  const query = new URLSearchParams(location.hash.split('?')[1]);
  if (query.get('join') !== '1') return;
  const plan = query.get('plan');
  return HUANGLI_PRODUCTS.find(p => p.id === (plan === 'month' ? 'huangli.member.monthly' : plan === 'year' ? 'huangli.member.yearly' : ''));
}

/** 超大字：底下那条只留扣款一句和按钮，登录、条款放回能滚的内容里；好处先摆一条，两档价钱才露得出来。 */
const big = () => document.documentElement.dataset.fs === '3', firstN = () => (big() ? 1 : 3);
/** 开了能多得什么：一行大字、三条。 */
function Gains({ mine }: { /** 「我的账号」里：不顶大标题，只写「会员有什么」 */ mine?: boolean }) {
  const { head, list } = asked(mine);
  return <>{mine ? <p className="acct-more-h">会员有什么</p> : <h3 className="acct-ask">{tidy(head)}</h3>}<Perks list={list.slice(0, firstN())} /></>;
}
const MoreGains = ({ mine }: { mine?: boolean }) => {
  const { list } = asked(mine);
  return <details className="acct-help"><summary>{tidy(`会员还有另外 ${list.length - firstN()} 样`)}</summary><Perks list={list.slice(firstN())} /></details>;
};
/** 两档并排：点哪档就选哪档，不扣钱；开通按底下那一颗。 */
function Plans({ on, pick, money = (id) => planOf(id).price, off = () => false, wait = '' }: { on: HuangliProductId; pick: (id: HuangliProductId) => void; money?: (id: HuangliProductId) => string; off?: (id: HuangliProductId) => boolean; wait?: string }) {
  const save = wait || IDS.some(off) ? null : yearSave(money(IDS[0]), money(IDS[1]));
  return (
    <div className="acct-plans" role="group" aria-label="选一档">{IDS.map((id) => {
      const p = planOf(id), gone = off(id), local = !gone && approxLocal(money(id), FX_REGION);
      return (
        <button key={id} type="button" className="acct-plan" aria-pressed={on === id && !gone} disabled={gone || !!wait} onClick={() => pick(id)}>
          <span className="acct-plan-name">{p.label}</span>
          <span className="acct-plan-price">{gone ? wait || '价钱没取到' : tidy(money(id))}</span>
          {save && id === IDS[0] && <span className="acct-plan-save">{tidy(`比按月付省 ${save}`)}</span>}
          {local && <span className="acct-plan-sub">{tidy(local.replace(/ \/ .*$/, ''))}</span>}
          {!gone && p.perMonth && money(id) === p.price && <span className="acct-plan-sub">{tidy(p.perMonth)}</span>}
        </button>
      );
    })}</div>
  );
}
/** 底下一直在的那一条：先试几天、第几天按哪一档扣、什么时候取消不收钱（和上面第三步、使用条款同一个期限），和全页唯一一颗实底的。 */
const Bar = ({ say, said, children }: { say: string; /** 刚才那一下怎么样了（已取消，没有扣钱）：单独一行，说在按钮边上：滑到底点的，看不见顶上那句 */ said?: string; children: ReactNode }) => <div className="acct-bar">{said && <p role="status"><b>{tidy(said)}</b></p>}{say && <p>{tidy(say)}</p>}{children}</div>;
const chargeSay = (money: string, days: number) => { const m = money.replace(/ /g, '\u00a0').replace('美元', '美\u2060元'); return days > 0 ? `先免费试 ${days} 天，第 ${days + 1} 天起按 ${m}扣\u2060款；${isNative() ? '至\u2060少\u2060提\u2060前 24 小时取消' /* 「提｜前」不拆开（y39m-12） */ : '在那之前取消'}，不收钱。` : `开通当天按 ${m}扣\u2060款，随时可取消。`; };

/** 学生也用得着文昌、宿曜这几项（盲审七 y14f-5）。 */
const YOUNG = <p className="acct-fine">{tidy('没满 18 岁的，先问过家里大人再开通。')}</p>;
/** 网页上未登录、为开通而来：能多得什么、多少钱、怎么试；点了「免费试」才登录（App 里不用登录，见 Account）。 */
function Pitch({ plan, pick, go }: { plan: HuangliProductId; pick: (id: HuangliProductId) => void; go: () => void }) {
  const label = joinLabel(), days = /试/.test(label) ? planOf(plan).trialDays : 0;
  const foot = <p className="acct-foot"><button type="button" onClick={go}>已有账号，登录</button><a href={LEGAL.terms} target="_blank" rel="noreferrer">使用条款</a><a href={LEGAL.privacy} target="_blank" rel="noreferrer">隐私政策</a></p>;
  return (
    <div className="acct-pitch">
      <Gains />
      <Plans on={plan} pick={pick} />
      {YOUNG}
      {days > 0 && <TrialSteps days={days} />}
      <div className="acct-folds">
        <MoreGains />
        <details className="acct-help">
          <summary>哪些免费、怎么扣款、怎么退款</summary>
          <Perks list={FREE_NOTE} />
          <p>{tidy(trialNote(isNative()))}</p>
          {approxLocal(planOf(plan).price, FX_REGION) && <p>{tidy(APPROX_NOTE)}</p>}
          <p>{tidy(PAY_NOTE)}</p>
          <p>{tidy(RECEIPT())}</p>
          <Refund />
        </details>
      </div>
      {big() && foot}
      <Bar say={chargeSay(planOf(plan).price, days)}>
        <button type="button" className="acct-primary" onClick={go}>{label}</button>
        {!big() && foot}
      </Bar>
    </div>
  );
}
/** 在哪取消续费，页面各处和官网同一句。 */
const cancelAt = (native = isNative()) => (native ? APPLE_SUBS : '「我的」›「我的账号」›「管理订阅」');
const refundSay = (native = isNative()) => (native ? 'App Store 购买的退款由 Apple 处理。' : REFUND_NOTE);
/** 试用怎么收钱，照实说四句：先填付款方式、哪天起扣、在哪取消、退款怎么办（第十一轮 r28-4、r34-1、r34-2，D-0039）。扣款日按本机今天算，准的以付款确认页为准（TRIAL_NOTE、下面的付款说明都写着）。 */
const after = (n: number) => ymd(new Date(Date.now() + n * 864e5));
/** App 里最晚哪天取消：和日历那条（dueDay）同一天，比苹果要的 24 小时宽一点。 */
const latest = (due: string) => ((x) => `${x.getUTCMonth() + 1}月${x.getUTCDate()}日`)(new Date(Date.parse(`${due}T00:00:00Z`) - 2 * 864e5));
/** 不想续的最晚哪天取消：开通那句提示几秒就没了，「我的账号」里一直写着。 */
const quitBy = (due: string) => `不想续，${isNative() ? `最晚${latest(due)}` : `${Number(due.slice(5, 7))}月${Number(due.slice(8))}日以前`}取消。`;
export function trialSteps(days: number, native: boolean, d = after(days)): string[] {
  const on = `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
  return [
    native ? '用苹果账户付款，当天不扣钱；每个苹果账户只能试一次。' : '先填付款方式，当天不扣钱；每个账号只能试一次。',
    `${on}起扣款，按你选的年度或月度自动续费；在那之前免费用。`,
    `不想续，${native ? '至少提前 24 小时到 ' : `${on}以前到`}${cancelAt(native)}取消，就不收钱${native ? `；多留一天，最晚${latest(d)}取消` /* 说清为什么比 24 小时早一天（盲审七 y47f-11）；哪天必须写出来 */ : ''}。`,
    refundSay(native),
  ];
}
/** 日历那条放在扣款的前一天，全站都是前一晚 8 点响，正好提前两天：苹果要提前 24 小时取消，再晚就来不及。写哪天到期，不写「明天」：响的时候还有两天。due：扣款那天。 */
export const DUE_SAY = '到期前两天的晚上 8 点';
export const dueDay = (due: string, what: '试用' | '会员' = '试用', native = isNative()): IcsDay => {
  const back = (n: number) => new Date(Date.parse(`${due}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10), md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
  return {
    title: `问卦•黄历${what}${md(due)}到期，${what === '试用' ? '当天起扣款' : '自动续费的当天扣款'}`,
    date: back(1),
    ring: DUE_SAY,
    note: `不想续，最晚${md(back(2))}取消：${native ? '' : '打开问卦•黄历，'}${cancelAt(native)}里取消。`,
  };
};
/** 这几步在窄屏大字下（320 宽超大字一行十来个字）只在该断的地方断，字一个不改（D-0047 追加）：
 * 「12月31日以前到」连着，后面的路径「我的」›「我的账号」›「管理订阅」就从行头起、两行排完（原来「到「我的」›」占一行，路径折三行）；
 * 「当天不扣钱」「24 小时」「苹果账户」「30 天内」「取消，」不从中间拆（App 里 402 宽标准字出过「苹果账｜户」）。字间垫不断行的零宽字（同「用密码登录」），整句仍交给 tidy 排，引号、句尾照旧。
 * 邮箱放不下只在 @ 后面断（原来随处断，出过「…wengualabs.c｜om」）：邮箱里不垫字（复制出去要能用），断点用 tidy 同一种 .zw。 */
const STEP_KEEP = /最晚\d+月\d+日|\d+月\d+日以前到|当天不扣钱|24 小时|苹果账户|\d+ 天内|取消，/g;
export const stepLine = (x: string): ReactNode => {
  // 只在两个汉字（或汉字和逗号）之间垫：「12月31日」「24 小」「30 天」tidy 本来就包成一块，中间垫了它反而认不出
  const s = x.replace(STEP_KEEP, (w) => w.replace(/(\p{Script=Han})(?=[\p{Script=Han}，])/gu, '$1\u2060')), m = /([\w.]+@)([\w.-]+)/.exec(s);
  return m ? tidy([s.slice(0, m.index), <span key="a" className="alm-nw">{m[1]}</span>, <span key="z" className="zw" />, <span key="b" className="alm-nw">{m[2]}</span>, s.slice(m.index + m[0].length)]) : tidy(s);
};
const TrialSteps = ({ days }: { days: number }) => (
  <div className="acct-steps">
    <p className="acct-more-h">怎么试用、怎么扣款</p>
    <ol>{trialSteps(days, isNative()).map((x) => <li key={x}>{stepLine(x)}</li>)}</ol>
    {/* 没开通先加的，日历里会留一条不存在的到期（盲审七 y60f-2）：开通了再给 */}
    <p>{tidy(`怕忘的，开通后在「我的账号」里点「到期前提醒我」，会在${DUE_SAY}提醒，还来得及取消。`)}</p>
  </div>
);
// ---------------------------------------------------------------- 登录

type Step = { via: 'email'; sent: boolean } | { via: 'password' } | { via: 'phone'; sent: boolean };

const COUNTRIES = [
  ['+86', '中国大陆'],
  ['+852', '中国香港'],
  ['+853', '中国澳门'],
  ['+886', '中国台湾'],
  ['+1', '美国／加拿大'],
  ['+65', '新加坡'],
  ['+60', '马来西亚'],
  ['+44', '英国'],
  ['+61', '澳大利亚'],
  ['+81', '日本'],
] as const;

/** 退款一行（D-0023 第 30 点）。 */
const Refund = ({ note }: { note?: boolean }) => (
  <p className="acct-fine">{tidy([`${note ? refundSay() : ''}退款规则见`, <a href={LEGAL.terms + '#refund'} target="_blank" rel="noreferrer">使用条款</a>, "。"])}</p>
);

/** 收据从哪来（N37h-4）；和官网同一句。 */
const RECEIPT = () => (isNative() ? '收据由 Apple 发到你的苹果账户邮箱，要报销的留着。' : '付款后，账单会发到你付款时填的邮箱，要报销的留着。');
function BillingHelp() {
  return (
    <details className="acct-help">
      <summary tabIndex={0}>取消续费、退款和收据</summary>
      <p>{tidy('取消续费只会停止下期扣款，已付的这一期照样用到期满。退款需要另行申请。')}</p>
      {!isNative() && <p>{tidy([`网页购买可在${cancelAt(false)}取消续费。`, '申请退款请把订单号和扣款日期发到客服邮箱，请勿发送卡号或验证码。', <a className="acct-email" href="mailto:support@wengualabs.com?subject=问卦•黄历退款申请">support@wengualabs.com</a>])}</p>}
      <p>{tidy([`App Store 购买请在 ${cancelAt(true)}里取消续费，退款请`, <a href="https://reportaproblem.apple.com/" target="_blank" rel="noreferrer">向 Apple 申请</a>, '。'])}</p>
      <p>{tidy(isNative() ? RECEIPT() : '网页付款的，账单发到你付款时填的邮箱；在 App Store 买的，收据由 Apple 发。')}</p>
      <Refund note={!isNative()} />{/* App 里上一句已经说了退款找 Apple，不再说第二遍 */}
    </details>
  );
}

function SignIn({ skip }: { /** App 里：不登录，直接去看价钱、恢复购买 */ skip?: () => void }) {
  const [step, setStep] = useState<Step>({ via: 'email', sent: false });
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [country, setCountry] = useState('+86');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean; /** 哪一格填错了：话写在那一格底下 */ at?: 'email' | 'tel' | 'code' } | null>(null);
  const [phoneOn, setPhoneOn] = useState(false);
  const [wxOn, setWxOn] = useState(false);
  const [wait, setWait] = useState(0);
  useEffect(() => {
    void phoneLoginReady().then(setPhoneOn);
    void wechatReady().then(setWxOn);
  }, []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!accountsReady() && !DEV_ACCOUNTS) {
    return <p className="acct-note">{tidy("账号服务尚未接入，暂时不能登录。每日宜忌、月历照常免费可用。")}</p>;
  }
  const e164 = `${country}${phone.replace(/\D/g, '').replace(/^0+/, '')}`;
  const run = async (action: () => Promise<string | null>, failed: string) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const ok = await action();
      if (ok) setNote({ text: ok });
    } catch (e) {
      // App 里在 Apple、微信的框上点了取消（AppleSignIn.swift 回 canceled）：是自己不登的，不说「未完成，请重试」
      if ((e as { code?: string } | null)?.code !== 'canceled') setNote({ text: failed, bad: true });
    } finally {
      setBusy(false);
    }
  };
  // iOS 壳：Apple 用原生登录，Google 开系统的登录小窗（native.ts）
  const social = (m: 'apple' | 'google') => run(async () => (await (!isNative() ? signInWith(m) : m === 'apple' ? signInWithAppleNative() : signInWithGoogleNative()), null), '登录未完成，请重试。');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step.via === 'password') {
      if (!isEmail(email)) return setNote({ text: email.trim() ? '邮箱地址好像不对，再看一下。' : '先填邮箱。', bad: true, at: 'email' });
      return run(async () => (await signInWithPassword(email, password), null), '邮箱或密码不对，再试一次。');
    }
    if (step.via === 'email') {
      if (!isEmail(email)) return setNote({ text: email.trim() ? '邮箱地址好像不对，再看一下。' : '先填邮箱。', bad: true, at: 'email' });
      if (!step.sent)
        return run(async () => {
          await sendEmailCode(email);
          setStep({ via: 'email', sent: true });
          setWait(60);
          return '验证码已发到这个邮箱，请查收。';
        }, NO_CODE());
      if (code.length !== 6) return setNote({ text: '请填六位验证码。', bad: true, at: 'code' });
      return run(async () => (await verifyEmailCode(email, code), null), '验证码不对或已过期，请重新获取。');
    }
    if (!/^\+\d{7,15}$/.test(e164)) return setNote({ text: phone.trim() ? '手机号码好像不对，再看一下区号和位数。' : '先填手机号。', bad: true, at: 'tel' });
    if (!step.sent)
      return run(async () => {
        await sendPhoneCode(e164);
        setStep({ via: 'phone', sent: true });
        setWait(60);
        return '验证码已用短信发到这个号码，请查收。';
      }, NO_CODE());
    if (code.length !== 6) return setNote({ text: '请填六位验证码。', bad: true, at: 'code' });
    return run(async () => (await verifyPhoneCode(e164, code), null), '验证码不对或已过期，请重新获取。');
  };
  const resend = () =>
    run(async () => {
      await (step.via === 'phone' ? sendPhoneCode(e164) : sendEmailCode(email));
      setWait(60);
      setCode('');
      return '已重新发送。';
    }, NO_CODE());
  const switchTo = (s: Step) => {
    setStep(s);
    setCode('');
    setNote(null);
  };
  const sent = step.via !== 'password' && step.sent;
  const said = note && <p id="acct-said" className={`acct-note${note.bad ? ' is-bad' : ''}`} role={note.bad ? 'alert' : 'status'}>{tidy(note.text)}</p>;
  const wrong = (at: 'email' | 'tel' | 'code') => (note?.at === at ? { 'aria-invalid': true, 'aria-describedby': 'acct-said' } : {});

  return (
    <div className="acct-signin">
      <p className="acct-lede">{tidy(SHARED)}</p>
      <div className="acct-social">
        {/* 第四轮 D-06（k16）：大陆用不了 Google，开了手机号登录就排在 Apple、Google 前面 */}
        {phoneOn && (
          <button type="button" className="acct-phone-btn" aria-pressed={step.via === 'phone'} onClick={() => switchTo({ via: 'phone', sent: false })}>
            手机号登录
          </button>
        )}
        {wxOn && (
          <button type="button" className="acct-wechat" disabled={busy} onClick={() => run(async () => (await signInWithWechatNative(), null), '微信登录未完成，请重试。')}>
            微信登录
          </button>
        )}
        <button type="button" className="acct-apple" disabled={busy} onClick={() => social('apple')}>
          <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" /></svg>
          通过 Apple 登录
        </button>
{!inChat() /* Google 不许在微信这类软件里登录，点了是一页英文报错 */ && (
        <button type="button" className="acct-google" disabled={busy} onClick={() => social('google')}>
          <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z" /><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9C3.9 20.6 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.8 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2.1C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.9z" /><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.4 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" /></svg>
          通过 Google 登录
        </button>
        )}
        {inChat() && <p className="acct-fine">{tidy(`要用 Google 登录的：${TO_BROWSER}。`)}</p>}
      </div>
      {/* 已经是邮箱登录（表单就在下面）时不再放一颗像按钮的「邮箱登录」：点了只是聚焦输入框，看着像还要再点一步 */}
      {!sent && step.via === 'phone' && <button className="acct-email-link" type="button" disabled={busy} onClick={() => {
        switchTo({ via: 'email', sent: false });
        requestAnimationFrame(() => document.getElementById('acct-email')?.focus());
      }}>邮箱登录</button>}
      <form className="acct-form" onSubmit={submit} onChange={() => note?.at && setNote(null)} noValidate>
        {step.via === 'phone' ? (
          <div className="acct-phone">
            <label className="sr" htmlFor="acct-country">国家或地区</label>
            <select id="acct-country" value={country} onChange={(e) => setCountry(e.target.value)} disabled={sent}>
              {COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n} {c}</option>)}
            </select>
            <label className="sr" htmlFor="acct-tel">手机号码</label>
            <input id="acct-tel" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="手机号码" value={phone} {...wrong('tel')} onChange={(e) => setPhone(e.target.value)} disabled={sent} />
          </div>
        ) : (
          <>
            <label className="sr" htmlFor="acct-email">邮箱地址</label>
            <input id="acct-email" type="email" inputMode="email" autoComplete="email" placeholder="邮箱地址" value={email} {...wrong('email')} onChange={(e) => setEmail(e.target.value)} disabled={sent} />
          </>
        )}
        {(note?.at === 'tel' || note?.at === 'email') && said}
        {step.via === 'password' && (
          <div className="acct-pw">
            <label className="sr" htmlFor="acct-pw">密码</label>
            <input id="acct-pw" type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="acct-link" onClick={() => setShowPw(!showPw)}>{showPw ? '隐藏' : '显示'}</button>
          </div>
        )}
        {sent && (
          <>
            <label className="sr" htmlFor="acct-code">六位验证码</label>
            <input id="acct-code" className="acct-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="六位验证码" {...wrong('code')} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
            {note?.at === 'code' && said}
          </>
        )}
        <button type="submit" className={`acct-primary${step.via === 'password' || sent ? '' : ' is-line' /* 上面 Apple 那颗是黑底：一屏只留一颗实底的（App 实拍 36） */}`} disabled={busy}>
          {busy ? '请稍候…' : step.via === 'password' || sent ? '登录' : '获取验证码'}
        </button>
        {sent && (
          <p className="acct-row">
            <button type="button" className="acct-link" disabled={busy || wait > 0} onClick={resend}>{wait > 0 ? `重新获取（${wait} 秒）` : '重新获取'}</button>
            <button type="button" className="acct-link" onClick={() => switchTo({ via: step.via, sent: false })}>{step.via === 'phone' ? '换个号码' : '换个邮箱'}</button>
          </p>
        )}
        {!note?.at && said}
        {/* 设计复审 g3-33：tidy 把句尾「码填 000000。」粘成一块，「验证／码」被拆开；改成「验证码」起整块不拆 */}
        {DEV_ACCOUNTS && <p className="acct-dev">{tidy('开发预览（未配账号服务）：本机假账号，验证码填 000000。')}</p>}
      </form>
      <p className="acct-row acct-alt">
        {step.via === 'phone' && sent && <button type="button" className="acct-link" onClick={() => switchTo({ via: 'email', sent: false })}>邮箱验证码登录</button>}
        {step.via === 'password' && <button type="button" className="acct-link" disabled={busy} onClick={() => switchTo({ via: 'email', sent: false })}>改用验证码登录</button> /* 和「用密码登录」同一个位置（盲审七 y39m-11） */}
        {step.via !== 'password' && <button type="button" className="acct-link" onClick={() => switchTo({ via: 'password' })}>{'已设过密码的账号，用密码登录'.replace('用密码登录', (m) => [...m].join('\u2060')) /* 320 宽超大字折两行时「用密码登录」不拆开（字间垫不断行的零宽字，同 ProView 的 nobr） */}</button>}
      </p>
      {skip && <p className="acct-row acct-alt"><button type="button" className="acct-ghost" onClick={skip}>不登录，开通会员或恢复购买</button></p>}
      <p className="acct-fine">
        首次登录会自动建立问卦账号，不用另设密码。登录即表示<span className="alm-nw">同意<a href={LEGAL.terms} target="_blank" rel="noreferrer">使用条款</a></span>与<a href={LEGAL.privacy} target="_blank" rel="noreferrer">隐私政策</a>。
      </p>
      {/* 设计复审 g3-32：「我家」整块不拆（原来「我／家」分两行） */}
      <p className="acct-fine">{tidy(localNote())}</p>
    </div>
  );
}

// ---------------------------------------------------------------- 已登录

const PROVIDER: Record<string, string> = { wechat: '微信登录', apple: '通过 Apple 登录', google: 'Google 账号', email: '邮箱账号', phone: '手机号账号' };

/** 删会员记录、删账号时：手机里填的不动，要说清（盲审五 w21f-1）。 */
const LEFT = `${MINE}和日课单都还在这台设备上。`;
const BACK_SAY = '已恢复，会员开通着。';

function Account({ user, entitlement, onDone, join, plan: want, pick, signIn }: { user: CloudUser; signIn: () => void; entitlement: Props['entitlement']; onDone: () => void; /** 为开通来的：先说能多得什么，账号放后面 */ join: boolean; plan: HuangliProductId; pick: (id: HuangliProductId) => void }) {
  const { state, detail, refresh } = entitlement, guest = user.anonymous;
  const member = state === 'member';
  const checkout = useCheckout(user.id, member, refresh);
  const part = accountPart({ reason: join ? 'join' : 'account', user, entitlement }, false, !!checkout.pending);
  useAccountPart(part);
  const [working, setBusy] = useState(false);
  const busy = working || !!checkout.busy;
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [offers, setOffers] = useState<Offers | null>(null);
  const [attempt, setAttempt] = useState(0);
  // 第十轮：刚登录完从头看起，先看到套餐按钮（原来停在填验证码时滚到的位置）
  useEffect(() => { const body = document.querySelector('.acct-body'); if (body) body.scrollTop = 0; }, [user.id]);
  // 没登录就开通过、这回登录了：把会员带到账号上，再问一遍服务器
  useEffect(() => { if (!guest) void store.carry?.().then((did) => { if (did) void refresh(); }).catch(() => {}); }, [user.id]);
  const needsOffers = state === 'free' && !checkout.pending && !!store.offers;
  const [confirmDelete, setConfirmDelete] = useState(false);
  // 付成了说一声：试到哪天、之后按多少扣、最晚哪天取消（原来开通页一收就没有下文，盲审二 s21f-03）
  const deal = useRef<{ money: string; days: number } | null>(null);
  useEffect(() => { if (!member && !checkout.busy && !checkout.pending) deal.current = null; }, [member, checkout.busy, checkout.pending]); // 点了又取消的作废，不然接着恢复旧购买会说成「免费试到……」
  useEffect(() => {
    const x = deal.current;
    if (!member || !x) return;
    deal.current = null;
    const due = detail?.until ? ymd(new Date(detail.until)) : after(x.days), on = `${Number(due.slice(5, 7))}月${Number(due.slice(8))}日`;
    if (x.days > 0) trialDue = due;
    const text = x.days > 0 ? `已开通，免费试到${on}，之后按 ${x.money}扣款。${quitBy(due).slice(0, -1)}，${isNative() ? `在 ${cancelAt()}里` : '在「我的」里'}。${join ? '怕忘的，在「我的账号」里能加到日历' : '怕忘的，点「到期前提醒我」加到日历'}。` /* 盲审七 y39m-1：开通了才想到怕忘 */ : '已开通。什么时候到期、怎么取消，都在「我的」里。';
    if (join) window.dispatchEvent(new CustomEvent('huangli:said', { detail: text })); // 为开通来的，这一页跟着就收起（App.tsx）
    else { setNote({ text }); requestAnimationFrame(() => document.querySelector('.acct-status')?.scrollIntoView?.({ block: 'center' })); } // 小屏上付完款停在半截，看不见开通了没有
  }, [member]);
  const dueAt = detail?.until ?? (trialDue && `${trialDue}T12:00:00`);
  const [manageable, setManageable] = useState(false);
  /** 「恢复购买」在最底下，回话也写在它上面；原来都写在弹层最顶上，点了眼前没动静（第三十三批 6.08）。 */
  const [low, setLow] = useState(false);
  /** 点过「恢复购买」：认成会员了要说一声；为开通来的，这一页跟着就收起，说在外面。 */
  const [back, setBack] = useState(false);
  useEffect(() => { if (member && back && join) window.dispatchEvent(new CustomEvent('huangli:said', { detail: BACK_SAY })); }, [member]);
  const restore = <button type="button" className={checkout.pending && !checkout.none ? 'acct-primary' : 'acct-ghost'} disabled={busy} onClick={() => { setNote(null); setLow(!checkout.pending); setBack(true); void checkout.restore(); }}>恢复购买</button>;
  useEffect(() => {
    let live = true;
    void store.manageable?.().then(m => live && setManageable(m)).catch(() => {});
    return () => { live = false; };
  }, [user.id, member, checkout.pending]);
  useEffect(() => {
    if (!needsOffers || !store.offers) return;
    let live = true;
    setOffers(null);
    // 网络不回包时仍能重试。重试后上一轮的迟到结果不能覆盖新价格。
    const timer = window.setTimeout(() => { if (live) setOffers({}); }, 12000);
    const done = (value: Offers) => {
      window.clearTimeout(timer);
      if (live) setOffers(value);
      if (live && Object.values(value).length > 0) noteTrial(Object.values(value).some((o) => (o?.trialDays ?? 0) > 0));
    };
    void store.offers().then(done, () => done({}));
    return () => { live = false; window.clearTimeout(timer); };
  }, [needsOffers, attempt]);
  const unavailable = (id: HuangliProductId) => needsOffers && !offers?.[id];
  const missing = needsOffers && offers !== null && HUANGLI_PRODUCTS.some(p => !offers[p.id]);
  // 官网标价为美元，拿到商店当地报价后，只按它的币种说明扣款。
  const usd = !needsOffers || (!!offers && Object.values(offers).length > 0 && Object.values(offers).every(o => o?.currency === 'USD'));
  const plan = detail?.plan ?? null;
  const price = (id: HuangliProductId) => {
    const own = offers?.[id]?.price;
    const p = HUANGLI_PRODUCTS.find((x) => x.id === id)!;
    if (!own) return p.price;
    return own.includes('/') ? own : `${own} / ${id.endsWith('yearly') ? '年' : '月'}`;
  };
  // 未取得账号资格时，不承诺试用。
  const trial = (id: HuangliProductId) => offers?.[id]?.trialDays ?? 0;
  /** 挑的那档没货就换有的那档；两档都没有，按钮改成重新查价。 */
  const chosen = unavailable(want) ? IDS.find((id) => !unavailable(id)) ?? want : want;
  const none = needsOffers && offers !== null && IDS.every(unavailable), waiting = needsOffers && offers === null;
  const tryDays = trial(chosen), offer = state === 'free' && !checkout.pending;
  const perform = async (action: () => Promise<string | null>, failed: string) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const text = await action();
      if (text) setNote({ text });
    } catch {
      setNote({ text: failed, bad: true });
    } finally {
      setBusy(false);
    }
  };
  const signOut = () => perform(async () => (await signOutAccount(), onDone(), null), '退出未完成，请重试。');
  // 打开过「存到账号」的，登出时问一句这台上的资料留不留，不悄悄带进下一个账号（D-0041）
  const [leaving, setLeaving] = useState(false);
  // 先删掉存到账号的资料，再注销；资料没删成就不往下走，免得账号没了、资料还在
  const remove = () => perform(async () => {
    const sync = await import('../services/keepSync');
    if (!guest && !(await sync.turnOff(user.id, true))) return '没连上，还没有删除。请连上网再试。';
    await deleteAccount();
    onDone();
    window.dispatchEvent(new CustomEvent('huangli:said', { detail: `${guest ? '会员记录' : '账号'}已删除。${LEFT}` }));
    return null;
  }, '暂时无法确认删除结果。请先核对账号状态，如有疑问请联系支持。');

  const stop = `开着的订阅不会跟着停，请先到${isNative() ? ' ' : ''}${cancelAt()}里取消。`;
  const name = displayName(user);
  const status =
    state === 'checking'
      ? '正在确认会员…'
      : state === 'error'
        ? '会员状态未取到'
        : !member
          ? checkout.pending ? checkout.none ? '还没开通，没查到付款' : '还没开通，等确认' : '免费版'
          : `${plan === 'permanent' ? '永久会员' : plan === 'yearly' ? '年度会员' : plan === 'monthly' ? '月度会员' : '已开通'}${detail?.until ? `（到${day(detail.until)}）` : ''}`;

  const said = (
    <>
      {checkout.busy && !(offer && checkout.busy === 'buy') /* 说在底下那条里，不顶开价钱卡（盲审七 y46f-18） */ && <p className="acct-note" role="status">{checkout.busy === 'buy' ? '正在处理订阅，请勿重复提交。' : '正在核对购买记录…'}</p>}
      {member && back && !checkout.busy && !checkout.error && <p role="status" className="acct-note">{BACK_SAY}</p>}
      {checkout.error && <p role="alert" className="acct-note is-bad">{stepLine(checkout.error)}</p>}
      {checkout.message && !offer && <p role="status" className="acct-note">{tidy(checkout.message)}</p>}
    </>
  );

  const card = (
    <>
      {!guest && <div className="acct-who">
        {user.avatar ? <img className="acct-avatar" src={user.avatar} alt="" /> : <span className="acct-avatar" aria-hidden="true">{[...name][0]?.toUpperCase()}</span>}
        <div>
          <p className="acct-name">{tidy(name)}</p>
          <p className="acct-muted">{tidy([user.email ?? user.phone ?? '', (user.email || user.phone) && '，', PROVIDER[user.provider] ?? '问卦账号'])}</p>
        </div>
      </div>}

      <div className={`acct-status is-${state}`}>
        <p className="acct-status-line">
          {/* 后面的字自己说得清的（免费版、会员状态未取到）不再加小标 */}
          {member && <span className="acct-badge">会员</span>}
          {status}
        </p>
        {/* 刚开始试用、快到期的：到期日以账号里的为准，再给一次加日历 */}
        {member && plan !== 'permanent' && dueAt && Date.parse(dueAt) - Date.now() < 10 * 864e5 && Date.parse(dueAt) - Date.now() > 3 * 864e5 /* 再近，前两天那晚 8 点可能已经过了 */ && (
          <CalendarButton label="到期前提醒我（加到日历）" name="问卦黄历-会员到期" days={() => [dueDay(ymd(new Date(dueAt)), '会员')]} />
        )}
        {member && plan !== 'permanent' && detail?.source === 'huangli' && dueAt && Date.parse(dueAt) - Date.now() > 2 * 864e5 /* 过了最晚那天的不说 */ && <p className="acct-muted">{tidy(quitBy(ymd(new Date(dueAt))))}</p>}
        {state === 'error' && (
          <p className="acct-muted">
            免费内容照常可用。<button type="button" className="acct-link" onClick={refresh}>重试</button>
          </p>
        )}
      </div>
    </>
  );
  return (
    <div className="acct-me">
      {part === 'me' && card}
      {offer && <Gains mine={part !== 'join'} />}
      {!low && said}
      {!member && checkout.pending && (
        <div className="acct-pending">
          <p className="acct-note" role="status">{tidy(checkout.none
            ? `没查到这笔付款。确实扣了款的先别再付：${isNative() ? '换回付款时用的苹果账户，当时登录过的先登录' : '看看是不是付款时用的那个问卦账号'}，再点「恢复购买」；还是没有，写信到 support@wengualabs.com。`
            : checkout.pending === 'unknown'
            ? '还不知道这笔有没有付成。已经付了款的，点「恢复购买」，不要再付一次。'
            : '已收到订阅记录，会员正在开通；断了网的，连上会自己开通。不要再付一次。过一会儿还没开通，点「恢复购买」。')}</p>
          {store.available && restore}
          {checkout.none && <><p className="acct-note">{tidy(`${isNative() ? `扣没扣款，到 ${cancelAt(true)}里看，没有问卦•黄历就是没付成。` : ''}没付成的，可以返回重新选套餐。`)}</p>
            <button type="button" className="acct-primary" disabled={busy} onClick={checkout.dismiss}>返回套餐</button></> /* 先说别再付，再说怎么重选（盲审七 y39m-5） */}
          {checkout.pending === 'unknown' && !checkout.none /* 商店收到过记录的不给这条：一点就回到能再付一次的那页（w39f-4） */ && <button type="button" className="acct-link" disabled={busy} onClick={checkout.dismiss}>我没有付过款，返回套餐</button>}
        </div>
      )}
      {offer && (
        <>
          <Plans on={chosen} pick={pick} money={price} off={unavailable} wait={waiting ? '正在查价…' : ''} />
          {missing && !none && <p className="acct-muted" role="status">部分套餐暂时无法加载。<button className="acct-link" type="button" disabled={busy} onClick={() => setAttempt(n => n + 1)}>重新查价</button></p>}
          {!store.available && <p className="acct-note">{tidy(isNative() ? '暂时还不能开通，请稍后再来。' : '网页付款尚未接入，请稍后再来。')}</p>}
          {store.available && !waiting && <p className="acct-fine">{tidy(missing ? `订阅按所选周期自动续费，可在${isNative() ? ` ${cancelAt()}里` /* App 里没有「订阅管理页」 */ : '订阅管理页'}取消。` : store.isTest ? '开发测试购买，不会扣款。' : `按所选的年度或月度自动续费${tryDays > 0 ? '' : `，随时可在${isNative() ? ' ' : ''}${cancelAt()}里取消`}。付款由 ${isNative() ? 'App Store 处理。' : 'Stripe 处理，我们看不到你的卡号。'}`)}</p>}
          {store.available && !waiting && !none && tryDays <= 0 && <Refund note />}
          {YOUNG}
          {tryDays > 0 && <TrialSteps days={tryDays} />}
          <div className="acct-folds">
            <MoreGains mine={part !== 'join'} />
            <details className="acct-help">
              <summary>哪些免费、怎么付款</summary>
              <Perks list={FREE_NOTE} />
              {!isNative() && (!needsOffers || (offers && !missing)) && approxLocal(price('huangli.member.yearly'), FX_REGION) && <p>{tidy(APPROX_NOTE)}</p>}
              <p>{tidy("付款前看一眼：按月还是按年、多少钱、有没有试用、哪天开始扣，都以付款确认页为准。")}</p>
              {!isNative() && <p>{tidy(usd ? PAY_NOTE : '网页版可用银行卡、Apple Pay 或 Google Pay。付款方式和扣款币种以付款确认页为准，暂不支持微信支付和支付宝。')}</p>}
            </details>
          </div>
          {join && !guest && card}
        </>
      )}

      {note && <p className={`acct-note${note.bad ? ' is-bad' : ''}`} role={note.bad ? 'alert' : 'status'}>{tidy(note.text)}</p>}
      {low && said}
      {member && <details className="acct-help"><summary>会员有什么</summary><Perks list={PERKS} /></details>}

      <div className="acct-actions">
        {store.available && !(checkout.pending && !member) && restore}
        {/* 付了款但服务器还没认成会员时也要能取消：商店里有订阅就给入口 */}
        {store.manage && (manageable || (!!checkout.pending && !isNative()) || (member && detail?.source === 'huangli' && plan !== 'permanent')) && <button type="button" className="acct-ghost" disabled={busy} onClick={() => void perform(async () => { await store.manage!(); return null; }, '未能打开管理页面，请从原购买渠道管理或取消订阅。')}>管理订阅</button>}
        {guest ? <button type="button" className="acct-ghost" disabled={busy} onClick={signIn}>已有账号，登录</button>
          : <button type="button" className="acct-ghost" disabled={busy} onClick={() => (keptParts().length ? setLeaving(true) : void signOut())}>退出登录</button>}
      </div>
      {guest && <p className="acct-fine">{tidy(`${member ? '' : '不登录也能开通。'}换了设备，用同一个苹果账户点「恢复购买」就有；登录以后跟着账号走，网页上也能用。`)}</p>}
      {leaving && <Suspense fallback={<p className="acct-muted">正在读取…</p>}><LeaveAsk signOut={async () => { await signOutAccount(); onDone(); }} cancel={() => setLeaving(false)} /></Suspense>}
      <p className="acct-fine">{tidy([whereKept(), '换手机前先', <a key="a" href="#/cunfen" onClick={(e) => { e.preventDefault(); onDone(); popLayer(() => { location.hash = '#/cunfen'; }); } /* 关弹层要退一条历史，退完再去，不然刚到就被退回来（v22f-1） */}>存一份资料</a>, '；日课单要另外存，在「日课单」页底下。'])}</p>

      <BillingHelp />
      <p className="acct-legal">
        <a href={LEGAL.terms} target="_blank" rel="noreferrer">使用条款</a>
        <span aria-hidden="true"> · </span>
        <a href={LEGAL.privacy} target="_blank" rel="noreferrer">隐私政策</a>
        {(!guest || detail?.signedIn) && <><span aria-hidden="true"> · </span>
        <button type="button" className="acct-link is-danger" onClick={() => setConfirmDelete(true)}>{guest ? '删除会员记录' /* 开没开通都叫这一个，说的就是删的：手机里填的不删（盲审五 w21f-1） */ : '删除账号'}</button></>}
      </p>
      {confirmDelete && (
        <div className="acct-confirm" ref={(el) => { if (el && !el.dataset.seen) { el.dataset.seen = '1'; el.scrollIntoView?.({ block: 'center' }); } }} /* 免费用户底下有开通那一条，不滚上来整块被它盖住 */ role="alertdialog" aria-label={guest ? '删除会员记录' : '删除账号'}>
          <p>{tidy(guest ? `只删服务器上这台设备的会员和购买记录，删了这台设备就变回免费版。${isNative() ? '订阅还没到期的，用同一个苹果账户点「恢复购买」能拿回会员。' : ''}${LEFT}要连这些一起清掉，把这个 App 删掉。${stop}` : `删除后，这个问卦账号及其所有记录、购买与会员一并删除，无法恢复。${keptParts().length ? '存到账号的资料也一起删。' : ''}${LEFT}${stop}`)}</p>
          <p className="acct-row">
            <button type="button" className="acct-danger" disabled={busy} onClick={remove}>确认删除</button>
            <button type="button" className="acct-ghost" onClick={() => setConfirmDelete(false)}>取消</button>
          </p>
        </div>
      )}
      {offer && (
        <Bar say={none ? '价钱没取到，再试一次。' : waiting ? '' : chargeSay(price(chosen), tryDays)} said={checkout.busy === 'buy' ? '正在处理订阅，请勿重复提交。' : checkout.message}>
          {none ? <button type="button" className="acct-primary" disabled={busy} onClick={() => setAttempt((n) => n + 1)}>重新查价</button>
            : <button type="button" className="acct-primary" disabled={busy || waiting || !store.available} onClick={() => { setNote(null); setLow(false); setBack(false); deal.current = { money: price(chosen), days: tryDays }; void checkout.buy(chosen); }}>{waiting ? '正在查价…' : tryDays > 0 ? `免费试 ${tryDays} 天` : '开通会员'}</button>}
        </Bar>
      )}
    </div>
  );
}
