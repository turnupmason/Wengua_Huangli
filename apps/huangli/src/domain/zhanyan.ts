/**
 * 推算「眼跳耳鸣占」（2026-12-15）：选征兆和时辰，列《玉匣记》十二种时辰占那一句；《臞仙肘后神枢》有同一征兆的，另列一段。
 * - 《玉匣记》杂占篇：docs/knowledge/minsu/B018-玉匣记-杂占与星命.md:69–73（表 zhanyanData.ts，由 B018-zazhan.json 生成；整理本段 1909–1992）；
 *   鸦鸣鹊噪方向（叩齿念「乾元亨利贞」转凶为吉）：同文件:71，维基文库本 sources/text/yuxiaji.wikisource-r2637999.wiki:3768–3774。
 * - 《臞仙肘后神枢》下卷：占鸦鸣方位时辰 docs/knowledge/zeri/B079-下卷-合婚通天和天倪.md:871–897（B079-tongtian.json `ya_ming`）；
 *   身体动觉（左右目瞤、心动不乐、鼻酸耳鸣、足下瞤）同文件:1113–1137，四季振动（夏左右耳鸣）B079-hetianni.json `四季振动_p41`。
 *   《臞仙》见怪（十二支日、建除、五色怪）不对应这十二种征兆，未收；「神光去」与舌动、颊动、脐瞤等相配的几条（子弑父母之类）也不对应，未收。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。占卜类，只列书上的说法。
 */
import { SHICHEN, YAMING, YAMING_COLS } from './zhanyanData';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';

/** 十二种征兆（书上的名字）和白话；分左右的两种给左右两句。 */
export const SIGNS: { key: string; plain: string; lr?: [string, string] }[] = [
  { key: '眼跳', plain: '眼皮跳', lr: ['左眼跳', '右眼跳'] },
  { key: '耳鸣', plain: '耳朵嗡嗡响', lr: ['左耳鸣', '右耳鸣'] },
  { key: '耳热', plain: '耳朵发烫' },
  { key: '面热', plain: '脸上发热' },
  { key: '嚏喷', plain: '打喷嚏' },
  { key: '肉颤', plain: '身上肉跳' },
  { key: '心惊', plain: '心里忽然一惊' },
  { key: '鹊噪', plain: '喜鹊叫' },
  { key: '犬嚎', plain: '狗嚎叫' },
  { key: '釜鸣', plain: '锅自己响' },
  { key: '火逸', plain: '' },
  { key: '衣留', plain: '' },
];
if (SIGNS.length !== 12 || SIGNS.some((s) => !SHICHEN[s.key])) throw new Error('征兆与《玉匣记》十二种对不上');

/** 下拉里只写白话（窄屏放得下，「眼跳（眼皮跳）」重复）；没有白话的写原名。 */
export const signLabel = (k: string) => SIGNS.find((x) => x.key === k)?.plain || k;

/** 《臞仙肘后神枢》与这一征兆相当的几条：[书上的话, 白话]。 */
const QUXIAN: Record<string, [string, string][]> = {
  眼跳: [['左目瞤，为他人事；右目瞤，为自己事', '左眼跳是别人的事，右眼跳是自己的事。']],
  耳鸣: [
    ['夏，南方火旺，左右耳鸣，御寇有功', '夏天左右耳鸣，书说遇事能胜过对头。'],
    ['鼻酸、耳鸣，为忧怪至；急探取目验，如神光在者，其处亦得', '鼻子发酸又耳鸣，书说有烦心事来；用手掩目，眼前还见得到光，就无妨。'],
  ],
  心惊: [['心动不乐，须防备上下卒怨争忿之事', '心里不安、不痛快，书说要留意家里上下因小事起争执，和气些就好。']],
  肉颤: [['左足下瞤，私事；心动、右足下瞤，公事', '左脚下面肉跳是私事，心慌又右脚下面肉跳是公事。']],
};

export interface Zhan {
  key: string;
  zhi: string;
  /** 《玉匣记》这一格原句 */
  yxj: string;
  /** 分左右的拆成两句 */
  lr?: [string, string][];
  quxian: [string, string][];
  /** 鹊噪：《臞仙》占鸦鸣这一时段八方所主；不在寅到酉时为 null */
  yaming?: { col: string; rows: [string, string][] } | null;
  /** 句中有凶、灾、讼、病之类重话 */
  heavy: boolean;
}

export function zhanyan(key: string, zhi: string): Zhan {
  const i = ZHI.indexOf(zhi);
  const row = SHICHEN[key];
  if (!row || i < 0 || zhi.length !== 1) throw new Error(`征兆或时辰不对：${key} ${zhi}`);
  const yxj = row[i];
  const s = SIGNS.find((x) => x.key === key)!;
  const lr = s.lr && (yxj.replace(/。$/, '').split(/[，、](?=右)/).map((t, k) => [s.lr![k], t.replace(/^[左右]/, '')]) as [string, string][]);
  const col = YAMING_COLS.findIndex((c) => c.includes(zhi));
  return {
    key, zhi, yxj, lr,
    quxian: QUXIAN[key] ?? [],
    yaming: key === '鹊噪' ? (col < 0 ? null : { col: YAMING_COLS[col], rows: Object.entries(YAMING).map(([fang, v]) => [fang, v[col].replace('□', '')]) }) : undefined,
    heavy: /凶|灾|讼|病|祸|破财|失财|官事|官非|官词|恶|惊恐|坎坷|疾/.test(yxj),
  };
}

/** 这一征兆十二个时辰的全部原句。 */
export const dayRow = (key: string) => [...ZHI].map((z, i) => [z, SHICHEN[key][i]] as [string, string]);

/**
 * 书上的词换成白话（页面上的一句话用；原句在收起的表里）。按先长后短的次序换。
 * 重话说得平和（创始人 2026-12-16「注意措辞」）：词讼、官事→口舌是非，凶事→不顺的事，说家人「外心」的→夫妻多体谅；意思不改，原句在收起的表里。
 */
const PLAIN: [RegExp, string][] = [
  [/官事有理/g, '有争执也占理'], [/官事消散/g, '是非化解'],
  [/(官非|官)?(争讼|词讼)?口舌(是非|词议|争斗)?|(官非|官)?(词讼|争讼)|官事|官非|官词/g, '口舌是非'],
  [/宜相争、见官、火灾事/g, '争执是非，小心火烛'],
  [/妻有外心，烦闷之事/g, '夫妻之间多体谅，免生烦闷'], [/女人外心男无凶事/g, '夫妻之间多体谅，没有大事'], [/女心向外/g, '夫妻之间多体谅'],
  [/忧心、损男小口、灾/g, '家中男孩多照看，小心病痛'], [/家宅有小口之忧/g, '家里孩子多照看'],
  [/家宅凶、怪事/g, '家宅不安'], [/家门祸事至/g, '家里要防意外'], [/血光之灾/g, '小心磕碰'], [/化凶为吉/g, '能逢凶化吉'],
  [/恶事临门则凶/g, '不顺的事上门'], [/恶人/g, '小人'], [/凶恶临身/g, '不顺的事'], [/因财起祸事/g, '因钱财生事'], [/凶事、变报之兆/g, '不顺的事、突然的消息'],
  [/忧心、见得理之兆/g, '有烦心事，终会占理'], [/妇人不时争斗/g, '家里口角'], [/六畜不见之事/g, '家里养的牲畜走失'], [/忧闷忧心/g, '烦心'],
  [/(凶祸|凶事|祸事)(之事)?/g, '不顺的事'], [/失财物/g, '丢失财物'], [/自?失财/g, '破财'], [/有人悲/g, '身边人伤心'],
  [/[，、]?(占身)?(大凶|大不吉利)/g, ''], [/占身/g, ''], [/身?疾病/g, '身体不适'], [/忧灾/g, '忧心'], [/坎坷不临之事/g, '不顺的事'],
  [/夜梦惊恐/g, '夜里多梦'], [/酒食不利/g, '饭局少去'], [/损害事/g, '损失'],
  [/酒食|饮食/g, '吃请'], [/财帛/g, '钱财'], [/六畜/g, '家里养的牲畜'],
  [/小口/g, '小孩'], [/妇人|阴人/g, '女人'], [/行人/g, '出门的人'], [/远人/g, '远方的人'], [/高人/g, '高明的人'], [/僧道/g, '僧人道士'],
  [/坎坷/g, '不顺'], [/亨通/g, '顺利'], [/之事|之兆/g, '的事'], [/责人/g, '人来责怪'], [/友思/g, '朋友想念'], [/女思/g, '女人想念'], [/至/g, '来'],
  [/^又?主有/, '会有'], [/又主有?/g, '又会有'], [/^主/, ''], [/[。．]$/, ''], [/[。．]/g, '，'],
];
export const plainOf = (s: string) => PLAIN.reduce((t, [a, b]) => t.replace(a, b), s);
/** 页面上那一句：偏凶的说成「留心……」，已经是叮嘱口气的不再加。 */
export function calmOf(s: string) {
  const t = plainOf(s);
  if (toneOf(s) !== 'xiong' || /小心|留心|体谅|照看|要防|少去|占理/.test(t)) return t;
  return `留心${t.replace(/^(会有|有)/, '').replace(/[，、]不利$/, '')}`;
}

/** 一句话偏吉、偏凶还是平常：有重话又没有吉话的算凶，有吉话没重话的算吉，其余（两样都有、都没有）算平常。 */
export function toneOf(s: string): 'ji' | 'xiong' | 'ping' {
  const bad = /凶|灾|讼|病|祸|破财|失财|官事|官非|官词|恶|惊恐|坎坷|疾|口舌|争|责|忧|烦恼|损|悲|不见|外心|不吉|不利/.test(s) && !/化凶为吉|解之则吉|反得吉利|不妨/.test(s);
  const good = /吉|喜|得财|进财|聚财|财利|财来|有财|亨通|福|贵人|酒食|饮食|宴|客|亲来|远人来|相见|相逢|和合|思念|友思|人思/.test(s.replace(/不吉|不利/g, ''));
  return bad && !good ? 'xiong' : good && !bad ? 'ji' : 'ping';
}
