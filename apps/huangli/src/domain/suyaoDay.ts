import type { EventId } from './almanacShared';

/**
 * 给你的一句：《宿曜经》按本命宿看这天落在哪一位（src/domain/suyao.ts），说成平常话。
 * 前半句只说人的状态，不碰黄历管的事；后半句「适合某事」只在今天黄历也说这件事吉时才接，免得一页两个说法。
 * D-0038 第 9 条：逐句对过卷上 P12、卷下 P27——业宿两卷相反就照实说；安日宜远行、修园宅，不写「待在家里」；衰日只宜解除、疗病。
 */
const SAY: Record<string, [string, [string, EventId][]]> = {
  命: ['放慢一点，照常过就好', []], 胎: ['适合静养，少安排事', []], 业: ['书里两处说法相反，照常过就好', []],
  荣: ['和人打交道比平时顺', [['递交材料', 'shangshu'], ['谈生意', 'qiyue']]],
  衰: ['适合调养歇息，别太赶', []], 危: ['适合和人聊聊，别太奔波', [['聚会请客', 'yanke']]],
  坏: ['事情容易卡住，急事也慢慢来', []], 安: ['适合收拾屋子、添置用品', [['搬家', 'banjia'], ['安床', 'anchuang']]],
  成: ['学东西容易入门，适合看看书', [['拜师上课', 'ruxue']]], 友: ['适合和朋友、家人说说话', [['聚会请客', 'yanke']]], 亲: ['适合联系久没见的亲友', [['聚会请客', 'yanke']]],
};
export function daySay(pos: string, good: (id: EventId) => boolean): string {
  const [say, more] = SAY[pos] ?? ['', []];
  const ok = say ? more.filter(([, id]) => good(id)).map(([t]) => t) : [];
  return say && `${say}${ok.length ? `；${ok.join('、')}也合适` : ''}。`;
}
