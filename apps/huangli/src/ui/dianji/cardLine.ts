/** 一条白话收尾：只有一句的不带句号，几句的末尾补上句号——图上、复制的文字里每条一个样（f30-5）。 */
export const cardLine = (s: string) => (/[。！？]/.test(s.slice(0, -1)) ? s.replace(/([^。！？…」』）》])$/, '$1。') : s.replace(/。$/, ''));
