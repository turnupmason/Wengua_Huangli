/**
 * 家里的日子（D-0040 第二节第 4 条、第六节）：生日（过公历还是农历自己定，D-0042）、忌日、结婚领证搬家开业的周年、别的纪念日。填一次，每年算出是公历哪天。
 * 农历的闰月、没有三十的，和 lunarNext.ts、做七排期（zuoqi.ts）同一规则：闰月按平月，没有三十取月底；页面写明那年按哪天。
 * 农历按表算（lunarLite.ts），不带历法库。存取、发给家人在 services/family.ts。
 */
import { weekOf } from './selection';
import { callHome, lateCall } from './callHome';
import { dayCn, lunarOf, lunarToSolar, MON_CN, termOn, twoShu } from './lunarLite';
import { animalOf } from './animalOf';
import { CHONG, dayGz } from './ganzhi';
import { birthGz } from './lichun';
import { folkFixedOf, type EventId } from './almanacShared';
import { nextLunar } from './lunarNext';
import { zuoqi } from './zuoqi';

export type DayKind = 'birth' | 'ji' | 'wed' | 'cert' | 'move' | 'open' | 'other' | 'god';
/** m、d：忌日是农历；生日看 solar：过公历的（solar）是公历，没有这一项是农历；别的是公历。from：公历的那一天，知道年份才有（算第几周年、冲不冲寿星）；只存这台设备，发给家人时不带。zhi：家人发来的带着属相（地支），两边算周末提前过才说同一天。 */
export interface FamilyDay { id: string; kind: DayKind; name: string; m: number; d: number; from?: string; solar?: true; zhi?: string; /** 「我家」里的夫妻、孩子：多半同住，不叫人打越洋电话（37d-1） */ near?: true; /** 「别的」提前几天说，没有就是 3 天（N38-3） */ lead?: number }
/** 「别的」能选提前几天说；到期、续保、年检这类默认两周。 */
export const LEADS = [1, 3, 7, 14, 30];
export const leadOf = (name: string) => (/到期|续|保险|年检|年审|签证|护照|合同|体检/.test(name) ? 14 : 3);
/** 填的时候能按农历记的两种。 */
/** god：自己记的「拜的神」（N15-1），只按农历。 */
export const isLunar = (k: DayKind) => k === 'birth' || k === 'ji' || k === 'god';
/** 这一个是按农历过的。 */
export const byLunar = (x: Pick<FamilyDay, 'kind' | 'solar'>) => isLunar(x.kind) && !x.solar;

const DAY = 864e5;
/** 清明前后十来天扫墓都照习俗：算凶的那几天（清明假期头两天）也先说照习俗，等级放后（盲审 s11）。 */
export const qingNear = (event: string, date?: string | null) => (event === 'saomu' && date && date.slice(5) >= '03-26' && date.slice(5) <= '04-15' ? '清明前后' : '');
/** 这件事这天是照习俗定的（清明上坟、除夕祭祖、送灶……），光凭日期认；给「定好的日子」那几处用，口径同 server/almanac.ts folkNotes。闰月不算；开业不算（新店头一次开张要另看）。 */
export function folkOn(event: EventId, date: string): boolean {
  if (!/^(saomu|jisi|qifu|libei|gaizang|yanke|jizao|shezhai)$/.test(event)) return false;
  const { m, d } = lunarOf(date), term = termOn(date), eve = lunarOf(plus(date, 1)), chuxi = eve.m === 1 && eve.d === 1;
  // 立碑、修坟：判定那边只认清明，冬至等几天要不要也写「照习俗」等创始人定；这里只是定了以后不催人换
  const tomb = term === '清明' || term === '冬至' || chuxi || (m === 7 && d === 15) || (m === 10 && d === 1);
  if (event === 'libei' || event === 'gaizang') return tomb;
  if (event === 'saomu') return tomb || d === 1 || d === 15 || (m === 9 && d === 9) || !!qingNear(event, date);
  if (event === 'jisi') return tomb || d === 1 || d === 15 || (m === 9 && d === 9) || !!folkFixedOf(event, m, d);
  if (event === 'qifu') return d === 1 || d === 15 || !!folkFixedOf(event, m, d);
  if (event === 'yanke') return chuxi || date.endsWith('-01-01') || (m === 1 && d === 1) || (m === 1 && d === 15) || (m === 5 && d === 5) || (m === 8 && d === 15);
  return (event === 'jizao' || event === 'shezhai') && !!folkFixedOf(event, m, d);
}
export const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** 哪天说都行的几条不占元旦，让到 1月2日：那天早上先说新年好（D-0047 第 179 条）。 */
export const offNewYear = (d: string) => (d.endsWith('-01-01') ? plus(d, 1) : d);
export const gap = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / DAY);
export { weekOf };
export const mdOf = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 填的农历年月日换成公历说一遍，生日带属相；腊月的容易把公历年填进来，直接说该填几（盲审四 v22f、盲审五 w38m-M2、M3）。m 负的是闰月。 */
export function bornSay(y: number, m: number, d: number, did: '出生' | '过世' = '出生'): string {
  const b = lunarToSolar(y, m, d), birth = did === '出生', shu = birth ? twoShu(b) : '';
  const prev = b.startsWith(`${y}`) ? '' : lunarToSolar(y - 1, Math.abs(m), d);
  return `农历${y}年${m < 0 ? '闰' : ''}${MON_CN[Math.abs(m) - 1]}月${dayCn(d)}，公历是${b.slice(0, 4)}年${mdOf(b)}${d === 30 && lunarMd(b).d !== 30 ? `（那年${MON_CN[Math.abs(m) - 1]}月没有三十，按廿九算）` /* 盲审七 y29f-4 */ : ''}${shu ? `。${shu}` : birth ? `，属${animalOf(birthGz(b)!)}` : ''}。${shu ? '' : prev.startsWith(`${y}`) ? `要是公历${y}年${mdOf(prev)}${did}的，这里填 ${y - 1}。` : '对不上的，年份改一下。'}`;
}
/** 日子写不写年份，全站只这一条（D-0047 第 154 条）：跨了年、又在两个月以外才写。「婚礼已定 5月15日」看不出是哪年（r12-N7）；岁末说「1月3日」谁都不会看错。往前也一样：上个月办的不写，前年的写。 */
export const yearOf = (d: string, today: string) => (Math.abs(gap(d, today)) > 60 && d.slice(0, 4) !== today.slice(0, 4) ? `${d.slice(0, 4)}年` : '');
/** 同一张单子里有一行要写年份，明年的就都写，不一行有一行没有。 */
export const yearsIn = (ds: string[], today: string) => (ds.some((d) => yearOf(d, today)) ? (d: string) => (d.slice(0, 4) === today.slice(0, 4) ? '' : `${d.slice(0, 4)}年`) : () => '');
export const dayOf = (d: string, today: string) => `${yearOf(d, today)}${mdOf(d)}`;
/** 换日子的那颗钮：写明换成哪天（D-0047 第 139 条）。选日子、已定卡、年后开工几处同一句。 */
export const swapSay = (d: string, today: string) => `换成${dayOf(d, today)}`;
/** 「去掉」那颗按钮读出来的，也是撤回条上的话：「已去掉：交接 2028年1月10日」（34h-9、r26h-5）。 */
export const dropLabel = (name: string, d: string, today: string) => `去掉：${name} ${dayOf(d, today)}`;
const pad = (n: number) => String(n).padStart(2, '0');
const MON = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
/** 一、两、三……十二（周年用）。 */
export const cnNum = (n: number): string => (n > 99 ? ` ${n} ` : n === 2 ? '两' : n <= 10 ? ' 一二三四五六七八九十'[n] : n < 20 ? `十${' 一二三四五六七八九'[n - 10]}` : `${' 一二三四五六七八九'[Math.floor(n / 10)]}十${n % 10 ? ' 一二三四五六七八九'[n % 10] : ''}`);
/** 公历满 n 年的那天；2 月 29 日的平年取 28 日（同宝宝周岁）。 */
export const yearsOn = (date: string, n: number) => {
  const y = Number(date.slice(0, 4)) + n;
  return `${y}${date.slice(4) === '-02-29' && new Date(Date.UTC(y, 1, 29)).getUTCMonth() !== 1 ? '-02-28' : date.slice(4)}`;
};
/** 老说法大事都避开的日子：四离四绝（明日交哪个节气）、杨公忌、月忌；同 server/yuxiaji.ts dayFacts、YANGGONG（tests/round15-P5.test.tsx 逐日核对）。不是给空。 */
const YANG = [0, 13, 11, 9, 7, 5, 3, 1, 27, 25, 23, 21, 19];
export function bigAvoid(date: string): string {
  const { m, d } = lunarMd(date), next = termOn(plus(date, 1));
  if (/^[春秋]分$|^[夏冬]至$/.test(next)) return `四离（明日${next}）`;
  if (/^立[春夏秋冬]$/.test(next)) return `四绝（明日${next}）`;
  return YANG[m] === d || (m === 7 && d === 29) ? '杨公忌' : [5, 14, 23].includes(d) ? '月忌' : '';
}
/** 荐日子时要让开的：杨公忌、四离四绝（月忌只提一句）。荐哪天、点进去怎么说都看它。 */
export const shyDay = (date: string): string => bigAvoid(date).replace('月忌', '');
/** 公历那天是农历几月初几（闰月按平月）。 */
export function lunarMd(date: string): { m: number; d: number } {
  const l = lunarOf(date);
  return { m: Math.abs(l.m), d: l.d };
}
export { lunarToSolar };

/** 某一年的那一次。title 整句叫法；lunar 那年农历几月初几；note 为什么是这天、第几周年；n 第几年。 */
export interface Occ { date: string; title: string; lunar?: string; note?: string; n?: number }
const WORD: Record<DayKind, string> = { birth: '农历生日', ji: '忌日', wed: '结婚', cert: '领证', move: '搬家', open: '开业', other: '', god: '圣诞' };
/** 「三山国王圣诞」；自己写了「天公生」「妈祖诞」的不再加；正月初五的财神，民间叫「迎财神」（书里的财神圣诞是另一天）。 */
const godTitle = (n: string, x?: { m: number; d: number }) => (x?.m === 1 && x.d === 5 && /财神/.test(n) ? '迎财神' : x?.m === 12 && /灶/.test(n) ? `拜${n}` /* 腊月送灶不是生日（盲审四 v26m-L1） */ : /[诞生]$|生日$/.test(n) ? n : `${n}圣诞`);
/** 自己把「生日」「结婚纪念日」也写进名字里的，不重说一遍（「结婚结婚纪念日」）。 */
const bare = (x: FamilyDay) => x.name.replace(x.kind === 'birth' ? /的?(农历|公历)?生日$/ : x.kind === 'ji' ? /的?忌日$/ : x.kind === 'other' ? /$^/ : new RegExp(`(${WORD[x.kind]})?(纪念日|周年)?$`), '');
/** 只写「在一起」是半句话，叫「在一起纪念日」；名单、发给家人、日历同一个叫法。 */
const TOGETHER = /^(我们)?(在一起|恋爱)$/;
/** 往后 count 次。从 today 起（当天也算）；那件事本身那天不算。 */
export function occurrences(x: FamilyDay, today: string, count = 1): Occ[] {
  const out: Occ[] = [];
  let from = x.from && x.from >= today ? (x.kind === 'other' ? x.from : plus(x.from, 1)) : today; // 「别的」能记还没到的日子，那天就是头一回（N38-1）
  const who = bare(x), of = (w: string) => (who ? `${who}的${w}` : w);
  while (out.length < count) {
    if (byLunar(x)) {
      const { date, lunar } = nextLunar(x.m, x.d, from);
      const n = x.from ? lunarOf(date).y - lunarOf(x.from).y : 0;
      const short = x.d === 30 && !lunar.endsWith('三十');
      const leap = x.from && lunarOf(x.from).m < 0;
      const note = [x.kind === 'ji' && n > 0 && `${cnNum(n)}周年`, short && `这回${MON[x.m]}月没有三十，按${lunar.slice(-2)}过`, leap && `闰${MON[x.m]}月的，按${MON[x.m]}月过`].filter(Boolean).join('，');
      out.push({ date, title: x.kind === 'god' ? godTitle(x.name, x) : of(WORD[x.kind]), lunar, ...(note ? { note } : {}), ...(n > 0 ? { n } : {}) });
      from = plus(date, 1);
    } else {
      const md = `-${pad(x.m)}-${pad(x.d)}`;
      let date = yearsOn(`2000${md}`, Number(from.slice(0, 4)) - 2000);
      if (date < from) date = yearsOn(`2000${md}`, Number(from.slice(0, 4)) - 1999);
      const n = x.from ? Number(date.slice(0, 4)) - Number(x.from.slice(0, 4)) : 0;
      out.push({ date, title: x.kind === 'birth' ? of('生日') : `${who}${WORD[x.kind]}${x.kind === 'other' && !/那天|认识|相识|在一起|恋爱|纪念/.test(x.name) ? '' /* 车险到期没有周年（N38-2） */ : n > 0 ? `${cnNum(n)}周年` : x.kind === 'other' && !TOGETHER.test(x.name) ? '' : '纪念日'}`, ...(date.slice(4) !== md ? { note: '这回没有2月29日，按28日算' } : {}), ...(n > 0 ? { n } : {}) });
      from = plus(date, 1);
    }
  }
  return out;
}
/**
 * 手机日历里那条的叫法，认回是家里的哪个日子（32h-2：清掉以后从日历点「记回来」，生日、忌日、周年每年都来，不当一件要办的事）；认不出的给空。
 * every：「家里的日子」放进去的，叫法认不出的（车险到期）也是每年的。自己的生日给空：那要填哪年生的。
 */
export function dayFrom(title: string, date: string, note = '', every = false): Omit<FamilyDay, 'id'> | undefined {
  const moon = /没有三十/.test(note) ? { m: lunarMd(date).m, d: 30 } : lunarMd(date), sun = { m: Number(date.slice(5, 7)), d: /没有 ?2 ?月 ?29 ?日/.test(note) ? 29 : Number(date.slice(8)) };
  const [, who = '', what = ''] = /^(.+?)的?(农历生日|生日|忌日)$/.exec(title) ?? [];
  if (what) return who === '我' || who === '你' ? undefined : what === '忌日' ? { kind: 'ji', name: who, ...moon } : what === '生日' ? { kind: 'birth', name: who, ...sun, solar: true } : { kind: 'birth', name: who, ...moon };
  const qi = /^(.+?)(?:[头二三四五六七]七|百日)$/.exec(title), nth = Number(/这是第 (\d+) 天/.exec(note)?.[1] ?? 0);
  if (qi && nth) { const from = plus(date, 1 - nth); return { kind: 'ji', name: qi[1], ...lunarMd(from), from }; }
  if (title === '迎财神') return { kind: 'god', name: '财神', m: 1, d: 5 };
  if (/^农历/.test(note) || (!every && /.圣诞$/.test(title))) return { kind: 'god', name: title.replace(/圣诞$/, ''), ...moon };
  const n = Array.from({ length: 99 }, (_, i) => 99 - i).find((i) => title.endsWith(`${cnNum(i)}周年`)), from = n ? { from: yearsOn(date, -n) } : {}; // 从大往小找：「十一周年」不当成「一周年」
  const [, own = '', kind = ''] = /^(.*?)(结婚|领证|搬家|开业)(?:.+周年|纪念日)$/.exec(title) ?? [];
  if (kind) return { kind: ({ 结婚: 'wed', 领证: 'cert', 搬家: 'move', 开业: 'open' } as const)[kind as '结婚'], name: own, ...sun, ...from };
  return n || every ? { kind: 'other', name: n ? title.slice(0, -`${cnNum(n)}周年`.length) : TOGETHER.test(title.replace(/纪念日$/, '')) ? title.slice(0, -3) : title, ...sun, ...from } : undefined;
}
/** 同一天「爸爸头七」和「头七」、「爸爸的忌日」和「周年」是一件（盲审 s10、盲审七 y51m-5）。 */
export const sameSang = (title: string, name: string) => title.endsWith(name) || (/周年$/.test(name) && /忌日$/.test(title));
/** 过世还不到百日的：往后的做七、百日（同做七排期）。 */
export const zuoqiAhead = (x: FamilyDay, today: string): Occ[] =>
  x.kind === 'ji' && x.from && gap(today, x.from) < 100 ? zuoqi(x.from).filter((v) => !/周年/.test(v.label) && v.date >= today).map((v) => ({ date: v.date, title: `${x.name}${v.label}`, note: `过世当天算第一天，这是第 ${v.day} 天` })) : [];

/**
 * 生日落在周一到周五的，给一个周末提前过的日子：只往前、不往后（老习俗：过寿赶早不赶晚）。先挑周六；那天冲寿星就换周日；都过去了不提。
 * zhi：寿星属相的地支，不知道就不看冲。忌日不挪，别用在忌日上。
 * bad：那天宴客是不是凶（services/homePlan.ts loadYan，和选日子同一个判定）；凶的不推，还没查到的也不推（N05-2：推的那天自己写着诸事不宜）；own：自己那天搬家、家里有忌日，也不推。
 */
export function weekendBefore(date: string, today: string, zhi = '', bad: (d: string) => boolean | 'own' | undefined): { date: string; say: string } | undefined {
  const two = weekendOf(date);
  if (!two) return undefined;
  const chong = (d: string) => !!zhi && CHONG(dayGz(d)[1]) === zhi;
  const [sat, sun] = two;
  const pick = two.find((d) => d >= today && !chong(d) && bad(d) === false);
  return pick ? { date: pick, say: `想周末提前过，${pick === today ? '今天就行' : `选${yearOf(pick, today) /* 三月里看到「2月27日」像已经过了（盲审六 x12m-6） */}${mdOf(pick)}（${weekOf(pick)}）`}${pick === sun ? (chong(sat) ? '，周六那天冲寿星' : bad(sat) === 'own' ? '，周六那天另有安排' : bad(sat) ? '，周六那天不宜请客' : '') : ''}` } : undefined;
}
/** 周一到周五的日子，它前头那个周六、周日；本来就在周末的没有。 */
export function weekendOf(date: string): [string, string] | undefined {
  const w = new Date(`${date}T00:00:00Z`).getUTCDay();
  return w === 0 || w === 6 ? undefined : [plus(date, -w - 1), plus(date, -w)];
}
/** 还没满 18 岁的：过生日说蛋糕、拍照，不叫人「不在身边的打个电话」（N22f-2）。 */
export const isChild = (x: Pick<FamilyDay, 'kind' | 'from'>, n?: number) => x.kind === 'birth' && !!x.from && !!n && n < 18;
/** 二七到七七：每回一句，不一字不差说六遍（N26-12）。头七、百日、忌日说全。 */
const QI: Record<string, string> = {
  二: '香、水果、清茶备一份，在家上香供饭', 三: '供一碗生前爱吃的，上炷香，说说家里的近况', 四: '香烛、水果前一晚备好，一家人能来的来',
  五: '有的地方五七看得重，怎么办先问家里长辈', 六: '做两样生前爱吃的，上炷香', 七: '七七是做七的最后一回，香、水果、清茶备齐，做几样生前爱吃的菜',
};
/**
 * 忌日、做七、生日这天做什么：只写各地通行的老习俗，标明「老习俗」；各家不同的说先问长辈（30 天验收 r19-3、L04-2）。hour：那天平常办事的好钟点「9–11 点」，空的是没有，没给是还没算到，不说。
 * on：就是这天。now：这边现在几点，给了的，过了合适的钟点不再写「下午 1 点前打」。几点上香要说死，请不请亲戚早几天就该问了，不再说（N28-1）。
 * 生日吃面见《鳌极》下卷「耆老延龄会」（docs/dianji/B079.md 540：备寿星图、香、面、酒）。每句不带句号。
 */
export function careOf(x: { sang?: boolean; birth?: boolean; god?: boolean; near?: boolean; /** 不满 18 岁的孩子（N22f-2） */ child?: boolean; title: string; note?: string; date?: string }, hour?: string, on = false, now?: number): string[] {
  if (x.birth && x.child) return ['老习俗：煮碗长寿面', '蛋糕、蜡烛先备好，拍张照'];
  if (x.birth) return /^(?:你|我|我自己|自己|本人)的/.test(x.title) ? ['老习俗：吃碗长寿面'] : [`老习俗：煮碗长寿面${x.near ? '' : '，不在身边的打个电话'}`, ...(!x.near && x.date && callHome(x.date) ? [(on && now !== undefined && lateCall(x.date, now)?.note) || callHome(x.date)] : [])];
  if (x.god) return ['香烛果品前一晚备好'];
  if (!x.sang) return [];
  const qi = QI[/([二三四五六七])七$/.exec(x.title)?.[1] ?? ''];
  return [`老习俗：${qi ?? '备好香、水果、清茶，做几样生前爱吃的菜，在家上香供饭，也有去坟上看看的'}`, ...(hour || (on && hour === '') ? [xiangSay(hour)] : []), ...(!on && (/(^|，)(一|三)周年/.test(x.note ?? '') || /百日$/.test(x.title)) ? ['有的地方要请亲戚来，办不办、备什么，先问家里长辈'] : [])];
}
/** 上香、上坟挑几点，到处只有这一句（sangHours 给的钟点；空的是那天没有好钟点）。填过坟的朝向、那个钟点正和它相冲的（立碑页叫人避开的同一段），只说上香（盲审三 t11m-5）。 */
export function xiangSay(hour: string, fen?: string): string {
  if (!hour) return '上香照家里平常的时间';
  if (fen === undefined) try { fen = localStorage.getItem('huangli.fen') ?? ''; } catch { fen = ''; }
  const i = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'.indexOf(fen || '？'), h = /^(\d+)–/.exec(hour)?.[1];
  return i >= 0 && h && CHONG('子丑寅卯辰巳午未申酉戌亥'[i >> 1]) === '子丑寅卯辰巳午未申酉戌亥'[((Number(h) + 1) >> 1) % 12] ? `上香挑 ${hour}；上坟避开这段，和坟的朝向相冲` : `上香、上坟挑 ${hour}`;
}
/** 提前几天说：平常 3 天；有周末可以提前过的，周四就说，来得及约人。 */
export const tellOn = (date: string, early?: { date: string }, lead = 3) => [plus(date, -lead), ...(early ? [plus(early.date, -2)] : [])].sort()[0];
/** 第十轮 p05-2：内地登记结婚男满 22、女满 20 周岁；从两人都够的那天起才列婚期。 */
export function canMarryFrom(md: string, fd: string): string {
  const a = `${Number(md.slice(0, 4)) + 22}${md.slice(4)}`;
  const b = `${Number(fd.slice(0, 4)) + 20}${fd.slice(4)}`;
  return a > b ? a : b;
}
