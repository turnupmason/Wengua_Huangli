/**
 * 小六壬「我的占问」：写了想问什么的记下来，过后回来标准不准（第十轮 p25-2）；第二天今日页问一句（第十一轮 r39-2）。
 * 只存这台设备，最多 50 条。看病、轻生、说自己很难受的不记（domain/qiuzhu.ts）；早先记下的也不再列。
 */
import { isHeavy } from './qiuzhu';
import { isSecretWord } from './secret';
import { GONGS } from './gongs';
import type { AskKind } from './xiaoliuren';

/** at：哪天问的（早先的记录没有，按起课那天算）；head：当时的一句话结论（早先的没有）；hit：准不准，null 是「不用再问」；next：哪天再来问（「还不知道」、出结果那天的第二天）。 */
export type Ask = { q: string; date: string; time: string; gong: string; at?: string; head?: string; hit?: boolean | null; next?: string; /** 首页哪天问过；没答也不再念第二天，答「还不知道」的重新算 */ s?: string[] };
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

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** 还不知道：过几天再问。 */
export const LATER_DAYS = 5;
/** 记下哪天再问，存好，返回新的一份。 */
export const askLater = (a: Ask, next: string) => writeAsks(readAsks().map((y) => (sameAsk(a, y) ? { ...y, next, s: undefined } : y)));
/** 要等结果的（考试过不过、录取、面不面得上、体检报告……）：第二天多半还不知道，隔几天再问（30 天验收 L01-1）。「明天面试顺不顺」当天就知道，照旧第二天问。 */
export const waitsResult = (q: string) => /考(?!虑)|成绩|出分|分数|过不过|能不能过|能过|及格|挂科|录取|录用|面上|面得上|offer|入职|上岸|中标|批下来|审批|签证|摇号|中签|结果|报告|答辩|转正|晋升|升职|加薪|涨薪/i.test(q);
/** 当天考、过些天才知道的。 */
const EXAM_WAIT = /考(?!虑)|成绩|出分|分数|录取|录用|报告|审批|签证/;
/** 问里说了是哪天的事（「周二转正答辩」「后天面谈」）：那天过了才问准不准（r22b-4：答辩当天早上八点就问）。 */
const saidDay = (a: Ask): string | undefined => {
  const d = a.at ?? a.date, m = /(下?)(?:周|星期|礼拜)([一二三四五六日天])/.exec(a.q);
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
