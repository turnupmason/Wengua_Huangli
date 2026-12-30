/**
 * 典籍搜索「你想问的是不是」：没有十足把握的问话，从总目录（muluTitles.ts）里找最像的几条题面。
 * 看三样：字对不对得上（少见的字算得重）、换个叫法是不是同一样（SAME）、问的是不是同一面（哪天、送什么、能不能）。
 * 这一包点了搜索才取，首屏不带。
 */
import { toJian } from './jianti';
import { facesOf, fillDay } from './muluAsk';
import { SAYS, TITLES } from './muluTitles';
import { WENDA } from './muluWenda';
import type { Go } from './searchTerms';

/** 同一样东西的几种叫法，先换成头一个再比字 */
const SAME = [
  '不想供 不想拜 不想信 不供了 不拜了 请走 送走 想请走 供不下去',
  '结婚 婚礼 婚宴 喜宴 喜酒 办喜事 成亲 大婚 娶亲 出嫁 嫁人 嫁女儿 嫁女 办酒席 摆酒', '新娘子 新娘 新媳妇', '接亲 迎亲 娶媳妇', '搬家 搬新家 乔迁新居 乔迁 入宅 入伙 搬进新房 搬新房 搬进去 搬房子 搬到新家 搬迁', '新家 新房子 新房 新居 新屋',
  '去世 过世 离世 走了 人没了 往生 逝世 逝者 死者 死人 死了 刚走 不在了', '葬礼 丧礼 追悼会 白事 丧事 办丧 吊唁 奔丧', '下葬 出殡 安葬 入土 送葬', '怀孕 孕妇 怀着孩子 怀着 有喜 大肚子 孕期 孕妈', '孩子 小孩子 小孩 宝宝 宝贝 婴儿 新生儿 娃娃 娃 小朋友', '上坟 扫墓 祭扫 扫坟 拜山',
  '晚上 夜里 半夜 夜晚 深夜 大晚上 天黑', '过年 春节 新年 大过年 过大年', '除夕 年三十 大年三十 三十晚上', '初一 大年初一 正月初一', '开业 开张 开店 开市 新店', '寺庙 庙里 寺里 庙', '拜佛 拜神 拜菩萨 礼佛 拜拜', '烧香 上香 敬香 进香', '红包 礼金 份子钱 随礼 份子 随份子 礼钱', '白包 帛金 奠仪 白事红包',
  '剪头发 理发 剃头 剪发 剪头', '打碎 摔碎 打破 摔破 碎了 碎 裂了 破了', '断了 断 断掉 断开', '厕所 卫生间 洗手间', '属相 生肖', '相冲 犯冲 对冲', '兆头 预兆 征兆', '男朋友 对象 男友', '爸爸 爸 父亲 老爸', '妈妈 妈 母亲 老妈', '外婆 姥姥', '外公 姥爷', '老公 丈夫', '老婆 妻子 媳妇', '佛像 神像 菩萨像', '财神 财神爷', '观音 观音菩萨 菩萨', '灶王爷 灶神 灶君 灶王', '黄历 老黄历 通书 通胜 皇历',
  '手串 手链 珠子', '提车 新车 买车', '月经 例假 大姨妈 生理期', '招小人 小人 犯小人', '倒霉 不顺 晦气 触霉头', '颜色 色', '重阳节 重阳 老人节', '端午节 端午', '中秋节 中秋 八月十五', '清明节 清明', '元宵节 元宵 正月十五', '中元节 鬼节 七月半 中元', '寒衣节 十月初一 寒衣', '二月二 龙抬头', '冬至 冬至节', '盆栽 花盆', '头发 发', '喷嚏 打喷嚏',
  '取下来 取下 摘下来 摘下 摘掉 拿下来 拿掉 拿下 摘 撤下来 撤掉 撤 收起来', '扔掉 丢掉 扔了 扔 丢 处理掉', '化解 破解 怎么破 破煞', '对着 正对着 正对 直对 冲着', '挨着 紧挨 靠着', '背后 后面', '两个孩子 兄妹 姐弟 兄弟姐妹', '转送 转赠', '碰到 遇到 碰上 撞见 撞上 遇上 赶上', '看病人 看望病人 探病 探望病人', '看长辈 看望长辈 看望老人 看老人', '第一个客人 第一单客人 第一单', '砍价 讲价 还价', '晾 晒', '过夜 晚上忘收 忘收', '闺蜜 朋友 哥们 兄弟', '下铺 床下', '戒指 戒子', '外婆家 姥姥家 外公家', '跟着我进门 跟我回家 跟着回家 进家门 自己进门', '手机黄历 app', '一块儿 一块 一起 一齐', '植物 绿植', '小孩掉的牙 换下来的牙 掉的牙 乳牙',
  '门口 门前 家门口', '马路 大马路 公路', '手表 表', '砍 砍掉 锯掉', '做窝 搭窝 筑巢 垒窝', '进蛇 小蛇 有蛇 条蛇', '去世的人留下的 遗物 留给我的 留下的', '横梁 房梁 大梁', '压床 压顶', '抹锅底灰 抹黑 抹灰 点黑', '合伙 搭伙 一起做生意', '辞职 离职 递辞呈 提离职', '面试 面签', '播种 种菜 下种', '供品 贡品 祭品', '犯煞 犯冲煞 路冲', '宠物 毛孩子', '猫 猫咪 小猫 喵', '狗 狗狗 小狗', '撞死 碾到 轧死 压死 碾死 撞到', '丧服 孝服 孝衣', '戴孝 披麻戴孝', '满月酒 满月宴', '抓周 抓阄', '岳父 老丈人', '岳母 丈母娘', '公公婆婆 公婆', '娘家 妈家', '不吉利 不好', '自己 本人', '领证 登记 扯证 打证', '订婚 定亲 订亲 定婚', '彩礼 聘礼 聘金', '嫁妆 陪嫁', '改口费 改口红包 改口钱', '敬茶 奉茶', '生日 过生日', '老房子 旧房子 老屋', '二手房 二手的房子', '出租屋 租的房子 租房 合租房', '厨房 灶台 灶头', '冰箱 电冰箱', '办公桌 工位', '领导 老板', '求签 抽签 摇签', '下下签 下签', '平安符 护身符', '太岁符 太岁锦囊', '红绳 红线', '玉镯 玉镯子 镯子', '金项链 项链', '戴 佩戴',
].map((g) => g.split(' ')), TO = new Map(SAME.flatMap((g) => g.map((w) => [w, g[0]] as const))), WAY = new RegExp([...TO.keys()].sort((a, b) => b.length - a.length).join('|'), 'g');
/** 问法、虚字、谁说的：不拿来比字 */
const HULL = /为什么|为啥|为何|什么时[候间]|什么|啥子?|怎么样|怎么办|怎么|咋样?|如何|怎样|多少钱?|多久|几[天个号月点样年岁次条颗位件种]?|哪[天里儿个些边种位年月几头面方]*|谁|干嘛|是不是|有没有|能不能|可不可以|要不要|会不会|该不该|好不好|行不行|用不用|需不需要|吉不吉利|准不准|真的假的|真的吗?|假的|到底|究竟|其实|一般|通常|讲究|说法|说道|忌讳|禁忌|习俗|风俗|规矩|意思|含义|寓意|来历|由来|道理|老话|老人[家们]?(?:都|总|常)?说|老一?辈(?:人|的)?(?:都|总|常)?说?|长辈|我[妈爸奶]奶?(?:说|非)?|婆婆说|家里人?说|听说|据说|听人?[说讲]|现在|如今|我们|咱们?|大家|别人[说家]|人家|自己|今年|明年|时候|时间|日子|区别|关系|影响|需要|必须|一定|应该|可以|适合|合适|知道|请问|想问|问一?下|东西|事情?|吉利|科学|迷信|靠谱|一下|这个|那个|有点|突然|其他|别的|第一次|比较|还是|或者|[的了吗呢吧啊呀嘛么啦哦哈着过是有没不能会要得该让给把被也就才又再很太最更只都还说讲叫想和跟与同对这那我你他她它咱呐哎诶急跪求问，。？！,.?!~～、\s]/g;
const canon = (s: string) => s.replace(WAY, (w) => TO.get(w)!);
/** 一句话里的字：两个字一组，单个的字也算，轻一些 */
function grams(s: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of canon(s).replace(HULL, ' ').split(' ')) { for (let i = 0; i < r.length; i++) { out.set(r[i], 0.4); if (i + 1 < r.length) out.set(r.slice(i, i + 2), 1); } }
  return out;
}
/** 一问：题面（点的那句）、去处、答话；有 as 的，a 只拿来比，真答的时候拿那句原话现问 */
interface Row { q: string; go?: string; w?: string; a: string; as?: string; key: Map<string, number> }
interface Doc { row: Row; text: string; q: string; face: string[]; g: Map<string, number>; sum: number }
let docs: Doc[] | undefined, idf: Map<string, number>, top = 1;
const at = (x: string) => idf.get(x) ?? top;
/** 比整句用的写法：去掉标点虚字，两句写法一样就是同一问 */
const flat = (s: string) => toJian(s).toLowerCase().replace(/[^\u4e00-\u9fffa-z\d]/g, '').replace(/啥/g, '什么').replace(/咋/g, '怎么').replace(/[啊呀呢吧哦嘛哈]+$/, '').replace(/(?:老?[黄皇]历|通书)(?:上|里)?(?:写|印)?的?/, '');
const load = (): Doc[] => {
  if (docs) return docs;
  const doc = (row: Row, q: string): Doc => ({ row, text: q, q: flat(q), face: facesOf(q), g: grams(q), sum: 1 }); docs = [];
  const says = new Map(SAYS.trim().split('\n').map((l) => l.split('|') as [string, string]));
  for (const l of WENDA.trim().split('\n')) {
    const i = l.indexOf(' | '), [qs, ...ks] = l.slice(0, i).split(' '), all = qs.split('｜'), a = l.slice(i + 3), own = (c: string) => ks.find((k) => k[0] === c)?.slice(1);
    const row: Row = { q: all[0], go: own('>'), w: own('='), ...(a[0] === '=' ? { as: a.slice(1), a: says.get(a.slice(1)) ?? '' } : { a }), key: a[0] === '=' ? new Map() : grams(a.slice(0, 60)) };
    for (const q of a[0] === '=' ? [...all, a.slice(1)] : all) docs.push(doc(row, q));
  }
  for (const l of TITLES.trim().split('\n')) { const [q, b, k, a] = l.split('|'), row: Row = { q, as: q, a, key: grams(k) }; docs.push(doc(row, q)); if (b) docs.push(doc(row, b)); }
  const df = new Map<string, number>(); for (const d of docs) for (const x of d.g.keys()) df.set(x, (df.get(x) ?? 0) + 1);
  top = Math.log(1 + docs.length); idf = new Map([...df].map(([x, n]) => [x, Math.log(1 + docs!.length / n)]));
  for (const d of docs) d.sum = total(d.g);
  return docs;
};
const total = (m: Map<string, number>) => { let s = 0; for (const [x, w] of m) s += at(x) * w; return s || 1; };
export interface Near { q: string; n: number; /** 问话里的字，几成在那条里说到 */ cover: number; /** 那条题面的字，几成在问话里 */ back: number; same: boolean; text: string; row: Row }
/** 最像的几条，像的在前 */
export function muluFind(raw: string, take = 12): Near[] {
  const all = load(), g = grams(raw), face = facesOf(raw), whole = total(g), f = flat(raw), best = new Map<Row, Near>();
  for (const d of all) {
    let hit = 0, back = 0, key = 0; for (const [x, w] of g) { const o = d.g.get(x); if (o) { hit += at(x) * w; back += at(x) * o; } else if (d.row.key.has(x)) key += at(x) * w; }
    if (!hit && d.q !== f) continue;
    const same = face.length && d.face.length ? (face.some((k) => d.face.includes(k)) ? 0.12 : -0.06) : 0, cover = Math.min(1, (hit + key * 0.5) / whole), n = d.q === f ? 2 : cover * 0.55 + (back / d.sum) * 0.45 + same, old = best.get(d.row);
    if (n > 0.22 && (!old || n > old.n)) best.set(d.row, { q: d.row.q, n, cover, back: back / d.sum, same: same > 0 || !face.length, text: d.text, row: d.row });
  }
  return [...best.values()].sort((a, b) => b.n - a.n).slice(0, take);
}

export interface Said { say: string; go: Go[]; w: string; sure?: number }
/** 反着来的动作：不供了、送走、退、拆、取消。话里有，答话和题面里也得有，不拿正着的去答 */
const UNDO = /不想?(?:再)?(?:供|要|戴|办|养|信|拜|结|搬)了?|不(?:供|戴|办|养|结|搬)了|请走|送走|搬走|撤|退(?!休|伍|烧|一步)|拆|取消|推掉|反悔|扔|丢掉|摘|取下|拿下来|拿掉|解除|分手|离婚|停办|改(?:期|日子|名)/;
const UNDONE = /不(?:想|要|供|戴|办|养|信|拜|结|搬)|送走|送回|搬走|撤|退|拆|取消|反悔|扔|丢|处理|摘|取下|拿下|收起|包好|化掉|烧掉|解除|分手|离|改|照常|没事/;
/** 一句话里说到、另一句话里没说到的那几截：两个字以上才算（「戴孝」「走百病」） */
export function rest(s: string, other: string): string[] {
  const o = canon(toJian(other)), out: string[] = [];
  for (const r of canon(toJian(s)).replace(HULL, ' ').split(' ')) {
    let run = ''; for (let i = 0; i <= r.length; i++) { const c = r[i], got = !c || o.includes(r.slice(i, i + 2).padEnd(2, '\u0000')) || (i > 0 && o.includes(r.slice(i - 1, i + 1))) || (r.length < 3 && o.includes(c)); if (got) { if (run.length > 1) out.push(run); run = ''; } else run += c; }
  }
  return out;
}
/** 问话里有几成的字，这句答话（连题面）里说得到 */
function heard(raw: string, text: string): number {
  const g = grams(raw), t = grams(text); let hit = 0; for (const [x, w] of g) if (t.has(x) || (x.length === 1 && text.includes(x))) hit += at(x) * w;
  return hit / total(g);
}
const PLACE = /[东南西北]方|一带|[东西南北]边|老家|地方叫|中原|江[浙南]|广东|潮汕|闽南|福建|台湾|四川|山东|山西|陕西|河南|河北|东北|华北|江西|湖南|湖北|安徽|上海|北京|天津|香港|各地|城里|乡下|农村|日本|西方|国外/;
/** 问话里点着名要的那一样，答话里总得有：问哪天要有个时候，问哪里要有个地方 */
const FULL: [RegExp, RegExp][] = [
  [/区别|分别|差别|不一样|一回事|一样吗|有关系|哪个(?:更|好|严重|大|重)/, /一样|不是|两|不同|区别|都|更|分|各|是一/],
  [/为什么|为啥|为何|干嘛要|怎么来|由来|来历|哪来的/, /因|为|怕|听着|像|取|图|说|传|从前|旧时|原|所以|谐|同音|叫|来/],
  [/几[天个岁号]|多少|多久|多长/, /[\d一二两三四五六七八九十百半几单双]|定数|随|当天/],
  [/哪[一几]?天|什么时[候间]|啥时|几[月号]|哪个?月/, /\d|[初前后当那这哪每]天|[初廿十]|[早晚]|[上中下]午|月|以[前后]|[之了完]后|时候|随时|年|日/],
  [/几点|什么时辰|哪个时辰/, /点|时(?!候)|上午|中午|下午|早|晚|天[亮黑]/],
  [/哪[里儿的].{0,3}(?:习俗|风俗|规矩|说法|讲究|才有)|是哪[里儿]的|什么地方的/, PLACE],
  [/朝哪|哪[个一]?(?:方|边|头)|什么方[向位]|往哪/, /[东南西北里外左右上下前后]|方|对着|朝/],
  [/谁/, /[人他她家爸妈爷奶姐妹哥弟公婆辈亲友客谁主新神佛]/],
  [/(?:选|挑|看)(?:个|什么)?.{0,2}日子|[挑看选]黄历/, /日子|[那这当]天|[宜忌挑选]|随时|哪天/],
];
/** 两句话里数字、属相、称呼这些换一个就是另一问的：问话里有的，那一条里也得有 */
const NAMED = /\d+|[鼠牛虎兔龙蛇马羊猴鸡狗猪](?=年|月|的|日|和|跟|女|男|人|$)|[东南西北]|[金木水火土]命|(?:舅|姑|姨|叔|伯|太|外|表|堂|侄|甥|曾)[公婆奶爷姥妈父母祖孙哥姐弟妹兄嫂女]+|左|右|单|双|梨|苹果|早上|晚上|中午|今年|明年|去年|剖腹产|顺产|赊账|二婚|离婚/g;
const named = (raw: string, text: string) => { const t = text.replace(/[○〇]/g, '0'), cn = (x: string) => (/^\d$/.test(x) ? '零一二三四五六七八九'[Number(x)] : x === '10' ? '十' : x); return [...new Set(raw.match(NAMED) ?? [])].every((x) => t.includes(x) || t.includes(cn(x)) || (x === '晚上' && /晚|夜/.test(t)) || (x === '早上' && /早|上午/.test(t)) || (x === '今年' && !/下一次/.test(t))); };
/** 问话里最少见的那个词，这句里没有：1 */
function rare(raw: string, text: string): number {
  const t = canon(toJian(text)); let w = '', n = 0; for (const x of grams(raw).keys()) if (x.length > 1 && at(x) > n) { n = at(x); w = x; }
  return !w || t.includes(w) ? 0 : 1;
}
/** 问的是哪一面，分得开答话的几样：为什么、多久几天、哪天几点、多少、谁、怎么办、能不能、哪里、什么意思 */
const ASKED = [/为什么|为啥|为何|干嘛要|怎么来|由来|来历|哪来/, /多久|多长|几天|几年|几个月/, /哪[一几]?天|什么时[候间]|几[点号时]|几月|啥时/, /多少|几[个条样根盏朵只张份]/, /谁/, /怎么[办弄做处整]|咋[办弄整]|怎么破|如何/, /能|可以|行不|行吗|可不可/, /哪[里儿边个]|朝哪|什么方/, /什么意思|是什么|啥意思|指什么|是啥/];
/** 两句答话是不是同一句：日期每年变，不比数字和空格 */
export const same = (say: string) => say.replace(/[\d\s|`]|（周.）/g, '');
/** 一条候选答话的几样底细，都是 0 到 1 上下的数；次序同 WEIGHT */
export interface Cand { say: Said; row?: Row; f: number[]; p: number; /** 少了点着名要的，再像也不直接答 */ off: boolean }
/** 候选答话：检索来的，加上原来那条路答的 base；答话一样的并成一条 */
export function cands(raw: string, base: Said | null, now: Date, goOf: (k: string) => Go): Cand[] {
  const c = muluFind(raw), undo = UNDO.test(raw), seen = new Map<string, Cand>(), best = c[0]?.n ?? 0, rg = rest(raw, '').length || 1;
  const bits = [raw, ...raw.split(/[，,。；;！!？?\s]+/).filter((b) => b.length > 3)];
  const put = (say: Said, x?: Near) => {
    const text = x?.text ?? '', id = same(say.say), mine = id === (base && same(base.say)); if (seen.has(id)) return;
    const all = text + (say.w.length * 2 <= raw.length ? say.w : '') + say.say, far = rest(raw, all).length / rg;
    seen.set(id, { say: mine ? base! : say, row: x?.row, p: 0, off: (undo && !UNDONE.test(text + say.say)) || !FULL.every(([q, a]) => !q.test(raw) || a.test(say.say)) || !named(toJian(raw), text + say.say), f: [1, x ? Math.min(x.n, 1.3) : 0, x?.cover ?? 0, x?.back ?? 0, x?.same ? 1 : 0, x && x.n > 1.5 ? 1 : 0, x ? 1 - Math.min(1, best - x.n) : 0, x ? Math.min(3, rest(text, raw).length) / 3 : 0, x ? rest(raw, text).length / rg : 0, far, heard(raw, all), mine ? 1 : 0, x ? 0 : 1, mine && x ? 1 : 0, !undo || UNDONE.test(text + say.say) ? 0 : 1, FULL.every(([q, a]) => !q.test(raw) || a.test(say.say)) ? 0 : 1, x && unit(raw) !== unit(text) ? 1 : 0, x && facesOf(raw).join() === facesOf(text).join() ? 1 : 0, say.sure ? 1 : 0, rare(raw, all), rare(raw, text + (x ? '' : say.say)), ...ASKED.map((r) => (r.test(raw) && !r.test(text) ? 1 : 0)), ...ASKED.map((r) => (!r.test(raw) && r.test(text) ? 1 : 0)), Math.min(1, raw.length / 30),
      x ? rare(text, raw) : 0, x && x === c[0] ? Math.min(0.5, x.n - (c[1]?.n ?? 0)) * 2 : 0, x ? x.cover * x.back : 0, x ? Math.max(...bits.map((b) => heard(b, text))) : 0, x ? Math.max(...bits.map((b) => heard(b, text) * heard(text, b))) : 0, x ? heard(text, raw + say.say) : 0, Math.min(1, grams(raw).size / 40)] });
  };
  for (const x of c) if (x.row.a) put({ say: x.row.as ? x.row.a : fillDay(x.row.a, now), go: x.row.go ? [goOf(x.row.go)] : [], w: x.row.w ?? x.row.q }, x);
  if (base) put(base);
  return [...seen.values()];
}
/** 有几分把握。这几个数是拿没看过代码的人写的 1610 句、逐条标了哪条答到的，算出来的：npx vite-node scripts/fit-mulu.ts */
export const WEIGHT: number[] = [-4.67,-0.78,-1.55,0.35,-0.08,0.13,2.15,-1.28,0.09,-0.59,3.57,1.68,1.39,0.29,-0.22,-1.3,-0.28,0.17,-0.14,-0.09,0.68,-0.25,-0.17,-0.26,-0.78,0.31,0.06,-0.41,-0.33,-0.11,0.08,0.2,-0.38,-0.06,-0.79,0.17,-0.31,-0.41,0.22,0.37,0.23,4.07,1.32,0.28,1.41,-1.3,1.5];
/** 够这么多才直接答（同一批句子留一成轮着验，直接答错的约百分之二） */
export const SURE = 0.88;
/**
 * 有把握的才直接答：问的东西、问的那一面、动作三样都对得上。base 是原来那条路上得到的答话，ask 是拿一句题面去问。
 * 没把握给 near：最像的三条题面，答话不重样。
 */
export function judge(raw: string, base: Said | null, ask: (q: string) => Said | null, now: Date, goOf: (k: string) => Go): { ans?: Said; near: string[]; /** near 里的这一条不是题面，是原来那条路认出来的词，点了给 base */ word?: string; /** 最像的那条有几分 */ p?: number } {
  if (base?.sure === 9) return { ans: base, near: [] };
  const known = base && muluFind(raw, 1)[0]; if (known && known.n > 1.5 && known.row.as) return { ans: base, near: [] }; // 目录里原原本本有这一句，原来那条路逐句核过
  const c = cands(raw, base, now, goOf); for (const x of c) x.p = 1 / (1 + Math.exp(-x.f.reduce((s, v, i) => s + v * (WEIGHT[i] ?? 0), 0)));
  c.sort((a, b) => b.f[5] - a.f[5] || b.p - a.p); // 一字不差问到题面的排头
  const near: string[] = []; let word: string | undefined;
  for (const x of c) {
    if (near.length === 3) break;
    if (x.f[14]) continue; // 问不供了的，不给怎么供
    if (x.row) { if (!near.some((q) => twin(q, x.row!.q))) near.push(x.row.q); }
    else if (x.p > 0.2 && raw.includes(x.say.w) && x.say.w.length > 1 && x.say.w.length < 9 && x.say.w !== raw) near.push(word = x.say.w);
  }
  const best = c[0], sure = best && (best.f[5] || (!best.off && best.p > SURE));
  return { ans: sure ? (best.row?.as && best.say !== base ? ask(best.row.as) : best.say) ?? undefined : undefined, near, word, p: best?.p };
}
/** 问多久的和问几个的，不是一问 */
const unit = (s: string) => (/几天|多久|多长|几年|几个月|多少天/.test(s) ? '久' : /几[个条朵样只张根盏份]|多少/.test(s) ? '数' : '');
const twin = (a: string, b: string) => { const x = grams(a), y = grams(b); let n = 0; for (const [k, w] of x) if (y.has(k)) n += at(k) * w; return n / Math.max(total(x), total(y)) > 0.8 && facesOf(a).join() === facesOf(b).join(); };
