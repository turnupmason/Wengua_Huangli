/**
 * 在国外过年，一周做一件（N34：三回都说只差这张单子）：从小年前往回数，每周一件；小年到初一那几天各做各的；最后是元宵。
 * 日子照农历现算，年年能用；几点照手机时区现算。哪天截止寄、快递哪天停、机票多少钱这类说不准的，只写「去问一声」「早点买」。
 * solo：国内一个人过、不回家的，去掉寄东西、请假和时差那几件。带历法库，按需加载。
 * 加到日历、提醒的读 abroadCal()：给日期、标题、备注。
 */
import { aheadOf, callHome, clock, eveHome, nextCall, type Call } from './callHome';
import { gap, mdOf, plus, weekOf } from './familyDays';
import { guonian } from './guonian';
import { isOfficeDay, publishedHoliday, type HolidayRegion } from './holidayTables';

export interface AbroadOpt { /** 这边现在几点 */ hour?: number; solo?: boolean; /** 定了哪天回国（年前的）：那一周不叫他寄快递（08i-4） */ back?: string; /** 家里有白事的头一年：不提春联、拜年、红包 */ mourn?: boolean; /** 记着爸爸、妈妈忌日的：不写「给爸妈买」 */ gone?: boolean; /** 家里哪天送灶，同 guonian() */ zao?: '23' | '24'; tz?: string; /** 那边放哪里的假（services/holidayRegion.ts），给空只看星期几 */ region?: HolidayRegion | ''; /** 小年起头一个合适理发的日子（services/abroad.ts abroadHair）；空的是年前不用再剪，没给是不知道 */ hair?: string }
/** key 存做没做，改字不改它；on：从哪天起做；title 不过 13 个字，用的字自带宋体里都有（tests/round40-16）；short：首页那一行写的；go：[去处, 叫什么]。 */
export interface AbroadItem { /** 定了哪天回国的，这件自己算做好（r08j-5） */ auto?: true; key: string; on: string; /** 正日子和起始日不是一天的（元宵） */ day?: string; title: string; short: string; how: string; go?: [string, string] }
export interface AbroadYear { /** 哪一年的年，存做没做用 */ year: string; eve: string; spring: string; items: AbroadItem[] }

const day = (d: string) => `${mdOf(d)}（${weekOf(d)}）`;
/** 两边一个钟点的（新加坡、珀斯）。 */
const SAME = '国内和这边一个钟点：傍晚 6 点多吃年夜饭，零点跨年';
/** 除夕那通电话，这边哪天几点：国内开饭能打就开饭打，不行就国内零点，再不行挑两边都醒着的时候。 */
export const eveCall = (eve: string, tz?: string): Call => nextCall([{ who: '家里', why: '除夕', date: eve, eve: true, ask: '拜个年，问问年夜饭做了几道菜。' }], '', 0, tz, -1)!;
/** 除夕那天的两句：plan 是年前约哪会儿，on 是当天怎么过。国内开饭、零点，两头都打得成的，只有一头打得成的，都不方便的，各说各的。 */
function eveSay(eve: string, tz?: string, mourn?: boolean): { plan: string; on: string } {
  const h = aheadOf(eve, tz, 0), meal = 18 + h >= 7 && 18 + h < 23, mid = 24 + h >= 7 && 24 + h < 24, home = eveHome(eve, tz, 0) || SAME;
  const next = h < -11 ? `这边${clock(32 + h)}以后，那边就是初一早上，${mourn ? '再打个电话' : '可以接着拜年'}。` : ''; // 北美：国内的初一早上是这边的除夕傍晚
  if (meal && (mid || !h)) return { plan: `${home}。挑一个，先跟家里说好。`, on: `${home}。${h ? '挑一个打过去，晚上再好好吃自己的年夜饭' : '两边一起开饭，边吃边聊'}。` };
  if (meal) return { plan: `${home}。就约开饭那会儿，先跟家里说好。`, on: `${home}。${h < 3 ? '两边差不多一起开饭，边吃边聊' : '自己这顿先吃好，正好赶上家里开饭'}。` };
  if (mid) return { plan: `${home}。就约零点那会儿，先跟家里说好。`, on: `${home}。先陪家里跨年，晚上再吃自己的年夜饭。${next}` };
  const c = eveCall(eve, tz);
  return { plan: `${home}，不好打；约这边${c.on < eve ? '前一天' : ''}${c.clock}，先跟家里说好。`, on: next ? `${home}。${next}` : `${home}，不好打。这边${c.clock}给家里打个电话，晚上吃自己的年夜饭。` };
}
/** 除夕当天首页那一行：国内零点、开饭是这边几点；都不方便的，写这边几点打。hour：这边现在几点，国内零点已经过了的，说下回什么时候打。 */
export function eveShort(eve: string, tz?: string, hour = 0): string {
  const h = aheadOf(eve, tz, 0);
  if (h < 0 && hour > 24 + h && 24 + h >= 7) return h < -11 ? (hour < 32 + h ? `${clock(32 + h)}以后，国内就天亮了` : '国内已经是初一白天') : '国内已经是初一，明天再打';
  if (h > 0 && 18 + h < 23 && hour > 18 + h) return '国内正吃年夜饭，现在打正好';
  return !h ? '吃年夜饭，和家里视频' : 24 + h >= 7 && h < 0 ? `国内零点是这边${clock(24 + h)}` : h > 0 && 18 + h < 23 ? `国内开饭是这边${clock(18 + h)}` : h > 0 ? `这边${eveCall(eve, tz).clock}给家里打电话` : `${clock(32 + h)}以后给家里打电话`;
}
/** 除夕发给家里的图上那一句：国内零点落在这边白天、傍晚的才写（N34i 要什么）。 */
export const eveTwo = (eve: string, tz?: string): string => { const h = aheadOf(eve, tz, 0); return h < 0 && 24 + h >= 7 ? `除夕：我这边${clock(24 + h)}，是家里的零点，新年好。` : ''; };
/** 初一拜年：国内的初一早上落在这边除夕傍晚的（北美），头天晚上打，当天要打也等到晚上。 */
function firstSay(first: string, tz?: string, hour = 0): string {
  const h = aheadOf(first, tz, 0), there = hour - h - 24;
  if (h < -11 && there >= 8) return `国内现在是初二${there < 9 ? '早上' : there < 12 ? '上午' : '中午'}，没打的，现在打正好；`; // 盲审七 y18m-6
  return h < -11 ? `国内初一早上 8 点，是这边除夕${clock(32 + h)}，除夕晚上就能打过去；没打的，初一${clock(32 + h)}以后再打，那边是初二早上。` : `${callHome(first, tz, 0) || '国内和这边一个钟点，早上 8 点以后打'}。`;
}
/** 除夕、初一要不要请假：照那年星期几和那边放不放假。 */
function leave(eve: string, first: string, region: HolidayRegion | ''): string {
  const work = [eve, first].map((d) => isOfficeDay(d, region ? publishedHoliday(d, region) : null));
  return `除夕是${day(eve)}，初一是${day(first)}。${work[0] && work[1] ? '这两天要上班、上课的，早点请假。' : work[0] ? '除夕要上班、上课的，早点请假。' : work[1] ? '初一要上班、上课的，早点请假。' : '都赶上休息，别排别的事。'}`;
}

/** 今年（元宵过了就是明年）这张单子。 */
export function abroadYear(today: string, o: AbroadOpt = {}): AbroadYear {
  const { spring, eve, rows } = guonian(today, o.zao), { solo, mourn, tz } = o, tonight = eveSay(eve, tz, mourn);
  const zao = rows.find((x) => x.key === (o.zao === '24' ? 'xiaonian2' : 'xiaonian')) ?? rows.find((x) => x.key.startsWith('xiaonian'))!;
  const xn = rows.filter((x) => x.key.startsWith('xiaonian')).map((x) => mdOf(x.date)), both = xn.length > 1 ? xn.join('或') : ''; // 和搜「大扫除」说同两天（r17i-8）
  const lantern = rows.at(-1)!.date;
  // 新加坡、马来西亚的华人超市就是平常的超市
  const near = !aheadOf(eve, tz, 0);
  const weekly: (Omit<AbroadItem, 'on'> | false)[] = [
    solo ? { key: '回不回', title: '不回家，先跟家里说一声', short: '跟家里说一声', how: '早点说，家里人好安排；除夕几点视频，也一起约好。' }
      : o.back ? { key: '回不回', auto: true, title: '哪天回去，定好了', short: '回去的日子定了', how: `${day(o.back)}走。` }
      : { key: '回不回', title: '今年回不回家，先定下来', short: '回不回家，定下来', how: '回去的，机票这周就看；不回的，先跟家里说一声，往下一周做一件。', go: [`#/pick?e=chuxing&m=${[plus(eve, -10), today].sort()[1].slice(0, 7)}&n=${encodeURIComponent('回国过年')}`, '挑出门的日子'] },
    !solo && o.back ? { key: '寄件', ...(today >= o.back ? { auto: true as const } : {}) /* 人都走了 */, title: '带回去的东西，先买好', short: '买好带回去的', how: `${mdOf(o.back)}就回去了，不用寄。给家里人带什么，列一张；吃的、液体能不能带上飞机，先查一下。` } : !solo && { key: '寄件', title: '给家里的快递，赶在年前到', short: '寄东西回家', how: '去寄的地方问两句：最迟哪天寄，年前能到？哪些东西不能寄？问清了，这周就打包。' },
    !solo && { key: '请假', title: '除夕、初一，先空出来', short: '除夕、初一空出来', how: leave(eve, spring, o.region ?? '') },
    solo ? { key: '年夜饭', title: '年夜饭吃什么，先想好', short: '想好年夜饭吃什么', how: '想下馆子的，先问附近哪家除夕开门；自己做的，挑几样爱吃的，一两个菜也行。' }
      : { key: '年夜饭', title: '年夜饭和谁吃，先约好', short: '约好年夜饭', how: '约上同学、同事、邻居，一人带一个菜；想下馆子的早点订位；一个人过，就做几样自己爱吃的。' },
    { key: '年货', title: `给${solo || mourn || o.gone ? '家里' : '爸妈'}买年货，送到家`, short: `给${solo || mourn || o.gone ? '家里' : '爸妈'}买年货`, how: `${solo ? '网上下单，地址填家里' : '在国内的网店下单，地址填家里，不用自己寄'}。快递年前哪天停，各家不一样，早点买。` },
    solo ? { key: '超市', title: '过年几天吃的，先买好', short: '备几天的菜', how: `除夕到初三，店和外卖可能开得少，菜、水果、饺子、汤圆先备几天的。${mourn ? '' : '春联、福字也带一副。'}` }
      : { key: '超市', title: '过年要用的，一次买齐', short: mourn ? '买饺子皮、汤圆' : '买春联、饺子皮', how: mourn ? `去趟${near ? '' : '中国'}超市：饺子皮、汤圆、家里爱吃的，一次买齐。` : `去趟${near ? '' : '中国'}超市：春联、福字、饺子皮、汤圆、红包封。买不到春联，拿红纸自己写一副。` },
  ];
  const w = weekly.filter((x) => !!x);
  const from = plus(zao.date, -3), last = plus(from, -((new Date(`${from}T00:00:00Z`).getUTCDay() + 6) % 7)); // 小年前最后那个整周的周一
  const hair: [string, string] = [`#/pick?e=titou&m=${zao.date.slice(0, 7)}`, '看哪天宜理发'];
  // 哪天剪和首页「理发改天」说同一天（N34i-2：小年叫人剪头发，同屏又说理发改天）
  const { hair: cut } = o, now = !!cut && cut === [zao.date, today].sort()[1];
  const items: (AbroadItem | false)[] = [
    ...w.map((x, i): AbroadItem => ({ ...x, on: ((d) => (o.back && i < 2 && d > plus(o.back, -7) ? plus(o.back, -7) /* 带回去的，走以前那一周就买（r08j-3） */ : d))(plus(last, -7 * (w.length - 1 - i))) })),
    { key: '小年', on: zao.date, title: now ? '小年：打扫屋子，剪个头发' : '小年：打扫屋子', short: now ? '打扫、剪头发' : cut ? `打扫屋子；头发约${mdOf(cut)}剪` : '打扫屋子', how: `${both ? `${both}，哪天扫都行。` : ''}不要的东西清掉，床单、毛巾换干净的。${now ? '头发这天剪正合适。' : cut ? `头发${day(cut)}剪合适。` : cut === '' ? '' : '头发赶在年前剪。'}`, ...(cut === '' ? {} : { go: hair }) },
    !mourn && { key: '红包', on: plus(eve, -4), title: solo ? '红包备好，零钱看看够不够' : '两头的红包，先备好', short: '备好红包', how: solo ? '家里人的用微信发，先看零钱够不够；也给自己留一个。' : '家里人的用微信发，先看零钱够不够；这边孩子的装进红包封，当面给。', go: ['#/renqing', '红包记一笔'] },
    !solo && { key: '约好', on: plus(eve, -2), title: '和家里约好，除夕几点视频', short: '约好除夕几点视频', how: tonight.plan },
    { key: '除夕', on: eve, title: solo ? '除夕：吃顿好的，和家里视频' : '除夕：吃年夜饭，和家里视频', short: '吃年夜饭，和家里视频', how: solo ? '家里开饭那会儿打过去，隔着屏幕一起吃；零点再说一声新年好。' : tonight.on },
    { key: '初一', on: spring, title: solo ? (mourn ? '初一：打个电话，出门走走' : '初一：拜年，出门走走') : mourn ? '初一：给家里打个电话' : '初一：拜年，先看那边几点', short: mourn ? '给家里打个电话' : '拜年', how: solo ? '给长辈打个电话；也没回去的朋友，约出来吃顿饭。' : `${firstSay(spring, tz, today === spring ? o.hour : 0)}这边的朋友，约出来吃顿饭。` },
    { key: '元宵', on: plus(spring, 1), day: lantern, title: '元宵：煮碗汤圆，年就过完了', short: '煮碗汤圆', how: `${today === lantern ? '今天就是元宵' : `元宵是${day(lantern)}`}。超市冻着的就行，芝麻的、花生的各来几个；给家里打个电话，问问他们吃了什么馅的。` },
  ];
  return { year: spring.slice(0, 4), eve, spring, items: items.filter((x) => !!x) };
}

/** 眼下该做哪件：起始日已经到了的最后一件；一件都没到的给第一件。 */
export const nowAt = (y: AbroadYear, today: string): number => Math.max(0, y.items.filter((x) => x.on <= today).length - 1);
/** 那一件是哪几天做的：「这周」「这两天」「今天」；没到的写从哪天起。 */
export function spanSay(y: AbroadYear, i: number, today: string): string {
  const x = y.items[i], next = y.items[i + 1];
  if (x.on > today) return `${day(x.on)}起`;
  if (!next) return today === plus(y.spring, 14) ? '今天' : '元宵以前';
  const n = gap(next.on, x.on);
  return next.on <= today ? (n > 4 ? `${mdOf(x.on)}那周` : mdOf(x.on)) : n > 4 ? '这周' : n > 1 ? `这${n > 2 ? '几' : '两'}天` : '今天';
}
/** 加到日历用（给日期、标题、备注）：还没做的、还没过去的每件一条。 */
export const abroadCal = (today: string, o: AbroadOpt = {}, done: (key: string) => boolean = () => false): { date: string; title: string; note: string }[] => {
  const y = abroadYear(today, o), i = nowAt(y, today);
  return y.items.filter((x, n) => n >= i && !done(x.key)).map((x) => ({ date: x.day ?? (x.on < today ? today : x.on), title: x.title, note: x.how }));
};
/** 发给一起过年的人：一件一行，不带自己的资料。 */
export const abroadText = (y: AbroadYear, head: string): string => [head, ...y.items.map((x) => `${mdOf(x.day ?? x.on)}（${weekOf(x.day ?? x.on)}）起，${x.title}。${x.how}`.replace(/起，(?=(小年|除夕|初一|元宵)：)/, '，'))].join('\n');
