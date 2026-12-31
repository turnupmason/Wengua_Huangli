import { folkGo, graveWait, tuneShan } from '../domain/calendarShare';
import { bjLocal, URGENT_SANG, sujiNames, tierOf, type EventId } from '../domain/almanacShared';
import { FEN_ZUO, hunLax, hunPlain, mildHun, minnanJi } from '../domain/plain';
import { isEve } from '../domain/nearBest';
import { dayOnly, dayTags, fewSay, roadFlat, roadLate } from '../domain/rank';
import { ZANG_EVENTS } from '../services/pickArgs';
import type { YearAnswer } from '../services/api';
import { FoldEnd, WEEK, dayYear, verdictOf, weekday } from './common';
import { holText, lateOf, md, oneHead, yearWhyPlain, type HolOf, type Judged } from './PickView';
import { tidy } from './tidy';
import { scrollBehavior } from './motion';

interface YearResultsProps {
  cert?: boolean;
  data: YearAnswer;
  all: Judged[];
  days: Judged[];
  event: EventId;
  today: string;
  label: string;
  span: string;
  wkWord: string;
  weekend: boolean;
  hol?: HolOf;
  tw: boolean;
  place?: string;
  onPick: (d: string) => void;
  fix: (ds: Judged[]) => Judged[];
}

/** 展开全年才需要的分级、周末例外与逐日说明。 */
export function YearResults({ cert, data, all, days, event, today, label, span, wkWord, weekend, hol, tw, place, onPick, fix }: YearResultsProps) {
  const isWk = (d: string) => weekday(d) === 0 || weekday(d) === 6;
  // 第五轮 F-01、F-04、F-06：交节以后才能用、鬼月中元、归忌往亡，全年列表也标
  const rowV = (d: Judged) => (roadFlat(d, event) ? verdictOf(d, event) : lateOf(d) ? `${tierOf(d)}，但${dayOnly(lateOf(d))}` /* 和下面各行一个写法：「白天只有」（盲审七 y33f-9） */ : verdictOf(d));
  // 2026-12-17：同一等级的说法只在第一行出现，后面的行看右边标签
  const firstV = (xs: Judged[], d: Judged, k: number) => (lateOf(d) || xs.findIndex((x) => tierOf(x) === tierOf(d) && !lateOf(x)) === k ? rowV(d) : '');
  // 钟点和按月的单子一个写法；换哪天这里不逐行点名，单子上都有（盲审六 x33m-L9、L10）
  const hourShort = (d: Judged) => { const back = /^＃.*可退一步用\S时（(\d+–\d+ 点)/.exec(d.few ?? ''); return back ? `好钟点都和新人不太合，非用这天的挑 ${back[1]}` : fewSay(d, days, md, event); };
  const y0 = days.map((d) => d.date).sort()[0]?.slice(0, 4);
  // 第八轮 U2④：分隔的「·」跟前一段走（前面不断行空格），不落在行尾
  const rowNote = (d: Judged) => [roadFlat(d, event) && bjLocal(roadLate(d.cautions), d.date), cert ? '' : hourShort(d) /* 第十轮复测 p13-2：领证不提接亲的时辰 */, ...dayTags(d), !cert && minnanJi(d.cautions) && '闽台通书另有忌' /* 和按月的单子同一标记（盲审三 t03m-5） */].filter(Boolean).join('；') || undefined; // 审图 2026-12-21：几条不同的理由用「；」隔开（原「、」把「另挑一天、中元节」「酉时（…）、忌回家的日子」连成一串） // 第八轮第二轮 pick#17
  const row = (d: { date: string; lunarLabel?: string }, v: string, tier: string, note?: string, /** 上面有月份、年份的小标题 */ grouped = false) => (
    <li key={d.date}>
      <button type="button" onClick={() => onPick(d.date)}>
        <span className="d"><b>{tidy(`${Number(d.date.slice(5, 7))}月${Number(d.date.slice(8))}日`)}</b><small className={isWk(d.date) ? 'is-wk' : undefined}>{tidy(`周${WEEK[weekday(d.date)]}`)}</small></span>
        <span className="t">
          {v && <b className="v">{tidy(v)}</b>}
          <small>{tidy([!grouped && d.date.slice(0, 4) !== y0 && `${d.date.slice(0, 4)}年`, d.lunarLabel && `农历${d.lunarLabel}`, isEve(d.date) && '除夕', hol?.(d.date) && holText(d.date, hol(d.date)!, tw)].filter(Boolean).join('，'))}{note && <><span className="sr">，</span><span className="alm-row">{tidy((/都和新人不合/.test(v) ? note.replace('好钟点都和新人不太合，', '') : note).replace(/农历七月（鬼月）/, '鬼月'))}</span></>}</small>{/* 走查 2026-12-20：备注另起一行，「·」不落在行尾行首；「农历七月」上面已说 */}
        </span>
        <span className="seals"><em className={`seal ${tier === '上吉' ? 'is-top' : ''}`} data-lv={tier}>{tier}</em></span>
      </button>
    </li>
  );
  const top = days.filter((d) => tierOf(d) !== '平');
  const flat = days.filter((d) => tierOf(d) === '平');
  // 一百多条一条接一条，找不到哪个月：分月写，上头一排月份点了就到（盲审七 y33f-4）
  const long = days.length > 20, twoYear = new Set(days.map((d) => d.date.slice(0, 4))).size > 1;
  const monOf = (d: Judged) => d.date.slice(0, 7), monName = (m: string) => `${m.slice(0, 4) !== y0 ? `${m.slice(0, 4)}年` : ''}${Number(m.slice(5))}月`;
  const rows = (xs: Judged[], key: string) => {
    // 条数不多的不分月，跨了年的按年分（盲审七 y33f-8：年份藏在小字里）
    const li = (d: Judged, k: number) => row(d, firstV(xs, d, k), tierOf(d), rowNote(d), true), gOf = (d: Judged) => (long ? monOf(d) : d.date.slice(0, 4));
    return !long && !twoYear ? <ul>{xs.map(li)}</ul> : [...new Set(xs.map(gOf))].sort().map((m) => <div key={m} data-ym={`${key}${m}`}><h4 className="alm-year-mon">{long ? monName(m) : `${m}年`}<small>{xs.filter((d) => gOf(d) === m).length} 天</small></h4><ul>{xs.map((d, k) => (gOf(d) === m ? li(d, k) : null))}</ul></div>);
  };
  const jump = (box: Element | null, m: string) => (box?.querySelector(`[data-ym="top${m}"]`) ?? box?.querySelector(`[data-ym="flat${m}"]`))?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  const allFlat = all.filter((d) => tierOf(d) === '平').length;
  // 整年降级时，不算那一条的周末（只作参考，实际等级没变；第三轮 F-10）
  const relief = (data.relief?.days ?? []).filter((d) => d.date >= today && isWk(d.date));
  // 婚嫁一个周末都没有时：列出只因一项降等才不能办的周末，写明犯了哪一条（只作展示，1.23.0 F-06）
  // 第四轮 F-28：上面「不算整年那一条」已列过的周末不再列一遍
  const downOne = !all.some((d) => isWk(d.date)) ? (data.downOne ?? []).filter((d) => d.date >= today && !relief.some((x) => x.date === d.date)) : [];
  // 1.25.0（D-0021 第 4、5 点）：12 个月一天都没有时，退一步的几天（只犯整年一条、其余都吉；葬事是不算那几条时不凶的最好几天）
  const tui = fix(data.tuiyibu ?? []).filter((d) => d.date >= today && !d.zonghe?.xz?.veto.some((v) => v.startsWith('上马杀日')));
  const grave = ZANG_EVENTS.has(event);
  const house = (data.relief?.why ?? []).filter((w) => w.startsWith('房子'));
  const hunW = (data.relief?.why ?? []).filter((w) => !w.startsWith('房子')).map((w) => hunPlain(w.replace(/，降一等$/, '')));
  const reliefWhy = {
    // 第六轮 F-44：不再一长句，写成「这两条：丙午年的「年克山家」、丁未年的「阴府太岁」（都是房子坐向和那一年不合）」
    long: [...(house.length ? [`这${house.length > 1 ? `${house.length === 2 ? '两' : house.length}条` : '一条'}：${house.map((w) => { const gz = /（(\S\S)年/.exec(w)?.[1]; const n = /阴府/.test(w) ? '阴府太岁' : /年克/.test(w) ? '年克山家' : '整年那一条'; return gz ? `${gz}年的「${n}」` : `「${n}」`; }).join('、')}（都是${grave ? FEN_ZUO : `${place ?? ''}房子的坐向`}和那一年不合${house.some((w) => /阴府/.test(w)) ? '；「阴府太岁」是按坐向和那一年的天干推的整年忌，各书说法不一' : ''}）`] : []), ...hunW].join('；'),
    short: [...house.map((w) => (/阴府/.test(w) ? '阴府太岁' : /年克/.test(w) ? '年克山家' : '整年那一条')), ...hunW.map((w) => (/婚凶年/.test(w) ? '婚凶年' : /太岁冲/.test(w) ? '太岁冲新人' : '整年那一条'))].filter((x, i, a) => a.indexOf(x) === i).join('、'),
  };
  const reliefN = house.length + hunW.length;
  return (
    <>
      {long && <p className="alm-year-jump" role="group" aria-label="跳到哪个月">{[...new Set(days.map(monOf))].sort().map((m) => <button key={m} type="button" onClick={(e) => jump(e.currentTarget.closest('.alm-year'), m)}>{monName(m)}</button>)}</p>}
      {/^(saomu|libei|gaizang)$/.test(event) && <p className="alm-why-note">{tidy(`清明当天${folkGo(event, '清明')}，不用另挑。`)}</p>}
      <h3>宜{label}的日子（{top.length}）</h3>
      {top.length ? rows(top, 'top') : <p className="alm-why-note">{tidy([span, "里", weekend ? wkWord : '', "没有次吉以上的日子。"])}</p>}
      {(flat.length > 0 || (weekend && allFlat > 0)) && (
        <>
          <h3>可考虑（{flat.length} 天，都有些不足）</h3>
          {flat.length ? rows(flat, 'flat') : <p className="alm-why-note">{tidy([wkWord, "没有可考虑的日子（工作日里有 ", allFlat, " 天，取消「只看", wkWord, "」可见）。"])}</p>}
        </>
      )}
      {relief.length > 0 && (
        <>
          {/* 第五轮 F-78：标题说人话；F-29：「大门朝 X，房子坐的那一方」只说一次；F-35：印章写实际等级 */}
          <h3>如果不算「{reliefWhy.short}」{reliefN > 1 ? `这${reliefN === 2 ? '两' : reliefN}条` : '这一条'}，这些周末可以考虑（只作参考）</h3>{/* fix16 B3-18（y3）：和下面「如果不算这两条」同一说法、同一条数 */}
          <p className="alm-why-note">{tidy(["下面这些周末只犯了", reliefWhy.long, "，括号里是不算这一条时的结论；要不要办，可以请择日师看。"])}</p>
          <ul>{relief.slice(0, 12).map((d) => row(d, `实际：凶（不算这一条时${d.tier}）`, '凶'))}</ul>
        </>
      )}
      {downOne.length > 0 && (
        <>
          <h3>婚嫁降等后为「凶」的周末</h3>
          <p className="alm-why-note">{tidy(`${span}里没有符合条件的周末。下列日期因婚嫁条件降等，实际等级仍是凶。括号里是未计入这些条件时的等级。`)}</p>
          <ul>{downOne.slice(0, 12).map((d) => row(d, `实际：凶（降等前${d.tier}）`, '凶', dayYear(d.why.map(mildHun).join('；'), d.date)))}</ul>
        </>
      )}
      {tui.length > 0 && (
        <>
          <h3>{grave ? `${URGENT_SANG.has(event) ? '丧事不能等' : '等不了的'}：退一步可用的几天` : (event === 'jiaqu' ? '退一步：只犯一条的日子' : '退一步：只犯整年一条的日子')}（等级没有放宽）</h3>
          <p className="alm-why-note">{tidy([grave ? `${span}一天都没有。下面是不算${FEN_ZUO}整年那几条时不凶、离今天最近的几天；${URGENT_SANG.has(event) ? `可以先请师傅看能不能${tuneShan(tui)}，不行的民间常先暂厝，请和师傅商量。` : graveWait(event)}` : `${span}一天都没有。下面这些日子只犯了整年的一条${event === 'jiaqu' ? '（或对新人、长辈不利的月份一条）' : ''}，其余都吉（右边是不算这一条时的等级）。`, "实际等级仍是凶，这是退一步的选择，办不办请自己斟酌，或请择日师看。"])}</p>
          {/* 1.26.0（D-0022 第 6 点）：婚嫁写明是哪一条、有几部书不讲究 */}
          {/* 第九轮 X11（w6-R3）：丧事写的是「离今天最近的几天」，就按日子先后列（俗忌那天在理由里说） */}
          <ul>{(grave ? [...tui].sort((a, b) => (a.date < b.date ? -1 : 1)) : tui).map((d) => row(d, `实际：${tierOf(d)}（不算这${d.zonghe!.unYear!.why.length > 1 ? '几' : '一'}条时${d.zonghe!.unYear!.tier}）`, tierOf(d), oneHead([...d.zonghe!.unYear!.why.map((w) => `${dayYear(yearWhyPlain(w, grave), d.date)}${hunLax(w) ? `（${hunLax(w)}）` : ''}`), ...(grave && sujiNames(d.cautions)[0] ? [`又逢${sujiNames(d.cautions)[0]}`] : [])])))}</ul>
        </>
      )}
      <FoldEnd />
    </>
  );
}
