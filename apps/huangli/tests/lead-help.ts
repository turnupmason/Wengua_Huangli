/** 今日页首句：没填生日、没说过话时那一句。页面上由 LeadSay 挑、AlmanacLeaf 接大事那半句，这里照样拼。 */
import { EVENT_LIST, showLabel, type AlmanacLeafData } from '../src/domain/almanacShared';
import { mineDays } from '../src/domain/digest';
import { shopDay, type Home } from '../src/domain/homeSay';
import { leafDay } from '../src/domain/leafDay';
import { goodYi } from '../src/domain/plain';
import { talkOf } from '../src/domain/talk';
import { leadLine } from '../src/domain/todayLead';

const ID = new Map(EVENT_LIST.map((e) => [showLabel(e.label), e.id]));
export function dayLead(f: AlmanacLeafData, o: { tiers?: AlmanacLeafData['tiers']; home?: Home; me?: string } = {}): string {
  const tiers = o.tiers ?? f.tiers, home = o.home ?? { days: [] };
  const x = mineDays([leafDay(f)], (_d, l) => tiers?.[ID.get(l)!], home)[0];
  return leadLine(talkOf(x, undefined, [], { who: o.me, yue: home.yue?.(f.date), preg: home.preg?.(f.date), shop: shopDay(home, f.date) }), f, goodYi(f.yi, tiers), tiers, '今天', { home });
}
