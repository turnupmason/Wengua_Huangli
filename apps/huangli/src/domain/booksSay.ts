/**
 * 每部书怎么说，照实数（第十一轮 D-0038 第 2 条、第五节）：几部说宜、几部说忌、几部没提；说忌的写出书名和它说了什么。
 * 免费预告那一天、会员每一天同一处算。只数书、不改票数（票数在 server/zonghe.ts）；《诹吉便览》照《协纪》编，照旧不另算。
 */
import { NO_YXJ, tipKind, type AlmanacDuizhao, type AlmanacJudgedData, type EventId } from './almanacShared';
import { bookVote, mingSay, plainYxj, offSlot, sameShu, slotBook, softJi, type OffJ } from './plain';

/** 判语里和「哪部书怎么说」有关的那几样；免费预告只给最好那一天（server/almanac.ts teaserFromDays），不带「我家」和新人的话。 */
export type BookJudged = Pick<AlmanacJudgedData, 'level' | 'ji' | 'reasons' | 'cautions'> & { zonghe?: { yes: string[]; no: string[]; why: string[]; slot?: string; back?: string[] } };
export interface BestBooks { judged: BookJudged; duizhao: AlmanacDuizhao; listQuote?: { section: string; quote: string }; /** 按填的生日、朝向（新人）另有不利 */ own?: true }
export interface BookRow { name: string; says: 'yes' | 'no' | 'mute' | 'same'; what: string; /** 没点名这件事、只论这天好坏的，书上的原词（《臞仙》「中吉」、《董公》「大凶」），不算票 */ day?: string; /** 另有哪部书说这件事忌这天、只提醒的（「《星历考原》说祈福忌寅日」），挂在第一行 */ tip?: string; /** 这部书另有一条点名说这天不宜的，只提醒、不记票：「不宜建醮」 */ also?: string }
/** 只论日子的那几个词里，偏不好的。 */
const DAY_OFF = /凶|不|忌|慎/;

/** 「受死」字面吓人（N20-7）：选日子页上只说是凶日，连着别的神煞一起列的就不列它；原名在典籍里。 */
/** 选了理发这类平常事，通用说法的「宜……」里不提入殓出殡（r01-30-3）；只剩这些的改说平常事照常。「不宜……」不动。 */
const ZANG = /^(入殓|出殡|安灵|安葬|成服|除灵|启攒|破土)/;
export const noZang = (t: string) => t.replace(/(^|[^不])宜([^；，。]+)/g, (all, pre: string, x: string) => { const xs = x.split('、'), ok = xs.filter((v) => !ZANG.test(v)); return ok.length === xs.length ? all : `${pre}${ok.length ? `宜${ok.join('、')}` : '平常事照常'}`; });
export const noShousi = (t: string) => (/受死|「死气」/.test(t) ? t.replace(/「死气」/g, '「受死」') /* 老人看着发毛（盲审 s02） */.replace(/受死、|、受死(?!日)|「受死」(?=「)/g, '').replace(/」「受死」/g, '」').replace(/(「受死日?」|受死日?)(凶日)?/g, '凶日').replace(/逢凶日/g, '是凶日') : t);

const KZ = '《剋择讲义》';
const isKz = (w: string) => w.startsWith(KZ);
/** 《剋择讲义》列了、但书说可制或官修不取，只提醒不降等的几样，取名字：「地贼日、朱雀中」「披麻日」。书说「不忌」的、只管时辰和方位的不算。 */
const kzTip = (c: string): string[] => {
  const m = /^《剋择讲义》：这天逢([^，：]+)(?=[，：])(?!：书说只忌合帐)/.exec(c) ?? /^([^：（]+)(?:（[^）]*）)?：《剋择讲义》(?:列为|说)嫁娶忌/.exec(c) ?? /^《剋择讲义》：(归忌日)/.exec(c) ?? /^《剋择讲义》：这天((?:入宅|安床)周堂值「[^」]+」)/.exec(c);
  return m ? m[1].replace(/遊/g, '游').split('、') : [];
};
const kzTips = (j: Pick<BookJudged, 'cautions'>) => [...new Set(j.cautions.flatMap(kzTip))];
/** 八部书里另有一条点名说不宜的（设斋逢丙申，《臞仙》说不宜建醮；钓鱼逢天恩，《玉匣记》说不宜渔猎）：不记票，可不能再写「没有说忌的」（2026-12-30 官网第七轮盲审）。 */
const ALSO = /((?:《[^》]+》)+)(?:都)?(?:说|与往亡同)?((?:安葬|洗头沐浴)?(?:忌|不宜)[^，；。（：]*)/;
const alsoIn = (c: string) => { const m = isKz(c) ? null : ALSO.exec(c); return m ? { books: m[1], what: m[2].replace(/^(安葬|洗头沐浴)(忌)$/, '$2$1').replace(/^洗头沐浴忌三伏$/, '忌三伏天洗头沐浴') } : undefined; };
/** 「披麻日：《剋择讲义》列为嫁娶忌」「拦路虎日：《剋择讲义》说嫁娶忌」：不改等级，可也不能说它没说到（盲审三 t16m-4）。按新人生肖推的不算在这里。 */
const KZ_HUN = /^([^：（属]+)[^：属]*：《剋择讲义》(?:列为嫁娶忌|说嫁娶忌)/;
/** 八部以外的书（《星历考原》）说忌、只提醒的。 */
const TIP = /：(?:民间杂占书)?(《(?!剋择)[^》]+》[^，：；]*说[^，：；]*忌[^，：；]*)，只提醒/;
const CHIKOU_TIP = '赤口日，老书说不宜请客摆酒';
/** 几条老讲究叠在一起降了一等的那句（server/zonghe.ts tipWhy）；《剋择讲义》的小忌也数在里头。 */
const STACK = /^另有 \d+ 条旧书讲究.*降一等/;
/** 专忌订婚、过大礼的一条俗说，只提醒。 */
const BINLANG = /槟榔杀日/, BL_SAY = '；闽台有人忌这天订婚、送聘（槟榔杀），别处不讲究'; // 专忌这件事的，头一眼就说（盲审七 y34f-5）
/** 给免费预告的那一份：判语只留各书的话（《剋择讲义》的忌和提醒在内），「我家」、新人的升降不带。 */
export const bookOnly = (j: AlmanacJudgedData): BookJudged => ({
  level: j.level, ji: j.ji, reasons: j.reasons, cautions: j.cautions.filter((c) => isKz(c) || kzTip(c).length || alsoIn(c) || TIP.test(c) || BINLANG.test(c)),
  ...(j.zonghe ? { zonghe: { yes: j.zonghe.yes, no: j.zonghe.no, why: j.zonghe.why.filter((w) => isKz(w) || STACK.test(w)), ...(j.zonghe.slot ? { slot: j.zonghe.slot } : {}), ...((b) => (b?.length ? { back: b } : {}))(j.zonghe.back?.filter((x) => x.startsWith('赤口日'))) /* 免费那张卡、日课单也不说「没有说忌的」（盲审七 y12f-6） */ } } : {}),
});

/**
 * 「每部书怎么说」第一栏说不宜的理由：月忌、杨公忌对这件事不算忌（只提醒）的不当理由（第二次回归新发现：
 * 一览写「不算忌」、这一栏却写「月忌日…诸事不宜」；洗浴等借《鳌头》名单的，理由是不在名单里）。
 */
export const yxjNoWhy = (j: { ji: string[]; zonghe?: { why: string[] } }) => {
  const soft = (x: string) => softJi(j as Parameters<typeof softJi>[0], x);
  return j.ji.find((x) => !x.includes('不在《') && !soft(x)) ?? j.ji.find((x) => !soft(x)) ?? j.ji[0];
};
/** 哪几部书说不宜、哪部只是名单里没有这天。 */
export function noSay(j: OffJ): string {
  const z = j.zonghe!, off = offSlot(j), xs = [...new Set(z.no.filter((b) => !(off && b === '玉匣记')).map((b) => slotBook(z, b)))];
  return [xs.length ? `${xs.join('')}说不宜` : '', off ? `${slotBook(z, '玉匣记')}的吉日名单里没有这天` : ''].filter(Boolean).join('，');
}
/** 免费那句理由后面带上的几部宜、几部忌，和会员那句同一个数（盲审七 y59f-6）；没有书说宜、或没有书说忌的不用带。 */
export function voteSay(j: OffJ): string {
  const z = j.zonghe, off = offSlot(j) ? 1 : 0;
  if (!z?.yes.length) return '';
  const n = new Set(z.no.map((b) => slotBook(z, b))).size - off + (z.why.some((w) => isKz(w) && /，(不宜|降一等)$/.test(w)) ? 1 : 0);
  return n + off ? `古书里 ${z.yes.length} 部说宜${n ? `、${n} 部说忌` : ''}${off ? '、1 部没把这天列进吉日' : ''}` : '';
}
/** 第八轮三 H2：各书一栏的说明不带卷数（「《鳌头通书》卷三专讲剃头的一篇」「卷十说月忌日宜…」），书名照留。 */
export const noteNoJuan = (t: string) => t.replace(/(《[^》]+》)卷[一二三四五六七八九十百]+/g, '$1').replace(/；卷[一二三四五六七八九十百]+说/g, '；书里说').replace(/按卷[一二三四五六七八九十百]+算/g, '按书里这一条算');

/** 这部书自己写「列为嫁娶俗忌」的（归忌日），不能说它没说忌（s08m-1）。 */
const KZ_SU = /^《剋择讲义》：[^：]+：这部书列为\S*?俗忌/;
/** 《剋择讲义》只列忌：算进等级的才是「说忌」，书上说可以制化的、两书相反的只是提醒。 */
export function kzRow(j: Pick<BookJudged, 'cautions' | 'zonghe'>, lbl = ''): BookRow {
  const hits = (j.zonghe?.why ?? []).filter((w) => isKz(w) && /，(不宜|降一等)$/.test(w));
  const what = sameShu(hits.flatMap((w) => w.replace(/^《剋择讲义》(（[^）]*）)?：(这天)?逢?/, '').replace(/，(不宜|降一等)$/, '')
    // 书上的轻重标注、别的书也这么说，都在括号里，逐部那一栏另有；这里只说逢什么
    .replace(/（[^（）]*(?:（[^（）]*）[^（）]*)*）/g, '').split('；'))).map((x) => x.replace(/^属(.)的人本命三杀(日又相刑)?$/, (_m, a: string, y?: string) => `和属${a}的人不太合${y ? '，又相刑' : ''}`).replace(/^属(.)的(\S+?)本命三杀(日又相刑)?$/, (_m, a: string, who: string, x?: string) => `和${who}的生肖（属${a}）不太合${x ? '，又相刑' : ''}`) /* 第十轮 z7-N4 */)
    .map((x) => (/^(和|这天|男方|女方)/.test(x) ? x : `逢${x}`)).map((x) => mingSay(x).replace(/^老书说(.+)$/, (_m, t: string) => `${t}（按出生年推的老说法${/求子/.test(t) ? `，只管想要孩子的，${lbl || '别的'}照用` : '，这部书就列为忌' /* 「事业不太顺」和「不宜婚嫁」接得上（盲审三 t04f-12） */}）`) /* 「命偏冲天嗣」看不懂（N04-12）；说清碍着谁（r12h-3） */).join('；');
  const hun = j.cautions.flatMap((x) => KZ_HUN.exec(x)?.[1] ?? []);
  return { name: KZ, says: hits.length ? 'no' : 'mute', what: hits.length ? what : hun.length ? `列为嫁娶忌（${hun.join('、')}），只算提醒` : j.cautions.some((x) => KZ_SU.test(x)) ? '列为俗忌，只算提醒' : j.cautions.some(isKz) ? `没说忌，${kzTips(j).length ? `只有小忌：${kzTips(j).join('、')}` : '另有几条小提醒'}` : '', ...(!hits.length && kzTips(j).length ? { day: '有小忌' } : {}) };
}

/** 书里没有这件事的名目，可忌着差不多的那一样：照写，不记票（2026-12-30 官网盲审：买房写「没有一部说不好」，《协纪》那天忌立券交易）。要不要算进等级见 ZHENGLI。 */
const NEAR_JI: Partial<Record<EventId, string[]>> = { maifang: ['立券交易', '立券', '交易'], naquan: ['纳畜'], namao: ['纳畜'], saomu: ['祭祀'], xingfan: ['出行'] };
/** 一部书一行；lbl 是这件事怎么叫（「搬家」）。 */
export function bookRows(d: AlmanacDuizhao, j: BookJudged, ev: EventId, lbl: string): BookRow[] {
  const z = j.zonghe;
  const slot = z?.slot;
  const no1 = z?.no.includes('玉匣记') || (!z?.yes.includes('玉匣记') && j.level === '忌');
  const why = no1 ? yxjNoWhy(j) : undefined;
  const list: BookRow = {
    name: `《${slot ?? '玉匣记'}》`, says: NO_YXJ.has(ev) ? 'mute' : no1 ? 'no' : 'yes',
    what: NO_YXJ.has(ev) ? '' : no1 ? (why && !why.includes('不在《') ? plainYxj(why).replace(/，《玉匣记》(?=「)/, '，').replace(/（已算进等级[^）]*）/, '') : '没把这天列进吉日，按不宜算') : '',
  };
  const rows: BookRow[] = [
    ...(slot ? [{ name: '《玉匣记》', says: 'mute' as const, what: '' }] : []),
    list,
    ...d.books.filter((b) => b.short !== slot).map((b): BookRow => {
      const v = bookVote(b, d.books);
      const name = `《${b.short}》`;
      if (v === 'merged') {
        const xj = d.books.find((x) => x.id === 'xieji');
        return xj?.verdict === b.verdict ? { name, says: 'same', what: '' } : { name, says: 'same', what: `说${b.verdict === '忌' ? '忌' : '宜'}` };
      }
      const near = v !== 'no' && b.id === 'xieji' ? NEAR_JI[ev]?.find((t) => b.ji.some((x) => x.includes(t))) : undefined;
      const day = near ? `忌${near}` : b.id === 'quxian' ? (v === 'yes' ? '上吉' : '中吉') /* 序：「天宁、地宁、人宁临直之日为中吉」 */ : b.zd;
      if (v !== 'no') return { name, says: v === 'yes' ? 'yes' : 'mute', what: '', ...((v !== 'yes' || b.id === 'quxian') && day ? { day } : {}) };
      if (b.id === 'quxian') return { name, says: 'no', what: /死/.test(b.grade ?? '') ? '说这天不好' /* 「受死」吓人（N20-7），原名在典籍里 */ : `说这天是「${(b.grade ?? '').replace(/（.*/, '')}」，不好` };
      const hits = b.note ? [] : b.hits.map((h) => h.replace(/^干支细判：/, ''));
      return { name, says: 'no', what: hits.length ? (hits.every((h) => /^(诸事|百事)/.test(h)) ? '说这天诸事不宜' : `说这天忌「${hits.join('、')}」`) : b.note ? noteNoJuan(b.note).replace(/^.*[：；]/, '').replace(/，(算说|从)不宜$/, '').replace(/^([^「」]+」)/, '「$1') /* 引文从分号截开的，前引号补上（盲审三 t03m-12） */ : '' };
    }),
    kzRow(j, lbl),
  ];
  for (const x of j.cautions.map(alsoIn)) if (x) for (const r of rows) if (r.says !== 'no' && r.name !== KZ && x.books.includes(r.name.replace(/钦定/, ''))) r.also = x.what;
  // 摆酒逢赤口：上面写着老书说不宜，这里不能说「没有说忌的」（盲审七 y12f-6）
  const tip = j.cautions.map((c) => TIP.exec(c)?.[1]?.replace(/^(《[^》]+》)说([^，：；（]*、[^，：；（]*)忌$/, '$1说这天忌$2') /* 「说入学、上任、入宅忌」乍看不知道是忌上任（盲审七 y55m-12） */).find(Boolean) ?? (z?.back?.some((x) => x.startsWith('赤口日')) ? CHIKOU_TIP : undefined);
  if (tip) rows[0] = { ...rows[0], tip };
  // 第十一轮 r10-1：看病、手术的人不看「受死」「死气」这类字眼；书上的原名在下面逐部那一栏
  return ev === 'qiuyi' ? rows.map((r) => (/死|丧|亡|绝/.test(r.what) ? { ...r, what: '说这天不好' } : r)) : rows;
}

/** 写了忌、只当提醒的那部单数，不算进「没提」（盲审五 w03m-6）。 */
const onlyTip = (r: BookRow) => r.says === 'mute' && /^列为/.test(r.what);
/** 说了这天好坏、只是没点名这件事的，不算「没提」（盲审七 y04m-8：《臞仙》写着中吉）。 */
const cntKind = (r: BookRow) => (onlyTip(r) ? 'tip' : r.says === 'mute' && r.day ? 'day' : r.says === 'no' && r.what.startsWith('没把这天列进') ? 'off' /* 名单里没有，不等于书上说忌（盲审七 y42f-7） */ : r.says);
const counts = (rows: BookRow[]) => ([['yes', '说宜'], ['no', '说忌'], ['off', '没把这天列进吉日'], ['tip', '说有忌但只算提醒'], ['day', '没点名这件事'], ['mute', '没提']] as const).map(([s, w]) => [rows.filter((r) => cntKind(r) === s).length, w] as const).filter(([n]) => n).map(([n, w]) => `${n} 部${w}`).join('、');
/** 分享里的一句，只在有书说忌时给：「古书里 2 部说宜、4 部说忌、1 部没提」。 */
export const bookShare = (rows: BookRow[]): string => (rows.some((r) => r.says === 'no') ? `古书里 ${counts(rows)}` : '');
/** 「8 部书里，5 部说宜、1 部说忌、2 部没提」。 */
export function bookTally(rows: BookRow[], /** 给了就写出《剋择讲义》的小忌是哪几样 */ j?: Pick<BookJudged, 'cautions' | 'zonghe'>): string {
  const same = rows.find((r) => r.says === 'same'), bl = j?.cautions.some((c) => BINLANG.test(c)) ? BL_SAY : '';
  // 第十一轮 r34-6：没有说忌的，先说这一句，不报一串数
  if (!rows.some((r) => r.says === 'no') && !same?.what) {
    const y = rows.filter((r) => r.says === 'yes').length, kz = rows.some((r) => r.name === KZ && r.day), offs = rows.filter((r) => r.name !== KZ && r.says === 'mute' && DAY_OFF.test(r.day ?? '')), off = offs.length > 0, also = rows.filter((r) => r.also), tip = also.length ? undefined : rows.find((r) => r.tip)?.tip /* 八部以外的书说忌的，也不接着说「没有说忌的」（盲审六 x59m-3） */;
    // 没点名这件事、可说这天不好的，不写「没有说忌的」（2026-12-30 官网盲审：搬家 8 月 11 日上吉，《董公》说这天大凶）；
    // 《剋择讲义》有可制的小忌也一样：领证 2 月 26 日披麻，不写「没有一部说不好」（同日第五轮）
    const small = kz ? `${KZ}有小忌${j ? `（${kzTips(j).join('、')}）${j.zonghe?.why.some((w) => STACK.test(w)) && j.cautions.some((c) => kzTip(c).length && tipKind(c) === 'J') ? '，和别的老讲究加在一起降一等' /* 和下面「不利」那句一样说（盲审七 y34f-2） */ : '，不降等级'}` : ''}` : '';
    return `${y ? `${y} 部书说可以${off || kz || also.length || tip ? '' : '，没有说忌的'}` : '几部书都没提到这件事'}${off ? `；${offs.map((r) => `${r.name}说这天「${r.day}」`).join('、')}，没点名这件事` : ''}${also.length ? `；${also.map((r) => r.name).join('')}另说这天${also[0].also}` : ''}${tip ? `；另有${tip}${tip === CHIKOU_TIP ? '' : '，只提醒'}` : ''}${small ? `；${small}` : !off && !also.length && y ? '；其余没提到这件事' : ''}${bl}`;
  }
  return `${rows.length} 部书里，${counts(rows)}${same ? `；另 1 部${same.name}照《协纪》编，${same.what ? `这天却${same.what}` : '说法一样'}` : ''}${bl}`;
}
/** 没有一部说忌、可有书说这天不好（没点名这件事）的：当天「不利」里照实列一条，不只说「都说可以」（盲审七 y11m-6）。 */
export const bookOffs = (rows: BookRow[]): string[] => (rows.some((r) => r.says === 'no') ? [] : rows.filter((r) => r.name !== KZ && r.says === 'mute' && DAY_OFF.test(r.day ?? '')).map((r) => `${r.name}说这天「${r.day}」，没点名这件事`));
/** 官网首屏卡一行写得下的那句：有书说这天不好的整句给，别的只给头半句（2026-12-30 盲审：卡上写没有说不好的，点进去《董公》写凶）。 */
export const bookTallyShort = (rows: BookRow[]): string => ((t) => (/没点名这件事|有小忌|另说这天/.test(t) ? t : t.split('；')[0]))(bookTally(rows));
/** 说到的书都说可以、等级却只到「平」的，差在哪：选日子和日课单同一句；有书说忌的给空（上面那句已说了是哪部）。 */
export function flatWhy(b: BestBooks | undefined, ev: EventId, lbl: string, zang: boolean, shan: boolean): string {
  const rows = b ? bookRows(b.duizhao, b.judged, ev, lbl) : [];
  if (!rows.some((r) => r.says === 'yes') || rows.some((r) => r.says === 'no')) return '';
  return b!.own ? `按${zang ? '坟的坐向、生日' : shan ? '填的生日、朝向' : '填的生日'}算差一些` : '另有小不利';
}
/** 说忌的是哪几部、说了什么；没有说忌的给空。求子、和睦那几样外面不写，点开那部书再看（r12h-3：新婚铺床最怕看见）。 */
export const bookNos = (rows: BookRow[]): string => {
  // 名单里没有的，书上没说忌，只是照不宜算（盲审六 x59m-4）
  const off = rows.find((r) => r.says === 'no' && r.what.startsWith('没把这天列进')), no = rows.filter((r) => r.says === 'no' && r !== off);
  return [off && `${off.name}${off.what}`, no.length ? `说忌的是${no.map((r) => `${r.name}${r.what ? `：${r.what.replace(/。$/, '').replace(/这天对\S+?不太顺（按出生年推的老说法[^（）]*）/g, '按出生年说另挑')}` : ''}`).join('；')}` : ''].filter(Boolean).join('；');
};
