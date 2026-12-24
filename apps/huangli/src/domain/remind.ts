/**
 * 手机提醒怎么排（D-0038 第四节）：全在本机，不经服务器；默认全关。这里只排时刻与文字，发送在 services/remind.ts。
 * 一个早上最多一条（D-0042 第八节）：同一个早上的并成一条，晚上也一样；定好的日子当天，用那一条代替每天一句。
 */
import type { Memo } from './after';
import { aheadOf, callHome } from './callHome';
import { avoidLeft, leftOf, ringAt, roadSay, saidAvoid, type Trip } from './drive';
import { hushLeft } from './secret';
import { FAR_DAYS, leftSay } from './countdown';
import { caiFang } from './ganzhi';
import { onDay, type DigestDay } from './digest';
import { crossHours, dayGood, nightHours, openHours } from './goodHours';
import { nianOf, talkOf, type Talk } from './talk';
import { nightAsk, whyAsk } from './whyAsk';

/** daily：每天早上几点（HH:MM），没有就是不要。gods：要提醒的神诞（SHEN 的名字）。birth：家里的日子（生日、忌日、周年；原来只有农历生日，名字不改，旧设置照认）。fest：应景的日子。 */
/** wd：每天一句只在周几响（'1'＝周一……'7'＝周日，如 '13567'），没有就是天天（L03-8）。宝宝满月、百日、周岁并进 birth（L05-3），原来单独的 kid 读出时并过来。 */
/** 二月初二头牙、腊月十六尾牙，别的都叫做牙。 */
export const yaName = (lunar: string) => (/^二月初二/.test(lunar) ? '头牙' : /^(腊|十二)月十六/.test(lunar) ? '尾牙' : '做牙');
export interface RemindSet { daily?: string; wd?: string; picked?: boolean; moon?: boolean; /** 初一、十五当天早上也说（r05e-3） */ moonAm?: boolean; /** 初二、十六做牙（r18-30-4） */ ya?: boolean; birth?: boolean; fest?: boolean; /** 周日晚上说一句下周（D-0043） */ week?: boolean; /** 理发过四周说一声（N03-4） */ cut?: boolean; gods?: string[]; /** 和 TA 合适见的前一晚说一声（N17-5）：没动过的跟着每天一句，关掉记 off */ ta?: true | 'off'; /** 家里哪天送灶：廿三、廿四（N15-5） */ zao?: '23' | '24' }
/** at 是手机当地的「YYYY-MM-DDTHH:MM」；hash 点开去哪一页；daily 每天一句那条（取不到新的时候留着不清）。 */
export interface Notice { at: string; title: string; body: string; hash: string; daily?: true }
export interface LunarDay { name: string; date: string; lunar: string; /** 不叫「神诞」的（初五迎财神） */ what?: string }
/** 家里的一个日子（services/homePlan.ts homeDays）。title「奶奶的农历生日」；lunar「腊月二十」；note「三周年」；tell 提前说的那天；early「想周末提前过，可以选…」；sang 忌日、做七；kid 宝宝满月、百日、周岁，要做的一句；care 备什么、几点（familyDays.ts careOf），chong 冲到家里谁。 */
/** 开了任一样提醒的；只选过哪天送灶、周几响的不算。 */
export const anyOn = ({ zao: _z, wd: _w, ta, ...r }: RemindSet) => ta === true || Object.values(r).some(Boolean);
export interface HomeDay { near?: boolean; /** 不满 18 岁的孩子 */ child?: boolean; /** 自己记的「拜的神」 */ god?: boolean; /** 「别的」：只报日子，不叫人吃饭 */ plain?: boolean; title: string; date: string; tell: string; lunar?: string; note?: string; early?: string; sang?: boolean; birth?: boolean; kid?: string; care?: string[]; /** 就是那天才说的几句（忌日几点上香） */ on?: string[]; chong?: string }
/** 位子不够时谁先占：0 当天、前一晚这类误不得的，1 提前几天说的，2 初一十五、神诞、应景，3 每天一句。 */
export type Rank = 0 | 1 | 2 | 3;

const daysTo = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 苹果每个 App 最多排 64 条，留几条余地；放不下的下次打开 App 再排。先给定好的日子、家里的日子、宝宝的日子，剩下的才给别的（D-0040 第六节：按时间截会把几个月后的生日挤掉）。 */
export const MAX_NOTICES = 60;

/**
 * now：手机当地的「YYYY-MM-DDTHH:MM」。clash：这天冲不冲主事的人（给出称呼）。tai：家有孕妇，这天胎神在哪一句。moons：往后一年的初一、十五。
 * picked 的 week、eve：前 7 天、前一晚要备的事；hour：最好的一段钟点（空的＝这件事不挑钟点，没有＝没去问），chong：冲到家里谁，都是不带句号的一句。more：办完以后、下一件、应景（services/homePlan.ts）。
 */
/** far：要早办的几件，提前 FAR_DAYS 天说一次；still：做七这类只记日子的、理发这类小事，不用提前 7 天说；set：哪天定下的，定下当天不催（N14-4）。 */
export interface PickedDay { /** 按他家算这天是凶（services/picked.ts badPicks）：不说「顺顺利利」；ask：问换不换，点开去哪 */ bad?: { ask?: string }; /** 只是记着哪天的（出成绩、发工资、付款）：提前几天、说哪句（after.ts memoOf） */ memo?: Memo; /** 屏上怎么叫：给宝宝办周岁请客的，和周岁那天分开（N19-4） */ show?: string; /** 不想让旁人看见的（domain/secret.ts） */ hide?: true; name: string; date: string; hash: string; sang?: boolean; still?: boolean; small?: boolean; set?: string; /** 三个月以前就要办的：定下三天后说，还远的每两个月再说一次（N04-1）；d90：提前三个月 */ now?: string[]; d90?: string[]; far?: string[]; d14?: string[]; week?: string[]; eve?: string[]; hour?: string; chong?: string; /** 自己填的几点走（N12-6） */ go?: string; /** 常跑车的出车日：这天出远门行不行那一句（N12-2），只当天早上说 */ drive?: string; road?: Trip['road'] }
/** 几点以后响的算晚上，说的是明天（D-0042 第六条）。 */
export const eveningAt = (t = '') => t >= '18:00';
const BAI = '香烛果品今晚先备好。';
type Out = Notice & { rank: Rank; small?: boolean; /** 每天一句：和别的并成一条时只说这几句，不然太长 */ say?: string };
const slot = (at: string) => `${at.slice(0, 10)}${eveningAt(at.slice(11)) ? '晚' : '早'}`;
const stop = (s: string) => (/[。？！]$/.test(s) ? s : `${s}。`);
/** 同一个早上、同一个晚上的并成一条：最要紧的做标题，别的接一句，按最早那个钟点响。rung：每天一句今天已经响过的那一段。 */
function oneEach(xs: Out[], rung: Map<string, string>): Out[] {
  const by = new Map<string, Out[]>();
  for (const x of xs) by.set(slot(x.at), [...(by.get(slot(x.at)) ?? []), x]);
  return [...by].map(([k, g]) => {
    const [a, ...rest] = g.sort((x, y) => x.rank - y.rank || Number(!!x.small) - Number(!!y.small) || x.at.localeCompare(y.at));
    if (!rest.length && !rung.has(k)) return a;
    const at = [...g.map((x) => x.at), ...(rung.has(k) ? [rung.get(k)!] : [])].sort()[0];
    // 要紧日子当天的那条不夹一句过年安排，腊月十九那条还会说
    const more = rest.filter((x) => !x.say && !(a.rank === 0 && (x.hash === '#/guonian' || (x.rank === 2 && /还有 \d+ 天/.test(x.title)) /* 今天回娘家，后面不挂一句初五还有 3 天（N22f-9） */))), say = rest.find((x) => x.say);
    return { ...a, at, body: `${a.body}${more.slice(0, 2).map((x) => (x.hash === '#/zhou' ? `下周：${x.body}` /* 只剩「下周怎么安排。」像话断了（N38f-3） */ : stop(x.title))).join('')}${more.length > 2 ? `另外还有 ${more.length - 2} 件。` : ''}${say?.say ?? ''}`, ...(say ? { say: say.say, daily: undefined } : {}) };
  });
}
/** work：放长假的那天换成放假前最后一个上班日（r14-A）；talks：每天那句说什么（domain/talk.ts，services/talk.ts 照手机里说过的排好），没给就照通用的排；far：常跑长途的，只给避开的钟点。 */
export function notices(r: RemindSet, now: string, src: { days: DigestDay[]; picked: PickedDay[]; home?: HomeDay[]; moons?: LunarDay[]; /** 初二、十六 */ yas?: LunarDay[]; gods?: LunarDay[]; more?: (Notice & { rank: Rank })[]; clash?: (d: DigestDay) => string; tai?: (d: string) => string; work?: (d: string) => string; talks?: Talk[]; far?: (d: string) => boolean; ta?: { d: string; title: string; body: string }[]; /** 常看的小事（理发、签约）挑中的就是这天：早上那句带一声（N36-G） */ fit?: Record<string, string> }): Notice[] {
  const out: Out[] = [];
  const add = (rank: Rank, x: Omit<Out, 'rank'>) => out.push({ ...x, rank });
  const work = src.work ?? ((d: string) => d);
  const night = eveningAt(r.daily);
  const morning = (!night && r.daily) || '08:00';
  const bigDay = new Set<string>();
  const todo = (xs?: string[]) => (xs?.length ? `${xs.join('；')}。` : '');
  // 家有孕妇的，每天头一句先说胎神在哪（L05-2）；要紧日子那条代替每天一句，也带上
  const taiSay = (d: string) => { const t = r.daily ? src.tai?.(d) : ''; return t ? `${eveningAt(r.daily) && !bigDay.has(d) ? '明天' : '今天'}${t}。` : ''; };
  /** 哪天提前说过哪一件：那天每天一句末尾不再倒数。 */
  const told = new Set<string>();
  if (r.picked) for (const p0 of src.picked) {
    const p = p0.show ? { ...p0, name: p0.show } : p0;
    const { hash } = p;
    if (p.hide) { // 锁屏上只说有件事，几天、哪天都不带事名（N20-4）
      bigDay.add(p.date);
      for (const [n, at] of [...(p.still ? [] : [[7, '10:00'] as const]), [1, '20:00'] as const, [0, morning] as const]) {
        const d = n > 1 ? work(plus(p.date, -n)) : plus(p.date, -n);
        if (d !== p.set || !n) { told.add(`${p.name}|${d}`); add(n > 1 ? 1 : 0, { at: `${d}T${at}`, title: hushLeft(daysTo(p.date, d)), ...(p.bad?.ask && n ? { body: '这天要不要换，点开再看一眼。', hash: p.bad.ask } : { body: '点开看。', hash }) }); }
      }
      continue;
    }
    if (p.memo) { // 出成绩、发工资、付款：不是去办事，不说「顺顺利利」「东西备好」（H2）
      const { at: ns, say } = p.memo;
      bigDay.add(p.date);
      for (const n of ns) {
        const d = n > 1 ? work(plus(p.date, -n)) : plus(p.date, -n);
        if (d === p.set && n) continue;
        told.add(`${p.name}|${d}`);
        add(n > 1 ? 1 : 0, { at: `${d}T${n > 1 ? '10:00' : n ? '20:00' : morning}`, title: leftSay(p.name, daysTo(p.date, d)), body: `${n ? `${md(p.date)}。` : taiSay(d)}${say ? `${say}。` : n ? '' : '别忘了。'}`, hash });
      }
      continue;
    }
    if (p.drive === undefined) bigDay.add(p.date);
    // 挑好的钟点几点开始；当天那条赶在它前一小时，最早 6 点，比这还早的前一晚就说（03-H：06:30 才说 5–7 点）
    const from = p.go ? Number(p.go.slice(0, 2)) : Number(/(\d+)–\d+ 点/.exec(p.hour ?? '')?.[1] ?? 24);
    const dayAt = /天没亮/.test(p.hour ?? '') && !p.go ? morning /* 几点走没说的，不拿 5–7 点把人叫醒（r25-A2） */ : p.go ? ringAt(p.go, night ? undefined : r.daily) : [morning, `${String(Math.max(6, from - 1)).padStart(2, '0')}:00`].sort()[0];
    if (p.drive !== undefined) continue; // 出车的在下面说
    const cai = /收账|要账|买彩票/.test(p.name) ? `财神在${caiFang(p.date)}。` : ''; // p04d-2
    const best = `${cai}${p.hour ? `${p.hour}${from < 7 ? '，要赶早的今晚先定好闹钟' : ''}。` : ''}${p.chong ? `${p.chong}。` : ''}`;
    const swap = p.bad?.ask && !p.sang ? '按你家的生日重算，这天不好了，要换的点开挑一天。' : '';
    const lead = (n: number, body: string) => {
      const d = n === 100 ? plus(p.date, -n) : work(plus(p.date, -n));
      if (d === p.set || (p.set && daysTo(d, p.set) === 1 && n < 14)) return; // 刚定下的第二天不响：昨晚自己定的，他记得（r17-N5）
      told.add(`${p.name}|${d}`);
      add(1, { at: `${d}T${/考试|面试/.test(p.name) ? '20:00' : '10:00'}` /* 考试的多半在上课、上班（N07-I） */, title: leftSay(p.name, daysTo(p.date, d), p.sang), body: `${md(p.date)}${swap ? `。${swap}` : body}`, hash: swap ? p.bad!.ask! : hash });
    };
    if (p.now && p.set) {
      const next = plus(p.date, -(p.d90 ? 90 : FAR_DAYS));
      for (let d = plus(p.set, 3); daysTo(next, d) > 14; d = plus(d, 60)) lead(daysTo(p.date, d), p.now.length ? `。现在就能办的：${todo(p.now)}` : '。先办的几件都办好了，到下一段再告诉你。');
    }
    // 定得早的领证、婚礼、搬家，满一百天时轻轻说一声（p13）
    if (!p.now && !p.d90?.length && /领证|订婚|婚礼|结婚|搬家/.test(p.name) && p.set && daysTo(p.date, p.set) > 115) lead(100, '。日子记着呢，不用忙。');
    if (p.d90?.length) lead(90, `。提前三个月，该办的：${todo(p.d90)}`);
    if (p.far?.length) lead(FAR_DAYS, `。这几件先办起来：${todo(p.far)}`);
    if (p.d14?.length) lead(14, `。先办这几件：${todo(p.d14)}`);
    if (!p.still) lead(7, `${p.sang ? '' : p.name}。${todo(p.week) || '要备的东西、要约的人，早点说好。'}`);
    if (p.sang) { // 丧事（出殡、头七）：不说「顺顺利利」（y3-N9、z9-N9）
      add(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(p.name, 1, true), body: `${md(p.date)}。${best}${todo(p.eve) || '要备的今晚先备好，早点休息。'}`, hash });
      add(0, { at: `${p.date}T${morning}`, title: leftSay(p.name, 0, true), body: best || '慢慢来，累了就歇一歇。', hash });
      continue;
    }
    const small = !!p.small;
    add(0, { at: `${plus(p.date, -1)}T20:00`, title: leftSay(p.name, 1), body: `${swap}${best}${todo(p.eve) || (small ? '' : '东西备好，早点休息。')}` || '约了几点，再看一眼。', hash, small });
    add(0, { at: `${p.date}T${dayAt}`, title: leftSay(p.name, 0), body: `${taiSay(p.date)}${p.bad ? '照准备好的来，慢慢办。' : '顺顺利利。'}${p.hour && (p.go || from >= 7) ? `${p.hour}。` : from === 5 && !/天没亮/.test(p.hour ?? '') ? '挑好的 5–7 点，这会儿正当时。' : ''}${cai}`, hash, small });
  }
  // 常跑车的，出车那天早上先说今天出远门行不行，再说避开几点（N12-2）；代替每天一句
  const vOf = new Map(src.days.map((x) => [x.d, x.v]));
  if (r.picked || r.daily) for (const p of src.picked) if (p.drive !== undefined) {
    const eve = night && !p.go; // 每天那句定在晚上的，前一晚说明天
    const at = eve ? `${plus(p.date, -1)}T${r.daily}` : `${p.date}T${p.go ? ringAt(p.go, night ? undefined : r.daily) : morning}`;
    const v = leftOf(vOf.get(p.date) ?? '', eve ? 1 /* 昨晚的子时，前一晚说会当成明天夜里 */ : Number(at.slice(11, 13)) /* 响的时候已经过了的不写 */), say = eve ? p.drive.replace(/今天/g, '明天') : p.drive, road = roadSay(v, p.road, !!say);
    bigDay.add(p.date);
    add(0, { at, title: `${eve ? '明天' : '今天'}${p.name}`, body: `${taiSay(p.date)}${say ? `${say}。` : ''}${p.go && p.hour ? `${p.hour}。` : road ? `${road}。` : p.road ? '' : vOf.has(p.date) ? '几点上路都行。' : '路上顺利。'}`, hash: p.hash });
  }
  if (r.birth) for (const h of src.home ?? []) {
    // 拜的神（N15-1）：前一晚说一声备东西，不挪日子，不说长寿面
    if (h.god) { add(2, { at: `${plus(h.date, -1)}T20:00`, title: `明天是${h.title}`, body: `农历${h.lunar}。${BAI}`, hash: `#/wode?d=${h.date}` }); continue; }
    const hash = `#/wode?d=${h.date}`; // 直接到这一行，点开就是备什么、几点好
    const wk = `周${'日一二三四五六'[new Date(`${h.date}T00:00:00Z`).getUTCDay()]}`;
    const when = `${[h.lunar && `农历${h.lunar}`, h.note].filter(Boolean).join('，')}`;
    bigDay.add(h.date);
    // 说好每晚响的，生日、忌日的前一晚也要响，还来得及备（N37f-2）
    if (night && h.tell !== plus(h.date, -1)) add(1, { at: `${plus(h.date, -1)}T${r.daily}`, title: `明天是${h.title}`, body: h.sang ? '香、水果、清茶，今晚先备好。' : h.kid ? `${h.kid}。` : h.child ? '蛋糕、蜡烛今晚想好，明天早点订。' : h.birth && !/^你的/.test(h.title) ? '蛋糕、长寿面今晚想好，明天早点订。' : h.birth ? '想怎么过，今晚想好。' : `${md(h.date)}（${wk}）。`, hash });
    if (h.kid) {
      add(1, { at: `${h.tell}T10:00`, title: leftSay(h.title, daysTo(h.date, h.tell), true), body: `${md(h.date)}（${wk}）。${h.kid}。`, hash });
      add(0, { at: `${h.date}T${morning}`, title: leftSay(h.title, 0, true), body: `${taiSay(h.date)}恭喜。${h.kid}。`, hash });
      continue;
    }
    // 忌日、做七只平平说一句，不挪日子
    add(1, { at: `${h.tell}T10:00`, title: leftSay(h.title, daysTo(h.date, h.tell), true), body: `${md(h.date)}（${wk}）${when && `，${when}`}。${h.sang ? `${todo(h.care?.filter((x) => !/^上香/.test(x)))}要回去看看的，可以先安排。` : `${h.early ? `${h.early}。` : ''}${h.birth && !h.near && !/^你的/.test(h.title) && callHome(h.date) ? `${callHome(h.date)}。` : ''}`}`, hash });
    // 人在美洲的：国内已经是正日子，这边还是前一晚，那时打最合适（r37-1）
    if (h.birth && !h.near && !/^你的/.test(h.title) && aheadOf(h.date) <= -12) add(0, { at: `${plus(h.date, -1)}T20:00`, title: `国内已经是${h.title}`, body: `现在打个电话正好，国内比这边早 ${Math.floor(-aheadOf(h.date))} 小时，那边已经是${md(h.date)}。`, hash });
    add(0, { at: `${h.date}T${morning}`, title: leftSay(h.title, 0, true), body: h.sang ? `${when && `${when}。`}${todo(h.on) || '上炷香，或者和家里人说说话。'}` : h.birth ? `${when && `${when}。`}${/^你的/.test(h.title) ? '生日快乐，吃碗长寿面。' : h.child ? '蛋糕、蜡烛摆上，拍张照。' : `一起吃碗长寿面${h.near ? '' : '，不在身边的打个电话'}。${h.near ? '' : aheadOf(h.date) <= -12 ? '国内这会儿是夜里了，昨晚没打的，先发条消息。' : callHome(h.date) && `${callHome(h.date)}。`}`}` : `${md(h.date)}（${wk}）。${h.plain ? '' : '一起吃顿饭吧。'}`, hash });
  }
  out.push(...(src.more ?? []));
  const day = night ? '明天' : '今天';
  const rung = new Map<string, string>();
  const talks = new Map((src.talks ?? src.days.map((x) => talkOf(x, undefined, { who: src.clash?.(x), tai: src.tai?.(x.d), far: src.far?.(x.d) }))).map((t) => [t.d, t]));
  if (r.daily) for (const x of src.days) {
    const on = night ? plus(x.d, -1) : x.d, at = `${on}T${r.daily}`, t0 = talks.get(x.d), t = t0 && !night ? { ...t0, say: avoidLeft(t0.say, Number(r.daily.slice(0, 2))), brief: avoidLeft(t0.brief, Number(r.daily.slice(0, 2))) } : t0;
    // 没勾这一天的不响
    if (!t || bigDay.has(x.d) || (r.wd && !r.wd.includes(String(new Date(`${on}T00:00:00Z`).getUTCDay() || 7)))) continue;
    if (at <= now) { rung.set(slot(at), at); continue; }
    // 有定好的日子，末尾顺便倒数（和今日页、小组件同一个数）；理发这类小事只在最后两天说；提前说的那天已经在标题里，不重说
    const p = r.picked ? src.picked.find((v) => v.date > x.d && !v.sang && !v.memo /* 该说的那几天已经另说了 */ && (!v.small || daysTo(v.date, x.d) < 3)) : undefined;
    const left = p ? daysTo(p.date, on) : 0; // 从响的那天数，和打开 App 看到的一个数（p16-L1：晚上锁屏写 28 天，App 写 29 天）
    // 响的时候已经过了的钟点不写（L03-P）
    const g = dayGood(x, night ? undefined : Number(r.daily.slice(0, 2))), good = t.mute ? '' : g.h, road = (s: string) => (src.far?.(x.d) && !t.own /* 说的是明天那件事，不接今天的钟点（N18-D） */ && !nianOf(x) && !saidAvoid(s) /* 打头已经说了避开几点 */ ? roadSay(night ? leftOf(g.v, 5) : g.v, t.road, /出远门/.test(s)) : '');
    const hours = good && !(road('') && crossHours(good, g.v)) /* 一句说好、一句叫避开，撞上一截也不说（N18-U） */ && !t.say.includes('点之间') && !/办事[^。：]*缓/.test(t.say) /* 刚说办事缓一缓，不接着给钟点（r35-D） */ ? `平常办事好时辰 ${good}。` : '', cai = r.gods?.includes('财神') ? `财神在${caiFang(x.d)}。` : ''; // 拜财神的，每天带上方位（p04-新4）
    const up = t.mute || t.own || road('') ? '' : nightHours(openHours(x), new Set(x.off ?? []), Number(r.daily.slice(0, 2))); // 23 点以后响的，这会儿的钟点也说（N10-3）
    const say = (s: string) => `${onDay(s, day)}${x.cut && /理发/.test(s) ? `理发${x.cut}。` : ''}${x.mv && /搬家/.test(s) ? `搬家${x.mv}。` : ''}${hours}${up && `${up}。`}${cai}${road(s) && `${road(s)}。`}`;
    // 后面跟一件要他定的、或他不知道答案的（D-0045）：哪天能走，或者这天的老规矩为什么；晚上响的说明天，不问
    const wait = t.next ? daysTo(t.next, x.d) : 0, go = t.next && !t.own && (wait < 3 || wait % 7 === 0 || src.talks?.find((v) => v.d === plus(x.d, -1))?.next !== t.next) /* 同一天一周说一回（N18-S） */ ? `要走的，${t.soon ? `${md(t.soon)}能走，` : ''}${md(t.next)}（周${'日一二三四五六'[new Date(`${t.next}T00:00:00Z`).getUTCDay()]}${src.days.find((v) => v.d === t.next)?.n === '除夕' ? '，除夕' : ''}）好些，点开定下。` : '', why = !go && !t.own && !nianOf(x) ? whyAsk(x.l, x.n, src.days.find((v) => v.d === plus(x.d, 1))?.n, x.b) : undefined;
    // 头一句已经说见面的，不再说一遍约人（L02f-3、N14f-4）；昨晚那条已经约过 TA 的也不重说
    const met = /见面|朋友|聊|请客/.test(t.say), fit = (src.fit?.[x.d] ?? '').split('、').filter((v) => !(met && /人|朋友/.test(v)) && !(/^周/.test(v) && src.ta?.some((n) => n.d === plus(x.d, -1)))).join('、');
    // 和别的并成一条时标题没了，初一、十五还得说（N23f-5：等着去上香的，靠提醒会错过）
    const moon = /(初一|十五)$/.exec(x.l ?? '')?.[1], tell = moon && !(night && r.moon && src.moons?.some((v) => v.date === x.d)) ? `${day}${moon}。` : '';
    add(3, { at, say: tell + say(t.brief), title: `${night ? '明天' : ''}${x.w}，农历${x.l}${x.n || x.u ? `，${x.n || x.u}` : ''}`, body: `${say(t.say)}${!t.own && !t.mute && fit && !t.say.includes(fit) ? `${day}${fit}也合适。` : ''}${go || (why ? `${night ? nightAsk(why.q, /照常|照做|照平常/.test(t.say)) : why.q}点开看。` /* 晚上那条也带，点开就是那天的答案（N10f-1） */ : '')}${p && left > 1 && (left <= 14 || left % 7 === 0) /* 还远的一周说一回（N32-5） */ && !told.has(`${p.show ?? p.name}|${on}`) ? `${p.hide ? hushLeft(left) : leftSay(p.show ?? p.name, left)}。` : ''}`, hash: go ? `#/pick?e=chuxing&m=${t.next!.slice(0, 7)}&d=${t.next}` : why ? `#/today?d=${x.d}&why=1` : src.talks?.some((v) => v.k) ? '#/today?me=1' : '#/today', daily: true });
  }
  if (r.moon) for (const x of src.moons ?? []) add(2, { at: `${plus(x.date, -1)}T20:00`, title: `明天是${x.lunar}`, body: '要拜神、上香、吃斋的，今晚先备好。', hash: `#/tuisuan/shendan?d=${x.date}` });
  if (r.moon && r.moonAm) for (const x of src.moons ?? []) add(2, { at: `${x.date}T${morning}`, title: `今天${x.lunar}`, body: '记得上香、吃斋。', hash: `#/tuisuan/shendan?d=${x.date}` }); // 晚上忙的，当天早上再说一声（r05e-3）
  if (r.ya) for (const x of src.yas ?? []) add(2, { at: `${plus(x.date, -1)}T20:00`, title: `明天${x.lunar}，${yaName(x.lunar)}`, body: '拜土地公的，香烛供品今晚先备好。', hash: `#/today?d=${x.date}` });
  for (const b of src.gods ?? []) if (r.gods?.includes(b.name)) add(2, { at: `${plus(b.date, -1)}T20:00`, title: b.what ? `明天${b.lunar}，${b.what}` : `明天是${b.name}神诞`, body: b.what ? BAI : `农历${b.lunar}。${BAI}`, hash: `#/today?d=${b.date}` });
  for (const t of src.ta ?? []) add(2, { at: `${t.d}T${night ? r.daily : '20:00'}`, title: t.title, body: t.body, hash: '#/today?me=1' });
  const byTime = (a: Notice, b: Notice) => a.at.localeCompare(b.at);
  const list = oneEach(out, rung).filter((x) => x.at > now).sort((a, b) => a.rank - b.rank || byTime(a, b)).slice(0, MAX_NOTICES).sort(byTime);
  // 手机最多排这么多条：每天一句排到头的那条说明白，不悄悄停（L04-6）
  const last = list.filter((x) => x.say).pop();
  return list.map((x): Notice => ({ at: x.at, title: x.title, hash: x.hash, body: x === last ? `${x.body}往后的，打开一下 App 才接着说。` : x.body, ...(x.daily ? { daily: true as const } : {}) }));
}
