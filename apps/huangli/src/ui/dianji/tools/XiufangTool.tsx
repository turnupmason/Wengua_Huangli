/**
 * 推算「修房动土方位」：某年（立春换年）、某月，各方落了哪些年神月神；要动的一方按《协纪辨方书》卷三十三分四档，
 * 卷三十四编者按与他书不同处另列。逻辑在 domain/xiufang.ts。
 * 页面（创始人 2026-12-16 小白看得懂）：先答「要动的这一方能不能动」，再一张房子平面九宫格（可以动／有煞要化解／不宜动／吉方），
 * 二十四山总表、各书异说、出游日、制法都收进「展开」。
 */
import { useMemo, useState, type ReactNode } from 'react';
import { lichunYear } from '../../../domain/lichun';
import { menXiang } from '../../../domain/almanacShared';
import { tidy, Zw } from '../../tidy';
import { CompassGo, canCompass } from '../../CompassGo';
import { shanOf } from '../../../domain/compass';
import { expecting, leadBirth, putBirth, useJia, usePlace, type Jia } from '../../../services/jia';
import { dayGz } from '../../../domain/ganzhi';
import { follow } from '../../../domain/lang';
import { CHUYOU, GONG, GONG_DIR, GRADE_SAY, SH24, chuyouOf, dirOf, gongOf, gongShans, gradeOf, xiufang, zhiFa, type Grade, type Item, type Where, type Xiufang } from '../../../domain/xiufang';
import { Answer, AskFang, More, OpenMore, PlanGrid, Tag, Todo, type Tone } from '../answer';
import { Bad, bornGz, bornOf, ShanPick, lastBirth, lastShan, Form, Live, Spend, nowParts, useBad, useDraft, useReplay, useReveal, useSaved, Hint, ShareBar, useRun } from '../toolKit';
import { PickLink } from '../../PickLink';
import './Fang.css';
import { late, loadLunar } from '../toolBase';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => Promise.all([loadLunar(), import('../../../services/wojia'), import('../../../domain/wojia')]).then(([a, b, c]) => ({ ...a, familyOf: b.familyOf, mingOf: c.mingOf })));
/** 别的工具借这里的 nextOk、laterOf，先等这个：它们要用历法库（盲审六 x37m-H1：九宫格点格整页没了）。 */
export const xiufangReady = () => calc.get();

const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
/** 第九轮 T7（z12-T7、z13-A6）：简体同今日页叫冬月、腊月；繁体由字表换回十一月、十二月。 */
const monSay = (i: number) => (i === 10 ? follow('冬月') : i === 11 ? follow('腊月') : MON[i]);
const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', 'XIAO_HAN', 'LI_CHUN'];
const JIE_SAY = (k: string) => ({ XIAO_HAN: '小寒', LI_CHUN: '立春' })[k] ?? k;
const ymd = (s: { toYmd: () => string }) => s.toYmd();
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
// 冬月可能跨年，腊月也可能整个落在所选年份的下一年。
function spanDates(s: { a: string; b: string }, year: number, forceYear = false) {
  const showYear = forceYear || s.a.slice(0, 4) !== s.b.slice(0, 4) || Number(s.a.slice(0, 4)) !== year;
  return [s.a, s.b].map((d, i) => (showYear && (!i || s.a.slice(0, 4) !== s.b.slice(0, 4)) ? d.slice(0, 4) + '年' : '') + cn(d));
}
/** 某年第 m 个节气月：从哪天到哪天（含）。 */
function monthSpan(y: number, m: number) {
  const t = calc.now!.Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  const a = ymd(t[JIE[m - 1]]);
  const b = new Date(Date.parse(`${ymd(t[JIE[m]])}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  return { a, b, jie: JIE_SAY(JIE[m - 1]) };
}
/** 今天属哪一年（立春换年）、哪个节气月。 */
function nowYm(date: string) {
  let y = Number(date.slice(0, 4));
  if (date < monthSpan(y, 1).a) y -= 1;
  const m = MON.findIndex((_, i) => date <= monthSpan(y, i + 1).b) + 1;
  return { y, m: m || 12 };
}

const dayY = (d: string) => `${d.slice(0, 4)}年${cn(d)}`;
const shanSay = (s: string) => (s === '中' ? '中宫（屋子正中）' : `${s}山（${dirOf(s)}）`);
const gongSay = (g: string) => (g === '中' ? '中宫（屋子正中）' : `${GONG_DIR[GONG.indexOf(g as never)]}（${g}宫，${gongShans(g).join('')}三山）`);
const placeSay = (t: string, gong?: boolean) => (gong ? gongSay(t) : [...t].map(shanSay).join('、'));
const KIND: Record<Item['kind'], string> = { bu: '不宜动的', zhi: '要化解的煞', xiao: '小煞（书说不必专门去化解）', ji: '吉神' };
const names = (xs: Item[]) => xs.map((i) => `${i.name}${i.yue ? '（本月）' : ''}${i.say ? `，${i.say}` : ''}`).join('、');
/** 总表一格：每个神名整个不拆（推算 B11：「飞天官／符」「大月／建」）。 */
const short = (xs: Item[], drop: RegExp): ReactNode => {
  const out: ReactNode[] = [];
  for (const k of ['bu', 'zhi', 'xiao', 'ji'] as const) {
    const g = xs.filter((i) => i.kind === k).map((i) => i.name.replace(drop, ''));
    if (g.length) out.push(<span key={k} style={{ display: 'block' }}>{`${({ bu: '别动', zhi: '少动', xiao: '小煞', ji: '吉' })[k]}：`}{g.map((n, i) => <span key={n} className="alm-nw">{n}{i < g.length - 1 ? '、' : ''}</span>)}</span>); // 一等一行：原来「有煞：伏兵；吉：六白」连着写，折行时标签和名字拆开
  }
  return out.length ? out : '无';
};
/** 书上的话里单写的山名标上方向：「坐山子」→「坐山子（北）」，「（午）」→「（午，南）」。 */
const shanDir = (t: string) => t.replace(new RegExp(`(坐山|向首)([${SH24}])`, 'g'), (_, a: string, c: string) => `${a}${c}（${dirOf(c)}）`).replace(new RegExp(`（([${SH24}])）`, 'g'), (_, c: string) => `（${c}，${dirOf(c)}）`);
/** 正中、屋前屋后那一格：白话打头，书上的话跟在后面。 */
export const plainFirst = (e: { say: string; text: string }) => `${e.say}。书上的话：${shanDir(e.text)}`;
/** 选的是一整方时给宫名（旧草稿里的「坎」等也算）；单山给空。 */
const gongPicked = (f: string) => (/^.宫$/.test(f) ? f[0] : !SH24.includes(f) && GONG.includes(f as never) ? f : '');
const WHERE: [Where, string][] = [['', '不分，或不知道'], ['后', '屋后（修山）'], ['前', '屋前（修向）'], ['中', '屋中（修中宫）']];

type F = { y: string; m: string; shan: string; place: string; fang: string; where: Where };

/** 四档在页面上怎么叫：绿＝能动，灰＝有煞，能不动就不动，红＝书上最忌，别动。两档差在哪，字面上就分得出（原来「有煞」「不宜动」看不出哪个更重）。 */
const WORD: Record<Grade, { tone: Tone; tag: string; head: string; className?: string }> = {
  ji: { tone: 'ji', tag: '宜动', head: '是吉方，可以动' }, // 设计复审 g5：标签和「可以动、有煞、不宜动」一套说法
  kong: { tone: 'ji', tag: '可以动', head: '可以动', className: 'xf-kong' }, // 推算 B12：和「吉方」同是绿色，改描边，分得出
  zhi: { tone: 'ping', tag: '少动', head: '能不动就不动' },
  bu: { tone: 'xiong', tag: '别动', head: '别动' },
};
const ORDER: Grade[] = ['ji', 'kong', 'zhi', 'bu'];
const worst = (gs: Grade[]) => gs.reduce<Grade>((a, b) => (ORDER.indexOf(b) > ORDER.indexOf(a) ? b : a), 'ji');
/** 三山在一方里偏哪边（同 answer.tsx PlanGrid）。 */
const SIDE: Record<string, [string, string]> = { 北: ['偏西', '偏东'], 东北: ['偏北', '偏东'], 东: ['偏北', '偏南'], 东南: ['偏东', '偏南'], 南: ['偏东', '偏西'], 西南: ['偏南', '偏西'], 西: ['偏南', '偏北'], 西北: ['偏西', '偏北'] };
const fangName = (s: string) => {
  const i = SH24.indexOf(s) % 3;
  const d = dirOf(s);
  return i === 1 ? `正${d}` : `${d}${SIDE[d][i ? 1 : 0]}`;
};
/** 九宫格上八颗钮的次序（同「大门朝向」）。 */
const EIGHT = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
/** 几个常见神煞一句白话；其余只说是凶神、吉神。 */
const FROM_CHUN = '这里的一年从立春（约2月4日）算起';
const GF = '老书说动了容易惹口舌';
const GLOSS: Record<string, string> = {
  岁破: '正对太岁，书上最忌动土', 天官符: GF, 地官符: GF, 飞天官符: GF, 飞地官符: GF, 太岁: '今年当值的方位', 戊己煞: '书上说不能动', 大月建: '这个月的凶神', 小月建: '这个月的凶神',
  飞大煞: '老书说怕火烛', 大煞: '老书说怕火烛', 丙丁独火: '老书说怕火烛', 金神: '老书说管刀兵', 白虎: '每年换一方的凶神', 大将军: '三年换一方的凶神',
  三煞: '一年里最凶的方向', 月三煞: '这个月最凶的方向', 月破: '正对这个月', 伏兵: '跟着三煞的凶神',
};
/**
 * 名字字面吓人的（「这里有大祸」「灾煞」「岁刑」）：主行上换个叫法，'' 是不点名、只算进个数；
 * 原名在下面「这一方为什么这样说」里照录（D-0047 第三轮 6，同小儿关煞的做法）。
 */
const SOFT: Record<string, string> = { 劫煞: '三煞', 灾煞: '三煞', 岁煞: '三煞', 月劫煞: '月三煞', 月灾煞: '月三煞', 月煞: '月三煞', 大祸: '', 岁刑: '' };
/** 出游日按「连着几天、游同一方」分段：[起, 止, 方]。日子相差一天才算连着。 */
function chuyouRuns(days: readonly (readonly [string, string])[]): [string, string, string][] {
  const out: [string, string, string][] = [];
  for (const [d, f] of days) {
    const last = out.at(-1);
    if (last && last[2] === f && Date.parse(d) - Date.parse(last[1]) === 864e5) last[1] = d; else out.push([d, d, f]);
  }
  return out;
}
/** 有白话解释的名字带上解释；没有的也点名，不只说「有 1 个凶神」；名字吓人的照 SOFT。 */
export const why = (items: Item[], g: Grade, seen = new Set<string>()) => {
  if (g === 'kong') return '没有吉神，也没有凶神';
  const all = [...new Set(items.filter((i) => i.kind === g).map((i) => i.name.replace(/（.*$/, '')))];
  const kind = g === 'ji' ? '吉神' : '凶神';
  // 吉神的名字不吓人，直接点名（原来只说「这里有 2 个吉神」）
  if (g === 'ji') return `有吉神照到（${all.slice(0, 2).join('、')}${all.length > 2 ? `等 ${all.length} 个` : ''}）`;
  const xs = [...new Set(all.map((n) => SOFT[n] ?? n).filter(Boolean))], n = all.length;
  const known = xs.filter((x) => GLOSS[x]).slice(0, 2);
  if (!xs.length) return `这里有 ${n} 个凶神，名字在下面「这一方为什么这样说」里`;
  if (!known.length) return `这里有${xs.slice(0, 2).join('、')}${n > Math.min(2, xs.length) ? `等 ${n} 个` : ''}（${kind}）`;
  return `这里有${known.map((x) => (seen.has(GLOSS[x]) ? x : (seen.add(GLOSS[x]), `${x}（${GLOSS[x]}）`))).join('、') /* 同一个名字的解释只在第一次写 */}${n > known.length ? `等 ${n} 个${kind}` : ''}`;
};
/** 日期尽量不在中间断行：只在标点和 <wbr /> 处换行，实在放不下（特大字号）才断开。 */
const Keep = ({ children }: { children: ReactNode }) => <span style={{ wordBreak: 'keep-all', overflowWrap: 'anywhere' }}>{children}</span>;

/** 照录、但和别的几部书对不上的两处（都核过图，《永宁通书》书页 176、177）：留着，旁边写明，不当正解（D-0047 第三轮 1、2）。 */
const oddSay = (o: { book: string; name: string; theirs: string }) =>
  o.book !== '《永宁通书》' ? '' : o.name === '破败五鬼' ? '这一行和别的几部书都不同；别的书说的那一组，这部书列在「隐伏血刃」名下。'
    : o.name === '巡山罗睺' && o.theirs === '申' ? '这一格《鳌头通书》《永吉通书》都作「辛」，《永宁通书》印作「申」，照录，不作准。' : '';
/** 2026-12-17：几部书说法一样的（《永宁》《鳌头》《永吉》都说大月建在北）合成一行，书名并列，不各写一遍。 */
function sameSay<T extends { book: string; name: string; theirs: unknown; ours: unknown; yue?: unknown }>(xs: T[]): T[] {
  const m = new Map<string, T>();
  for (const o of xs) {
    const name = o.name.replace(/(?:煞方)?（[^）]*）$/, '');
    const k = `${name}|${JSON.stringify(o.theirs)}|${JSON.stringify(o.ours)}|${JSON.stringify(o.yue)}`;
    const g = m.get(k);
    if (g) { if (!g.book.includes(o.book)) g.book += o.book; } else m.set(k, { ...o, name });
  }
  return [...m.values()];
}

/** 要动的这一处，三山、正中、屋前屋后合起来最重的一档。 */
const gradeAll = (r: Xiufang, f: { fang: string; where: Where }) => worst([...r.picks.map((p) => p.grade), ...((f.where === '中' || f.fang === '中') && r.zhongGrade ? [r.zhongGrade] : []), ...(f.where === '前' || f.where === '后' ? r.extra.map((e) => e.grade) : [])]);
/** 不看月份、单这一年就别动的（太岁、岁破、太岁在向……）：忌到哪天（下一个立春前一天）；只是这个月忌的给空。 */
export function banTo(y: number, f: { fang: string; shan: string; where: Where }) {
  return gradeAll(xiufang(y, f.where === '中' ? '中' : f.fang, { shan: f.shan || undefined, where: f.where }), f) === 'bu' ? monthSpan(y, 12).b : '';
}
/** 一边三段里只有一两段整年忌的，不说整边「今年别动」（盲审七 y05f-6：大字「西南边今年别动」，下面又写正西南 6 月能动）：some 是整年别动的那几段；每段都整年有忌的才给 till。 */
export function yearBan(y: number, f: { fang: string; shan: string; where: Where }, shans: readonly string[]): { till: string; some: string[] } {
  const some = shans.filter((s) => banTo(y, { ...f, fang: s }));
  // 另外的段也整年有忌的（2026 年北边：正北岁破，两旁三煞），哪个月都动不了，还是说整年
  const free = shans.some((s) => /^(ji|kong)$/.test(gradeAll(xiufang(y, s, { shan: f.shan || undefined, where: f.where }), { ...f, fang: s })));
  return some.length && free ? { till: '', some } : { till: banTo(y, f), some: [] };
}
/** 从 (y, m) 的下个月起一年里，这一方头一个能动的节气月（和页面同一个判法）。skip：家里人出生年落在这边的年份跳过。 */
export function nextOk(y0: number, m0: number, f: { fang: string; shan: string; where: Where }, skip?: (y: number) => boolean) {
  for (let k = 1; k <= 12; k++) {
    const n = m0 - 1 + k;
    const [y, m] = [y0 + Math.floor(n / 12), (n % 12) + 1];
    if (y > 2098) return undefined;
    if (skip?.(y)) continue;
    const r = xiufang(y, f.where === '中' ? '中' : f.fang, { m, shan: f.shan || undefined, where: f.where });
    if (/^(ji|kong)$/.test(gradeAll(r, f))) return monthSpan(y, m);
  }
  return undefined;
}

/** 整边一年里都没有干净的月份时，三段分开看：「正西南、西南偏西最早1月5日到2月3日能动；西南偏南往后一年每个月都有忌。」一段都没有的给空（盲审二 s28m-3）。 */
export function laterOf(y: number, m: number, shans: readonly string[], f: { shan: string; where: Where }, today: string, skip?: (y: number) => boolean) {
  const by = new Map<string, string[]>();
  for (const s of shans) {
    const r = nextOk(y, m, { ...f, fang: s }, skip), k = r ? `最早${r.a.slice(0, 4) === today.slice(0, 4) ? '' : `${r.a.slice(0, 4)}年`}${cn(r.a)}到${cn(r.b)}能动` : '';
    by.set(k, [...(by.get(k) ?? []), fangName(s)]);
  }
  const no = by.get('');
  by.delete('');
  return by.size ? `${[...[...by].map(([k, n]) => `${n.join('、')}${k}`), ...(no ? [`${no.join('、')}往后一年每个月都有忌`] : [])].join('；')}。` : '';
}

const NOW = 'now';
/** 历法库没到时先估个月份摆着（节气差不出一天）；算的时候、到了以后都换成准的。 */
const guessYm = (date: string) => ({ y: lichunYear(date), m: (Number(date.slice(5, 7)) + (Number(date.slice(8)) >= 7 ? 10 : 9)) % 12 + 1 });

export default function XiufangTool() {
  const today = nowParts().date, ready = !!calc.now;
  const now = useMemo(() => (ready ? nowYm : guessYm)(today), [today, ready]);
  const [jia] = useJia();
  const [sel] = usePlace(jia, 'dongtu'); // 第八轮 P2（k7-B2）：和选日子破土一样，勾了「要搬进的新家」的默认新房
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const blank: F = { y: String(now.y), m: NOW, shan: start?.shan ?? (places.length ? '' : lastShan()), place: start?.name ?? '', fang: '', where: '' };
  const [raw, setForm] = useDraft<F>('xiufang', useSaved<F>() ?? blank, JSON.stringify([jia.name, start]));
  /** 默认的「这个月」到算的时候才定下是哪个月 */
  const fix = (n: { m: number }): F => (raw.m === NOW ? { ...raw, m: String(n.m) } : raw);
  const form = fix(now);
  const set = (p: Partial<F>) => setForm({ ...raw, ...p });
  const atMid = form.where === '中' || form.fang === '中';
  const pickFang = (v: string) => set({ fang: v, where: v === '中' ? '中' : form.where === '中' ? '' : form.where });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Xiufang | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const yNum = Number(form.y);
  const yOk = Number.isInteger(yNum) && yNum >= 1901 && yNum <= 2099;
  const run = useRun([calc], () => {
    const form = fix(nowYm(today));
    if (!yOk) {
      setRes(null);
      return fail('y', '年份请填 1901 到 2099 之间的公历年，如 2027。');
    }
    const fang = form.where === '中' ? '中' : form.fang;
    if (!fang) {
      setRes(null);
      return fail('fang', '先选要动工的是哪一方。');
    }
    if ((form.where === '前' || form.where === '后') && !form.shan) {
      setRes(null);
      return fail('shan', '分屋前、屋后，要先选房子大门朝向；不知道朝向的，下面「前半边还是后半边」选「不分」。');
    }
    ok();
    setRan(form);
    setRes(xiufang(yNum, fang, { m: form.m ? Number(form.m) : undefined, shan: form.shan || undefined, where: form.where }));
  });
  useReplay(run);
  const span = res?.m ? monthSpan(res.y, res.m) : undefined;
  const yueOnly = (xs: Item[]) => xs.filter((i) => i.yue);
  const nianOnly = (xs: Item[]) => xs.filter((i) => !i.yue);
  const isZhong = !!res && (ran?.where === '中' || ran?.fang === '中');
  const allPick = res ? [...res.picks.flatMap((p) => p.items), ...(isZhong ? res.zhong : [])] : [];
  const has = (re: RegExp) => allPick.some((i) => re.test(i.name));
  const chuyouDays = span
    ? Array.from({ length: Math.round((Date.parse(span.b) - Date.parse(span.a)) / 864e5) + 1 }, (_, i) => new Date(Date.parse(`${span.a}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10))
        .flatMap((d) => ((f) => (f ? [[d, f] as const] : []))(chuyouOf(dayGz(d)))) // 原来多带了一格干支，写成「游甲申方」
    : [];
  const ue = res?.yue;
  const huanwei = !!ue && ['子午卯酉', '辰戌丑未', '寅申巳亥'].some((g, i) => g.includes(res.gz[1]) && [[1, 7], [8, 9], [11]][i].includes(res.m!));
  return (
    <div className="dj-tool">
      <Form
        title="要动工的方位"
        runLabel="看方位"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={res && ran && [ran.fang === '中' || ran.where === '中' ? '房子正中' : gongPicked(ran.fang) ? `${GONG_DIR[GONG.indexOf(gongPicked(ran.fang) as never)]}边` : fangName(ran.fang), ran.where && ran.where !== '中' && `在屋${ran.where}动`, `${ran.y}年${ran.m ? monSay(Number(ran.m) - 1) : '全年'}`, ran.shan && `大门朝${menXiang(ran.shan).dir}`].filter(Boolean).join('，')}
        note={canCompass() ? undefined : '方位用手机指南针量。'}
      >
        <Bad at={at('y')}><label>哪一年
          <input inputMode="numeric" value={form.y} onChange={(e) => { const y = e.target.value.replace(/\D/g, '').slice(0, 4); set({ y, m: y === String(now.y) ? NOW : '' }); }} /* 第十轮 p17-4：改了年份，月份回到「只看全年」，不留着上一年的月份 */ />
        </label></Bad>
        <label><span>{tidy('哪个月（选填）')}</span>
          <select value={form.m} onChange={(e) => set({ m: e.target.value })}>
            <option value="">不看月份，只看全年</option>
            {/* 第九轮 iOS 终版：选项只写「冬月（12月7日到1月4日）」，原来带年份和「老书叫」的长句在 Safari 下拉框里被截断；带年份的起止挪到下面一行 */}
            {MON.map((name, i) => {
              const s = yOk && ready ? monthSpan(yNum, i + 1) : undefined;
              return <option key={name} value={String(i + 1)}>{s ? `${monSay(i)}（${cn(s.a)}到${cn(s.b)}）` : monSay(i)}</option>;
            })}
          </select>
          {yOk && form.m && <Hint tail={ready ? tidy(`：${spanDates(monthSpan(yNum, Number(form.m)), yNum, true).join('到')}。`) : <>。<span style={{ visibility: 'hidden' }}>{`${yNum}年12月7日到${yNum + 1}年1月4日`}</span></>}>{`这个月老书叫${monSay(Number(form.m) - 1)}；老书的月份按节气分，不从农历初一起`}</Hint> /* 起止要等资料：先占着地方，到了不把下面推开；没到时这句也说完整（盲审四 v24m-6） */}
        </label>
        {/* 和大门朝向一样在九宫格上点；知道得更细的再从 24 个方向里挑 */}
        <Bad at={at('fang')}>{(err) => <div className="dj-face pro-wide">
          <b>要动工的方位</b>
          <Hint>站在房子正中，看要动工的地方在哪一边，点一下。</Hint>
          {err}
          <div className="alm-jia-eight" role="group" aria-label="要动工的方位">
            {EIGHT.map((d) => <button key={d} type="button" aria-pressed={!atMid && !!form.fang && (gongPicked(form.fang) ? GONG_DIR[GONG.indexOf(gongPicked(form.fang) as never)] : dirOf(form.fang)) === d} onClick={() => pickFang(`${GONG[GONG_DIR.indexOf(d as never)]}宫`)}>{d}</button>)}
            <button type="button" className="mid" aria-pressed={atMid} onClick={() => pickFang('中')}>房子正中</button>
          </div>
          <CompassGo title="量要动工的方位" how="站在房子正中，面朝要动工的地方。" say={(d) => `要动的地方在${fangName(shanOf(d))}`} pick="就是这一方" onPick={(d) => pickFang(shanOf(d))}>用手机量在哪一方</CompassGo>
          <details className="alm-jia-fine">
            <summary>更细：24 个方向</summary>
            <label><span className="sr">要动工的方位（24 个方向）</span>
              <select value={!atMid && SH24.includes(form.fang) ? form.fang : ''} onChange={(e) => pickFang(e.target.value)}>
                <option value="" data-ask>请选择</option>
                {[...SH24].map((s) => <option key={s} value={s}>{`${fangName(s)}（${s}山）`}</option>)}
              </select>
            </label>
          </details>
        </div>}</Bad>
        <details className="dj-about pro-wide" open={!!form.where && form.where !== '中' || !!at('shan') || undefined}><summary><span className="tw">{tidy(form.shan ? `再细一点（选填）：大门朝${menXiang(form.shan).dir}，屋前还是屋后` : '再细一点（选填）：大门朝向，屋前还是屋后')}</span></summary>
        {places.length > 1 /* 设计复审 g5：只有一处时表单已按它填好，不再显示只有一颗的「哪一处」 */ && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name })}>{p.name}</button>)}
          </p>
        )}
        <ShanPick optional at={at('shan')} value={form.shan} hint="填了会多看屋前、屋后的讲究。" onChange={(s) => set({ shan: s, place: places.find((p) => p.name === form.place)?.shan === s ? form.place : '' })} />
        <label><span>{tidy('动工的地方在房子前半边还是后半边（选填）')}</span><Hint>古书说在屋后动工算「修山」，在屋前算「修向」，在正中算「修中宫」，讲究不一样。要看房子正中，在上面点「房子正中」。</Hint>
          <select value={form.where === '中' && form.fang && form.fang !== '中' ? '' : form.where} onChange={(e) => set({ where: e.target.value as Where, fang: e.target.value === '中' ? '中' : form.fang === '中' ? '' : form.fang })}>
            {/* 第九轮 T7（z14-A3）：上面已选了某一方（如东南一整方）时不给「屋中」，免得悄悄换成房子正中；要看正中在上面方位里选 */}
            {WHERE.filter(([v]) => v !== '中' || !form.fang || form.fang === '中').map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        </details>
      </Form>
      <Live say={res ? '方位已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const thisY = res.y === now.y;
          // 2026-12-16 小白通读：「今年十一月」会看成公历 11 月；月份一律说公历从哪天起，眼下这个月说「这个月」
          const curM = !!res.m && thisY && res.m === now.m;
          const [start, end] = span ? spanDates(span, res.y, !thisY) : [];
          const when = !res.m ? (thisY ? '今年' : `${res.y}年`) : curM ? '这个月' : `${start}到${end}`;
          const name = isZhong && !res.picks.length ? '房子正中' : gongPicked(ran.fang) ? `${GONG_DIR[GONG.indexOf(gongPicked(ran.fang) as never)]}边` : fangName(ran.fang);
          const extraG = ran.where === '前' || ran.where === '后' ? res.extra.map((e) => e.grade) : [];
          const all = gradeAll(res, ran);
          const mixed = new Set(res.picks.map((p) => p.grade)).size > 1;
          // 家里大人的出生年这一年落在哪一边（「年的」）：和「我家九宫格」「本命与流年」同一个算法，三处说法一样
          const folk = calc.now!.familyOf(jia, today), typed = lastBirth('me')?.birth;
          if (!folk.some((p) => !p.kid) && typed) folk.push({ name: '你', gz: bornGz(jia, typed)! });
          const told: Jia = { ...(typed && !leadBirth(jia) ? putBirth(jia, { birth: typed, ...bornOf(jia, typed) }) : jia), ...(ran.shan ? { shan: ran.shan, noHouse: undefined, places: undefined } : {}) };
          const mingOf = (y: number, g: string) => calc.now!.mingOf(folk, y, g);
          const gong = res.picks.length ? gongOf(res.picks[0].shan) : '中', ming = mingOf(res.y, gong), skip = (y: number) => mingOf(y, gong).length > 0;
          const stop = ming.length > 0 || all === 'bu' || all === 'zhi', w = WORD[ming.length ? 'bu' : all];
          const items = new Map(res.rows.flatMap((r) => r.shans.map((s) => [s.shan, s.items] as const)));
          // 正中那一格不管这回问的是哪一方都照正中的看法算：图上、点它的答话同一个结论
          const mid = xiufang(res.y, '中', { m: res.m, shan: ran.shan || undefined, where: '中' }), zg = mid.zhongGrade!;
          const midWhy = zg === 'kong' || zg === 'ji' ? why(mid.zhong, zg) : ((e) => (e ? plainFirst(e) : why(mid.zhong, zg)))(mid.extra.find((e) => e.grade === zg));
          const spot = (c: string) => { const g = mingOf(res.y, gongOf(c)).length ? 'bu' : gradeOf(items.get(c) ?? []); return { tone: WORD[g].tone, tag: WORD[g].tag, className: WORD[g].className }; };
          // 第十轮 p14-8：不宜动、有煞时给自己做得到的办法——往后一年里哪个月这一方能动；同一时段屋里哪几边能动
          const m0 = res.m ?? (thisY ? now.m : 0), okMonth = stop ? nextOk(res.y, m0, ran, skip) : undefined;
          const okFang = GONG_DIR.filter((d, i) => gongShans(GONG[i]).every((s) => /ji|kong/.test(gradeOf(items.get(s) ?? []))) && !mingOf(res.y, GONG[i]).length && !name.startsWith(d));
          // 能动的地方列全：整边的、房子正中、只有一段能动的（盲审五 w57m-3）；房子背靠的一边，日子另看
          const okAll = [...okFang.map((d) => `${d}边`), ...(!isZhong && /ji|kong/.test(zg) && !mingOf(res.y, '中').length ? ['房子正中'] : [])];
          const okPart = GONG_DIR.flatMap((d, i) => (okFang.includes(d) || name.startsWith(d) || name.startsWith(`正${d}`) || mingOf(res.y, GONG[i]).length ? [] : gongShans(GONG[i]).filter((s) => /ji|kong/.test(gradeOf(items.get(s) ?? []))).map(fangName)));
          const back = ran.shan ? dirOf(ran.shan) : '', backOk = !!back && (okFang.includes(back) || okPart.some((x) => gongShans(GONG[GONG_DIR.indexOf(back as never)]).map(fangName).includes(x)));
          // 三段不一样：大字直接说哪段能动、哪段先别动
          const okP = res.picks.filter((p) => /ji|kong/.test(p.grade)).map((p) => fangName(p.shan));
          const noP = res.picks.filter((p) => !/ji|kong/.test(p.grade)).map((p) => fangName(p.shan));
          // 三段好坏、原因都一样的合成一行
          const same = res.picks.length > 1 && new Set(res.picks.map((p) => p.grade + why(p.items, p.grade))).size === 1;
          const halves = mixed && okP.length > 0 && noP.length > 0 && !isZhong && !extraG.length, part = halves && !ming.length;
          // 四档照《协纪》，不算年五黄，也不看房子坐向；能动的那一边碰上这两样，当场说一声，不写「没有凶神」就完（盲审三 t28m-2）
          const canDig = !ming.length && (okP.length > 0 || (isZhong && /ji|kong/.test(zg))), huang = canDig && res.zibai.五黄 === gong, sits = canDig && gongShans(gong).includes(ran.shan), xj = (t: string) => (huang ? t.replace(/^(这一方)?没有/, '照《协纪辨方书》，$&') : t);
          const later = stop && !okMonth && !isZhong ? laterOf(res.y, m0, res.picks.filter((p) => !part || !/ji|kong/.test(p.grade)).map((p) => p.shan), ran, today, skip) : '';
          // 整年都不宜（太岁、岁破这类）就说「今年」，不说「这个月」，并写明到哪天为止：这里的一年到立春前一天
          const ban = !ming.length && all === 'bu' && !part ? yearBan(res.y, ran, res.picks.map((p) => p.shan)) : undefined, till = ming.length ? monthSpan(res.y, 12).b : ban?.till ?? '', headWhen = till ? (thisY ? '今年' : `${res.y}年`) : when;
          const at = ran.where === '前' || ran.where === '后' ? `在屋${ran.where}动，` : ''; // 只在屋前、屋后有忌的，写明说的是哪里
          const mingSay = ming.length ? `${ming.join('、')}的出生年${headWhen}落在这边（书上叫「年的」），到${dayY(till)}别在这边大修、动土。` : '';
          const dayOf = sits ? '方位上可以动；这边是房子背靠的一边，哪天动以下面「修房子的一面」里的日子为准。' : '方位上可以动，哪天动另挑日子。'; // 方位好不等于有日子：朝南的房子动北边，「修房子的一面」大半年没有好日子（盲审五 w57m-2）
          const say = ming.length ? `${halves ? `只看年月，${okP.join('、')}没有忌；可是` : /ji|kong/.test(all) ? '只看年月，这一方没有忌；可是' : '老书说这段日子这一方忌动土、修造；'}${mingSay}` : {
            bu: till ? `老书说这一方忌动土、修造，忌到${dayY(till)}。` : `老书说这段日子这一方最忌动土、修造。${ban?.some.length ? `${ban.some.map(fangName).join('、')}${thisY ? '今年' : `${res.y}年`}整年都忌，忌到${dayY(monthSpan(res.y, 12).b)}。` : ''}`,
            zhi: okMonth ? '这一方有老书说的「煞」，最省事是换个没有煞的月份再动。' : later ? '这一方有老书说的「煞」，三段好动的月份不一样。' : `这一方有老书说的「煞」，${at}往后一年每个月都有忌；不急的先放一放，急的照下面说的办。`, // 余项 9：没有干净的月份时不再叫人换月份
            // 第十轮复测 p17-N2：三段里有的有吉神照到，总句不说「没有吉神」
            kong: ((j) => xj(j.length ? `这一方没有凶神，${j.join('、')}还有吉神照到，${dayOf}` : `这一方没有吉神也没有凶神，${dayOf}`))(res.picks.filter((p) => p.grade === 'ji').map((p) => fangName(p.shan))),
            ji: `这一方有吉神照到，老书说宜修造；${dayOf}`,
          }[all] + (!res.m && thisY && /ji|kong/.test(all) ? `这话管到${dayY(monthSpan(res.y, 12).b)}。` : ''); // 看今年全年的，年底看只剩一个来月（App-12）
          const noOf = (g: Grade) => res.picks.filter((p) => p.grade === g).map((p) => fangName(p.shan)).join('、');
          const head = part ? `${name}：${res.m && !curM ? '' /* 别的月份：日子写在下面一行，大字里不拆成两半 */ : when}${okP.join('、')}能动，${noP.join('、')}${res.picks.some((p) => p.grade === 'bu') ? '先别动' : WORD.zhi.tag /* 和下面那行的标签同一个词（盲审三 t24m-21） */}` : ban?.some.length && res.picks.some((p) => p.grade !== 'bu') ? `${name}：${when}${noOf('bu')}别动，${noOf('zhi')}少动` : `${name}：${headWhen}${w.head}`;
          const fix = okMonth ? `${okMonth.a.slice(0, 4)}年${cn(okMonth.a)}到${cn(okMonth.b)}${at ? at.slice(0, -1) : '动'}，就没有这些忌${till && okMonth.a > monthSpan(res.y + 1, 1).a ? '；立春以后到那之前，每个月还另有忌' : ''}。` : ''; // 「忌到2月3日」和「4月5日起才行」中间那两个月也要说（App-11）
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={w.tone}
                head={head}
                say={part ? `${res.m && !curM ? `说的是${start}到${end}。` : ''}站在房子正中看，${name}分三段：${noP.join('、')}这时候${all === 'bu' ? '老书说最忌动土' : '有老书说的「煞」'}，另外的没有忌。` : `${say}${mixed && !ming.length ? '这一方左、中、右三段不一样。' : ''}`}
                rows={[
                  ...(halves && ming.length ? [['只看年月', `${okP.join('、')}没有忌，${noP.join('、')}有忌`] as [ReactNode, ReactNode]] : ming.length && /ji|kong/.test(all) ? [] : ((seen: Set<string>) => (same ? res.picks.slice(0, 1) : res.picks).map((p): [ReactNode, ReactNode] => [same ? res.picks.map((x) => fangName(x.shan)).join('、') : fangName(p.shan), <><Tag tone={WORD[p.grade].tone}>{WORD[p.grade].tag}</Tag><small>{tidy(xj(why(p.items, p.grade, seen)))}</small></>]))(new Set())),
                  ...(isZhong && !(ming.length && /ji|kong/.test(all)) ? [['房子正中', <><Tag tone={WORD[zg].tone}>{WORD[zg].tag}</Tag><small>{tidy(midWhy)}</small></>] as [ReactNode, ReactNode]] : []),
                  ...(extraG.length ? [[`在屋${ran.where}动`, <><Tag tone={WORD[worst(extraG)].tone}>{WORD[worst(extraG)].tag}</Tag><small>{tidy(`${res.extra.filter((e) => e.grade === worst(extraG)).map(plainFirst).join('；')}`) /* 推算 C9：说出原因 */}</small></>] as [ReactNode, ReactNode]] : []),
                  ...(huang ? [['另有一说', <>{`${res.y}年五黄也到${gong === '中' ? '正中' : '这一边'}`}<small>{tidy('五黄是老书说的凶星，有的书说它到的那一边要避；讲究的，换一年再动')}</small></>] as [ReactNode, ReactNode]] : []),
                  ...(sits ? [['房子背靠这边', <>还要看大门朝向<small>{tidy(['这里只看方位。你家大门朝', menXiang(ran.shan).dir, '，这一边动工还有朝向的讲究，以', <PickLink id="xiufang" from="修房动土方位" told={told} key="x" className="dj-inline" href={`#/pick?e=xiufang${span ? `&m=${span.a.slice(0, 7)}` : ''}`}>修房子的一面</PickLink>, '里的日子为准'])}</small></>] as [ReactNode, ReactNode]] : []),
                  // 大字结论里已经写了日子的，不再重复一行
                  ...(till ? [['看的时间', <><Keep>{dayY(monthSpan(res.y, 1).a)}到<Zw />{dayY(till)}</Keep><small>{tidy(FROM_CHUN)}</small></>]] as [ReactNode, ReactNode][] : !span || curM ? [['看的时间', span ? <><Keep>{start}到<Zw />{end}</Keep><small>{tidy(`老书叫${monSay(res.m! - 1)}；月份按节气分，不从农历初一起`)}</small></> : <>{`${res.y}年全年`}<small>{tidy(FROM_CHUN)}</small></>]] as [ReactNode, ReactNode][] : []),
                ]}
              />
              <Todo
                items={[
                  ...(stop ? [
                    fix || later || (part ? `${noP.join('、')}往后一年里每个月都有忌，能不动就先不动。` : `${at || '这一方'}往后一年里每个月都有忌，能不动就先不动。`),
                    ...(okAll.length + okPart.length ? [`${when}屋里别的能动的地方：${[okAll.join('、'), okPart.length && `${okAll.length ? '另外' : ''}${okPart.join('、')}这${okPart.length > 1 ? '几' : '一'}段也行`].filter(Boolean).join('；')}。急着修的可以先修这些地方，哪天动另挑日子${backOk ? `；${back}边是房子背靠的一边，以「修房子的一面」里的日子为准` : ''}。`] : []),
                    tidy([allPick.some((i) => i.kind === 'zhi' && zhiFa(i.name)) ? <>这时候非动这一方不可的，先看<OpenMore title="书上说的化解">书上说的化解办法</OpenMore>，再到</> : '这时候非动这一方不可的，到', <a key="p" className="dj-inline" href="#/pro">日课单</a>, '排好日子，给师傅核对。']),
                  ] : []),
                  '只是打孔、挂画、装柜子、换灯，不算动土，照常做。刷墙也不用看方位；想挑日子的，装修里顺带刷的看「室内装修」，单独刷的看「泥壁粉刷」。' /* 刷墙那一页有「大凶」的日子，这里原来只说「照常做」（盲审五 w57m-6） */,
                  ...(expecting(jia, nowParts().date) ? ['家里有孕妇：打孔、钉钉子避开当天胎神那一处就行，在哪边看「今日」页的「胎神」；是老讲究，没有医学依据。'] : []),
                  tidy(['屋里砸墙、装修，', <PickLink key="zx" id="xiufang" from="修房动土方位" told={told} className="dj-inline" href={`#/pick?e=zhuangxiu${span ? `&m=${span.a.slice(0, 7)}` : ''}`}>去挑室内装修的日子</PickLink>, '；挖土、打地基，' /* 原来只有破土动工一个去处，砸墙的人白等几个月（盲审五 w57m-1） */, <PickLink key="dt" id="xiufang" from="修房动土方位" told={told} className="dj-inline" href={`#/pick?e=dongtu${span ? `&m=${span.a.slice(0, 7)}` : ''}`}>去挑破土动工的日子</PickLink>, "。"]), /* 设计复审 g5-19：链接说去做什么，不写界面路径 */
                  tidy(['不动工也想摆顺的，', <a key="j" className="dj-inline" href="#/tuisuan/wojia">看我家九宫格</a>, '。']),
                ]}
              />
              <ShareBar key={`s${JSON.stringify(ran)}`} tool="修房动土方位" path="xiufang" big={head} sub={`看的是${till ? `${dayY(monthSpan(res.y, 1).a)}到${dayY(till)}` : span ? `${dayY(span.a)}到${dayY(span.b)}` : `${res.y}年全年（从立春算起）`}` /* 发给业主、工人的，图上看得出说的是哪几天（盲审二 s28m-9） */} lines={((ps: string[], rest: string[]) => (ps.length + rest.length > 5 ? [ps.join('；'), ...rest] : [...ps, ...rest]) /* 最多五条（D-0047 第 53 条）：三段、屋前屋后、改到哪个月都有时，三段并成一条 */)(ming.length ? [mingSay.replace(/你/g, '我')] : res.picks.map((p) => `${fangName(p.shan)}：${WORD[p.grade].tag}`), [...(extraG.length ? [`在屋${ran.where}动：${WORD[worst(extraG)].tag}`] : []), ...(fix || later ? [(fix || later).replace(/。$/, '')] : []) /* 图上、复制的各行都不带句号 */])} />
              <AskFang ask="别的地方要动，在哪一边？" spot={spot} mid={{ tone: WORD[zg].tone, tag: WORD[zg].tag, say: `${midWhy}。` }} now={name === '房子正中' ? '中' : /^正?(东南|东北|西南|西北|[东南西北])/.exec(name)?.[1]} />
              <More title="整张方位图">
                <PlanGrid
                  caption={`${when}各方位能不能动`}
                  center={<>房子正中<br /><Tag tone={WORD[zg].tone} className={WORD[zg].className}>{WORD[zg].tag}</Tag></>}
                  spot={spot}
                />
                <ul className="fz-key k3">
                  <li><Tag tone="ji">宜动</Tag><span>{tidy("有吉神照到（吉方），书上说宜修")}</span></li>
                  <li><Tag tone="ji" className="xf-kong">可以动</Tag><span>{tidy("没有吉神也没有凶神，哪天动另挑日子")}</span></li>
                  <li><Tag tone="ping">少动</Tag><span>{tidy("有老书说的「煞」：能不动就不动，非动不可的，看下面「书上说的化解办法」")}</span></li>
                  <li><Tag tone="xiong">别动</Tag><span>{tidy("书上最忌的，换个月份或明年再说")}</span></li>
                </ul>
              </More>

              <More title="这一方为什么这样说">
                <p>{tidy('古书说每年、每月都有一些「神」落在房子的各个方向：凶的叫「煞」，好的叫「吉神」，每年每月换地方。按官修的《协纪辨方书》分四档：不宜动（图上写「别动」）、有煞要化解（写「少动」）、可以动（书上叫「空利方」）、吉方（写「宜动」）。一白、六白、八白、九紫（合称「紫白」）是每年每月轮到各方的吉星。')}</p>
                <p>{tidy(`${res.y}年是${res.gz}年（从立春算起）${span ? `；${res.m === 11 ? follow('冬月') : res.m === 12 ? follow('腊月') : MON[res.m! - 1] /* 第八轮二 share#3（T11.1）：简体冬月、腊月；「老书叫十一月」那句照旧 */}从${start}${span.jie}到${end}` : ''}。${ran.place && ran.place !== '家' ? `看的是「${ran.place}」。` : ''}`)}</p>
                <ul className="dj-list">
                  {res.picks.map((p) => (
                    <li key={p.shan}>
                      <strong>{tidy(`${fangName(p.shan)}（${p.shan}山）：${GRADE_SAY[p.grade]}。`)}</strong>
                      {(['bu', 'zhi', 'xiao', 'ji'] as const).map((k) => {
                        const xs = p.items.filter((i) => i.kind === k);
                        return xs.length ? <span key={k}>{tidy(`${KIND[k]}：${names(xs)}。`)}</span> : null;
                      })}
                    </li>
                  ))}
                  {isZhong && res.zhongGrade && (
                    <li>
                      <strong>房子正中（中宫）：{GRADE_SAY[res.zhongGrade]}。</strong>
                      {res.zhong.length ? tidy(` 这里落了：${names(res.zhong)}。`) : ''}
                    </li>
                  )}
                  {res.extra.map((e) => <li key={e.text}>{tidy(`${shanDir(e.text)}。`)}</li>)}
                </ul>
                {(ran.where === '前' || ran.where === '后') && <p>{tidy('房子背靠的一方叫「坐山」，门前朝的一方叫「向」。古书说在屋后动工算「修山」，在屋前动工算「修向」，各有要避的神。')}</p>}
                {!ran.shan && <p>{tidy('填上房子背靠哪一方，还能看屋前、屋后、屋中各自的讲究。')}</p>}
              </More>

              {allPick.some((i) => i.kind === 'zhi') && (
                <More title="书上说的化解办法">
                  <p>{tidy('「化解」书上叫「制化」：用吉星、吉日去压住凶神。下面只是书上的说法，要按年、月、日、时和主人生年配合，请择日师傅实地看后定，不要自己照着做。')}</p>
                  <ul className="dj-list">
                    {[...new Set(allPick.filter((i) => i.kind === 'zhi' && zhiFa(i.name)).map((i) => i.name.replace(/（.*$/, '')))].map((n) => <li key={n}>{tidy(`${n}：${zhiFa(n)}。`)}</li>)}
                  </ul>
                </More>
              )}

              {(has(/戊己|大月建|小月建|丙丁独火|月游火|太岁/) || res.other.length > 0 || huang) && (
                <More title="各书说法不一样的地方">
                  <p>{tidy('上面照官修的《协纪辨方书》；别的书说得不一样的，列在下面，供参考。')}</p>
                  {has(/戊己/) && <p>{tidy('戊己煞（都天）：《协纪辨方书》引《选择宗镜》说戊己方必不可修；这部书的编者说这本是误传，不必忌。')}</p>}
                  {has(/大月建/) && <p>{tidy(`大月建：《协纪辨方书》引《选择宗镜》说所到一方必不可修；这部书的编者说只有它回到本宫（叫「还位」）、带戊己或五黄、或飞入正中时才要避${ue ? `；这个月${huanwei ? '正是还位' : '不是还位'}` : ''}。`)}</p>}
                  {has(/小月建/) && <p>{tidy('小月建（小儿煞）：《协纪辨方书》引《选择宗镜》说必不可修，指家里有小孩怕犯；这部书的编者认为没有根据。')}</p>}
                  {has(/丙丁独火|月游火/) && <p>{tidy('丙丁独火、月游火：《协纪辨方书》引《选择宗镜》说有制才可修；这部书的编者说只有和年独火或飞大煞落在同一方时才要紧。')}</p>}
                  {has(/太岁/) && <p>{tidy('太岁：《协纪辨方书》引《选择宗镜》说太岁方带戊己、打头火、金神时必不可修，否则要吉星同到才可修；这部书的编者说兴造能缓就缓，不如不动太岁方。')}</p>}
                  {huang && <p>{tidy(`五黄：${res.y}年到${gongSay(gong)}。上面的四档不算它；有的书说它到的那一方也要避。`)}</p>}
                  {sameSay(res.other.filter((o) => o.hit)).map((o) => (
                    <p key={o.book + o.name}>{tidy(`${o.book}：${o.name}在${placeSay(o.theirs, o.yue)}；《协纪辨方书》推在${placeSay(o.ours, o.yue)}。这一条和你要动的方位有关。${oddSay(o)}`)}</p>
                  ))}
                  {res.other.some((o) => !o.hit) && (
                    <ul className="dj-list">
                      {sameSay(res.other.filter((o) => !o.hit)).map((o) => <li key={o.book + o.name}>{tidy(`${o.book}：${o.name}在${placeSay(o.theirs, o.yue)}；《协纪辨方书》在${placeSay(o.ours, o.yue)}。${oddSay(o)}`) /* 推算 C9：不括号套括号 */}</li>)}
                    </ul>
                  )}
                </More>
              )}

              {ue && span ? (
                <More title="这个月各方的神和「出游日」">
                  <p>{tidy('月里的神每个月换地方，有的一走就是一整方（书上叫「飞宫」）。')}</p>
                  <ul className="dj-list">
                    <li>{tidy(`吉方：天道在${ue.天道}方，天德在${shanSay(ue.天德)}，月德在${shanSay(ue.月德)}。书说这几方宜修造。`)}</li>
                    <li>{tidy(`紫白吉星：一白到${gongSay(ue.月紫白_一白)}，六白到${gongSay(ue.月紫白_六白)}，八白到${gongSay(ue.月紫白_八白)}，九紫到${gongSay(ue.月紫白_九紫)}。`)}</li>
                    <li>{tidy(`月破在${shanSay(ue.月破)}；月三煞在${[ue.劫煞, ue.灾煞, ue.月煞].map(shanSay).join('、')}。`)}</li>
                    <li>{tidy(`大月建到${gongSay(ue.大月建)}，小月建（小儿煞）到${gongSay(ue.小月建)}。`)}</li>
                    <li>{tidy(`飞天官符到${gongSay(ue.天官符)}，飞地官符到${gongSay(ue.地官符)}，飞大煞（月打头火）到${gongSay(ue.飞大煞)}。`)}</li>
                    <li>{tidy(`丙丁独火到${ue.丙丁独火.split('/').map(gongSay).join('、')}，月游火到${gongSay(ue.月游火)}。`)}</li>
                  </ul>
                  <p>{tidy(`出游日：书说太岁以下的神逢下面这些日子出去游，游到的那一方仍忌，其余各方可以一起开工。这个月有：${chuyouDays.length ? chuyouRuns(chuyouDays).map(([a, b, f]) => `${cn(a)}${a === b ? '' : `到${cn(b).replace(/^\d+月/, (m) => (m === cn(a).match(/^\d+月/)?.[0] ? '' : m))}`}游${f === '中' ? '正中' : `${f}方`}`).join('；') : '没有'}。`) /* 2026-12-17：连着几天游同一方的合成一段，不再一天一个干支列十几遍 */}</p>
                </More>
              ) : (
                <More title="「出游日」：哪些日子神不在家">
                  <p>{tidy(`书说太岁以下的神逢${CHUYOU.map(([f, d]) => `${d[0]}起五天游${f === '中' ? '正中' : `${f}方`}`).join('，')}；游到的那一方仍忌，其余各方可以一起开工。选了月份会列出具体日子。`)}</p>
                </More>
              )}

              <More title={`${res.y}年二十四个细方位总表`}>
                <p>{tidy('古书把一圈方向分成二十四份（叫「二十四山」），每三份合成一方（叫一「宫」）；屋子正中叫「中宫」。下面逐份列这一年落了哪些神。「小煞」书上说不必专门去化解，平面图上不另标。')}</p>
                <div className="dj-table is-short1">
                  <table>
                    <thead><tr><th>方位</th><th>{res.y}年</th>{ue && <th>本月</th>}</tr></thead>
                    <tbody>
                      {res.rows.flatMap((r) => r.shans.map((s, i) => (
                        <tr key={s.shan}>
                          <td>{i === 1 ? <><span className="alm-nw">{r.dir}</span><br /></> : null}{s.shan}山</td>{/* 审图 2026-12-21：「东北·艮山」两行写，窄屏第一列不那么宽，右列不被截 */}
                          <td>{short(nianOnly(s.items), /（年紫白）/g)}</td>
                          {ue && <td>{short(yueOnly(s.items), /（月紫白）/g)}</td>}
                        </tr>
                      )))}
                      <tr><td>中宫</td><td>{short(nianOnly(res.zhong), /（年紫白）/g)}</td>{ue && <td>{short(yueOnly(res.zhong), /（月紫白）/g)}</td>}</tr>
                    </tbody>
                  </table>
                </div>
                <p>{tidy(`年紫白（九颗星每年轮到各方）：这一年一白到${gongSay(res.zibai.一白)}，六白到${gongSay(res.zibai.六白)}，八白到${gongSay(res.zibai.八白)}，九紫到${gongSay(res.zibai.九紫)}，书说这几方修造吉；五黄到${gongSay(res.zibai.五黄)}，是凶星。`)}</p>
                {res.nianKe && <p>{tidy(res.nianKe.ke ? `坐${res.nianKe.shan}山这一年逢「年克山家」（这一年的五行克这个坐向），书说屋后修造要避开或请师傅化解。` : res.nianKe.dongzhi ? `坐${res.nianKe.shan}山冬至后到立春前逢「年克山家」（那段时间的五行克这个坐向）。` : `坐${res.nianKe.shan}山这一年没有「年克山家」（这一年的五行克这个坐向）这一忌。`)}</p>}
              </More>
            </>
          );
        })()}
      </div>
    </div>
  );
}
