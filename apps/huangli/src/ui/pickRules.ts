/**
 * 选定一件事以后才用到的说法和排序（pickRulesReal.ts）。选日子首页只摆月历和事项，用不到，画完再取，不挡第一眼；
 * 选了事项的，网址带着事项就和这一页一起取，页上点的就等它到了再画（useRules）。没到之前这里都给空。
 */
import { use, useEffect, useRef, useSyncExternalStore } from 'react';
import { skipPlain } from '../domain/nearBest';
import { afterFirstView, eager, inTurn, ownStuff, whenOwn } from '../services/startup';
import type * as O from './pickOwnReal';
import type * as R from './pickRulesReal';

const same = ((t: string) => t) as never, none = (() => '') as never;
export let mildHun: typeof R.mildHun = same;
export let xphLine: typeof R.xphLine = none;
export let wgFreeLine: typeof R.wgFreeLine = none;
export let fenZuo: typeof R.fenZuo = none;
export let guijiSay: typeof R.guijiSay = none;
export let downWhy: typeof O.downWhy = none;
export let hunPlain: typeof R.hunPlain = same;
export let noDownFix: typeof O.noDownFix = () => (t) => t;
export let minnanJi: typeof R.minnanJi = () => false;
export let plainXz: typeof R.plainXz = same;
export let plainYxj: typeof R.plainYxj = same;
export let plainZonghe: typeof O.plainZonghe = () => ({ summary: '', lines: [], good: [], bad: [] });
export let taishenPlain: typeof O.taishenPlain = none;
export let xzOwners: typeof R.xzOwners = () => ({});
export let slowCure: typeof R.slowCure = same;
export let plainCaution: typeof R.plainCaution = same;
export let suDup: typeof R.suDup = () => false;
export let snapChongLine: typeof R.snapChongLine = none;
export let heedFromCodes: typeof O.heedFromCodes = () => [];
export let amAvoid: typeof R.amAvoid = none;
export let amLocal: typeof R.amLocal = none;
export let dayReason: typeof O.dayReason = none;
export let hourPlan: typeof O.hourPlan = () => ({}) as never;
export let hourUse: typeof O.hourUse = () => ({ t: '', say: '' });
export let onlyNow: typeof R.onlyNow = none;
export let movedSay: typeof R.movedSay = none;
export let nearGood: typeof R.nearGood = () => undefined;
export let orderMine: typeof O.orderMine = (ds) => ds;
export let qingSay: typeof R.qingSay = none;
export let rowWhy: typeof O.rowWhy = none;
export let sujiSkip: typeof R.sujiSkip = () => false;
export let whichDay: typeof R.whichDay = () => null;
export let backWhy: typeof O.backWhy = none;
export let oneBook: typeof R.oneBook = none;
export let bestWhy: typeof O.bestWhy = none;
export let compareWith: typeof R.compareWith = () => () => 0;
export let leadWhy: typeof O.leadWhy = none;
export let dayTags: typeof R.dayTags = () => [];
export let fewSay: typeof R.fewSay = none;
export let hourAltDay: typeof R.hourAltDay = () => undefined;
export let hourAltSay: typeof R.hourAltSay = same;
export let kidOrder: typeof R.kidOrder = (ds) => ds;
export let lateHead: typeof R.lateHead = none;
export let partnerPrefer: typeof R.partnerPrefer = () => ({ of: () => 0, loss: '' });
export let rankMonth: typeof O.rankMonth = () => ({ best: [], worst: [], behind: [] });
export let againstPrefer: typeof R.againstPrefer = { of: () => 0, loss: '' };
export let avoidPrefer: typeof R.avoidPrefer = (first) => first;
export let booksAgainst: typeof R.booksAgainst = () => 0;
export let onlyBest: typeof R.onlyBest = none;
export let dayOnly: typeof R.dayOnly = none;
export let onlyHours: typeof R.onlyHours = none;
export let sujiLead: typeof R.sujiLead = none;
export let preferJump: typeof R.preferJump = () => 0;
export let cardBase: typeof R.cardBase = () => ({});
export let cardRows: typeof R.cardRows = () => [];
export let withStar: typeof R.withStar = (rows) => rows;
export let cardTitle: typeof R.cardTitle = none;
export let cutBefore: typeof R.cutBefore = (t) => t;
export let laterDay: typeof R.laterDay = () => undefined;
export let nearBetter: typeof R.nearBetter = () => undefined;
export let nhSay: typeof R.nhSay = none;
export let offGhost: typeof R.offGhost = (rows) => rows;
export let rowSay: typeof R.rowSay = none;
export let swapDay: typeof R.swapDay = () => undefined;
export let warnSay: typeof R.warnSay = none;
export let bookNos: typeof R.bookNos = none;
export let bookRows: typeof R.bookRows = () => [];
export let bookTally: typeof R.bookTally = none;
export let flatWhy: typeof R.flatWhy = none;
export let noShousi: typeof R.noShousi = same;
export let glossTerms: typeof R.glossTerms = same;
export let fewCompare: typeof R.fewCompare = none;
export let fewDays: typeof R.fewDays = () => null;
export let lightest: typeof R.lightest = () => undefined;
export let sharedSpan: typeof R.sharedSpan = none;
export let folkLead: typeof R.folkLead = none;
export let folkName: typeof R.folkName = none;
export let dueNear: typeof O.dueNear = none;
export let pregnantOn: typeof O.pregnantOn = () => false;
export let taishenDayHit: typeof O.taishenDayHit = () => false;
export let taishenHeed: typeof O.taishenHeed = none;
export let taishenPrefer: typeof O.taishenPrefer = () => ({ of: () => 0, loss: '' }) as never;
export let youshenPreg: typeof O.youshenPreg = none;
export let dodged: typeof R.dodged = () => Promise.resolve(undefined) as never;
export let skipDays: typeof O.skipDays = (e, from, _jia, _today, off) => skipPlain(e, from, off);
export let orderOf: typeof O.orderOf = () => ({});
export let orderSay: typeof O.orderSay = none;
export let badNames: typeof O.badNames = () => [];
export let jiaMove: typeof O.jiaMove = () => 0;
export let stackedNotes: typeof O.stackedNotes = () => [];
export let littleWhy: typeof O.littleWhy = none;
export let sangOn: typeof O.sangOn = none;
export let bedSpan: typeof O.bedSpan = () => undefined;
export let moveFrom: typeof O.moveFrom = none;
export let withPals: typeof O.withPals = (d) => d;
export let inShop: typeof O.inShop = none;
export let verdictOf: typeof R.verdictOf = none;
export let calDay: typeof O.calDay = () => ({}) as never;

let on = false, onOwn = false, asked: Promise<void> | undefined, askedOwn: Promise<void> | undefined;
const tell = new Set<() => void>();
/** 告诉 React 已经到了，use() 不用再等一拍。 */
const got = (p?: Promise<void>) => p && Object.assign(p, { status: 'fulfilled', value: undefined });
function plug(r: typeof R) {
  ({ mildHun, xphLine, wgFreeLine, fenZuo, guijiSay, hunPlain, minnanJi, plainXz, plainYxj, xzOwners, slowCure, plainCaution, suDup, snapChongLine, amAvoid, amLocal, onlyNow, movedSay, nearGood, qingSay, sujiSkip, whichDay, oneBook, compareWith, dayTags, fewSay, hourAltDay, hourAltSay, kidOrder, lateHead, partnerPrefer, againstPrefer, avoidPrefer, booksAgainst, onlyBest, dayOnly, onlyHours, sujiLead, preferJump, cardBase, cardRows, withStar, cardTitle, cutBefore, laterDay, nearBetter, nhSay, offGhost, rowSay, swapDay, warnSay, bookNos, bookRows, bookTally, flatWhy, noShousi, glossTerms, fewCompare, fewDays, folkLead, folkName, lightest, sharedSpan, dodged, verdictOf } = r);
  on = true; got(asked);
  tell.forEach((f) => f());
}
function plugOwn(r: typeof O) {
  ({ littleWhy, sangOn, withPals, bedSpan, inShop, orderOf, orderSay, moveFrom, calDay, rankMonth, leadWhy, bestWhy, backWhy, heedFromCodes, skipDays, dayReason, hourUse, rowWhy, orderMine, hourPlan, jiaMove, stackedNotes, badNames, plainZonghe, noDownFix, downWhy, taishenPlain, dueNear, pregnantOn, taishenDayHit, taishenHeed, youshenPreg, taishenPrefer } = r);
  onOwn = true; got(askedOwn);
  tell.forEach((f) => f());
}
/** 取不到的不记着，下回再取。 */
export const loadRules = (): Promise<void> => asked ??= import('./pickRulesReal').then(plug).catch((e) => { asked = undefined; throw e; });
export const loadOwn = (): Promise<void> => askedOwn ??= import('./pickOwnReal').then(plugOwn).catch((e) => { askedOwn = undefined; throw e; });
whenOwn(() => Promise.all([loadRules(), loadOwn()]));
/** 什么都没存过、链接上也只有哪件事哪一天的人，第一眼用不到 pickOwnReal：没有资料时，它们算出来的就是 pickRules 里先给的那些。 */
const hasOwn = () => ownStuff() || /[?&](?!(?:e|m|d)=)/.test(location.hash);
export const needOwn = () => !onOwn && hasOwn();

/** need：这一页已经选了事项，没到就先等着（外层 Suspense 顶上）。 */
export function useRules(need: boolean, member: boolean) {
  const have = useSyncExternalStore((f) => { tell.add(f); return () => tell.delete(f); }, () => Number(on) + Number(onOwn), () => Number(on) + Number(onOwn));
  useEffect(() => { const load = () => Promise.all([loadRules(), loadOwn()]); return on && onOwn ? undefined : eager() ? void load().catch(() => {}) : afterFirstView(() => inTurn(load)); }, []);
  // 这一遍开始时还没到的，中间到了也照样走 use()：React 接着这一遍重画，两回走的步数不一样就报错、整页重来
  const first = useRef(have);
  useEffect(() => { first.current = have; });
  if (need && first.current < 2) {
    use(loadRules());
    if (member || hasOwn()) use(loadOwn());
  }
}
