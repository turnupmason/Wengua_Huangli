import { CALENDAR_ONLY } from '../../domain/flags';

/**
 * 推算每一项的入口介绍（创始人 2026-12-15：「人们要会用、看得懂」）：干什么用、怎么用、得到什么、结果怎么看（术语白话）。
 * 工具页顶上先显示这一张；各工具的介绍写在 tools/<Id>Intro.ts 或下面，按工具 id 取。
 */
export interface ToolIntro {
  /** 一两句：这是干什么用的、什么时候用得上。 */
  use: string;
  /** 怎么用：一步一句，按页面上的栏目名写。 */
  how: string[];
  /** 能得到什么：一项一句。 */
  get: string[];
  /** 结果怎么看：页面上会出现的每个术语，白话解释它是什么、书上怎么说。 */
  read: [term: string, plain: string][];
  /** 要留意的（各书说法不同、要实地看、仅作参考等），可空。 */
  note?: string;
}

/** 各工具的介绍：tools/<Id>Intro.ts（文件名去掉 Intro、首字母小写即工具 id）。 */
const FILES = {
  ...import.meta.glob<{ default: ToolIntro }>(['./tools/*Intro.ts', '!./tools/{Xiaoliuren,Zhanyan,Jiemeng}Intro.ts'], { eager: true }),
  ...(CALENDAR_ONLY ? {} : import.meta.glob<{ default: ToolIntro }>('./tools/{Xiaoliuren,Zhanyan,Jiemeng}Intro.ts', { eager: true })),
};
export const INTROS: Record<string, ToolIntro> = Object.fromEntries(
  Object.entries(FILES).map(([path, m]) => {
    const name = path.replace(/^.*\/(\w+)Intro\.ts$/, '$1');
    return [name[0].toLowerCase() + name.slice(1), m.default];
  }),
);
