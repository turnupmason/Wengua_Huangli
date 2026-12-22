/**
 * 历法库的农历年只记住上一次算的那一年：一月横跨两个农历年，来回切换就每次重算整年（撕页 45 毫秒变 300 毫秒）。
 * 这里让它多记几年；算法和结果不变，库内部调用的也是这个 fromYear。
 */
import { LunarYear } from 'lunar-javascript';

const real = LunarYear.fromYear;
const memo = new Map<number, ReturnType<typeof real>>();
LunarYear.fromYear = (y: Parameters<typeof real>[0]) => {
  const n = Number(y);
  let v = memo.get(n);
  if (!v) {
    v = real(y);
    if (memo.size >= 16) memo.delete(memo.keys().next().value!);
    memo.set(n, v);
  }
  return v;
};
