/** 今日页首句：没填生日、没说过话时那一句。页面上由 LeadSay 挑、AlmanacLeaf 接大事那半句，这里照样拼。 */
import { EVENT_LIST, showLabel, type AlmanacLeafData } from '../src/domain/almanacShared';
import { mineDays, onDay } from '../src/domain/digest';
import { shopDay, type Home } from '../src/domain/homeSay';
import { leafDay } from '../src/domain/leafDay';
import { goodYi } from '../src/domain/plain';
import { headShort, LINE } from '../src/domain/remind';
import { talkOf, type Talk } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';

const ID = new Map(EVENT_LIST.map((e) => [showLabel(e.label), e.id]));
export function dayLead(f: AlmanacLeafData, o: { tiers?: AlmanacLeafData['tiers']; home?: Home; me?: string } = {}): string {
  const tiers = o.tiers ?? f.tiers, home = o.home ?? { days: [] };
  const x = mineDays([leafDay(f)], (_d, l) => tiers?.[ID.get(l)!], home)[0];
  return leadLine(talkOf(x, undefined, { who: o.me, yue: home.yue?.(f.date), preg: home.preg?.(f.date), quiet: !!home.mourn?.(f.date), shop: shopDay(home, f.date) }), f, goodYi(f.yi, tiers), tiers, '今天', { home });
}

/**
 * 手机上那条和首页是不是同一句：一条四十五个字（r35h-1），头一句照原样，或只说到冒号；有那个问题的晚上不带「大事另挑日子」，只有小事可说的先说「明天照常过」；
 * 和别的并成一条、后面跟着那个问题的，连短的也放不下才不说。
 */
export const rungSame = (body: string, t: Pick<Talk, 'brief'>, day: string): boolean => {
  const head = /^[^。？！]+[。？！]/.exec(onDay(t.brief, day))?.[0] ?? '', short = headShort(head);
  return body.includes(head) || body.includes(short) || body.includes(head.replace('；大事另挑日子', '')) || (day === '明天' && /明天(照常过|平常事照做|和平常一样过)，/.test(body)) || body.length + short.length > LINE;
};
