/**
 * 每天那条提醒、小组件、今日页头一句拿什么话打头，只在这里挑（D-0044）。同一天三处说同一件事。
 * 1. 四格里挑最有话的打头：先「顺」后「缓一缓」，「照常」「两种说法」不拿来说；不和前一天同一格，同一格七天最多两回；挑不出就从宜的事、小事说起，不硬凑。
 * 2. 出门是「缓」的不打头，放末尾，先说「近处照常」，七天最多两回；天天跑长途的只给避开的钟点，不说这一格；怀着的、坐月子的不拿出门说事。
 * 3. 「缓一缓」不连着两天打头，七天最多两回（三十天里不过三分之一）。
 * 4. 一模一样的句子隔二十天以上；说过的记在手机里（services/talk.ts），重开 App 重排也认得。钟点、倒数、胎神在哪是当天的数，不算。
 * 5. 不叫人睡觉、回家歇着（坐月子的除外）。
 * 6. 响的时候已经过了的钟点不写（hoursFrom）。
 * 7. 除夕到初三只说过年的事，不叫人动身、不列宜忌。
 */
import type { DigestDay } from './digest';
import { shortSay, type ForMe, type Kind, type Word } from './forMe';
import { REST } from './homeSay';

/** 「今天对你」的一格，say 是首屏小格里那半句。 */
export interface Cell { k: Kind; word: Word; name: string; say: string }
export const cellsOf = (f: Pick<ForMe, 'items'>): Cell[] => f.items.map((x) => ({ k: x.kind, word: x.word, name: x.name, say: shortSay(x.say) }));
/** 打头的那一格：head「花钱顺」。 */
export interface Lead { k: Kind; slow: boolean; head: string; say: string }
/**
 * 说过、排好的一天。d 是说的哪一天（前一晚说的也记在那天名下）；say 整段，按「今天」写；brief 和别的提醒并成一条时用的短的；s 里面的每一句，查重用；
 * t、yi 给小组件：大字、没有大事可办时「宜」那行；h 平常办事的钟点（过年、坐月子不给）；tip 当天那件小事（换过的），首句也用它；key 变了（刚填生日、刚定了日子）就重挑。
 */
export interface Talk { d: string; k?: Kind; slow?: true; s: string[]; say: string; brief: string; t: string; yi?: string; h?: string; tip?: { t: string; s: string }; key: string }
/** who：这天冲主事的谁；name：四格说的不是拿手机的本人时，是谁；tai：家有孕妇，这天胎神在哪。 */
export interface TalkOpt { preg?: boolean; yue?: boolean; far?: boolean; who?: string; name?: string; tai?: string; /** 常跑车的，今天出远门行不行那一句（domain/drive.ts） */ trip?: string }

/** 同一句话隔几天才能再说。 */
export const AGAIN_DAYS = 20;
export const daysTo = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const said = (past: Talk[], d: string, v: string) => past.some((t) => { const n = daysTo(d, t.d); return n > 0 && n < AGAIN_DAYS && t.s.includes(v); });
/** 这几种写法，前 n 天里一共说过几回。 */
const lately = (past: Talk[], d: string, xs: string[], n: number) => past.filter((t) => { const g = daysTo(d, t.d); return g > 0 && g < n && t.s.some((v) => xs.includes(v)); }).length;
export { REST };

const HEAD: Record<Kind, string> = { ren: '见面', shi: '办事', qian: '花钱', men: '出门' };
const leadOf = (x: Cell): Lead => { const slow = x.word === '缓一缓'; return { k: x.k, slow, head: `${/^(平|日)常/.test(x.name) && x.k !== 'ren' ? '平常' : ''}${HEAD[x.k]}${slow ? '缓一缓' : '顺'}`, say: x.say }; };
/** 小事和哪一格是一路的：那一格要缓的、已经拿来打头的，这件小事就不说（一边花钱缓一缓，一边叫人去逛街；见面顺后面又叫人会朋友）。 */
const TIP_OF: [RegExp, Kind][] = [[/买|逛街|添|补货|充上|订好/, 'qian'], [/朋友|亲戚|长辈|爸妈|约好/, 'ren']];

/** 四格里这天拿哪一格打头；挑不出给 undefined。past：前些天说过的。 */
export function pickLead(d: string, cells: Cell[], past: Talk[], o: Pick<TalkOpt, 'preg' | 'yue' | 'far'> = {}): Lead | undefined {
  const near = past.filter((t) => t.k && daysTo(d, t.d) > 0 && daysTo(d, t.d) < 7);
  const y = near.find((t) => daysTo(d, t.d) === 1);
  const ok = (c: Lead) => c.k !== y?.k && near.filter((t) => t.k === c.k).length < 2 && !(c.slow && (y?.slow || near.filter((t) => t.slow).length > 1))
    && !(c.k === 'men' && (c.slow || o.preg || o.yue || o.far)) && (o.yue || !REST.test(c.say)) && !said(past, d, c.say);
  const ago = (k: Kind) => Math.min(7, ...near.filter((t) => t.k === k).map((t) => daysTo(d, t.d)));
  const weekend = new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0;
  const score = (c: Lead) => (c.slow ? 0 : 20) + ago(c.k);
  return cells.filter((x) => x.word !== '照常' && !x.say.startsWith('两') && !(weekend && /领导谈|汇报|下班/.test(x.say))).map(leadOf).filter(ok).sort((a, b) => score(b) - score(a))[0];
}

/** 宜的事说成平常话；考试、上任的日子不是自己挑的，不列。平常人常办的在前。 */
const NICE: [RegExp, string][] = [[/^理发/, '理发'], [/^宴客/, '请客吃饭'], [/^出行/, '出远门'], [/^收账/, '收账'], [/^买车/, '买车'], [/^签约/, '签约'], [/^搬家/, '搬家'], [/^订婚/, '订婚'], [/^(结婚|嫁娶|婚嫁)/, '结婚'], [/^入学/, '报名上课'], [/^室内装修/, '装修'], [/^开业/, '开业'], [/^破土/, '动土'], [/^买房/, '买房'], [/^(安床|借出)/, '']];
const nice = (xs: string[]) => NICE.filter(([re, n]) => n && xs.some((x) => re.test(x))).map(([, n]) => n);
const YI: ((x: string) => string)[] = [(x) => `今天宜${x}`, (x) => `今天${x}正合适`, (x) => `今天适合${x}`, (x) => `要${x}的，今天可以`, (x) => `想${x}的，今天正好`, (x) => `${x}可以挑今天`, (x) => `今天${x}不错`];
const JI_DAY: ((x: string) => string)[] = [(x) => `今天日子吉利，宜${x}`, (x) => `今天是个好日子，${x}正合适`, (x) => `今天是吉日，要${x}的可以办`, (x) => `今天日子好，${x}可以安排上`];
/** 大事不宜的日子，换着说，四天里最多一回。 */
const BIG = ['大事另挑日子', '搬家、签约这类换一天', '要紧的大事别排今天', '大事往后放一放', '搬家、开业这些不赶今天'];
/** 出门要缓的：先说近处照常。 */
const MEN = ['上班、近处照常，长途改天', '近处随便走，远路改天', '上下班照常，出远门另挑一天', '买菜、跑腿照常，长途往后放', '市里走动照常，远门换一天', '家附近照常走，不赶远路', '平常出门没事，长途缓一缓', '附近办事照常，跑长途的改天'];
/** 当天的小事是叫人歇着的，或和「缓一缓」的那一格打架，换这几件白天做得了的。 */
const DAY_TIP = ([['适合刷刷鞋', '常穿的两双鞋，刷一刷晾上'], ['适合学道新菜', '照着视频学一道菜，做给家里人尝尝'], ['适合擦擦屏幕', '手机、眼镜擦干净，看着舒服'], ['适合写张单子', '这几天要办的，写在一张纸上'], ['适合听听老歌', '路上放几首老歌，心情松快点'], ['适合换个壁纸', '手机换张喜欢的壁纸，天天看着'], ['适合理理背包', '包里的杂物倒出来，用不着的拿走']] as const).map(([t, s]) => ({ t, s }));
const WHO: ((w: string) => string)[] = [(w) => `今天冲${w}，${w === '你' ? '' : `${w}的`}大事另挑日子，上班、出门照常`, (w) => `今天冲${w}，签约、搬家这类换一天，平常过日子没影响`, (w) => `今天冲${w}，要紧的事往后放，平常事照做`];
const WHO_YUE: ((w: string) => string)[] = [(w) => `今天冲${w}，家里的大事先不拿主意，安心带宝宝`, (w) => `今天冲${w}，大事换一天，和宝宝照常过`];
/** 除夕到初三：[小组件大字, 那句话, 坐月子的大字, 坐月子的那句]。 */
const NIAN: Record<string, [string, string, string, string]> = {
  除夕: ['吃团年饭、守岁', '除夕：吃团年饭、守岁，红包先包好', '年夜饭趁热吃', '除夕：年夜饭让家里人张罗，你坐着趁热吃'],
  正月初一: ['拜年、派红包', '大年初一：拜年、派红包，见面说句吉利话', '拜年消息慢慢回', '大年初一：拜年的电话、消息慢慢回，别累着'],
  正月初二: ['走亲戚、回娘家', '正月初二：走亲戚、回娘家的日子，见面多聊几句', '来客坐坐就好', '正月初二：来看宝宝的，让他们坐坐就好'],
  正月初三: ['陪家里人说说话', '正月初三：不用赶着拜年，陪家里人说说话', '陪陪宝宝', '正月初三：不用招呼客人，陪宝宝就好'],
};

/** 除夕到初三，过年那几句；别的日子没有。 */
export const nianOf = (x: Pick<DigestDay, 'n' | 'l'>) => NIAN[x.n === '除夕' ? '除夕' : x.l];
const stop = (s: string) => (/[。？！]$/.test(s) ? s : `${s}。`);
/** 一天的话。f：四格；没填生日、断网没有。 */
export function talkOf(x: DigestDay, f: Cell[] | undefined, past: Talk[], o: TalkOpt = {}): Talk {
  const d = x.d, once = (xs: string[]) => xs.find((v) => !said(past, d, v));
  const h = hoursFrom(x.h);
  // 周末不提上班
  const off = (xs: string[]) => (/[六日]$/.test(x.w) ? xs.filter((v) => !/上班|上下班/.test(v)) : xs);
  const slow = (k: Kind) => !!f?.some((c) => c.k === k && c.word === '缓一缓');
  /** v 说出来的，k 查重用的那一句。 */
  const parts: { v: string; k: string }[] = [];
  const put = (v?: string, k = v) => { if (v) parts.push({ v, k: k! }); };
  const end = (t: string, yi?: string, more: Partial<Talk> = {}): Talk => {
    // 胎神在哪天天说；怎么避，隔二十天才说一遍
    const [, at = '', how = ''] = /^(胎神在[^：，]+)[：，]?(.*)$/.exec(o.tai ?? '') ?? [];
    const warn = how && !said(past, d, how);
    // 只有头一句带「今天」
    const lines = [...(at ? [`今天${at}${warn ? `，${how}` : ''}`] : []), ...parts.map((p) => p.v)].map((v, i, xs) => (xs.slice(0, i).some((u) => u.startsWith('今天')) ? v.replace(/^今天/, '') : v)).map(stop);
    const key = [f?.map((c) => c.word[0]).join('') ?? '', o.preg && 'p', o.yue && 'y', o.far && 'f', o.who, x.t, o.trip && 'c'].map((v) => v || '').join('|');
    return { d, s: [...parts.map((p) => p.k), ...(warn ? [how] : [])], say: lines.join(''), brief: lines.slice(0, at ? 2 : 1).join(''), t, ...(yi ? { yi } : {}), key, ...more };
  };
  const year = nianOf(x);
  if (year) { // 过年四天：只说过年的事
    put(year[o.yue ? 3 : 1]);
    if (o.who && !o.yue) put(`今天冲${o.who}，大事年后再办，过年照常`);
    return end(year[o.yue ? 2 : 0], year[o.yue ? 2 : 0]);
  }
  if (x.own) { put(x.s.replace(/，早点(睡|歇着)(?=。|$)/, '').replace(/。$/, '')); return end(x.t); }
  put(x.e?.replace(/。$/, ''));
  put(o.trip || undefined);
  // 平常人自己挑日子办的，最多两件；他自己三件以上要缓的，不说日子吉利（首句也这么说，N08-2）
  const yi = o.yue ? [] : nice(x.yi).slice(0, 2);
  if (o.who) {
    put(once(off((o.yue ? WHO_YUE : o.preg ? WHO.slice(1) : WHO).map((s) => s(o.who!)))));
    const small = yi.filter((v) => /理发|吃饭/.test(v));
    if (small.length) put(`${small.join('、')}可以`);
    return end(`冲${o.who}，大事另挑`, x.yi.length ? undefined : o.yue ? '陪宝宝，照常过' : o.preg ? '平常过日子照常' : '上班、平常出门照常', o.yue ? {} : { h });
  }
  // 有平常人会办的宜，三处都先说它（N09-新2），四格那句接在后面
  const lead = f && pickLead(d, f, past, o);
  const whose = o.name && o.name !== '你' ? o.name : '';
  const forms = x.j && (f?.filter((c) => c.word === '缓一缓').length ?? 0) < 3 ? JI_DAY : YI;
  const good = [yi.join('、'), ...yi].filter(Boolean).flatMap((n) => once(forms.map((s) => s(n))) ?? [])[0];
  const big = o.yue || lead ? [] : nice(x.ji.filter((v) => !((o.far || o.preg) && /出行/.test(v)))).slice(0, 2);
  put(good && `${good}${big.length ? `；${big.join('、')}另挑日子` : ''}`, good);
  if (lead) put(`${good ? (lead.slow ? '只是' : '') : '今天'}${whose}${lead.head}：${lead.say}`, lead.say);
  // 小事：前面有话了只带一句「也适合…」；叫人歇着的、和要缓的那格打架的、二十天内说过的，换一件
  const whole = !parts.length || (!!o.yue && !x.yi.length), form = (t: { t: string; s: string }) => (whole ? t.s : `也${t.t}`);
  const no = (t: { t: string; s: string }) => said(past, d, form(t)) || (!o.yue && (REST.test(t.t + t.s) || TIP_OF.some(([re, k]) => re.test(t.t + t.s) && (slow(k) || lead?.k === k))));
  // 都说过了，挑隔得最久的
  const ago = (t: { t: string; s: string }) => Math.min(99, ...past.filter((v) => v.d < d && (v.s.includes(t.s) || v.s.includes(`也${t.t}`))).map((v) => daysTo(d, v.d)));
  const tip = no(x.p) ? DAY_TIP.find((t) => ago(t) >= AGAIN_DAYS) ?? [x.p, ...DAY_TIP].sort((a, b) => ago(b) - ago(a))[0] : x.p;
  if (parts.length < 2 || o.yue) put(whole ? (parts.length ? tip.s : `今天${tip.t}：${tip.s}`) : `${lead?.slow ? '' : '也'}${tip.t}`, form(tip));
  // 末尾一句：出门要缓的先说近处照常，七天两回；大事不宜的四天一回
  const plain = !o.yue && !x.yi.some((v) => /出行/.test(v));
  const men = plain && slow('men') && !o.far && !o.preg && lately(past, d, MEN, 7) < 2 ? once(off(MEN)) : undefined;
  put(men ?? (plain && !yi.length && x.ji.length && !lately(past, d, BIG, 4) ? once(BIG) : undefined));
  const t = lead ? (yi.length ? `宜${yi[0]}，${whose}${lead.head}` : `${whose}${lead.head}：${lead.say}`) : x.yi.length ? x.t.replace(x.p.t, tip.t) : tip.t;
  return end(t, x.yi.length ? undefined : tip.s, { ...(o.yue ? {} : { h }), tip: { t: tip.t, s: tip.s }, ...(lead ? { k: lead.k, ...(lead.slow ? { slow: true as const } : {}) } : {}) });
}
/** 往后每一天的话，一天接一天挑。past：手机里记着说过的；已经响过的那天照原话，不重挑。 */
export function talksOf(days: DigestDay[], past: Talk[], cells: (d: string) => Cell[] | undefined, opt: (x: DigestDay) => TalkOpt): Talk[] {
  const all = past.filter((t) => t.d < (days[0]?.d ?? ''));
  return days.map((x) => {
    const t = talkOf(x, cells(x.d), all, opt(x)), was = past.find((p) => p.d === x.d && p.key === t.key);
    all.push(was ?? t);
    return was ?? t;
  });
}
/** 「7–9、13–15 点」里还用得上的：响的那会儿已经过了的去掉，过了一半的从整点起；清早 5 点以前、夜里 9 点以后的不算平常办事的钟点。from「08:00」，前一晚说第二天的给空。 */
export function hoursFrom(h = '', from = ''): string {
  const now = Math.max(5, from ? Number(from.slice(0, 2)) + (from.slice(3) > '00' ? 1 : 0) : 0);
  const xs = h.replace(/ ?点$/, '').split('、').map((v) => v.split('–').map(Number)).filter(([a, b]) => a < b && a < 21 && b > now).map(([a, b]) => `${Math.max(a, now)}–${b}`);
  return xs.length ? `${xs.join('、')} 点` : '';
}
