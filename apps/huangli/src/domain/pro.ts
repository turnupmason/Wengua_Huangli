/**
 * 职业择日：委托、比较、定稿与重印（2026-12-06 首版，婚嫁先行，入宅复核通用流程）。
 *
 * - 一份委托选一种日课（婚嫁／入宅），可选其中一项或多项用事，各自在日期范围内得到候选，各自定日（允许异日）。
 * - 只有现行规则集里有条文的用事才给候选；没有可核条文的标「待考证」，师傅可以自定日期，
 *   但必须写明署名意见，日课表上注明「师傅自定」。（纳采 2026-12-06 起接「订婚定亲」，用《玉匣记》纳婿定亲吉日，不再待考证。）
 * - 时辰：现行规则集没有经核实的择时规则，时辰一律为师傅自填（可留空），定稿与打印都注明来源。
 * - 定稿是快照：记下各用事、日期、时辰、时间基准、规则集版本与师傅意见，以及定稿时的判语。
 *   规则以后更新，重印旧单仍按快照（不重新推算）。
 * 数据只存在本机（localStorage），不上传；示例与测试只用虚构资料。
 */
import { RULESET_TAG, TIME_BASIS, ZODIAC, type AlmanacJudgedData, type Couple, type EventId } from './almanacShared';

export type KeTypeId = 'marriage' | 'ruzhai';

export interface KeItemDef {
  id: string;
  /** 用户看到的名称。 */
  label: string;
  /** 传统用事原名。 */
  ancient: string;
  /** 现行规则集中对应的事项；null 表示没有可核条文（待考证）。 */
  ruleEvent: EventId | null;
  /** 这一项推算要用到的资料（只收集这些）。 */
  needs: ('couple')[];
  /** 给师傅看的说明。 */
  note: string;
}

export interface KeTypeDef {
  id: KeTypeId;
  label: string;
  items: KeItemDef[];
}

export const KE_TYPES: Record<KeTypeId, KeTypeDef> = {
  marriage: {
    id: 'marriage',
    label: '婚嫁日课',
    items: [
      { id: 'nacai', label: '纳采（过大礼）', ancient: '纳采', ruleEvent: 'dinghun', needs: [], note: '依《纳婿定亲吉日》干支表（与「订婚定亲」同一条文）、定成日宜、建破日忌。不用新人生肖；原文「魁星、勾绞」未计入，可在嫁娶一项看当梁勾绞。' },
      { id: 'anchuang', label: '安床', ancient: '安床', ruleEvent: 'anchuang', needs: [], note: '依《安床吉日》干支表、开危日宜、建破平收与申日忌、造床忌宿歌。不用新人生肖。' },
      { id: 'jiaqu', label: '嫁娶（迎亲）', ancient: '嫁娶', ruleEvent: 'jiaqu', needs: ['couple'], note: '依女命行嫁大利月、当梁勾绞、亥不嫁娶、双方本命冲穿与九星；需要女方、男方生肖。' },
    ],
  },
  ruzhai: {
    id: 'ruzhai',
    label: '入宅日课',
    items: [
      { id: 'banjia', label: '入宅（搬家入宅）', ancient: '入宅、移徙', ruleEvent: 'banjia', needs: [], note: '依《入宅移居吉日》干支表、破日与九星所害、四离四绝。不用宅主生肖。' },
      { id: 'anchuang', label: '安床', ancient: '安床', ruleEvent: 'anchuang', needs: [], note: '依《安床吉日》。' },
    ],
  },
};

export interface ItemChoice {
  /** 选定日期（YYYY-MM-DD）。 */
  date?: string;
  /** 时辰（师傅自填，可空）。 */
  hour?: string;
  /** 师傅意见（待考证项必填）。 */
  note?: string;
}

export interface FinalItem {
  itemId: string;
  label: string;
  ancient: string;
  date: string;
  hour: string;
  /** 日期来源：规则候选或师傅自定（待考证项）。 */
  dateSource: '规则候选' | '师傅自定';
  hourSource: '师傅自填' | '未选';
  /** 定稿时规则给出的判语（待考证项为 null）。 */
  judged: Pick<AlmanacJudgedData, 'level' | 'reasons' | 'cautions' | 'ji' | 'lunarLabel' | 'ganzhi' | 'jianchu'> | null;
  note: string;
}

export interface FinalVersion {
  version: number;
  at: string;
  ruleset: string;
  timeBasis: string;
  office: string;
  master: string;
  client: string;
  couple: Couple | null;
  /** 打印时带哪些客户资料。 */
  print: { client: boolean; couple: boolean };
  items: FinalItem[];
}

export interface Commission {
  id: string;
  type: KeTypeId;
  createdAt: string;
  office: string;
  master: string;
  client: string;
  couple: Couple | null;
  print: { client: boolean; couple: boolean };
  /** 起始月份与月数（1–3）。 */
  from: string;
  months: number;
  items: string[];
  choices: Record<string, ItemChoice>;
  finals: FinalVersion[];
}

const animal = (zhi: string) => ZODIAC.find((z) => z.zhi === zhi)?.animal ?? '';
export const coupleText = (c: Couple) => `女方属${animal(c.bride)}，男方属${animal(c.groom)}`;

export function newCommission(type: KeTypeId, from: string, now = new Date()): Commission {
  const id = `K${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  return { id, type, createdAt: now.toISOString(), office: '', master: '', client: '', couple: null, print: { client: false, couple: false }, from, months: 2, items: KE_TYPES[type].items.map((i) => i.id), choices: {}, finals: [] };
}

/** 这份委托实际要收集的资料（只问会影响推算的）。 */
export function neededInputs(c: Commission): Set<'couple'> {
  const out = new Set<'couple'>();
  for (const it of KE_TYPES[c.type].items) if (c.items.includes(it.id)) for (const n of it.needs) out.add(n);
  return out;
}

/** 定稿前检查：返回缺什么（空数组表示可以定稿）。 */
export function finalizeProblems(c: Commission): string[] {
  const out: string[] = [];
  if (!c.office.trim()) out.push('请填写馆号');
  if (!c.master.trim()) out.push('请填写师傅署名');
  if (!c.items.length) out.push('至少选一项用事');
  for (const it of KE_TYPES[c.type].items) {
    if (!c.items.includes(it.id)) continue;
    const ch = c.choices[it.id] ?? {};
    if (!ch.date) out.push(`${it.label}还没有定日`);
    if (!it.ruleEvent && !ch.note?.trim()) out.push(`${it.label}为待考证项，师傅自定日期须写明意见`);
  }
  if (neededInputs(c).has('couple') && !(c.couple?.bride && c.couple?.groom)) out.push('嫁娶需要女方、男方生肖');
  return out;
}

/** 生成新的定稿版本（快照）。judgedOf 给出每项所选日期在现行规则下的判语。 */
export function finalize(c: Commission, judgedOf: (itemId: string, date: string) => AlmanacJudgedData | null, now = new Date(), ruleset = RULESET_TAG): Commission {
  const problems = finalizeProblems(c);
  if (problems.length) throw new Error(problems.join('；'));
  const items: FinalItem[] = KE_TYPES[c.type].items
    .filter((it) => c.items.includes(it.id))
    .map((it) => {
      const ch = c.choices[it.id]!;
      const j = it.ruleEvent ? judgedOf(it.id, ch.date!) : null;
      return {
        itemId: it.id,
        label: it.label,
        ancient: it.ancient,
        date: ch.date!,
        hour: ch.hour?.trim() ?? '',
        dateSource: it.ruleEvent ? '规则候选' : '师傅自定',
        hourSource: ch.hour?.trim() ? '师傅自填' : '未选',
        judged: j ? { level: j.level, reasons: j.reasons, cautions: j.cautions, ji: j.ji, lunarLabel: j.lunarLabel, ganzhi: j.ganzhi, jianchu: j.jianchu } : null,
        note: ch.note?.trim() ?? '',
      };
    });
  const v: FinalVersion = {
    version: c.finals.length + 1,
    at: now.toISOString(),
    ruleset,
    timeBasis: `${TIME_BASIS.civilDate}${TIME_BASIS.monthBuild}`,
    office: c.office.trim(),
    master: c.master.trim(),
    client: c.client.trim(),
    couple: neededInputs(c).has('couple') ? c.couple : null,
    print: { ...c.print },
    items,
  };
  return { ...c, finals: [...c.finals, v] };
}

/** 重印：总是按定稿快照，注明与现行规则是否一致。 */
export function reprintNote(v: FinalVersion, current = RULESET_TAG): string | null {
  return v.ruleset === current ? null : `本单按 ${v.ruleset} 定稿；现行规则为 ${current}。重印内容按定稿时的记录，不重新推算。`;
}

// ---------------------------------------------------------------- 本机存储

const KEY = 'huangli.pro.v1';
export function loadCommissions(): Commission[] {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(all) ? (all as Commission[]) : [];
  } catch {
    return [];
  }
}
export function saveCommission(c: Commission) {
  const all = loadCommissions().filter((x) => x.id !== c.id);
  try {
    localStorage.setItem(KEY, JSON.stringify([c, ...all].slice(0, 200)));
  } catch {
    /* 存不下就只在本页 */
  }
}
export function deleteCommission(id: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadCommissions().filter((x) => x.id !== id)));
  } catch {
    /* ignore */
  }
}
