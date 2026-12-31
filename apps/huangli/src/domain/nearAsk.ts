/**
 * 典籍里没有答案的那一问，给点用得上的：老实说一句没找到的是哪样，再摆最多三条相近、点了就有答案的问句。
 * 这张表只收 bookAsk 现在答得出的问法（tests/askFit.test.ts 逐条核），不为它添新答案。
 */
import { alike, POINT, SAME, things, type Half } from './askFit';
import { bookAsk } from './bookAsk';
import { kindOf } from './folkAsk';
import { toJian } from './jianti';

export const NEAR = `
  三合属相有哪些 属相从初一还是立春算 两口子同属相好不好 本命年穿什么 本命年能不能结婚 什么叫犯太岁 太岁符戴到什么时候扔 年夜饭要几个菜 除夕为什么要守岁 除夕能不能洗澡 春节为什么贴春联 福字能倒着贴吗
  大年初一穿什么颜色 大年初一忌讳什么 过年能不能扫地 过年期间能洗衣服吗 过年拜年说什么吉利话 初二回娘家带几样礼 初三能不能去别人家拜年 压岁钱给多少合适 压岁钱给到几岁 正月里能理发吗 正月里能搬家吗 正月十五吃什么
  龙抬头要做什么 清明节的由来 清明能不能去旅游 清明能不能结婚 扫墓要带什么东西 下午能上坟吗 上坟能不能穿红衣服 孕妇可以去扫墓吗 端午节为什么挂艾草 端午安康还是端午快乐 七夕要拜谁 中元节晚上能出门吗
  中元节要不要祭祖 鬼月能搬家吗 鬼月能不能买房 中秋节送什么礼物 中秋为什么吃月饼 重阳节为什么要登高 重阳节送老人什么 冬至为什么要吃饺子 腊八为什么喝粥 小年为什么要祭灶 拜月老要带什么 求姻缘拜哪个神
  文昌帝君管考试吗 财神爷是谁 观音能放卧室吗 关公像朝哪边 初一十五吃素有什么说法 拜佛先拜哪一尊 拜佛可以许两个愿吗 许了愿忘记还愿怎么办 求到下签怎么办 来例假能去寺庙吗 去庙里能穿短裤吗
  供桌上的水果能吃吗 香灰掉手上 在家烧香朝哪个方向 求来的平安符过期了怎么办 佛像能不能送人 孕妇能不能去寺庙 孕妇能不能参加葬礼 孕妇能去婚礼吗 怀孕能不能染头发 怀孕能不能搬家 孕妇能剪指甲吗 孕妇能养猫吗
  怀孕几个月可以告诉别人 胎神是什么意思 坐月子能洗头吗 坐月子能不能开空调 月子里能不能吃水果 没出月子能串门吗 满月酒送什么 宝宝满月有什么讲究 满月为什么要剃胎毛 宝宝百日要做什么 宝宝抓周放什么东西
  给婴儿戴银手镯的说法 小孩换下来的牙怎么处理 小孩吓到了怎么收惊 宝宝起名要避开什么字 参加葬礼穿什么 参加完葬礼要洗澡吗 白包给多少 白包写什么字 守灵要守几天 头七要做什么 五七是女儿做吗 戴孝的黑纱戴哪边胳膊
  守孝期间能结婚吗 守孝期间能贴春联吗 家里有丧事能剪头发吗 出门看见送葬的车 烧纸钱为什么要画圈 老人的衣服什么时候烧 结婚红包给多少 结婚红包写什么 红包给单数还是双数 红包能装旧钱吗 第一次见家长带什么 生日能送鞋吗
  探病能送菊花吗 送钟为什么不好 送朋友手表行不行 生日送刀可以吗 乔迁送什么礼吉利 开业送朋友什么 送花送几朵好 结婚当天下雨好不好 伴娘不能超过几次 伴郎伴娘要几个人 属虎的人不能当伴娘吗 敬茶先敬谁
  婚床能让小孩滚一滚吗 结婚为什么要撒红枣花生 新娘为什么要盖红盖头 新娘出门脚不能沾地 回门是第几天 彩礼有什么讲究 订婚女方要准备什么 无春年不能结婚吗 属相不合，能结婚吗 离婚的人能参加婚礼吗 搬家要带什么
  搬家第一天要做什么 搬新家第一顿吃什么 搬家先搬什么东西进门 床头朝哪边好 床对着镜子怎么办 镜子对着门好不好 床头能不能挂画 厕所门对着床怎么办 卧室能不能放电视 卧室能摆绿植吗 书房放什么植物
  办公桌怎么摆招财 玄关放什么好 家里挂什么画好 鱼缸放在客厅哪个位置好 冰箱放哪里好 阳台晾衣服朝哪 鞋子能不能放床下 家里放葫芦有什么讲究 八卦镜能挂吗 仙人掌能放家里吗 进门看见厕所 大门对着电梯怎么化解
  门口能不能放垃圾 招财猫朝哪 貔貅头朝哪 红绳戴哪只手 手串突然断了 转运珠戴哪只手 玉镯断了是挡灾吗 戴的玉碎了 眼皮一直跳是什么意思 耳朵发烫代表什么 连打三个喷嚏 手心痒要进财了吗 掌心有痣代表什么 打碎碗要说什么
  打碎镜子会倒霉吗 筷子掉地上 筷子为什么不能插饭里 家里撑伞会怎样 晚上能剪指甲吗 晚上照镜子好不好 晚上不能吹口哨 早上听到乌鸦叫 喜鹊在门口叫 家里飞进一只蝴蝶 家里进了蝙蝠 家里突然有很多蚂蚁 蜘蛛从天上掉下来
  壁虎掉身上是什么兆头 燕子来家里做窝 流浪狗跟着回家好不好 捡来的猫能养吗 家里能养黑狗吗 黑猫不吉利吗 养乌龟风水好吗 宠物死了怎么处理 半夜狗一直叫 家里养的花突然开了 鸟屎掉头上 出门踩到狗屎是走运吗
  做了噩梦怎么化解 最近总是不顺怎么办 犯小人怎么办 家里总是吵架怎么办 桃花运怎么来 今天穿什么颜色 五行缺水戴什么颜色 办喜事能穿黑色吗 手机尾号选什么数字好 车牌号有讲究吗 18楼好不好 为什么四楼没有人住
  13为什么不吉利 幸运数字怎么算 新车第一天要注意什么 新车挂红布有什么讲究 车上挂什么保平安 买新车要挑日子吗 坐飞机要看黄历吗 七不出八不归 出远门前要不要拜拜 今天适合洗头吗 生日能不能提前过 老人过寿送什么好
  闰月生日怎么过 什么叫黑道日 诸事不宜什么意思 什么叫吉时 什么叫冲煞 老黄历准吗 为什么每本黄历不一样 风水是真的吗 八字是什么 酸儿辣女准不准 八字没一撇什么意思
`.trim().split(/\s+/);

type Src = Parameters<typeof bookAsk>[2];
export const ASKS = /什么|啥|来历|由来|讲究|忌讳|说法|怎么|怎样|为何|吗|呢|能不能|可不可|要不要|会不会|是不是|好不好|哪|谁|几|多少|多久|可以|还是|[?？]/;
/** 够长、又不是几个拆开的词；没有问字的（ASKS），页面还要有相近的才换那一屏 */
export const isAsk = (raw: string) => { const s = raw.trim(); return s.length > 3 && (!/\s/.test(s) || (/[\u4e00-\u9fff]{4}/.test(s) && (ASKS.test(s) || s.length > 11))); }; // 隔着空格写的一整句（「铺床找谁 可以找单身的吗」）也是在问
const same = (a: string, b: string) => SAME.some((g) => [a, b].every((w) => g.some((x) => (x.length > 1 ? w.includes(x) : w === x))));

/** 换了个说法的同一问（「筷子为什么不能插在米饭上」就是「筷子为什么不能插饭里」）：东西一样不多一样不少、问的那一点一样、字也大半相同 */
export const twinOf = (raw: string): string | undefined => {
  const s = toJian(raw), ws = things(s), pt = (q: string) => POINT.findIndex(([re]) => re.test(q));
  if (!ws.length || !isAsk(raw)) return;
  const like = (q: string) => { const b = [...q]; return 2 * [...s].filter((c) => { const i = b.indexOf(c); return i >= 0 && !!b.splice(i, 1); }).length / (s.length + q.length); };
  const key = (q: string) => [...(q.match(/红包|白包|礼金|观音|关公|财神|妈祖|佛|正月|腊月|鬼月|初.|[黑白红黄左右]/g) ?? [])].sort().join(); // 差这几个字就是两件事
  const loose = /有(?:什么|啥)(?:说法|讲究|忌讳)$|咋回事$|说法吗?$/.test(s) ? 0.3 : 0.6; // 只问「有什么说法」的，东西一样就算
  return NEAR.find((q) => like(q) > loose && key(q) === key(s) && pt(q) === pt(s) && ws.every((w) => alike(w, q)) && things(q.replace('风水', '')).every((w) => alike(w, s)));
};
/** 同一样东西 3 分、同一样东西的另一个叫法 2 分、对上一半的那一条 2 分、同一类事 1 分；一分没有的不摆 */
export function nearAsks(raw: string, half: Half, now: Date, src: Src): string[] {
  const s = toJian(raw), ws = things(s), kind = kindOf(s), pt = POINT.find(([re]) => re.test(s));
  const verb = (q: string): string[] => q.match(/[送戴穿吃放挂贴养拜搬烧剪洗照借埋]/g) ?? [], noun = (q: string): string[] => q.match(/[猫狗龟鱼鸟蛇花鞋伞钟梨刀灯镜床痣牙签]/g) ?? [], vs = verb(s), ns = noun(s);
  const rest = (q: string) => [...ws.join('')].filter((c) => q.includes(c)).length;
  let got = NEAR.filter((q) => q !== s).map((q) => {
    const qs = things(q), n = ws.reduce((t, w) => t + (alike(w, q) && !same(w, w) || q.includes(w) ? 3 : qs.some((x) => same(w, x)) ? 2 : 0), 0) + (half.some((h) => h.re?.test(q)) ? 2 : 0) + (kind && kindOf(q) === kind ? 1 : 0);
    const m = n < 2 && noun(q).some((x) => ns.includes(x)) ? n + 2 : n;
    return { q, n: m && m + (pt && pt[0].test(q) ? 0.5 : 0) + (verb(q).some((x) => vs.includes(x)) ? 1 : 0) };
  }).sort((a, b) => b.n - a.n || rest(b.q) - rest(a.q));
  got = got.filter((x) => x.n >= 2); // 只是同一类、东西不沾边的不凑数
  const says = new Set<string>(), out: string[] = [];
  for (const { q } of got) {
    const say = bookAsk(q, now, src)?.say; // 两条点进去是同一句的，只摆一条
    if (say && !says.has(say)) { says.add(say); out.push(q); }
    if (out.length === 3) break;
  }
  return out;
}
/** 抽出来的几个字常切在词中间（「公司工」「手房」）：照系统的分词补成整词；老手机没有分词的，照原样 */
function wordOf(s: string, w: string): string {
  if (typeof Intl.Segmenter === 'undefined') return w;
  const i = s.indexOf(w), segs = [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(s)].filter((x) => x.index < i + w.length && x.index + x.segment.length > i).map((x) => x.segment);
  while (segs.length > 1 && /^[先前发给写拜敬断修装拆搬扔丢洗擦种剪]$/.test(segs[segs.length - 1])) segs.pop(); // 尾巴上带的动作不要（年终奖发）；洗衣机、二手房的末字是名字里的，留着
  return segs.join('').length > 1 ? segs.join('') : w;
}
/** 没找到的是哪样东西、哪一点，照用户自己的字说 */
export function missSay(raw: string, half: Half): string {
  const s = toJian(raw), ws = [...new Set(things(s).map((w) => wordOf(s, w)))].filter((w) => !/^[一\d]/.test(w)).slice(0, 2), pt = POINT.map(([re]) => new RegExp(`(?:${re.source})[边里儿面天个]?`).exec(s)?.[0]).find(Boolean), kind = kindOf(s);
  // 光打一样东西、没在问的，照打的原字说，不切（盲审七 y43m：「冰箱洗衣机」说成「冰箱洗衣」）
  const bare = !/\s/.test(s) && s.length < 9 && !ASKS.test(s);
  const what = bare ? `没找到「${s}」的说法` : ws.length > 1 ? `没找到把「${ws[0]}」和「${ws[1]}」放在一起说的` : ws[0] ? `没找到「${ws[0]}」${pt && !/^为|完|还是/.test(pt) && !pt.includes(ws[0]) ? pt : '这一问'}的说法` : '没找到这一问的说法';
  return `收进来的书里，${what}。${/孕|怀胎|月子|产后|医院|药/.test(s) || kind === '孕妇' ? '身体上的事听医生的，别的照家里长辈的来就行。' : /手机|微信|电脑|头像|壁纸|路由|奶茶|外卖|[a-z]{3}/i.test(s) ? '这是后来才有的东西，老辈人没传下什么说法，照自己喜欢的来就行。' : /纳音|干支|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]|[年月日时]柱|藏干|值日|星宿/.test(s) ? '' : half.length || kind ? '各地说法不一，照家里长辈的来就行。' : ''}`;
}
