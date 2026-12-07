/**
 * 「我家」资料（1.15.0 相主扶山，D-0011）：事主（宅长）生日、女主人生日、住宅坐山。
 * 生日只存在这台设备（localStorage），发给服务器的只有推出来的生年干支与坐山（CLAUDE.md 第七节）。
 * 生年按立春分年（《协纪》论相主只论生年）；出生时刻只用来判断立春当天生的人属哪一年，没填按中午算。
 */
import { useEffect, useState } from 'react';
import { Solar } from 'lunar-javascript';
import type { Zhu } from '../domain/almanacShared';

export interface Jia {
  /** 事主生日 YYYY-MM-DD 与时刻 HH:mm（选填）。 */
  birth?: string;
  time?: string;
  /** 女主人生日（安床、作灶以女命为主）。 */
  nvBirth?: string;
  nvTime?: string;
  /** 住宅坐山（二十四山之一）。 */
  shan?: string;
}

const KEY = 'huangli.jia.v1';
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** 生年干支（按立春分年）。 */
export function yearGz(birth?: string, time?: string): string | undefined {
  const m = birth && DAY.exec(birth);
  if (!m) return undefined;
  const [h, mi] = (time && /^\d{2}:\d{2}$/.test(time) ? time : '12:00').split(':').map(Number);
  try {
    return Solar.fromYmdHms(Number(m[1]), Number(m[2]), Number(m[3]), h, mi, 0).getLunar().getYearInGanZhiByLiChun() as string;
  } catch {
    return undefined;
  }
}

export const zhuOf = (j: Jia): Zhu | undefined => {
  const z: Zhu = { gz: yearGz(j.birth, j.time), nv: yearGz(j.nvBirth, j.nvTime), shan: j.shan || undefined };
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
