/**
 * 每部书怎么说，照实数（第十一轮 D-0038 第 2 条、第五节）：几部说宜、几部说忌、几部没提；说忌的写出书名和它说了什么。
 * 免费预告那一天、会员每一天同一处算。只数书、不改票数（票数在 server/zonghe.ts）；《诹吉便览》照《协纪》编，照旧不另算。
 */
import { NO_YXJ, type AlmanacDuizhao, type AlmanacJudgedData, type EventId } from './almanacShared';
import { bookVote, mingSay, plainYxj, sameShu, softJi } from './plain';

/** 判语里和「哪部书怎么说」有关的那几样；免费预告只给最好那一天（server/almanac.ts teaserFromDays），不带「我家」和新人的话。 */
export type BookJudged = Pick<AlmanacJudgedData, 'level' | 'ji' | 'reasons' | 'cautions'> & { zonghe?: { yes: string[]; no: string[]; why: string[]; slot?: string } };
export interface BestBooks { judged: BookJudged; duizhao: AlmanacDuizhao; listQuote?: { section: string; quote: string }; /** 按填的生日、朝向（新人）另有不利 */ own?: true }
export interface BookRow { name: string; says: 'yes' | 'no' | 'mute' | 'same'; what: string; /** 另有哪部书说这件事忌这天、只提醒的（「《星历考原》说祈福忌寅日」），挂在第一行 */ tip?: string }

/** 「受死」字面吓人（N20-7）：选日子页上只说是凶日，连着别的神煞一起列的就不列它；原名在典籍里。 */
/** 选了理发这类平常事，通用说法的「宜……」里不提入殓出殡（r01-30-3）；只剩这些的改说平常事照常。「不宜……」不动。 */
const ZANG = /^(入殓|出殡|安灵|安葬|成服|除灵|启攒|破土)/;
export const noZang = (t: string) => t.replace(/(^|[^不])宜([^；，。]+)/g, (all, pre: string, x: string) => { const xs = x.split('、'), ok = xs.filter((v) => !ZANG.test(v)); return ok.length === xs.length ? all : `${pre}${ok.length ? `宜${ok.join('、')}` : '平常事照常'}`; });
export const noShousi = (t: string) => (/受死|「死气」/.test(t) ? t.replace(/「死气」/g, '「受死」') /* 老人看着发毛（盲审 s02） */.replace(/受死、|、受死(?!日)|「受死」(?=「)/g, '').replace(/」「受死」/g, '」').replace(/(「受死日?」|受死日?)(凶日)?/g, '凶日').replace(/逢凶日/g, '是凶日') : t);

const KZ = '《剋择讲义》';
const isKz = (w: string) => w.startsWith(KZ);
/** 「披麻日：《剋择讲义》列为嫁娶忌」「拦路虎日：《剋择讲义》说嫁娶忌」：不改等级，可也不能说它没说到、「没有一部说不好」（盲审三 t16m-4）。按新人生肖推的不算在这里。 */
const KZ_HUN = /^([^：（属]+)[^：属]*：《剋择讲义》(?:列为嫁娶忌|说嫁娶忌)/;
const TIP = /：(?:民间杂占书)?(《(?!剋择)[^》]+》[^，：；]*说[^，：；]*忌[^，：；]*)，只提醒/;
/** 给免费预告的那一份：判语只留各书的话（《剋择讲义》的忌和提醒在内），「我家」、新人的升降不带。 */
export const bookOnly = (j: AlmanacJudgedData): BookJudged => ({
  level: j.level, ji: j.ji, reasons: j.reasons, cautions: j.cautions.filter((c) => isKz(c) || KZ_HUN.test(c) || TIP.test(c)),
  ...(j.zonghe ? { zonghe: { yes: j.zonghe.yes, no: j.zonghe.no, why: j.zonghe.why.filter(isKz), ...(j.zonghe.slot ? { slot: j.zonghe.slot } : {}) } } : {}),
});

/**
 * 「每部书怎么说」第一栏说不宜的理由：月忌、杨公忌对这件事不算忌（只提醒）的不当理由（第二次回归新发现：
 * 一览写「不算忌」、这一栏却写「月忌日…诸事不宜」；洗浴等借《鳌头》名单的，理由是不在名单里）。
 */
export const yxjNoWhy = (j: { ji: string[]; zonghe?: { why: string[] } }) => {
  const soft = (x: string) => softJi(j as Parameters<typeof softJi>[0], x);
  return j.ji.find((x) => !x.includes('不在《') && !soft(x)) ?? j.ji.find((x) => !soft(x)) ?? j.ji[0];
};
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
  return { name: KZ, says: hits.length ? 'no' : 'mute', what: hits.length ? what : hun.length ? `列为嫁娶忌（${hun.join('、')}），只算提醒` : j.cautions.some((x) => KZ_SU.test(x)) ? '列为俗忌，只算提醒' : j.cautions.some(isKz) ? '没说忌，另有几条小提醒' : '' };
}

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
      if (v !== 'no') return { name, says: v === 'yes' ? 'yes' : 'mute', what: '' };
      if (b.id === 'quxian') return { name, says: 'no', what: /死/.test(b.grade ?? '') ? '说这天不好' /* 「受死」吓人（N20-7），原名在典籍里 */ : `说这天是「${(b.grade ?? '').replace(/（.*/, '')}」，不好` };
      const hits = b.note ? [] : b.hits.map((h) => h.replace(/^干支细判：/, ''));
      return { name, says: 'no', what: hits.length ? (hits.every((h) => /^(诸事|百事)/.test(h)) ? '说这天诸事不宜' : `说这天忌「${hits.join('、')}」`) : b.note ? noteNoJuan(b.note).replace(/^.*[：；]/, '').replace(/，(算说|从)不宜$/, '').replace(/^([^「」]+」)/, '「$1') /* 引文从分号截开的，前引号补上（盲审三 t03m-12） */ : '' };
    }),
    kzRow(j, lbl),
  ];
  const tip = j.cautions.map((c) => TIP.exec(c)?.[1]).find(Boolean);
  if (tip) rows[0] = { ...rows[0], tip };
  // 第十一轮 r10-1：看病、手术的人不看「受死」「死气」这类字眼；书上的原名在下面逐部那一栏
  return ev === 'qiuyi' ? rows.map((r) => (/死|丧|亡|绝/.test(r.what) ? { ...r, what: '说这天不好' } : r)) : rows;
}

/** 写了忌、只当提醒的那部单数，不算进「没提」（盲审五 w03m-6）。 */
const onlyTip = (r: BookRow) => r.says === 'mute' && /^列为/.test(r.what);
const counts = (rows: BookRow[]) => ([['yes', '说宜'], ['no', '说忌'], ['tip', '说有忌但只算提醒'], ['mute', '没提']] as const).map(([s, w]) => [rows.filter((r) => (onlyTip(r) ? 'tip' : r.says) === s).length, w] as const).filter(([n]) => n).map(([n, w]) => `${n} 部${w}`).join('、');
/** 分享里的一句，只在有书说忌时给：「古书里 2 部说宜、4 部说忌、1 部没提」。 */
export const bookShare = (rows: BookRow[]): string => (rows.some((r) => r.says === 'no') ? `古书里 ${counts(rows)}` : '');
/** 「8 部书里，5 部说宜、1 部说忌、2 部没提」。 */
export function bookTally(rows: BookRow[], /** 只领证：不点披麻、接亲这类嫁娶老讲究的名 */ cert = false): string {
  const same = rows.find((r) => r.says === 'same');
  // 第十一轮 r34-6：没有说忌的，先说这一句，不报一串数
  const tip = rows.find((r) => r.tip)?.tip; // 刚写了一部书说忌，不接着说「没有一部说不好」（盲审六 x59m-3）
  if (!rows.some((r) => r.says === 'no') && !same?.what) return ((y, su, small) => (y ? `${y} 部书说可以，${su ? `《剋择讲义》${su}` : tip ? `另有${tip}，只提醒` : small ? '没有一部把整天算作不宜，只挑出几条小毛病' /* 下面列着「入宅周堂值离」这类，不说满（盲审二 s24m-8） */ : '没有一部说不好'}；其余没提到这件事` : '几部书都没提到这件事'))(rows.filter((r) => r.says === 'yes').length, cert ? undefined : rows.find((r) => /^列为/.test(r.what))?.what, rows.some((r) => /小提醒|^列为/.test(r.what)));
  return `${rows.length} 部书里，${counts(rows)}${same ? `；另 1 部${same.name}照《协纪》编，${same.what ? `这天却${same.what}` : '说法一样'}` : ''}`;
}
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
