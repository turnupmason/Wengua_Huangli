/**
 * 事项搜索与现代说法的对照（第三轮 F-01，D-0020「按建议执行」）：只做对照、不新增用事——古书里没有的说法，
 * 跳到古书里最接近的那件事，并写一句「古书里没有『面试』，按『上任入职』看」。表白、约会古书没有相近的事，不硬对。
 * 对照表按裁决建议与试用用户（n1、y1、y2、y4）提的说法整理；只影响找事，不影响判定。
 */
import { EVENT_LIST, HIDDEN_EVENTS, type EventId } from './almanacShared';

/** 现代说法 → 古书里最接近的事；note 写在结果旁边。 */
const ALIAS: { words: string[]; to: EventId[]; note?: string }[] = [
  { words: ['面试', '求职', '找工作', '换工作', '跳槽', '入职', '上班', '新工作', '升职'], to: ['shangren'], note: '古书里没有「{q}」，按「上任入职」看' },
  { words: ['考试', '高考', '中考', '考研', '考公', '考证', '笔试'], to: ['kaoshi'], note: '考试的日子一般是定好的，按「应试赴考」看动身、报名的日子' },
  { words: ['剪头发', '剪发', '理发', '剃头', '烫发', '染发'], to: ['titou'] },
  { words: ['租房', '搬出合租', '合租', '乔迁', '入伙', '入住', '新居', '搬新家'], to: ['banjia'], note: '古书里没有「{q}」，按「搬家入宅」看' },
  { words: ['旅游', '旅行', '度假', '出差', '出门', '出国'], to: ['chuxing'], note: '古书里没有「{q}」，按「出行远行」看' },
  { words: ['提车', '买车', '新车'], to: ['qiyue', 'chuxing'], note: '古书里没有「{q}」：签单付款按「签约交易」看；提车后要开远路的，另看「出行远行」' },
  { words: ['签合同', '签约', '买卖', '交易', '成交'], to: ['qiyue'] },
  { words: ['装修', '翻新', '动工', '开工装修'], to: ['dongtu'], note: '古书里没有「{q}」，按「动土装修」看' },
  { words: ['领证', '登记结婚', '结婚', '婚礼', '摆喜酒', '办婚礼'], to: ['jiaqu'], note: '「{q}」的日子按「婚嫁」看' },
  { words: ['订婚', '提亲', '下聘', '过大礼'], to: ['dinghun'] },
  { words: ['开店', '开张', '开工', '开市', '开公司', '新店'], to: ['kaiye'] },
  { words: ['买房', '置业', '买楼', '买地'], to: ['maifang'] },
  { words: ['看病', '看医生', '就医', '体检', '求医'], to: ['qiuyi'], note: '看病、手术的时间以医生安排为准；按「求医就诊」只作参考' },
  { words: ['请客', '聚餐', '宴请', '摆酒', '生日宴', '寿宴', '开席'], to: ['yanke'] },
  { words: ['满月', '满月酒', '弥月'], to: ['manyue'] },
  { words: ['剃胎毛', '剃胎发', '胎毛'], to: ['titai'] },
  { words: ['打耳洞', '穿耳'], to: ['chuaner'] },
  { words: ['断奶'], to: ['duanru'] },
  { words: ['拜佛', '烧香', '上香', '还愿', '许愿', '祈福'], to: ['qifu'] },
  { words: ['上坟', '扫墓', '清明祭祖'], to: ['saomu'] },
  { words: ['祭祖', '拜祖先', '拜神'], to: ['jisi'] },
  { words: ['新床', '换床', '买床'], to: ['anchuang'] },
  { words: ['做衣服', '定做衣服', '做西装', '裁缝'], to: ['caiyi'] },
  { words: ['借钱', '借款', '放贷'], to: ['jiechu'] },
  { words: ['收钱', '讨债', '收款', '要账'], to: ['shoucai'] },
  { words: ['打官司', '起诉', '诉讼'], to: ['susong'] },
  { words: ['种树', '种花', '种菜'], to: ['zaizhong', 'zaihua'] },
  { words: ['养宠物', '领养猫', '接猫'], to: ['namao'] },
  { words: ['领养狗', '接狗'], to: ['naquan'] },
  { words: ['上学', '入学', '开学', '拜师', '学艺'], to: ['ruxue', 'xueyi'] },
  { words: ['拍照', '婚纱照', '画像'], to: ['xiezhen'] },
  { words: ['刻章', '刻印章'], to: ['kezhang'] },
  { words: ['灭鼠', '杀虫', '除虫', '白蚁'], to: ['chuchong'] },
  { words: ['洗澡', '洗头', '沐浴'], to: ['muyu'] },
  { words: ['拆旧房', '拆房'], to: ['chaiwu'] },
];
/** 古书没有相近的事、不硬对的说法（裁决建议：表白、约会），提示看今日宜忌。 */
const NO_MATCH = ['表白', '约会', '求婚', '相亲', '分手'];

export interface EventHit { id: EventId; label: string; note?: string }
/** 搜一件事：先按名字，再按现代说法；没有对应时 none 给一句说明。q 为空返回空。 */
export function searchEvents(q0: string): { hits: EventHit[]; none?: string } {
  const q = q0.trim();
  if (!q) return { hits: [] };
  const shown = EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id));
  const label = (id: EventId) => EVENT_LIST.find((e) => e.id === id)!.label;
  const hits: EventHit[] = [];
  const add = (h: EventHit) => !hits.some((x) => x.id === h.id) && hits.push(h);
  for (const a of ALIAS) {
    const w = a.words.find((x) => x.includes(q) || q.includes(x));
    if (w) for (const id of a.to) add({ id, label: label(id), note: a.note?.replace('{q}', w) });
  }
  for (const e of shown) if (e.label.includes(q) || q.includes(e.label)) add({ id: e.id, label: e.label });
  // 名字里有的放前面（搜「搬家」先给「搬家入宅」本身）
  hits.sort((a, b) => Number(!a.label.includes(q)) - Number(!b.label.includes(q)));
  if (hits.length) return { hits };
  if (NO_MATCH.some((w) => w.includes(q) || q.includes(w))) return { hits, none: `古书里没有和「${q}」相近的事，不硬对；可以看「今日」页每天的宜忌，挑黄道、宜事多的日子。` };
  return { hits, none: `没有找到「${q}」。可以换个说法，或在下面分组里找。` };
}
