/**
 * 解梦头一屏只有两种：整句每一段都认得、没有剩下的话，才替人说整句（dreamSure）；其余照书一样一样说（dreamBook.ts），再问醒来是什么感觉。
 * 感觉的答话只跟感觉和结局走，不提梦里具体的事。都是平常心理话，不是书里原文。
 */
import { flat, type Theme } from './dreamPlain';
import { FALL, SAFE, turnOf } from './dreamSits';
import { STOP, WEST_STOP } from './dream';
import { GONE, bookItems, bookPick, type BookItem } from './dreamBook';
import { cutAfter } from './cutAfter';
import type { FeelId } from './myDreams';
export * from './dreamPlain';
export type { BookItem } from './dreamBook';

const SAID: [FeelId, RegExp][] = [
  ['ease', /松了?(?:一)?口气|放心了|踏实了|(?:还好|幸好)是(?:个)?梦|庆幸/], ['mad', /气(?:死|醒|坏|炸|得|的)|生气|委屈|憋屈|窝火|想(?:打|揍|骂)/], ['sad', /难过|哭醒|哭了|(?:枕头|眼睛)[^，]{0,4}湿|伤心|失落|怅然|空落落|舍不得|心酸/],
  ['fear', /吓(?:醒|死|坏|得|的|了|哭)|害怕|好怕|心慌|(?:心|人)[^，]{0,3}慌|一身(?:冷)?汗|瘆/], ['glad', /高兴|开心|笑醒|美滋滋|乐(?:死|醒|呵|坏)|爽/],
];
/** 他自己已经说了醒来、当时的感觉：替他先选上，还能改。 */
export const feelSaid = (q: string): FeelId | '' => { const t = q.replace(/,/g, '，').replace(/(?:不|没|没有|别)(?:觉得)?(?:害怕|怕|高兴|开心|难过|生气)/g, ''); let at = -1, got: FeelId | '' = ''; for (const [f, re] of SAID) for (const m of t.matchAll(new RegExp(re, 'g'))) if (m.index > at) { at = m.index; got = f; } return got; };

/** 不算没认的话：代词、虚字、时候、量词。 */
const LOOSE = /不知道|怎么|突然|忽然|后来|然后|结果|最后|于是|自己|我们|我家|昨晚|昨天|晚上|半夜|今天|早上|一直|有点|特别|非常|好像|还有|时候|醒来|醒了|吓醒|做梦|梦里|[我你他她它们的了着过在是有个一两几这那就又都还也很好把被给到去来说和跟里上下中呢啊呀嘛吧吗哦嗯得地大小老新只条头颗位件张]/g;
/** 整句都认得：摆出来的那一两样把写的话全盖住，没有剩下没认的实词，也没有前后打架。宁可少。 */
export function dreamSure(ran: string, whole: string, l: Theme[]): boolean {
  if (!l.length) return false;
  const full = flat(whole).replace(/梦[见到]/g, '，'), turn = l.find((x) => x.t === FALL || x.t === SAFE), lead = /^，*/.exec(full)![0].length, how = turn && turnOf(full.slice(lead));
  // 有转折的：结局要写得明明白白，前后最多三小段；没转折的，对上的字不能跨着逗号拼
  if (turn ? !how || how.loose || endOf(whole) !== (turn.t === SAFE ? 'good' : 'bad') || full.split(/[，。,；;！!？?]+/).filter((x) => x.length > 1).length > 3 : l.some((x) => /[，。；！？]/.test(x.hit))) return false;
  const left = [...full];
  for (const x of l) { const i = full.indexOf(x.hit, x.at), a = x === turn && how ? lead + how.from : i < 0 ? x.at : i, z = x === turn && how ? lead + how.end : a + x.hit.length; left.fill('，', a, z); }
  const said = (t: string) => t.replace(LOOSE, '').replace(/[^\p{Script=Han}A-Za-z]/gu, '');
  if (said(left.join(''))) return false;
  // 去掉的「醒来、真事」那半句里还说了别的，也不算全认得
  const f = feelSaid(ran);
  return !f && said(flat(ran).replace(/梦[见到]/g, '')).length <= said(full).length + 2;
}

/** 照书说的几样：list 头一屏摆的，all 全部。 */
export function bookSay(whole: string, l: Theme[] = [], ran = ''): { list: BookItem[]; all: BookItem[] } {
  const at = (q: string) => bookItems(q, [...STOP, ...WEST_STOP]);
  let t = flat(whole), all = at(t);
  if (!all.length && ran) all = at((t = flat(ran))); // 前半句当成眼下的事去掉了的，回头看原话
  const gone = l.find((x) => x.word.startsWith('过世的'));
  // 「我奶都走五年了」：没写「过世的」，前面也已认出来，先说想念
  if (gone && !all.some((x) => x.row.kind === 'G')) { const who = gone.word.slice(3); all = [{ row: GONE, label: gone.word, say: GONE.say, at: 0, end: 0, weight: 9 }, ...all.filter((x) => !x.label.includes(who) && !who.includes(x.label))]; }
  const g = all.find((x) => x.row.kind === 'G');
  if (g) all = all.filter((x) => x === g || x.row.kind !== 'P' || ![...x.label].some((c) => /[爸妈爷奶哥姐弟妹舅叔姑公婆姥外伯父母]/.test(c) && g.label.includes(c))); // 同一个人不列两遍
  if (gone || all.some((x) => x.row.kind === 'G')) all = all.filter((x) => x.row.key !== '死' && x.row.key !== '葬礼'); // 说的是人早已不在，不是梦里出的事
  return { all, list: bookPick(all, t.length + 1) };
}
export const bookHead = (n: number) => (n > 1 ? '你梦里有这几样' : n ? '你梦里有这一样' : '没看懂这个梦，换种说法试试，比如「梦见掉牙」');

/** 结局：只在写得明明白白的时候用；拿不准算没说。看最后一小段。 */
const GOOD = /稳稳|找(?:到了|回来了?|着了)|失而复得|没(?:摔着|受伤|烧[着到坏]|一?点?事了?$|塌|丢)|都没事|又(?:好|活)了|说开了|和好|好好的|得救|救(?:了|上来|下来|出来)|接住|躲(?:开|过)|赶上了|修好|粘[好牢]|虚惊|一分没少|活过来|停住了|回来了$|抱住了?我|考上了|通过了|放心了|安全(?:了|落地|到)/;
const BAD = /假的|碎了|没了$|丢了|不见了|空的$|断了|输了|塌了|掉(?:下去|进)|被抓|死了|作废|分手|没赶上|再也|来不及|没人(?:来|理|应|信)|就走了|头也不?没?回/;
export function endOf(whole: string): 'good' | 'bad' | 'none' {
  const last = flat(whole).split(/[，。,；;！!？?]/).filter((x) => x.length > 1).at(-1) ?? '', g = GOOD.test(last), b = BAD.test(last);
  return g === b ? 'none' : /(?:没|不|以为|差点)[^，]{0,2}$/.test(last.slice(0, last.search(g ? GOOD : BAD))) ? 'none' : g ? 'good' : 'bad';
}
/** 感觉 × 结局：头一句当小标题，最后一句是能做的事。 */
const SAY: Record<FeelId, Record<'good' | 'bad' | 'none', string>> = {
  ease: {
    good: '梦里好了，心也跟着落了地。这一下松快是真的，多半是最近有件悬着的事，你其实很想它有个着落。',
    bad: '梦里不顺，醒来反倒松了口气。知道是梦，心就放下了：最坏的样子在梦里过了一遍，白天就没那么吓人了。',
    none: '松了口气，说明心里原先提着一口气。那口气多半是最近攒下来的，梦里放掉了一些，是好事。',
  },
  glad: {
    good: '梦里好，醒来也高兴，这个梦就好好收着。高兴不用找理由，也不用担心它是反的。',
    bad: '梦里不太顺，你醒来还是高兴，这份底气是你自己的。同一件事，放在从前也许会难受，现在不当回事了。',
    none: '醒来是高兴的，这份高兴就是这个梦留给你的。它说的多半是你喜欢什么、盼着什么，不用再往深里猜。',
  },
  fear: {
    good: '梦里后来好了，你还是怕，那是前面吓着了，身子还没缓过来。心跳得快、手心出汗都平常，过一会儿就下去了。',
    bad: '梦停在难受的地方，醒来会怕，很平常。梦不是预告，它多半是把最近的担心放大了给你看。',
    none: '怕是真的，梦里的事不是真的。这种怕多半和最近的累、最近的担心有关，说出来就会小一点。',
  },
  sad: {
    good: '梦里是好的，醒来却难过，多半是醒来那一下，又想起了眼前。能梦见好的，说明心里还留着它的位置。',
    bad: '梦里没留住，醒来会难过，说明你在乎。难过不用急着赶走，让它待一会儿，自己会淡。',
    none: '难过是心里软的地方被碰了一下。平时忙着，顾不上，夜里它才出来。不是你不够坚强。',
  },
  mad: {
    good: '梦里后来好了，气却没消。你在意的多半不是结果，是当时没人顾着你的感受。',
    bad: '梦里不痛快，醒来还憋着，这口气多半白天就有了。生气不是坏事，它在告诉你哪里越了界。',
    none: '醒来还有气，多半是平时让了、忍了，没说出来。梦里的人和事不用当真，这口气可以当真。',
  },
  none: {
    good: '说不上来也没关系。梦里后来是好的，就当看了一场收尾不错的戏，不用非找出个意思。',
    bad: '说不上来，常常是心里有好几样感觉搅在一起。不用急着分清，今天留意一下，哪一刻又想起它，那一刻的心情多半就是。',
    none: '说不上来很平常。多数梦是白天的零碎，夜里拼到了一块，醒来只剩个影子，不用替它找意思。',
  },
};
const DO: Record<FeelId, string> = {
  ease: '趁这股松快，把一直拖着的那件小事办了。', glad: '把这份高兴跟一个人说说，或者写下来留着。', fear: '喝口水，开盏灯，看看身边熟悉的东西；还怕，就找个人说说这个梦。',
  sad: '今天对自己好一点，想找谁说说话，就发句话过去。', mad: '把最憋屈的那句写在纸上，先不发；下午再看，还想说就好好说。', none: '记一句「梦见什么、那天忙什么」，要是同一个梦再来，对着看就明白了。',
};
export function feelSay(f: FeelId, whole: string): { head: string; say: string; todo: string } {
  const [head, ...more] = cutAfter(SAY[f][endOf(whole)], '。');
  return { head: head.replace(/。$/, ''), say: more.join(''), todo: DO[f] };
}
