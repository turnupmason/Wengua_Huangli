import type { EventId } from './almanacShared';

/** 图上加一行字最多几个字（超出的说一声，不悄悄截，第六轮 E-34）。 */
// 第九轮 S6（k4-R2）：图上印两行（约 40 字），原来一行 24 字，「陈记新店开张 · 电话 8123 4567（虚构）」后半截被截掉
export const NOTE_MAX = 40;
/** 图底、复制文字末尾那一句。 */
export const CARD_NOTE = '传统说法，只作民俗文化参考';

/** 那格里的举例跟着事情走：挑理发的日子，不举「某某家乔迁」。没有合适的就说能写什么。 */
const EG: Partial<Record<EventId, string>> = {
  jiaqu: '某某、某某新婚', dinghun: '某某、某某订婚', kaiye: '某某小馆开业', banjia: '某某家乔迁', gaiwu: '某某家新房封顶', shangliang: '某某家上梁', manyue: '某某家宝宝满月', bairi: '某某家宝宝百日', titai: '某某家宝宝剃胎头',
  yanke: '某某生日，六点到', kaoshi: '某某加油', ruxue: '某某上学去', chuxing: '某某一家回老家', qifu: '全家平安', saomu: '九点在村口集合', shangren: '某某新工作顺利', zhuangxiu: '某某家装修开工',
};
export const noteEg = (e?: EventId) => `如：${(e && EG[e]) ?? '周六上午见'}`;
