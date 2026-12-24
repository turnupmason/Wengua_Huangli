/**
 * 每天那条提醒、小组件、今日页头一句拿什么话打头，只在这里挑（D-0044）。同一天三处说同一件事。
 * 1. 四格里挑最有话的打头：先「顺」后「缓一缓」，「照常」「两种说法」不拿来说；不和前一天同一格，同一格七天最多两回；挑不出就从宜的事、小事说起，不硬凑。
 * 2. 出门是「缓」的不说；天天跑长途的只给避开的钟点，不说这一格；怀着的、坐月子的不拿出门说事。四件全缓的说「不用赶」，写明小事放哪天更顺（只看四格，不说「要紧的」：那天大事可能不宜，A2），和「今天对你」同一天。
 * 3. 「缓一缓」不连着两天打头，七天最多两回（三十天里不过三分之一）。
 * 4. 一模一样的句子隔二十天以上；说过的记在手机里（services/talk.ts），重开 App 重排也认得。钟点、倒数、胎神在哪是当天的数，不算。
 * 5. 不叫人睡觉、回家歇着（坐月子的除外）。
 * 6. 钟点不在这里挑：goodHours.ts 一处算，响的时候已经过了的由它去掉。
 * 7. 除夕到初三只说过年的事，不叫人动身、不列宜忌。
 */
import { nice, type DigestDay } from './digest';
import { shortSay, type ForMe, type Kind, type Word } from './forMe';
import { REST } from './homeSay';
import type { Trip } from './drive';

/** 「今天对你」的一格，say 是首屏小格里那半句。 */
export interface Cell { k: Kind; word: Word; name: string; say: string }
export const cellsOf = (f: Pick<ForMe, 'items'>): Cell[] => f.items.map((x) => ({ k: x.kind, word: x.word, name: x.name, say: shortSay(x.say) }));
/** 打头的那一格：head「花钱顺」。 */
export interface Lead { k: Kind; slow: boolean; head: string; say: string }
/**
 * 说过、排好的一天。d 是说的哪一天（前一晚说的也记在那天名下）；say 整段，按「今天」写；brief 和别的提醒并成一条时用的短的；s 里面的每一句，查重用；
 * t、yi 给小组件：大字、没有大事可办时「宜」那行；mute 这天不说钟点（过年、坐月子、说家里的事）；tip 当天那件小事（换过的），首句也用它；key 变了（刚填生日、刚定了日子）就重挑。
 */
export interface Talk { d: string; k?: Kind; slow?: true; s: string[]; say: string; brief: string; t: string; yi?: string; mute?: true; tip?: { t: string; s: string }; /** 这句说的是家里的事（定好的日子、忌日） */ own?: true; /** 去掉胎神那句剩下的：今日页日期下面已经写着胎神，首句不再说一遍 */ rest?: string; /** 常出门的，这天出远门是凶、是回程（drive.ts roadSay） */ road?: Trip['road']; key: string; /** 不宜出远门的那天，往后哪天能走：锁屏上接着说 */ next?: string; soon?: string }
/** shop：开店的隔天说一件店里的事（homeSay.ts shopDay，L06-C）；who：这天冲主事的谁；name：四格说的不是拿手机的本人时，是谁；tai：家有孕妇，这天胎神在哪；best：四件全缓的那天，小事放哪天更顺「1月2日（周六）」（forMe.ts slowTo）。 */
export interface TalkOpt { /** 家里有白事的头一年 */ mourn?: boolean; preg?: boolean; /** 大事当天已经办完的，不说「大事换一天」（N30f-1） */ fin?: boolean; yue?: boolean; far?: boolean; shop?: boolean; who?: string; name?: string; tai?: string; best?: string; /** 常出门的，今天出远门行不行那一句，有它就不再说那件小事（F5）（domain/drive.ts） */ trip?: string; road?: Trip['road']; /** 不宜出远门那天，往后哪天能走 */ next?: string; soon?: string }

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
const TIP_OF: [RegExp, Kind][] = [[/买|逛街|添|补货|充上|订好/, 'qian'], [/朋友|亲戚|长辈|爸妈|约好/, 'ren'], [/走走亲戚/, 'men']];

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

const YI: ((x: string) => string)[] = [(x) => `今天宜${x}`, (x) => `今天${x}正合适`, (x) => `今天适合${x}`, (x) => `要${x}的，今天可以`, (x) => `想${x}的，今天正好`, (x) => `${x}可以挑今天`, (x) => `今天${x}不错`];
const JI_DAY: ((x: string) => string)[] = [(x) => `今天日子吉利，宜${x}`, (x) => `今天是个好日子，${x}正合适`, (x) => `今天是吉日，要${x}的可以办`, (x) => `今天日子好，${x}可以安排上`];
/** 大事不宜的日子，换着说，四天里最多一回。只说「大事」，不点任何一件的名：签约这天可能是「平」（A1）。 */
const BIG = ['大事另挑日子', '大事换一天', '要紧的大事别排今天', '大事往后放一放', '大事不赶今天'];
/** 四格全缓的那天。 */
const EASY = ['不用赶，照平常过', '慢慢来，手头的照做', '不赶进度，一件件来', '照平常过，大主意先放放', '一次只做一件，做完再说', '按自己的步子来', '先把手上的收个尾', '能不赶的就不赶'];
/** 当天的小事是叫人歇着的，或和「缓一缓」的那一格打架，换这几件白天做得了的。 */
export const DAY_TIP = ([['适合拍张照', '路上看到好看的，拍一张发给朋友'], ['适合学道新菜', '照着视频学一道菜，做给家里人尝尝'], ['适合擦擦屏幕', '手机、眼镜擦干净，看着舒服'], ['适合写张单子', '这几天要办的，写在一张纸上'], ['适合听听老歌', '路上放几首老歌，心情松快点'], ['适合换个壁纸', '手机换张喜欢的壁纸，天天看着'], ['适合试家新店', '吃的喝的，换一家没去过的试试'], ['适合点杯喝的', '奶茶、咖啡挑杯喜欢的，慢慢喝'], ['适合看部电影', '收着没看的片子，今天挑一部'], ['适合翻翻旧照', '翻翻去年今天的照片，发一张给朋友']] as const).map(([t, s]) => ({ t, s }));
const WHO: ((w: string) => string)[] = [(w) => `今天冲${w}，${w === '你' ? '' : `${w}的`}大事另挑日子，平常事照常` /* 不提出门：下面那格可能是「缓一缓」（N25-7） */, (w) => `今天冲${w}，大事换一天，平常过日子没影响`, (w) => `今天冲${w}，要紧的事往后放，平常事照做`];
const WHO_YUE: ((w: string) => string)[] = [(w) => `今天冲${w}，家里的大事先不拿主意，安心带宝宝`, (w) => `今天冲${w}，大事换一天，和宝宝照常过`];
/** 除夕到初三：[小组件大字, 那句话, 坐月子的大字, 坐月子的那句]。 */
const NIAN: Record<string, [string, string, string, string]> = {
  除夕: ['吃团年饭、守岁', '除夕：吃团年饭、守岁，红包先包好', '年夜饭趁热吃', '除夕：年夜饭让家里人张罗，你坐着趁热吃'],
  正月初一: ['拜年、派红包', '大年初一：拜年、派红包，见面说句吉利话', '拜年消息慢慢回', '大年初一：拜年的电话、消息慢慢回，别累着'],
  正月初二: ['走亲戚、回娘家', '正月初二：走亲戚、回娘家的日子，见面多聊几句', '来客坐坐就好', '正月初二：来看宝宝的，让他们坐坐就好'],
  正月初三: ['陪家里人说说话', '正月初三：不用赶着拜年，陪家里人说说话', '陪陪宝宝', '正月初三：不用招呼客人，陪宝宝就好'],
};

/** 家里有白事的头一年：各地讲究不同，不叫人拜年、派红包（N26g-2）。 */
const NIAN_MOURN: typeof NIAN = {
  除夕: ['一家人吃顿团年饭', '除夕：一家人坐下来，吃顿团年饭', '年夜饭趁热吃', '除夕：年夜饭让家里人张罗，你坐着趁热吃'],
  正月初一: ['陪陪家里人', '大年初一：在家陪陪家里人，拜年照家里长辈说的办', '陪陪家里人', '大年初一：在家歇着，拜年照家里长辈说的办'],
  正月初二: ['陪陪家里人', '正月初二：走不走亲戚，照家里长辈说的办', '来客坐坐就好', '正月初二：来看宝宝的，让他们坐坐就好'],
};
/** 除夕到初三，过年那几句；别的日子没有。 */
export const nianOf = (x: Pick<DigestDay, 'n' | 'l'>) => NIAN[x.n === '除夕' ? '除夕' : x.l];
const stop = (s: string) => (/[。？！]$/.test(s) ? s : `${s}。`);
/** 发给别人看的那句：同样的宜、同一件小事，不带他自己的四格和家里的事；不写「今天」，收的人可能第二天早上才看（N25g-1）。宜的后面带上小事，都宜请客的几天也不是同一句（N13g-3）。 */
export function pubSay(x: DigestDay, tip: DigestDay['p'] | { t: string; s: string; k?: string } = x.p): string {
  const yi = nice(x.yi).slice(0, 2).join('、');
  return stop(nianOf(x)?.[1] ?? (yi ? `${x.j ? '吉利的一天，' : ''}宜${yi}${tip.k && x.yi.includes(tip.k) ? '' : `，也${tip.t}`}` : tipSay(tip)));
}
/** 只说一件小事：「适合泡壶茶：忙完手头的，泡壶茶坐一会儿。」 */
export const tipSay = (tip: { t: string; s: string }) => stop(`${tip.t}：${undated(tip.s)}`);
/** 小事里的「今天」去掉：「答应今天给的，今天就给到」→「答应这天给的，就给到」。 */
const undated = (s: string) => s.replace(/(去年|答应)今天/g, '$1这天').replace(/今天/g, '');
/** 一天的话。f：四格；没填生日、断网没有。 */
export function talkOf(x: DigestDay, f: Cell[] | undefined, past: Talk[], o: TalkOpt = {}): Talk {
  const year = (o.mourn && NIAN_MOURN[x.n === '除夕' ? '除夕' : x.l]) || nianOf(x);
  const d = x.d, once = (xs: string[]) => xs.find((v) => !said(past, d, v));
  const mute = o.yue ? { mute: true as const } : {};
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
    const oneToday = (xs: string[]) => xs.map((v, i) => (xs.slice(0, i).some((u) => u.startsWith('今天')) ? v.replace(/^今天/, '') : v)).map(stop);
    const own = parts.map((p) => p.v), lines = oneToday([...(at ? [`今天${at}${warn ? `，${how}` : ''}`] : []), ...own]);
    const key = [f?.map((c) => c.word[0]).join('') ?? '', o.preg && 'p', o.yue && 'y', o.far && 'f', o.who, x.t, o.trip && 'c', o.next && 'x', year && o.mourn && 'm'].map((v) => v || '').join('|') + (o.name && o.name !== '你' ? '|n' : '') /* 说清自己是哪一方以后重挑（N25-5） */;
    return { d, s: [...parts.map((p) => p.k), ...(warn ? [how] : [])], say: lines.join(''), ...(at && own.length ? { rest: oneToday(own).join('') } : {}), brief: lines.slice(0, at ? 2 : 1).join(''), t, ...(yi ? { yi } : {}), ...(o.road ? { road: o.road } : {}), ...(o.next && o.trip && parts.some((p) => p.v === o.trip) ? { next: o.next, ...(o.soon ? { soon: o.soon } : {}) } : {}), key, ...more };
  };
  if (x.own) { // 家里的事在前，过年也一样（N26-1：外婆七七碰上除夕）；有白事的只提除夕，不说拜年、红包
    put(x.s.replace(/，早点(睡|歇着)(?=。|$)/, '').replace(/。$/, ''));
    if (year) put(x.own !== 'sang' ? year[o.yue ? 3 : 1] : x.n === '除夕' ? '今天也是除夕，一家人吃顿团年饭' : undefined);
    return end(x.t, undefined, { own: true, mute: true });
  }
  if (year) { // 过年四天：只说过年的事
    put(year[o.yue ? 3 : 1]);
    if (o.trip && /合适|好日子/.test(o.trip)) put(o.trip); // 除夕、初三这几天能走的也说（N18-Z）
    if (o.who && !o.yue) put(`今天冲${o.who}，大事年后再办，过年照常`);
    return end(year[o.yue ? 2 : 0], year[o.yue ? 2 : 0], { mute: true });
  }
  put(x.e?.replace(/。$/, ''));
  put(o.trip && !(/合适|好日子/.test(o.trip) && said(past, d, o.trip)) ? o.trip : undefined);
  // 平常人自己挑日子办的，最多两件；他自己三件以上要缓的，不说日子吉利（首句也这么说，N08-2）
  const yi = o.yue ? [] : nice(x.yi).slice(0, 2);
  if (o.who) {
    // 十二天冲一回，每回换下一句：隔二十四天也不是同一句（r35d-6）
    const all = o.yue ? WHO_YUE : o.preg ? WHO.slice(1) : WHO, k = Math.floor(Date.parse(d) / 864e5 / 12) % all.length;
    put(once(off([...all.slice(k), ...all.slice(0, k)].map((s) => s(o.who!)))));
    const small = yi.filter((v) => /理发|吃饭/.test(v));
    if (small.length) put(`${small.join('、')}可以`);
    if (o.shop) put(`也${x.p.t}`);
    return end(`冲${o.who}，大事另挑`, x.yi.length ? undefined : o.yue ? '陪宝宝，照常过' : o.preg ? '平常过日子照常' : '上班、平常出门照常', mute);
  }
  // 有平常人会办的宜，三处都先说它（N09-新2），四格那句接在后面
  const all = !o.yue && !!f?.length && f.every((c) => c.word === '缓一缓'), lead = f && !all ? pickLead(d, f, past, o) : undefined;
  const whose = o.name && o.name !== '你' ? o.name : '';
  const forms = x.j && (f?.filter((c) => c.word === '缓一缓').length ?? 0) < 3 ? JI_DAY : YI;
  const good = [yi.join('、'), ...yi].filter(Boolean).flatMap((n) => once(forms.map((s) => s(n))) ?? [])[0];
  const big = o.yue || lead || all ? [] : x.ji.some((v) => v.endsWith('大事')) ? ['大事'] : nice(x.ji.filter((v) => !((o.preg || (o.far && (o.trip || !o.road || o.road === 'back'))) && /出行/.test(v)))).slice(0, 2);
  put(good && `${good}${big.length ? `；${big.join('、')}另挑日子` : ''}`, good);
  put(x.k && !yi.length && !o.yue && !parts.length ? once(['要理发的，今天可以', '理发可以挑今天', '想剪头发的，今天正好', '今天理发也合适']) : undefined);
  const easy = all ? once(EASY) ?? EASY[0] : '';
  if (all) put(`${good ? '别的' : parts.length ? '别的事' : '今天'}${easy}${o.best ? `，小事放${o.best === '明天' ? '' : ' '}${o.best}更顺` : ''}`, easy);
  // 有顺的先带一句顺的，不只说坏的（N14f-2：四格里见面顺，提醒只说办事缓一缓）
  const also = lead?.slow ? f!.find((c) => c.word === '顺' && c.k !== lead.k && !c.say.startsWith('两') && !(c.k === 'men' && (o.preg || o.yue || o.far))) : undefined;
  const head = lead && also ? `${leadOf(also).head}，${lead.head.replace(/^平常/, '')}` : lead?.head;
  if (lead && !all) put(`${good ? (lead.slow && !also ? '只是' : '') : '今天'}${whose}${head}：${lead.say}`, lead.say);
  // 小事：前面有话了只带一句「也适合…」；叫人歇着的、和要缓的那格打架的、二十天内说过的，换一件
  const whole = !parts.length || (!!o.yue && !x.yi.length), form = (t: { t: string; s: string }) => (whole ? t.s : `也${t.t}`);
  const tidyUp = (s: string) => /扔|旧|换季|清理|清清|清过期|收拾|归置|包装|闲置|退掉/.test(s);
  const no = (t: { t: string; s: string }) => said(past, d, form(t)) || (tidyUp(t.t) && past.some((v) => v.d < d && daysTo(d, v.d) < 6 && v.s.some((s) => /适合/.test(s) && tidyUp(s)))) || (!o.yue && (REST.test(t.t + t.s) || TIP_OF.some(([re, k]) => re.test(t.t + t.s) && (slow(k) || lead?.k === k))));
  // 都说过了，挑隔得最久的
  const ago = (t: { t: string; s: string }) => Math.min(99, ...past.filter((v) => v.d < d && (v.s.includes(t.s) || v.s.includes(`也${t.t}`))).map((v) => daysTo(d, v.d)));
  const tip = !o.shop && no(x.p) ? DAY_TIP.find((t) => ago(t) >= AGAIN_DAYS) ?? [x.p, ...DAY_TIP].sort((a, b) => ago(b) - ago(a))[0] : x.p;
  if ((parts.length < 2 && !o.trip) || o.yue || o.shop) put(whole ? (parts.length ? tip.s : `今天${tip.t}：${tip.s}`) : `${lead?.slow ? '' : '也'}${tip.t}`, form(tip));
  // 末尾一句：大事不宜的四天一回
  put(!o.yue && !o.fin && !yi.length && x.ji.length && !lately(past, d, BIG, 4) && !parts.some((p) => p.v.includes('大事')) /* 四格那句已经说了大事，不说两遍（p16d-1） */ ? once(BIG) : undefined);
  const t = all && !yi.length ? easy : lead ? (yi.length ? `宜${yi[0]}，${whose}${lead.head}` : `${whose}${lead.head}：${lead.say}`) : x.yi.length ? x.t.replace(x.p.t, tip.t) : tip.t;
  return end(t, x.yi.length ? undefined : tip.s, { ...mute, tip: { t: tip.t, s: tip.s }, ...(lead ? { k: lead.k, ...(lead.slow ? { slow: true as const } : {}) } : {}) });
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
