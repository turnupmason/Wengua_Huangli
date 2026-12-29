/**
 * 小六壬「我的占问」：写了想问什么的记下来，过后回来标准不准（第十轮 p25-2）；第二天今日页问一句（第十一轮 r39-2）。
 * 只存这台设备，最多 50 条。看病、轻生、说自己很难受的不记（domain/qiuzhu.ts）；早先记下的也不再列。
 */
import { isHeavy } from './qiuzhu';
import { isSecretWord } from './secret';
import { GONGS } from './gongs';
import type { AskKind } from './xiaoliuren';

/** at：哪天问的（早先的记录没有，按起课那天算）；head：当时的一句话结论（早先的没有）；hit：准不准，null 是「不用再问」；next：哪天再来问（「还不知道」、出结果那天的第二天）。 */
export type Ask = { q: string; date: string; time: string; gong: string; at?: string; head?: string; hit?: boolean | null; next?: string; /** 点的「你盼的是？」哪一样 */ want?: 'yes' | 'no' | 'when' | 'which'; /** 首页哪天问过；没答也不再念第二天，答「还不知道」的重新算 */ s?: string[] };
const KEY = 'huangli.asks';
export function readAsks(): Ask[] {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(l) ? l.filter((x) => x && typeof x.q === 'string' && typeof x.date === 'string' && GONGS.some((g) => g.name === x.gong) && !isHeavy(x.q)) : [];
  } catch {
    return [];
  }
}
export function writeAsks(l: Ask[]) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* 存不下就只在本页显示 */ }
  return l;
}
export const sameAsk = (a: Ask, b: Ask) => a.q === b.q && a.date === b.date && a.time === b.time;
export const addAsk = (l: Ask[], x: Ask) => (l.some((y) => sameAsk(x, y)) ? l : [x, ...l].slice(0, 50));
/** 标准不准，存好，返回新的一份。 */
export const markAsk = (a: Ask, hit: boolean | null | undefined) => writeAsks(readAsks().map((y) => (sameAsk(a, y) ? { ...y, hit } : y)));

/** 点了「你盼的是？」：答的话跟着换。 */
export const askWant = (a: Ask, want: Ask['want'], head: string) => writeAsks(readAsks().map((y) => (sameAsk(a, y) ? { ...y, want, head } : y)));

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 还不知道：过几天再问。 */
export const LATER_DAYS = 5;
/** 记下哪天再问，存好，返回新的一份。 */
export const askLater = (a: Ask, next: string) => writeAsks(readAsks().map((y) => (sameAsk(a, y) ? { ...y, next, s: undefined } : y)));
/** 要等结果的（考试过不过、录取、面不面得上、体检报告……）：第二天多半还不知道，隔几天再问（30 天验收 L01-1）。「明天面试顺不顺」当天就知道，照旧第二天问。 */
export const waitsResult = (q: string) => /考(?!虑)|成绩|出分|分数|过不过|能不能过|能过|及格|挂科|录取|录用|面上|面得上|offer|入职|上岸|中标|批下来|审批|签证|摇号|中签|结果|报告|答辩|转正|晋升|升职|加薪|涨薪/i.test(q.replace(/有结果/g, '')) /* 「我和他有没有结果」没有出结果的那天 */;
/** 当天考、过些天才知道的。 */
const EXAM_WAIT = /考(?!虑)|成绩|出分|分数|录取|录用|报告|审批|签证/;
/** 问里说了是哪天的事（「周二转正答辩」「后天面谈」）：那天过了才问准不准（r22b-4：答辩当天早上八点就问）。 */
const cn = (s: string) => Number(s) || [...s.replace(/^十/, '一十')].reduce((n, c) => (c === '十' ? n * 10 : n + ' 一二三四五六七八九'.indexOf(c)), 0);
/** 「1月4日去贵阳」「4号面试」「二月三号」：写了几月几号的。早已过去的不算（问的是结果）。 */
const saidDate = (q: string, d: string): string | undefined => {
  const m = /(?:(\d{1,2}|[一二三四五六七八九十]{1,2})月(?:份)?)?(\d{1,2}|[一二三四五六七八九十]{1,3})(?:[日号](?![楼线店院门铺机房厅桌馆球床])|(?=去|到|走|出发))/.exec(q);
  if (!m || (!m[1] && !/[日号]/.test(m[0]))) return undefined;
  const [y, mo] = d.split('-').map(Number), day = cn(m[2]), M = m[1] ? cn(m[1]) : mo;
  if (!(M >= 1 && M <= 12 && day >= 1 && day <= 31)) return undefined;
  const at = (n: number) => new Date(Date.UTC(m[1] ? y + n : y, m[1] ? M - 1 : mo - 1 + n, day)).toISOString().slice(0, 10), x = at(0) >= d ? at(0) : at(1);
  return (Date.parse(x) - Date.parse(d)) / 864e5 > (m[1] ? 200 : 20) ? undefined : x;
};
const saidDay = (a: Ask): string | undefined => {
  const d = a.at ?? a.date, on = saidDate(a.q, d);
  if (on) return on;
  const m = /(下?)(?:周|星期|礼拜)([一二三四五六日天])/.exec(a.q);
  if (/大后天/.test(a.q)) return plus(d, 3);
  if (/后天/.test(a.q)) return plus(d, 2);
  if (/明[天早晚]/.test(a.q)) return plus(d, 1);
  if (/今[天早晚]|下午/.test(a.q) && !EXAM_WAIT.test(a.q)) return d; // 问的就是今天，第二天就有结果（r22-F）
  if (!m) return undefined;
  const w = '一二三四五六日'.indexOf(m[2] === '天' ? '日' : m[2]), now = (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
  return plus(d, m[1] ? 7 - now + w : (w - now + 7) % 7);
};
const EXAM = /考(?!虑)|面试|晋升|升职|转正|答辩|谈话|面上|面得上|成绩|出分|分数|过不过|能过|及格|挂科|录取|录用|上岸/;
/** 哪天起可以问准不准。exams：定好的考试、面试日子；问的是这类事的，过了那天才问（30 天验收第二次 L01-F）。 */
export const askFrom = (a: Ask, exams: string[] = [], results: string[] = []) => {
  const on = EXAM.test(a.q) ? exams.filter((d) => d >= (a.at ?? a.date)).sort()[0] : undefined;
  const day = saidDay(a), from = a.next ?? (day ? plus(day, 1) : plus(a.at ?? a.date, waitsResult(a.q) ? LATER_DAYS : 1));
  // 考研、考公这类要等个把月才出分，记了哪天出成绩的从那天算（r06-N4）
  // 记了哪天出成绩的，当天就问（L01-DD）
  const known = on && results.filter((d) => d >= on).sort()[0];
  const out = on && (known ? plus(known, -1) : (/考研|初试|考编|考公|国考|省考|联考|教资|事业编|[四六]级|雅思|托福|法考|注会|职称/.test(a.q) ? plus(on, 35) : on));
  return out && plus(out, 1) > from ? plus(out, 1) : from;
};

/** 标过几次、准了几次。 */
export const askScore = (l: Ask[]) => ({ marked: l.filter((x) => typeof x.hit === 'boolean').length, hit: l.filter((x) => x.hit === true).length });
/** 问过一个星期还没答的，不再追着问（「我的」里照样能标）。 */
const ASK_FOR = 7;
/** 说了「没过」：同一场的那几问不再追着问准不准（r30b-3）。 */
export const quietExam = (on: string) => writeAsks(readAsks().map((a) => (a.hit === undefined && EXAM.test(a.q) && (a.at ?? a.date) <= on ? { ...a, hit: null } : a)));
/** 首页回头问时一律这么叫，不念原话：旁人低头就看见（D-0045 第 1 条；r28i-2）。原来只挡「分手、辞职」这几个词，「他是不是外面有人了」就漏出来了。 */
export const ASK_NAME = '一件事';
/** 说得出是哪一类事，不说是哪一件（r06h-4：隔了几天只写「一件事」，想不起来）。感情、私话，和分不出的照旧叫一件事。 */
const KIND_SAY: Partial<Record<AskKind, string>> = { exam: '考试', work: '工作', win: '输赢', trip: '出门的事', find: '找东西的事', wait: '等消息的事', money: '钱的事', do: '拿主意的事', bad: '担心的事', ok: '能不能成的事' };
export const askNameOf = (q: string, kind: AskKind): string => (!askPrivate(q) && KIND_SAY[kind]) || ASK_NAME;
/** 私话：发出去的图和字上不带。 */
export const askPrivate = (q: string) => isSecretWord(q) || /分手|离婚|复合|前任|出轨|外面有人|小三|暧昧|喜欢|爱我|爱上|[他她]|怀孕|备孕/.test(q);
export const seenAsk = (a: Ask, today: string) => (a.s?.includes(today) ? undefined : writeAsks(readAsks().map((y) => (sameAsk(a, y) ? { ...y, s: [...(y.s ?? []), today] } : y))));
/** 今日页用：到了该问的时候、还没标准不准的最近一课；when 是「昨天」「前天」「5 天前」。没有给 null。 */
export function askToReview(today: string, l: Ask[] = readAsks(), exams: string[] = [], results: string[] = []): { ask: Ask; when: string } | null {
  const ago = (a: Ask) => Math.round((Date.parse(today) - Date.parse(a.at ?? a.date)) / 86400000);
  const ask = l.filter((a) => a.hit === undefined && ago(a) >= 1 && (!a.s?.length || a.s.includes(today)) /* 问过一回就收（r06h-4：「掐到空亡……准不准？」一连念几天） */ && today >= askFrom(a, exams, results) && today < plus(askFrom(a, exams, results), ASK_FOR)).sort((a, b) => ago(a) - ago(b))[0];
  return ask ? { ask, when: ['昨天', '前天'][ago(ask) - 1] ?? `${ago(ask)} 天前` } : null;
}
