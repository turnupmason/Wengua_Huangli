/**
 * 今日页日期卡里的几行小字（第十轮）：神诞（p20-2）、宝宝第几天（p40-7）、给你的一句（p01-3、p22-9、p39-1）。
 * 都是有才显示；要算历法的按需加载，不进首屏主包。
 */
import { useEffect, useState } from 'react';
import { tidy } from './tidy';
import { leadOfJia, useRemote } from './common';
import { leadBirth, manyueDay, useJia, type Jia } from '../services/jia';
import type { EventId } from '../domain/almanacShared';

const DAY = 86400000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const plus = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);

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
export function ShenLine({ date, lunarLabel }: { date: string; lunarLabel: string }) {
  const [rows, setRows] = useState(shendan);
  useEffect(() => { if (!rows) import('../domain/shendanData').then((x) => setRows((shendan = x.SHENDAN)), () => {}); }, [rows]);
  const md = lunarMD(lunarLabel);
  const names = md && rows ? shenNames(rows, ...md) : [];
  const bai = md?.[1] === 1 ? '初一' : md?.[1] === 15 ? '十五' : '';
  if (!names.length && !bai) return null;
  const text = [names.length && `神诞：${names.slice(0, 2).join('、')}${names.length > 2 ? '等' : ''}`, bai && `${bai}，拜神上香的日子`].filter(Boolean).join('；');
  return <p className="leaf-extra"><a href={`#/tuisuan/shendan?d=${date}`}>{tidy(text)}<span className="go" aria-hidden="true"> ›</span></a></p>;
}

/** 一岁以内的宝宝：第几天、离下一个日子还有几天。 */
export function kidSay(name: string, birth: string, date: string, day: string): string {
  if (!ISO.test(birth) || birth > date) return '';
  const year = `${Number(birth.slice(0, 4)) + 1}${birth.slice(4)}`;
  const next = ([['满月', manyueDay(birth)], ['百日', plus(birth, 99)], ['周岁', year]] as const).find(([, d]) => d >= date);
  if (!next) return '';
  if (next[1] === date) return next[0] === '百日' ? `${day}是${name}的百日（出生第 100 天）。` : next[0] === '满月' ? `${day}${name}满月。` : `${day}是${name}的周岁生日。`;
  return `${name}第 ${Math.round((Date.parse(date) - Date.parse(birth)) / DAY) + 1} 天，离${next[0]}还有 ${Math.round((Date.parse(next[1]) - Date.parse(date)) / DAY)} 天。`;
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
  衰: ['适合调养歇息，别往远处跑', []], 危: ['适合和人聊聊，别太奔波', [['聚会请客', 'yanke']]],
  坏: ['事情容易卡住，急事也慢慢来', []], 安: ['适合收拾屋子、添置用品', [['搬家', 'banjia'], ['安床', 'anchuang']]],
  成: ['学东西容易入门，适合看看书', [['拜师上课', 'ruxue']]], 友: ['适合和朋友、家人说说话', [['聚会请客', 'yanke']]], 亲: ['适合联系久没见的亲友', [['聚会请客', 'yanke']]],
};
export function daySay(pos: string, good: (id: EventId) => boolean): string {
  const [say, more] = SAY[pos] ?? ['', []];
  const ok = say ? more.filter(([, id]) => good(id)).map(([t]) => t) : [];
  return say && `${say}${ok.length ? `；${ok.join('、')}也合适` : ''}。`;
}
/** 按哪一位的生日、怎么称呼：主事的那一位。 */
const whose = (jia: Jia) => { const n = leadOfJia(jia); return n && n !== '我' ? n : '你'; };
export function DayLine({ date, good }: { date: string; good: (id: EventId) => boolean }) {
  const [jia] = useJia();
  const birth = leadBirth(jia) ?? '';
  const ok = ISO.test(birth) && birth <= date;
  const { data, error } = useRemote<{ key: string; pos: string }>(ok ? `suyao:${birth}:${date}` : null, () => import('../domain/suyao').then((m) => ({ key: birth + date, pos: m.dayFor(m.personOf(birth).xiu, date).pos.name })));
  const say = ok && data?.key === birth + date ? daySay(data.pos, good) : '';
  if (!ok || error) return null;
  const who = whose(jia);
  // 没算好前先占一行，免得算好后把下面往下推
  return <p className="leaf-extra leaf-day-say" aria-hidden={!say || undefined}>{say ? <a href="#/tuisuan/suyao" aria-label={`给${who}的一句：${say}按${who}的生日，出自《宿曜经》，看这一周`}><b>给{who}的一句</b>{tidy(say)}<small className="alm-nw">按生日，《宿曜经》 ›</small></a> : '\u00a0'}</p>;
}
