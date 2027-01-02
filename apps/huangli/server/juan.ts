/**
 * 核对单上每一票出自哪一卷、哪一章（创始人 2027-01-02「把卷名章节写到核对单上」）。
 * 放在 zonghe 里：交节前按上个月那份（jieOld）、定稿快照都跟着走。只给出日课（pro），别的页面不发。
 * 卷次依据：《协纪》月表卷二十（正月）至三十一（十二月），《鳌头》逐日宜忌卷六，《臞仙》下卷神机鬼藏章，
 * 《历学会通》据《古今图书集成》选择汇考五，《董公》《诹吉》不分卷（docs/knowledge/zeri/）。
 */
import type { AlmanacJudgedData, AlmanacZonghe, EventId } from '../src/domain/almanacShared';
import { ruleOf } from '../src/domain/almanacShared';
import { duizhaoOf } from './duizhao';
import { dayFacts, EVENTS, jieInHours, oldMonthFacts, type DayFacts } from './yuxiaji';

const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const MONTH = (n: number) => (n === 1 ? '正月' : `${CN[n]}月`);
const JUAN_XIEJI = ['', '二十', '二十一', '二十二', '二十三', '二十四', '二十五', '二十六', '二十七', '二十八', '二十九', '三十', '三十一'];

export function juanOf(event: EventId, f: DayFacts, z: Pick<AlmanacZonghe, 'yes' | 'no' | 'slot'>): { yes: string[]; no: string[] } {
  const rule = ruleOf(event);
  const dz = duizhaoOf(f.date, rule, f);
  const m = MONTH(f.monthNo);
  const said = (id: string) => {
    const h = dz.books.find((b) => b.id === id)?.hits ?? [];
    return h.length ? `「${h.join('、').replace(/^干支细判：/, '').replace(/。$/, '')}」` : '';
  };
  const at = (name: string): string => {
    if (name === '玉匣记') {
      const sec = rule === 'jiaqu' ? '嫁娶吉日' : (EVENTS.find((e) => e.id === rule)?.section ?? '').replace(/（《[^》]+》）$/, '');
      if (!z.slot) return `《玉匣记》「${sec}」`;
      const vol = /卷[一二三四五六七八九十]+/.exec(EVENTS.find((e) => e.id === rule)?.listQuote ?? '')?.[0] ?? '';
      return `《${z.slot}》${vol}「${sec}」`;
    }
    if (name === '协纪辨方书') {
      const h = dz.books.find((b) => b.id === 'xieji')?.hits ?? [];
      // 卷三十五逐事吉日表列了这天的，按那一卷写
      return /逐月.*吉日/.test(h[0] ?? '') ? `《协纪辨方书》卷三十五${said('xieji')}` : `《协纪辨方书》卷${JUAN_XIEJI[f.monthNo]}（${m}）${f.ganzhi}日${said('xieji')}`;
    }
    if (name === '诹吉便览') return `《诹吉便览》${m}${f.ganzhi}日${said('zhuji')}`;
    if (name === '鳌头通书') return /剃头篇/.test(said('aotou')) ? `《鳌头通书》卷三「小儿剃头」` : `《鳌头通书》卷六（${m}）${f.ganzhi}日${said('aotou')}`;
    if (name.startsWith('臞仙')) return `《臞仙肘后神枢》下卷「神机鬼藏」，${m}${f.ganzhi}日，${/（(.+)）/.exec(name)?.[1] ?? ''}`;
    if (name === '董公选择日要览') return `《董公选择日要览》${m}${f.jianchu}日${said('dong')}`;
    if (name === '历学会通') return `《历学会通》（《古今图书集成》选择汇考五），${m}${f.ganzhi}日${said('lixue')}`;
    return `《${name}》`;
  };
  return { yes: z.yes.map(at), no: z.no.map(at) };
}

/** 一天的判语加上卷名、章节；交节前那份按上个月查。 */
export function withJuan(d: AlmanacJudgedData, event: EventId): AlmanacJudgedData {
  if (!d.zonghe) return d;
  const f = dayFacts(d.date);
  const jie = d.jieOld && jieInHours(d.date);
  return {
    ...d,
    zonghe: { ...d.zonghe, juan: juanOf(event, f, d.zonghe) },
    ...(d.jieOld && jie ? { jieOld: { ...d.jieOld, zonghe: { ...d.jieOld.zonghe, juan: juanOf(event, oldMonthFacts(f, jie.name), d.jieOld.zonghe) } } } : {}),
  };
}
