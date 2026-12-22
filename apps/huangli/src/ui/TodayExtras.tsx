/**
 * 今日页日期卡里的几行小字（第十轮）：神诞（p20-2）、宝宝第几天（p40-7）、昨天问的准不准（r39-2）；宿曜页的一句 daySay 也在这里。
 * 都是有才显示；要算历法的按需加载，不进首屏主包。
 */
import { useEffect, useMemo, useState } from 'react';
import { tidy, tidyUser } from './tidy';
import { leftSay } from '../domain/countdown';
import type { askToReview, markAsk } from '../domain/asks';
import { kidMarks, useJia } from '../services/jia';
import type { EventId } from '../domain/almanacShared';

const DAY = 86400000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** 「冬月十五」→ [11, 15]；闰月不算（书上没说闰月的神诞）。 */
export function lunarMD(label: string): [number, number] | null {
  const m = /^(正|二|三|四|五|六|七|八|九|十|冬|腊)月(初|十|廿|二十|三十)?(.*)$/.exec(label);
  if (!m) return null;
  const n = m[3] ? '一二三四五六七八九十'.indexOf(m[3]) + 1 : 0;
  const d = m[2] === '初' ? n : m[2] === '十' ? 10 + n : m[2] === '三十' ? 30 : 20 + n;
  return ['正二三四五六七八九十冬腊'.indexOf(m[1]) + 1, d];
}
/** 大家常拜的排前面。 */
const KNOWN = /观音|关圣|玉皇|天妃|文昌|财神|土地|灶君|药王|孔子|释迦|阿弥陀|弥勒|王母|地藏|药师|月/;
type Row = [number, number, number, 0 | 1, string];
/** 某农历日的神诞名（只取「圣诞」「成道」，不带「十千万功德」这类话；十殿阎君不在首屏列，神诞页有）。 */
export function shenNames(rows: Row[], m: number, d: number): string[] {
  return rows.filter(([sm, sd, to, ten]) => !ten && !to && sm === m && sd === d)
    .flatMap(([, , , , t]) => t.split(/[。，]/)).map((x) => x.replace(/（.*?）/g, '')).filter((x) => /(圣诞|成道)$/.test(x))
    .map((x) => x.replace(/圣诞$/, '')).sort((a, b) => Number(KNOWN.test(b)) - Number(KNOWN.test(a)));
}
let shendan: Row[] | null = null;
/** 这个农历日子是谁的神诞（没取到、没有的给空）。 */
export function useShen(lunarLabel: string): string[] {
  const [rows, setRows] = useState(shendan);
  useEffect(() => { if (!rows) import('../domain/shendanData').then((x) => setRows((shendan = x.SHENDAN)), () => {}); }, [rows]);
  return useMemo(() => { const md = lunarMD(lunarLabel); return md && rows ? shenNames(rows, ...md) : []; }, [lunarLabel, rows]);
}
export function ShenLine({ date, lunarLabel }: { date: string; lunarLabel: string }) {
  const md = lunarMD(lunarLabel);
  const names = useShen(lunarLabel);
  const bai = md?.[1] === 1 ? '初一' : md?.[1] === 15 ? '十五' : '';
  if (!names.length && !bai) return null;
  const text = [names.length && `神诞：${names.slice(0, 2).join('、')}${names.length > 2 ? '等' : ''}`, bai && `${bai}，拜神上香的日子`].filter(Boolean).join('；');
  return <p className="leaf-extra"><a href={`#/tuisuan/shendan?d=${date}`}>{tidy(text)}<span className="go" aria-hidden="true"> ›</span></a></p>;
}

/** 一岁以内的宝宝：第几天、离下一个日子还有几天。 */
export function kidSay(name: string, birth: string, date: string, day: string): string {
  if (!ISO.test(birth) || birth > date) return '';
  const next = kidMarks(birth).find(([, d]) => d >= date);
  if (!next) return '';
  if (next[1] === date) return next[0] === '百日' ? `${day}是${name}的百日（出生第 100 天）。` : next[0] === '满月' ? `${day}${name}满月。` : `${day}是${name}的周岁生日。`;
  return `${name}第 ${Math.round((Date.parse(date) - Date.parse(birth)) / DAY) + 1} 天，${leftSay(next[0], Math.round((Date.parse(next[1]) - Date.parse(date)) / DAY))}。`;
}
export function KidLine({ date, day }: { date: string; day: string }) {
  const [jia] = useJia();
  const says = (jia.kids ?? []).map((k) => kidSay(k.name?.trim() || '宝宝', k.birth ?? '', date, day)).filter(Boolean);
  return says.length ? <>{says.map((t) => <p key={t} className="leaf-extra">{tidy(t)}</p>)}</> : null;
}

/**
 * 给你的一句：《宿曜经》按本命宿看这天落在哪一位（src/domain/suyao.ts），说成平常话。
 * 前半句只说人的状态，不碰黄历管的事；后半句「适合某事」只在今天黄历也说这件事吉时才接，免得一页两个说法。
 * D-0038 第 9 条：逐句对过卷上 P12、卷下 P27——业宿两卷相反就照实说；安日宜远行、修园宅，不写「待在家里」；衰日只宜解除、疗病。
 */
const SAY: Record<string, [string, [string, EventId][]]> = {
  命: ['放慢一点，照常过就好', []], 胎: ['适合静养，早点休息', []], 业: ['书里两处说法相反，照常过就好', []],
  荣: ['和人打交道比平时顺', [['递交材料', 'shangshu'], ['谈生意', 'qiyue']]],
  衰: ['适合调养歇息，别太赶', []], 危: ['适合和人聊聊，别太奔波', [['聚会请客', 'yanke']]],
  坏: ['事情容易卡住，急事也慢慢来', []], 安: ['适合收拾屋子、添置用品', [['搬家', 'banjia'], ['安床', 'anchuang']]],
  成: ['学东西容易入门，适合看看书', [['拜师上课', 'ruxue']]], 友: ['适合和朋友、家人说说话', [['聚会请客', 'yanke']]], 亲: ['适合联系久没见的亲友', [['聚会请客', 'yanke']]],
};
export function daySay(pos: string, good: (id: EventId) => boolean): string {
  const [say, more] = SAY[pos] ?? ['', []];
  const ok = say ? more.filter(([, id]) => good(id)).map(([t]) => t) : [];
  return say && `${say}${ok.length ? `；${ok.join('、')}也合适` : ''}。`;
}
/** 昨天问的那一课准不准（第十一轮 r39-2，domain/asks.ts）：一行，点了就记下；看病、轻生这类不会被记。只读这台设备，不联网。 */
export function AskBack({ today }: { today: string }) {
  const [x, setX] = useState<{ back: ReturnType<typeof askToReview>; mark: typeof markAsk } | null>(null);
  const [done, setDone] = useState<'' | '记下了。' | '好，不再问。'>('');
  useEffect(() => { let on = true; import('../domain/asks').then((m) => { if (on) setX({ back: m.askToReview(today), mark: m.markAsk }); }).catch(() => { /* 断网：下次再问 */ }); return () => { on = false; }; }, [today]);
  if (!x?.back) return null;
  const { ask, when } = x.back;
  const put = (hit: boolean | null) => { x.mark(ask, hit); setDone(hit === null ? '好，不再问。' : '记下了。'); };
  return (
    <div className="today-ask-back" role="status">
      {done ? <p>{done}<a href="#/tuisuan/xiaoliuren">去看我的占问<span aria-hidden="true"> ›</span></a></p> : <>
        <p>{tidyUser(`${when}问的「${ask.q}」，掐到${ask.gong}${ask.head ? `（${ask.head}）` : ''}。准不准？`)}</p>
        <button type="button" onClick={() => put(true)}>准</button><button type="button" onClick={() => put(false)}>不准</button><button type="button" aria-label="这一课不用再问" onClick={() => put(null)}>×</button>
      </>}
    </div>
  );
}
