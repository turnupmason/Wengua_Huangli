/**
 * 「我家」资料（1.15.0 相主扶山，D-0011）：事主（宅长）生日、女主人生日、住宅坐山。
 * 生日只存在这台设备（localStorage），发给服务器的只有推出来的生年干支与坐山（CLAUDE.md 第七节）；孩子的资料一概不发。
 * 生年按立春分年（《协纪》论相主只论生年）；出生时刻只用来判断立春当天生的人属哪一年，没填按中午算。
 */
import { useEffect, useState } from 'react';
import type { Zhu } from '../domain/almanacShared';
import { Lunar, LunarMonth, Solar } from 'lunar-javascript';
import { birthGz } from '../domain/pro';

export interface Jia {
  /** 事主生日 YYYY-MM-DD 与时刻 HH:mm（选填）。 */
  birth?: string;
  time?: string;
  /** 女主人生日（安床、作灶以女命为主）。 */
  nvBirth?: string;
  nvTime?: string;
  /** 住宅坐山（二十四山之一）。 */
  shan?: string;
  /** 单身（创始人 2026-12-07：直接说人——夫妻填丈夫、妻子；单身填自己）。单身女性的生年同时当女命用（安床、作灶）。 */
  single?: boolean;
  sex?: '男' | '女';
  /** 还没有房子／不看房子（婚嫁、开业不需要朝向；AI 用户 u3）。 */
  noHouse?: boolean;
  /** 另外的地方（店铺、新房），各有坐山；按事选日时可选按哪一处（AI 用户 u5）。 */
  places?: { name: string; shan: string }[];
  /** 孩子（D-0019 第 13 条）：称呼与生日，只存本机、不发给服务器；起名时可一键带入生日。称呼不填存「宝宝」（AI 用户 m3）。 */
  kids?: { name: string; birth: string }[];
}

const KEY = 'huangli.jia.v1';

/** 生年干支（按立春分年）。 */
// 填了出生时刻按立春交节时刻分年，没填按立春当天（与出日课同一函数）
export const yearGz = birthGz;

/** 满月日（D-0019 追加确认「满三十天」）：从出生那天算起第 30 天，即生日加 29 天。 */
export function manyueDay(birth: string): string {
  const d = new Date(`${birth}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 29);
  return d.toISOString().slice(0, 10);
}

/** 农历满一个月（有的地方按这天办，第三轮 B-26，只作参考）：农历下个月的同一天；下个月没有这一天取月底。 */
export function lunarManyue(birth: string): string {
  const [y, m, d] = birth.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  const nm = LunarMonth.fromYm(l.getYear(), l.getMonth()).next(1);
  return Lunar.fromYmd(nm.getYear(), nm.getMonth(), Math.min(l.getDay(), nm.getDayCount())).getSolar().toYmd();
}

export const zhuOf = (j: Jia): Zhu | undefined => {
  const own = yearGz(j.birth, j.time);
  const z: Zhu = { gz: own, nv: j.single ? (j.sex === '女' ? own : undefined) : yearGz(j.nvBirth, j.nvTime), shan: j.shan || undefined };
  return z.gz || z.nv || z.shan ? z : undefined;
};

function load(): Jia {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Jia;
  } catch {
    return {};
  }
}

const listeners = new Set<(j: Jia) => void>();

/** 读写「我家」资料；同页各处同步。 */
export function useJia(): [Jia, (j: Jia) => void] {
  const [jia, setJia] = useState<Jia>(load);
  useEffect(() => {
    listeners.add(setJia);
    return () => void listeners.delete(setJia);
  }, []);
  const save = (j: Jia) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(j));
    } catch {
      /* 私密窗口等：只在本页生效 */
    }
    listeners.forEach((l) => l(j));
  };
  return [jia, save];
}

const PLACE_KEY = 'huangli.place';
const placeListeners = new Set<(v: unknown) => void>();
function readPlace(): unknown {
  try {
    return JSON.parse(localStorage.getItem(PLACE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** 选中的是哪一处（'' 是家）。按名称记（AI 用户 u5：按序号记，删改「我家」后会悄悄换成另一处）；名称找不到就回到家。旧版存的序号照旧认一次。 */
export function placeOf(j: Jia, raw: unknown): string {
  const name = typeof raw === 'number' ? j.places?.[raw - 1]?.name : typeof raw === 'string' ? raw : undefined;
  return name && j.places?.some((p) => p.name === name) ? name : '';
}

/** 读写「按哪一处挑」（存 huangli.place）；同页各处同步：选日子、我家摘要、坐向工具。 */
export function usePlace(j: Jia): [string, (name: string) => void] {
  const [raw, setRaw] = useState<unknown>(readPlace);
  useEffect(() => {
    placeListeners.add(setRaw);
    return () => void placeListeners.delete(setRaw);
  }, []);
  const set = (name: string) => {
    try {
      localStorage.setItem(PLACE_KEY, JSON.stringify(name));
    } catch {
      /* 私密窗口等：只在本页生效 */
    }
    placeListeners.forEach((l) => l(name));
  };
  return [placeOf(j, raw), set];
}
