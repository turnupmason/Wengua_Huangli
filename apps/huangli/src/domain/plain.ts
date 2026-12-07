/**
 * 判语的白话（创始人 2026-12-06：「写的东西看不懂，是不是直接古籍抓出来的」）。
 * 服务器给的综合依据与《玉匣记》判语是原文或术语；这里译成一般人看得懂的话，原文另在「看原文」里照列。
 */
import type { AlmanacZonghe } from './almanacShared';

const BOOK: Record<string, string> = { 玉匣记: '《玉匣记》', 协纪辨方书: '《协纪辨方书》', 诹吉便览: '《诹吉便览》', 鳌头通书: '《鳌头通书》' };
const bookName = (s: string) => (s.startsWith('臞仙') ? `《臞仙肘后神枢》${s.slice(2)}` : BOOK[s] ?? s);

/** 九星值日（《玉匣记》金符经）白话。 */
const STAR: Record<string, string> = {
  妖星: '凶星。旧说上任、嫁娶、盖房、开店、搬家、入宅碰上它，一年内家人有灾、惹官司、失盗、家产败退',
  惑星: '凶星。旧说修造、嫁娶、搬家、上任、开店、安葬碰上它，一年内诸事衰败',
  禾刀: '凶星。旧说上任、修造、盖房、嫁娶、搬家、开店碰上它，一年内有疾病、丧事、血光之灾',
  卜木: '凶星。旧说修造、嫁娶、搬家、开店、安葬碰上它，三年内有惊吓、口舌是非、破财，诸事衰败',
  角己: '凶星。旧说修造、嫁娶、搬家、开店、安葬、上任碰上它，两年内有失盗、家业败退',
  立早: '凶星。旧说修造、嫁娶、开店、上任碰上它，一年内家人离散、做事不顺',
  煞贡: '吉星，能化解凶神。旧说做大事碰上它，三年内升官或添田宅',
  直星: '吉星，能化解凶神。旧说三年内有喜事、生财',
  人专: '吉星，能化解凶神。旧说三年内升官、发财',
};

/** 《玉匣记》一条判语的白话（认不出的照原样）。 */
export function plainYxj(s: string): string {
  let m = /^(\S+?)日不在《(.+)》之列$/.exec(s);
  if (m) return `这天（${m[1]}日）不在《玉匣记》「${m[2]}」的名单里`;
  m = /^(\S+?)日在《(.+)》之列$/.exec(s);
  if (m) return `这天（${m[1]}日）在《玉匣记》「${m[2]}」的名单里`;
  m = /^九星值(\S{2})(：|，能解诸凶)/.exec(s);
  if (m) return `当天值日的九星是「${m[1]}」：${STAR[m[1]] ?? s}`;
  m = /^(\S)日，(.+)所忌$/.exec(s);
  if (m) return `今天是「${m[1]}」日，《玉匣记》「${m[2]}」说这种日子不宜`;
  m = /^(\S)日，正合所宜$/.exec(s);
  if (m) return `今天是「${m[1]}」日，正是《玉匣记》说适合的日子`;
  if (s === '月破（破日）') return '今天是月破日（与本月相冲），诸事不宜';
  if (s === '月忌日') return '今天是月忌日（每月初五、十四、二十三），旧说诸事不宜';
  if (s === '杨公忌日') return '今天是杨公忌日（一年十三个大凶日），旧说诸事不宜';
  return s;
}

const shortBook = (s: string) => bookName(s).replace(/（.*）$/, '');
const names = (xs: string[]) => xs.map(shortBook).join('、');

/** 一句话：几部古书说可以、几部说不宜。 */
export function plainVotes(z: Pick<AlmanacZonghe, 'yes' | 'no'>): string {
  const [y, n] = [z.yes.length, z.no.length];
  if (!n) return `参与比较的 ${y} 部古书都说可以`;
  if (!y) return `参与比较的 ${n} 部古书都说不宜`;
  if (n <= y) return `${y} 部古书说可以，${n === 1 ? '只有' : ''}${names(z.no)}说不宜`;
  return `${n} 部古书说不宜，${y === 1 ? '只有' : ''}${names(z.yes)}说可以`;
}

const HH: Record<string, string> = { 黄道: '是黄道吉日', 黑道: '是黑道日（不太吉利）', 可用: '属于「可用」的日子（中等偏吉）', 不宜: '属于「不宜」的日子' };

/** 五家综合的白话：一句结论，加几句其他依据（都写成完整的话）。 */
export function plainZonghe(z: AlmanacZonghe): { summary: string; lines: string[] } {
  const lines: string[] = [];
  for (const w of z.why.slice(1)) {
    let m: RegExpExecArray | null;
    if (w.startsWith('协纪宜忌等第：不在表内')) continue; // 没有扣分项，不必说
    if ((m = /^协纪宜忌等第：(\S+?)（(.+)）$/.exec(w)))
      lines.push(m[2] === '诸事不宜' ? '《协纪辨方书》写明今天「诸事不宜」' : `《协纪辨方书》把日子分成六等（上、上次、中、中次、下、下下），今天因为碰上${m[2]}，只排到「${m[1]}」`);
    else if ((m = /^大吉神：(.+)$/.exec(w))) lines.push(`今天有${m[1]}，旧说这是能化解凶神的大吉神`);
    else if ((m = /^协纪吉神 (\d+)、凶神 (\d+)$/.exec(w))) {
      const [a, b] = [Number(m[1]), Number(m[2])];
      lines.push(`《协纪辨方书》记今天有吉神 ${a} 个、凶神 ${b} 个，${a > b ? '吉神多' : a < b ? '凶神多' : '一样多'}`);
    } else if ((m = /^(黄道|黑道|可用|不宜)(?:，(\S)(\S)(\S)（(吉|凶)）)?$/.exec(w))) {
      lines.push(`按传统的黄道黑道算，今天${HH[m[1]]}`);
      if (m[2]) lines.push(`这天值日的星宿是${m[2]}宿（${m[2]}${m[3]}${m[4]}），旧说${m[5] === '吉' ? '吉利' : '不吉'}`);
    } else lines.push(w);
  }
  return { summary: plainVotes(z), lines };
}

/** 「留意」一条的白话：去掉内部用语。 */
export function plainCaution(s: string): string {
  if (s.startsWith('黑道日')) return s.replace(/^黑道日/, '今天是黑道日（不太吉利）');
  const m = /^(\S+?日)：(.+?)；本口径从《玉匣记》，只作提醒$/.exec(s);
  if (m) return `今天是${m[1]}：${m[2]}`;
  return s.replace(/；本口径从《玉匣记》，只作提醒$/, '');
}
