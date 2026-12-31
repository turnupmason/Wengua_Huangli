/**
 * 「一处一个说法」的规则（D-0040 第四节）。每条一个病根：说清哪天、哪件事、哪两处、各说了什么。
 * 同页自相矛盾的（PAGE）扫每一屏；跨页的（CROSS）比两处。samples 是第十一轮试用者报的编号（fix11/issues.json）。
 */
import type { Page } from './kit';

export interface Hit { at: string; a: [string, string]; b: [string, string] }
/** 病根。group：归 FIX11.md 哪一组修；samples：第十一轮撞见它的编号。 */
export interface Root { id: string; say: string; group: string; samples: string[] }

export const cut = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n)}…` : s);
export const line = (p: Page, re: RegExp) => p.lines.find((l) => re.test(l));
/** 一屏里同时有两种说法。 */
const both = (p: Page, a: RegExp, b: RegExp, same = false): Hit[] => {
  const x = line(p, a);
  const y = x && p.lines.find((l) => b.test(l) && (same || l !== x));
  return x && y ? [{ at: p.where, a: ['同一屏', cut(x)], b: ['同一屏', cut(y)] }] : [];
};
const one = (p: Page, re: RegExp, why: string): Hit[] => p.lines.filter((l) => re.test(l)).slice(0, 1).map((l) => ({ at: p.where, a: ['这一句', cut(l, 140)], b: ['应当', why] }));
/** 句子：一行里按句号切；「宜忌」「冲煞」是栏目名，「没有广告」不是坏消息。 */
const sentences = (p: Page) => p.lines.flatMap((l) => l.split(/[。！？]/)).map((s) => s.trim()).filter(Boolean);
const plainNames = (s: string) => s.replace(/宜忌|冲煞|忌日表|没有广告|没有次数|没有自动/g, '');

export type Kind = 'today' | 'month' | 'day' | 'chuxing' | 'suyao' | 'riqi' | 'zuoxiang' | 'pro' | 'qiming' | 'jiemeng' | 'site' | 'buy' | 'other';
export interface Scene { kind: Kind; p: Page; d?: string; ev?: string; jia: string; member: boolean; tier?: string }
export const PAGE: (Root & { on?: Kind[]; test: (p: Page, s: Scene) => Hit[] })[] = [
  { id: '照常×凶', say: '一句话里又说「照常去」又说「凶、不宜」', group: 'C（出行）、P/Q（选日子）', samples: ['p04-N4', 'r10-3', 'r16-6', 'r22-1', 'r32-6'],
    test: (p) => {
      // 「不讲究的照常办」不是叫人都照常；「尾牙……照常办。吉利的一天；洗澡、考试这天不宜」点名不宜的是别的几件；「其余 65 件事，43 件不宜」说的是没列出来的：只去掉这三样再看
      const same = (x: string) => x.replace(/不讲究的照常办/g, '').replace(/标「凶」的/g, '') /* 「避开标「凶」的时辰」说的是钟点，不是这天 */.replace(/\d+ 件不宜/g, '').replace(/([^；。，]+)这天不宜/g, (m, who: string) => (who.split('、').some((w) => x.split('照常')[0].includes(w)) ? m : ''))
        // 总评「洗澡这天不宜；看病、考试照常去」说的是两件事：理发、洗澡自己没被说「照常去」的，那半句不算
        .replace(/[^；。]*(理发|洗澡)[^；。]*(不宜|凶日)[^；。]*[；。]?/g, (m) => (/(理发|洗澡)[^；。]*照常(去|办)/.test(x) ? m : ''));
      const l = p.lines.find((x) => /照常(去|走|签|考|开|办|搬)/.test(same(x)) && /凶|不宜[，；。]|，不宜/.test(same(x)) && !/还能挑日子的看这里|上香|拜神/.test(x) && x.length < 90);
      if (l) return [{ at: p.where, a: ['同一句', cut(l)], b: ['D-0039', '日子改不了的，第一句只说怎么办；等级另起一行写「还能挑日子的看这里」'] }];
      // 框里说照常去，下面卡片又说「不宜」
      const x = p.lines.find((l2) => /日子定了的，照常|日子是定的，照常|行程定了的，照常|听医院安排，照常/.test(l2));
      const y = p.lines.find((l2) => /^对「.*」来说：大?凶，不宜/.test(l2));
      return x && y ? [{ at: p.where, a: ['结论框', cut(x)], b: ['当天的卡片', cut(y)] }] : [];
    } },
  { id: '宿曜三句打架', say: '宿曜同一张卡：「对你偏好、容易成事」×「大事小事都另挑日子」×「可以放在这天」', group: 'C', samples: ['r02-1', 'r07-5', 'r08-4', 'r11-11', 'r20-12', 'r22-2', 'r25-3'], on: ['suyao'],
    test: (p) => both(p, /诸事不宜|大事(小事都)?(最好)?另挑/, /对你偏好|容易成事|可以放在(今天|明天|这天|\d)/) },
  { id: '没有好时辰×挑某时', say: '同一件事又说没有好时辰，又叫人挑白天某个时辰', group: 'Q', samples: [], on: ['day', 'chuxing'],
    test: (p) => both(p, /(白天|这天|\d 点)没有(能用|合适|推荐|好)的?时辰|时段里没有能用的时辰/, /^(?!.*(夜里|清早|凌晨)).*(几点.*挑|就挑|最好是|推荐)[辰巳午未申酉]时/) },
  { id: '黄道吉利×诸事不宜', say: '绿框「黄道日：吉利」下面紧跟「冲你」「诸事不宜」', group: 'T', samples: ['r39-5', 'r36-8'], on: ['today'],
    test: (p) => both(p, /^黄道日：吉利|吉利的一天/, /^(今天|这天).{0,4}(冲你，|诸事不宜|大事(小事都)?另挑日子)|^诸事不宜/) },
  { id: '给你的一句×忌', say: '「给你的一句」说学东西、考试顺，同页又忌入学、考试不宜', group: 'T', samples: ['r39-6', 'r36-8'], on: ['today'],
    test: (p) => both(p, /给你的一句.*(学|考|读书)/, /考试.{0,6}不宜|大事(小事都)?另挑日子|大事都不宜/) },
  { id: '次吉×忌这件事', say: '推荐这一天，同一张卡又写「说这天忌」这件事，没说为什么还能用', group: 'P/Q', samples: ['r10-2', 'r40-7'], on: ['day', 'month'],
    test: (p) => {
      // 那天的等级是好的，下面「每部书怎么说」里却有书说忌，而结论那几句一个字没提
      const i = p.lines.findIndex((l) => /^对「.*」来说：(上吉|次吉)/.test(l));
      const j = p.lines.findIndex((l, k) => k > i && /说忌的是/.test(l));
      // 免费预告：「最好的一天：X日，次吉；和你很合，所以更好」，下一句是「说忌的是…」
      const f = p.lines.find((l) => /^，(上吉|次吉)[^。]*所以更好/.test(l) && !/说不宜|说忌|有书/.test(l));
      const g = f && p.lines.slice(p.lines.indexOf(f), p.lines.indexOf(f) + 5).find((l) => /说忌的是/.test(l));
      if (f && g) return [{ at: p.where, a: ['最好的一天', cut(f)], b: ['下一句', cut(g)] }];
      if (i < 0 || j < 0 || p.lines.slice(i, j).some((l) => /说不宜|说忌|有忌|不赞成|不太赞成/.test(l))) return [];
      return [{ at: p.where, a: ['结论', cut(p.lines[i])], b: ['每部书怎么说', cut(p.lines[j])] }];
    } },
  { id: '第一名说不服人', say: '推荐的第一名只说坏处，或反对的书比后面的还多，没说为什么仍排第一', group: 'P', samples: ['r31-1', 'r40-7', 'r11-3'], on: ['month', 'pro'],
    test: (p) => {
      const i = p.lines.findIndex((l) => /^共 \d+ 天/.test(l));
      const rows = i < 0 ? [] : p.lines.slice(i).filter((x) => /^农历.*(差在|好在|都说可以)/.test(x));
      const against = (l: string) => (/差在([^；]*)说不宜/.exec(l)?.[1].match(/《/g) ?? []).length;
      if (p.lines.slice(i).find((x) => /^农历.*日(，|$)/.test(x)) !== rows[0]) return []; // 头一名在最上面那张卡里说过了（为什么也在那里），列表里不重复
      const l = rows[0];
      if (!l) return [];
      if (/差在/.test(l) && !/好在|都说可以|说可以|排第一是因为/.test(l)) return [{ at: p.where, a: ['候选第一名', cut(l)], b: ['应当', '先说为什么排第一，再说哪里差'] }];
      const better = rows.slice(1, 5).find((x) => against(x) < against(l));
      return better && !/虽|反对的书|更要紧|更重/.test(l) ? [{ at: p.where, a: [`第一名（${against(l)} 部书说不宜）`, cut(l)], b: [`后面的（${against(better)} 部）`, cut(better)] }] : [];
    } },
  { id: '相对轻一点（凶）', say: '叫人挪到的那天自己也是凶', group: 'P/Q', samples: ['r29-1'],
    test: (p) => { /* 他自己点开比过的几天、假期里那几天全是凶，答「非办不可的是哪天」（N25-2、N30-2）：开头已说都不算好，不是叫他挪 */ const m = /(?<!都不算好，非办不可的，[^，。]{0,16})(相对轻一点|相对好一点|相对好些|稍好)[^（。]{0,24}（[^）]*凶）/.exec(p.txt)?.[0]; return m ? [{ at: p.where, a: ['这一句', m.replace(/\n/g, '')], b: ['应当', '挪过去的那天至少是「平」；没有就直说「前后都差不多，照常去」'] }] : []; } },
  { id: '没有相冲×相刑', say: '「没有相冲、相克」下面又写「相刑」', group: 'Q', samples: ['r20-8'],
    test: (p) => both(p, /^(· )?没有相冲、?相?克?/, /^(· )?这天[^时辰]{1,14}相(刑|害|破)/ /* 「和你相刑」单起一行的是说某个时辰，不算 */) },
  { id: '不碍大事×诸事难成', say: '同一天又「诸事难成」又「不碍大事」', group: 'Q', samples: ['r17-4', 'r11-3'], on: ['day', 'month', 'zuoxiang'],
    test: (p) => {
      const i = Math.max(0, p.lines.findIndex((l) => /^对「/.test(l)));
      const d = p.lines.slice(i);
      const a = d.find((l) => /诸事难成/.test(l) && !/^(接下来|\d+月\d+日（周.）「)/.test(l));
      const b = a && (/不碍大事|影响不大/.test(a) ? a : d.find((l) => /^(· )?这天和.*(不碍大事|影响不大)/.test(l)));
      return a && b ? [{ at: p.where, a: ['同一天', cut(a)], b: ['同一天', cut(b)] }] : [];
    } },
  { id: '大凶×相合', say: '大凶、换一天办，同卡又写人和房子「相合」', group: 'C', samples: ['r17-8'], on: ['zuoxiang'],
    test: (p) => both(p, /大?凶，(换一天|另挑)/, /^相合$|人和房子.*相合/) },
  { id: '说法不一×没人说忌', say: '写「古书说法不一」，下面却没有一部说忌', group: 'P/Q', samples: ['r19-2'],
    test: (p) => both(p, /(来说：|日（周.）[：，「]?.{0,3}|^，)(平|次吉|上吉|凶)[^。]{0,6}古书说法不一/, /\d+ 部说宜、\d+ 部没提(?!.*说忌)/) },
  { id: '方向两句打架', say: '「不用管方向」「可以走」和「不宜往某方去」同卡', group: 'C', samples: ['r02-7', 'r03-1', 'r07-9', 'r12-8'], on: ['chuxing'],
    test: (p) => both(p, /不用管方向|不错，可以走|可以走/, /《玉匣记》说.{0,10}不宜往/) },
  { id: '利出门×出远门避开', say: '同一个时辰又「利出门」又「出远门的避开」', group: 'Q（hourSay）', samples: ['r27-13'],
    test: (p) => one(p, /利出门[^。]*出远门的?避开/, '同一个时辰只有一个说法') },
  { id: '都不合适×照常考', say: '标题「今天都不合适」下面有一件写「照常考、照常去」', group: 'T', samples: ['r01-12'], on: ['today'],
    test: (p) => both(p, /(今天|这天)都不合适/, /照常(考|去)$/) },
  { id: '都是吉数×三才凶', say: '起名：「都是吉数」接着「三才：凶」', group: 'D', samples: ['r23-5'], on: ['qiming'],
    test: (p) => both(p, /都是吉数/, /三才.*凶/) },
  { id: '七部×八部', say: '一处说七部古书，一处说八部', group: 'W', samples: ['r27-12', 'r33-7'],
    test: (p) => both(p, /七部(择日)?古书/, /八部/, true).concat(both(p, /七部(择日)?古书/, /部古书/, true)).slice(0, 1) },
  { id: '不算吉日×好彩头', say: '论日：「不算吉日」又「图个好彩头」', group: 'C', samples: ['r09-10'], on: ['riqi'],
    test: (p) => both(p, /^不算吉日|别的大事(另挑日子|看宜忌)|^\d+月\d+日：(大事(小事都)?另挑|诸事不宜)/, /好彩头/) },
  { id: '洗澡不宜×宜沐浴', say: '论日：顶上「洗澡不宜」，下面「宜沐浴」', group: 'C', samples: ['r27-7'], on: ['riqi'],
    test: (p) => both(p, /洗澡.{0,8}不宜/, /^宜.*沐浴/) },
  { id: '忌5件×凶43件', say: '忌栏只列几件，「其余」里却有几十件凶，没说为什么不列', group: 'T', samples: ['r27-8'], on: ['today'],
    test: (p) => {
      const all = /看全部 (\d+) 项/.exec(p.txt.slice(p.txt.search(/\n忌\n/)))?.[1];
      const n = /凶\s*(\d+)\s件/.exec(p.txt)?.[1];
      return all && n && Number(all) <= 10 && Number(n) >= 20 && !/忌栏只列|只列最/.test(p.txt) ? [{ at: p.where, a: ['忌栏', `共 ${all} 项`], b: ['其余的事', `凶 ${n} 件`] }] : [];
    } },
  { id: '还没填×已填', say: '「我家」已填，还说「还没填出生年月日」', group: 'P', samples: ['r37-4'],
    test: (p, s) => (s.jia === '没填' ? [] : one(p, /还没填(出)?生(日|年月日)/, '「我家」已填的不再说没填')) },
  { id: '开通×坏消息同一句', say: '「开通」「会员」和「凶、忌、冲、没有、不宜」同一句', group: 'T/P/Q', samples: ['r19-1', 'r09-4', 'r39-3', 'r03-4'],
    test: (p) => sentences(p).filter((s) => /开通(会员|后|就|才)|会员/.test(s) && /凶|忌|冲|没有|不宜/.test(plainNames(s))).slice(0, 1).map((s) => ({ at: p.where, a: ['这一句', cut(s, 140)], b: ['D-0040', '坏消息的原因和出路免费说，不和「开通」放一句'] })) },
  { id: '行不行要会员×已写等级', say: '说「那天行不行，是会员的」，同一屏（或刷新后）却免费写出等级', group: 'P', samples: ['r06-5', 'r07-7', 'r14-2', 'r03-4'],
    test: (p) => one(p, /行不行，是会员/, '点任何一天都免费给等级和怎么办（D-0038）') },
  { id: '另外几天要会员看', say: '「另外 N 天好日子是哪天，会员看」，别处免费能查到', group: 'P', samples: ['r16-7', 'r28-5', 'r30-1'],
    test: (p) => one(p, /另外 ?\d+ ?天.{0,10}是哪(天|几天).{0,6}会员/, '哪天是好日子，今日页、推算里免费看得到；会员卖的是理由、几点、全年') },
  { id: '坏消息没有原因和出路', say: '免费版说这天凶，同一屏没有原因或没有出路', group: 'Q', samples: ['r09-4', 'r39-3', 'r36-2'], on: ['day'],
    test: (p, s) => {
      const v = s.member ? undefined : p.lines.find((l) => /^对「.*」来说：.*凶/.test(l));
      if (!v) return [];
      const why = /部书|古书都|说不宜|逢|冲|刑|因为|月忌|对[^，。]{1,8}不利|旧讲究说这天不太好（/.test([...p.lines.slice(p.lines.indexOf(v), p.lines.indexOf(v) + 3), line(p, /^\d+ 部书里.*说忌/) ?? ''].join('').replace(/别的事：.*|通用说法：.*/g, ''));
      const way = /最近的好日子|最好的一天|照常|挑\S时|看下一个|可用的一天：/.test(p.txt);
      return why && way ? [] : [{ at: p.where, a: ['结论', cut(v)], b: ['缺', [!why && '免费的一句原因', !way && '一条出路'].filter(Boolean).join('、')] }];
    } },
  { id: '丧事拿开通当答案', say: '丧事页用「开通」回答问题', group: 'P/Q', samples: ['r19-1'], on: ['month', 'day'],
    test: (p, s) => (!s.member && /anzang|libei/.test(s.ev ?? '') ? p.lines.filter((l) => /开通|会员/.test(l) && !/^(开通会员|现在是免费版|.*费用|.*美元.*|选一件要办的事.*)$/.test(l)).slice(0, 1).map((l) => ({ at: p.where, a: ['这一句', cut(l, 140)], b: ['D-0039', '丧事页会员入口只留页尾一行小字'] as [string, string] })) : []) },
  { id: '点来的又说要开通', say: '从今日页点进来看结果，表单下写「之后再算要开通会员」', group: 'C', samples: ['r01-3', 'r04-7', 'r01-1', 'r21-5'], on: ['suyao'],
    test: (p, s) => (s.member ? [] : one(p, /之后(再算)?要开通/, '宿曜每天免费一次，从今日页点来的不算次数（D-0038）')) },
];
