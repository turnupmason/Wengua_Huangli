/**
 * 解梦：《解梦大全》下篇的象征条目（服务器从整理稿取出、清理后发来），在这里匹配用户描述的梦。
 */
export interface DreamSymbol { name: string; theme: string; text: string }

/**
 * 常见说法 → 书中条目名（空格分隔）。书里的条目名是译名（「牙齿脱落」「飞行」），用户会说「掉牙」「飞起来」。
 * 整理者按口语自拟（2026-12-07 试用反馈 u5），不是书中原文；描述里含左边的说法，就当右边的条目出现了。
 */
export const TONGYI: Record<string, string> = {
  掉牙: '牙齿脱落 牙齿', 牙掉: '牙齿脱落 牙齿', 牙齿掉: '牙齿脱落 牙齿', 掉了牙: '牙齿脱落 牙齿', 牙: '牙齿', 拔牙: '牙医 牙齿',
  飞: '飞行 翱翔', 腾空: '飞行', 坐飞机: '飞机',
  开店: '市场 杂货店 钱 工作', 商店: '杂货店 市场', 小店: '杂货店 市场', 生意: '市场 钱 工作', 做买卖: '市场 钱', 超市: '杂货店 购物', 逛街: '购物', 买东西: '购物',
  高考: '考试', 中考: '考试', 考场: '考试', 测验: '考试', 不及格: '考试 失败', 考砸: '考试 失败', 挂科: '考试 失败', 落榜: '考试 失败',
  蟒: '蛇', 长虫: '蛇',
  死人: '尸体 死', 去世: '死', 过世: '死', 死了: '死', 上坟: '坟墓', 坟: '坟墓', 出殡: '葬礼',
  掉下: '坠落', 摔下: '坠落', 跌落: '坠落', 掉进: '坠落', 跳楼: '坠落',
  被追: '追逐', 追我: '追逐', 追赶: '追逐', 追: '追逐', 逃: '逃跑', 甩牙: '牙齿脱落 牙齿', 甩咗牙: '牙齿脱落 牙齿',
  结婚: '婚礼 婚姻', 出嫁: '婚礼', 新娘: '新郎或新娘 婚礼', 新郎: '新郎或新娘 婚礼', 老公: '婚姻', 老婆: '婚姻', 丈夫: '婚姻', 妻子: '婚姻',
  生孩子: '怀孕 生产 婴儿', 生小孩: '怀孕 生产 婴儿', 生宝宝: '怀孕 生产 婴儿', 胎梦: '怀孕', 备孕: '怀孕', 有喜: '怀孕', 宝宝: '婴儿', 小孩: '孩子', 女儿: '孩子',
  爸: '父亲', 妈: '母亲', 奶奶: '祖母', 外婆: '祖母', 姥姥: '祖母', 哥哥: '兄弟', 弟弟: '兄弟', 姐姐: '姐妹', 妹妹: '姐妹',
  捡钱: '钱', 发财: '钱 财宝', 中奖: '钱 奖励', 金条: '金子', 黄金: '金子',
  发大水: '洪水', 淹: '溺水 洪水', 着火: '火', 失火: '火',
  鬼: '鬼魂', 车祸: '交通事故', 撞车: '交通事故', 开车: '驾驶 车', 汽车: '车',
  掉头发: '头发', 脱发: '头发', 哭: '眼泪', 流泪: '眼泪',
  小偷: '贼 窃贼', 被偷: '偷窃', 被抢: '抢劫', 杀人: '杀戮', 被杀: '杀戮', 打人: '暴力 打架', 被打: '暴力', 吵架: '争吵',
  接吻: '吻', 亲嘴: '吻', 没穿衣服: '裸体', 光着身子: '裸体',
  丢了: '丢东西', 找不到: '寻找', 找不到东西: '寻找 丢东西', 弄丢: '丢东西',
  上班: '工作', 公司: '办公室 工作', 失业: '工作 失败', 被开除: '工作 失败', 领导: '老板',
  爬山: '山 攀登', 登山: '山 攀登', 上楼: '楼梯', 下楼: '楼梯',
  生病: '疾病', 住院: '医院 疾病', 打针: '注射',
  尿: '厕所', 小便: '厕所', 大便: '排泄物 排便', 屎: '排泄物',
  手机: '电话', 手機: '电话', 电脑: '计算机', 老虎: '动物', 虎: '动物', 野兽: '动物',
  // 第二轮试用认不出的常见说法（n1 n2 n5）
  前任: '情人', 前男友: '情人', 前女友: '情人', 旧情人: '情人', 红包: '钱 礼物', 压岁钱: '钱 礼物',
  新鞋: '鞋子', 鞋: '鞋子', 外孙: '孩子', 孙子: '孩子', 孙女: '孩子', 儿子: '孩子', 彩票: '钱 数字', 买彩票: '钱 数字', 万字: '钱 数字',
  // 第三轮试用（n1 y1 y3 m1 n5 u1）：表白、婚纱、粤语（生仔、搬屋、浸、六合彩）、横财
  表白: '情人', 告白: '情人', 喜欢的人: '情人', 暗恋: '情人', 复合: '情人', 婚纱: '婚礼 新郎或新娘', 婚礼: '婚礼',
  生仔: '怀孕 生产 婴儿', 生BB: '怀孕 生产 婴儿', 搬屋: '房子', 搬家: '房子', 搬新家: '房子', 新家: '房子', 新房: '房子', 乔迁: '房子',
  万字票: '钱 数字', 六合彩: '钱 数字', 横财: '钱 财宝', 浸: '洪水 水', 水浸: '洪水 水',
  // 第五轮 I-06、I-49：高铁当一个词（不拆出「高」）；店、客人对到书里的杂货店、访客
  // 第七轮 x6：「车头」是车的一部分，不拆出「头」
  车头: '车', 车子: '车',
  // 第九轮 T1（x15-T2、x10-R4）：粤语「跌咗牙」同掉牙；漏水说回用户的话
  跌咗牙: '牙齿脱落 牙齿', 跌牙: '牙齿脱落 牙齿', 漏水: '水', 下雨: '雨',
  高铁: '火车 车', 动车: '火车 车', 地铁: '火车 车', 火车站: '火车', 店里: '杂货店 市场', 店铺: '杂货店 市场', 店: '杂货店 市场', 客人: '访客', 顾客: '访客 市场',
};
/** 书里没有这一条、只借相近条目的说法（第四轮 I-18）：页面上要说明「书里没有『前任』，下面是相近的『情人』条」。 */
export const APPROX: Record<string, string> = { 前任: '情人', 前男友: '情人', 前女友: '情人', 旧情人: '情人', 旧爱: '情人', 复合: '情人', 分手: '情人' };
/** 描述里用到的「借相近条目」说法 → [说法, 借的条目]。 */
export const approxOf = (q: string) => Object.entries(APPROX).filter(([k]) => q.includes(k));
/** 怀孕、生孩子、胎梦一类的梦（第四轮 I-09：先给西方书「孕期的正常梦」，周公只列胎梦生子句、不套「妻有孕」）。 */
export const isTaiDream = (q: string) => /怀孕|懷孕|有孕|生孩子|生小孩|生仔|生宝宝|生BB|备孕|有喜|胎梦|怀了|待产|孕妇|大肚/.test(q);
/** 只占位、不对应条目的说法：「死去的老母亲」说的是母亲，不是「死」；「手表」不是「手」；「最近」不是梦见「近」，「发梦」（粤语：做梦）不是头发。 */
// 第六轮 I-04（x8）：「举铁」「撸铁」是健身，不是书里的「举」
/**
 * 地名整词跳过（第七轮 k4：「新加坡」不拆出「坡」）：字面带书中名物的城市、地区名。真山真水（泰山、黄山、西湖）不在这里，梦见爬泰山仍对「山」。
 * shortcut: 只收常见的一批，用户报到新的再补。
 */
export const PLACES = '新加坡 吉隆坡 马来西亚 马六甲 马尼拉 天津 天水 云南 山东 山西 金门 金边 石家庄 牛津 香港 台湾 澳门 九龙 湾仔 铜锣湾 旺角 天安门 门头沟 马鞍山 鞍山 佛山 乐山 鹿港 鹿儿岛 旧金山 三藩市 火奴鲁鲁 龙岩 白云机场 花莲 宜兰 台中 新竹 高雄 屏东 云林 嘉义 苗栗 金华 金山 石门 青岛 黄石 牛车水'.split(' ');
// fix16 E-08、E-09：高速（公路）不拆出「高」，抛锚（车坏了）不是锚，奶茶店不拆出奶、店
// 第八轮 P4（x11 x8 z13 w9）：今天的复合词整词跳过，不拆出单字（闺蜜≠蜜、健身房≠房、直播间≠直、服务器≠服务、发现≠发）
export const MODERN = ['闺蜜', '健身房', '健身', '涨粉', '掉粉', '粉丝', '直播间', '直播', '弹幕', '打call', '服务器', '发消息', '发微信', '发信息', '朋友圈', '外卖', '快递', '网购', '游戏', '手游', '电梯', '空调', '冰箱', '电视', '充电', '房东', '房租', '房贷', '车位'];
export const STOP = [...PLACES, ...MODERN, '高速公路', '高速', '抛锚', '奶茶店', '奶茶', '熄火', '汤圆', '湯圓', '死去的', '去世的', '过世的', '已故的', '已故', '手表', '手錶', '手续', '手续费', '最近', '附近', '近来', '近期', '将近', '发梦', '發夢', '一直', '直接', '举铁', '撸铁', '天花板',
  // 第九轮 T1（w2-R7、v10-T7、y4-B2）：量词、吃食、成语里的字不当梦里的东西
  '一半', '到一半', '面线', '米线', '面条', '满头大汗', '大汗淋漓', '汗流浃背', '满头'];
/** 第九轮 T1（x18-T1、x20-T3）：书里有这几条，但在话里多是动作（喝茶、吃汤圆），不当梦里的东西。 */
const WEST_SKIP = new Set(['喝', '吃']);
/**
 * 做梦时的处境不是梦的内容（第八轮 P4 z7-T4：「怀孕时梦见白蛇」不是梦见怀孕）：「怀孕时」「孕期」「备孕时」这类开头在「梦见」前的，匹配时去掉。
 */
export const dreamText = (q: string) => q.replace(/(?:怀孕|懷孕|孕期|备孕|備孕|怀着孩子|懷着孩子)(?:的)?(?:时候|時候|时|時|期间|期間|里|裡)?[，,、 ]*(?=(?:我|又|还|還|总|總|常|经常|經常)*(?:梦|夢))/g, '');
/** 话里没有汉字、只有英文时提示「目前只支持中文」（第三轮试用 m5）。 */
export const notChinese = (q: string) => /[A-Za-z]{2,}/.test(q) && !/\p{Script=Han}/u.test(q);

/**
 * 梦里出现的象征：描述里含有的条目名（或同义说法对应的条目）优先（长名在前），其次条目名含描述中的词。
 * 长词先认：已被长词占去的字不再拆出短条目（「手机」不再认成「手」，「死去的老母亲」不再拆出「死」）。
 */
export function matchDream(all: DreamSymbol[], q: string, limit = 24): DreamSymbol[] {
  const text = q.replace(/\s+/g, '');
  const terms = q.split(/[\s，。、；,.;!?！？]+/).filter((t) => t.length >= 2);
  const words: [string, string[]][] = [
    ...all.filter((d) => !WEST_SKIP.has(d.name)).map((d): [string, string[]] => [d.name, [d.name]]),
    ...Object.entries(TONGYI).map(([k, v]): [string, string[]] => [k, v.split(' ')]),
    ...STOP.map((k): [string, string[]] => [k, []]),
  ].sort((a, b) => b[0].length - a[0].length);
  const used = new Array<boolean>(text.length).fill(false);
  const found = new Set<string>();
  for (const [w, to] of words) {
    for (let at = text.indexOf(w); at >= 0; at = text.indexOf(w, at + 1)) {
      if (used.slice(at, at + w.length).some(Boolean)) continue;
      used.fill(true, at, at + w.length);
      for (const n of to) found.add(n);
    }
  }
  return all
    .map((d) => ({ d, s: WEST_SKIP.has(d.name) ? 0 : found.has(d.name) ? 10 + d.name.length : terms.some((t) => d.name.includes(t)) ? 1 : 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    // 第五轮 I-44：「牙齿脱落」「牙齿」都对上时只列长的那条
    .filter((x, _, l) => !(x.s >= 10 && l.some((y) => y.s >= 10 && y.d.name !== x.d.name && y.d.name.includes(x.d.name))))
    .slice(0, limit)
    .map((x) => x.d);
}

/** 「A=B」里 A 是学派、宗教、文化时，说成「A认为是B」，不说「A，表示B」。 */
const SCHOOL = /(?:弗洛伊德|荣格|阿德勒|心理分析|精神分析|基督教|佛教|印度教|伊斯兰教|犹太教|神秘主义|文化|传说|神话)$/;
/** 条目里的简写符号换成句子：「A=B」→「A代表B」，「A→B」→「A，引申为B」（不说「所以」：前后多半不是因果）。 */
export const readable = (t: string) =>
  t
    // 整理稿里的译者注、整理者按语不给用户看（第三轮试用 n5：「此處為譯者替換的中文習語」）
    .replace(/〔译者注[^〕]*〕/g, '')
    .replace(/——(?:本书仅|译者在此)[\s\S]*$/, '')
    .replace(/——[^（）()]*(?:译者|译文)[^（）()]*(?=[）)])/g, '')
    .replace(/[（(][^（）()]*(?:译者|译文)[^（）()]*[）)]/g, '')
    // 「习语（朝三暮四、三心二意）」这类残句补成整句（第四轮 I-48）
    .replace(/习语[（(]([^（）()]+)[）)]/g, (_, x: string) => `也会联想到${x.split('、').map((s) => `「${s}」`).join('')}这类说法`)
    .replace(/([^；;，,。（(]*?)\s*[=＝]\s*/g, (_, a: string) => (SCHOOL.test(a) ? `${a}认为是` : `${a}代表`))
    .replace(/认为是性(?=$|[（(，,；;。])/g, '认为与性有关')
    // 翻译腔与误译（第三轮试用 n1 m4）
    .replace('忽略来自无意识的信息', '不理会潜意识传来的信息')
    .replace('企业精神', '进取心')
    // 第五轮 I-16：「做梦者通常正在接受心理治疗」读着像在说用户
    .replace('（做梦者通常正在接受心理治疗）', '（书里这一说多举接受心理治疗的人为例）')
    .replace(/\s*→\s*/g, '，引申为')
    .replace(/\//g, '、')
    .replace(/[；，]\s*$/, '。');

// ================= 《周公解梦》（中国传统，B097） =================
/** 一条（docs/sources/data/B097-zhougong.json）：门类、原句、梦象、断语、吉凶、原文段号。 */
export interface ZhougongEntry { men: string; ju: string; xiang: string; duan: string; jx: '吉' | '凶' | '平'; line: number }
export const ZHOUGONG_DATA = 'sources/data/B097-zhougong.json';

/** 动作：只帮着排先后；话里没有名物时才单独用来找。 */
// 第九轮 T1（x18-T1）：加「送」（他人送笔）
const ZG_VERB = new Set('落 飞 哭 杀 打 骂 洗 拜 烧 折 破 死 咬 绕 跌 送'.split(' '));
/** 书中梦象用的字词（名物为主）。用户的话里认出这些，就去对条目的梦象；长词先认。 */
const ZG_WORDS = [
  ...(
    '天 天门 天河 日 月 日月 星 流星 云 浮云 黑云 霜 雪 雨 大雨 雷 霹雳 电光 虹 霞 风 大风 地 山 高山 石 土 坡 岩 树 大树 木 枯木 林 园林 草 花 果树 松 柏 竹 枫 兰 桑 笋 菜园 粪 ' +
    '身 汗 虫 绳索 枷锁 头 发 须 眉 面 疮 齿 手 足 脚 血 镜 屎 尿 大便 小便 冠 帽 笏 印 袍 衣 锦 蓑衣 鞋 靴 履 ' +
    '旌 旗 伞 刀 剑 斧 剪刀 甲胄 军 兵 钟 鼓 烟火 帝王 天子 君王 后妃 太子 老君 佛 神 仙 圣贤 贵人 尊长 先祖 先亡 恶人 羽翼 ' +
    '宫 朝廷 府库 庙 楼 城 城门 屋 宅 房 墙 瓦 寺 仓库 门 井 灶 厨 厕 臼 金 银 珠 玉 铜 铁 钱 绢 帛 丝 布 麻 箱 ' +
    '钗 钏 钿 梳 篦 胭脂 粉 手帕 针线 床 帐 席 毯 帘 枕 鼎 釜 锅 碗 碟 匙 盆 桶 桌 锯 碾 锤 凿 熨斗 秤 船 舵 车 车轮 ' +
    '路 道 桥 市 夫妻 妇人 妻 夫 男子 女子 兄弟 小儿 儿女 孕 嫁娶 酒 酥酪 乳 蜜 水 肉 馒头 瓜 饼 饭 瓜子 柿 柑 桃 枣 桑椹 粟 梨 菜 茄 葱 韭 薤 蒜 油 盐 酱 ' +
    '冢墓 棺 死人 经书 纸 书 历日 书信 笔 砚 墨 纸钱 碁子 球 弓 弩 戈 甲 歌 琵琶 笛 笙 孝服 病人 菩萨 法师 和尚 尼姑 道士 僧 鬼 ' +
    '牢狱 狱 贼 罪人 罗网 田 禾 麦 稻 米 谷 豆 火 灯 烛 烟 泥 沐浴 ' +
    '龙 蛇 凤凰 凤 孔雀 鹤 鹦鹉 鸳鸯 凫 鹞 鸠 燕 鸟 鸦 雀 鸡 卵 鹅 鸭 麒麟 象 狮子 虎 狼 狗 骆驼 熊 兔 獐 鹿 猫 鼠 猴 ' +
    '牛 黄牛 水牛 犊 马 白马 驴 骡 猪 豚 羊 犬 龟 鳖 鱼 鲤鱼 大鱼 小鱼 虾 螃蟹 蛤 水蛭 螺蛳 蛤蜊 飞蛾 蚤 蜂 蝶 蜣螂 蜻蜓 促织 蝙蝠 蜈蚣 蚯蚓 蚊子 蝇 怀 入怀 ' +
    '新宅 搬移 大水 财 他人'
  ).split(' '),
  ...ZG_VERB,
];
/**
 * 陪衬字（第三轮试用 u1 n1 y1 y2 y3 m3）：梦里的水、雨、身上、车、怀、血这类单字，单独对上时多半不相干
 * （「蛇缠在身上」配出「雪落身上」，「手机掉进水里」配出「刀落水中」）。话里另有主角（蛇、牙齿……）时，只沾陪衬字的句子不列；
 * 话里只有陪衬字时，只列句中没有别的东西的（「水上行者」列，「刀落水中」不列）。整理者定的筛法，不是书中规则。
 */
const ZG_WEAK = new Set('天 日 月 地 山 石 土 木 树 水 雨 风 云 火 身 头 面 手 足 脚 血 汗 衣 床 帐 席 屋 宅 房 门 墙 楼 路 道 桥 市 城 车 怀 井 田'.split(' '));
/** 梦象里的凶象：话里没说到、句中却有的，这句不列（第四轮 k6 k8：「屋宅无人」「小儿死者」）。 */
const ZG_OMEN = ['死', '亡', '杀', '丧', '孝', '棺', '哭', '血', '病', '无人', '贼', '盗', '狱', '鬼', '破', '坏', '斩', '伤', '阴'];
/** 梦象里不算意思的虚字（与盖掉对上的字留下的全角空格）。 */
const ZG_FILLER = /[　者之见自其而于在中上下内里有及与不]/g;
/**
 * 现代说法 → 书中字（空格分隔）。整理者按口语自拟，只把今天的叫法对到书里的字（牙齿→齿、下雨→雨、狗→犬），不添意思。
 * 「死去的母亲」：死去的→先亡、死人；母亲→尊长（书里只说「先亡尊长」「死人」，不分父母）。
 */
export const ZG_TONGYI: Record<string, string> = {
  牙齿: '齿', 牙: '齿', 掉牙: '齿 落', 掉了: '落', 掉下: '落', 掉: '落', 脱落: '落', 下雨: '雨', 暴雨: '大雨', 下雪: '雪', 打雷: '雷', 闪电: '电光', 彩虹: '虹', 刮风: '风',
  太阳: '日', 月亮: '月', 星星: '星', 石头: '石', 木头: '木', 树木: '树 木', 爬山: '山', 头发: '发 头', 脸: '面', 眉毛: '眉', 胡子: '须', 流血: '血',
  衣服: '衣', 衣裳: '衣', 帽子: '帽', 鞋子: '鞋', 靴子: '靴', 被子: '被', 枕头: '枕', 镜子: '镜', 梳子: '梳', 刀子: '刀', 菜刀: '刀', 剪子: '剪刀',
  皇帝: '帝王 天子 君王', 皇上: '帝王 天子', 神仙: '仙 神', 寺庙: '寺 庙', 房子: '屋 宅', 房屋: '屋', 楼房: '楼', 大门: '门', 门口: '门', 水井: '井', 灶台: '灶', 厨房: '厨', 厕所: '厕', 茅房: '厕',
  金子: '金', 黄金: '金', 银子: '银', 捡钱: '钱', 坐船: '船', 轮船: '船', 汽车: '车', 开车: '车', 马路: '路', 道路: '路 道', 集市: '市',
  老公: '夫', 丈夫: '夫', 老婆: '妻', 妻子: '妻', 女人: '妇人 女人', 男人: '男子', 孩子: '小儿 儿女', 小孩: '小儿 儿女', 婴儿: '小儿', 宝宝: '小儿', 怀孕: '孕', 结婚: '嫁娶',
  喝酒: '酒', 吃肉: '肉', 棺材: '棺', 坟: '冢墓', 坟墓: '冢墓', 墓地: '冢墓', 读书: '书', 唱歌: '歌', 生病: '病人', 尸体: '死人',
  死去的: '先亡 死人', 去世的: '先亡 死人', 过世的: '先亡 死人', 已故的: '先亡 死人', 死了的: '先亡 死人', 已故: '先亡 死人',
  父亲: '尊长', 爸爸: '尊长', 母亲: '尊长', 妈妈: '尊长', 爷爷: '尊长', 奶奶: '尊长', 外公: '尊长', 外婆: '尊长', 姥姥: '尊长', 姥爷: '尊长', 长辈: '尊长', 祖先: '先祖', 祖宗: '先祖',
  打架: '打', 坐牢: '牢狱', 监狱: '牢狱', 小偷: '贼', 强盗: '贼', 种地: '田', 种田: '田', 稻子: '稻', 麦子: '麦', 米饭: '饭 米', 着火: '火', 失火: '火', 蜡烛: '烛', 洗澡: '沐浴',
  老虎: '虎', 狗: '犬 狗', 老鼠: '鼠', 猴子: '猴', 兔子: '兔', 大象: '象', 小鸟: '鸟', 燕子: '燕', 乌鸦: '鸦', 麻雀: '雀', 公鸡: '鸡', 母鸡: '鸡', 鸡蛋: '鸡 卵', 鸭子: '鸭',
  乌龟: '龟', 甲鱼: '鳖', 金鱼: '鱼', 钓鱼: '鱼', 蟹: '螃蟹', 蜜蜂: '蜂', 蝴蝶: '蝶', 苍蝇: '蝇', 蟋蟀: '促织', 蛐蛐: '促织', 蛾子: '飞蛾', 蟒: '蛇', 长虫: '蛇',
  怀里: '怀', 怀中: '怀', 进怀里: '入怀', 跳进怀里: '入怀', 扑进怀里: '入怀', 钻进怀里: '入怀', 飞进怀里: '入怀 飞', 抱在怀里: '怀',
  // 第三轮试用（u1 n2 n5 m1 y3）：搬家、婚纱、红包、中彩票、生孩子；粤语搬屋、生仔、浸、万字票、六合彩
  搬家: '新宅 搬移 宅', 搬新家: '新宅 搬移 宅', 搬屋: '新宅 搬移 宅', 乔迁: '新宅 宅', 新家: '新宅 宅', 新房: '新宅 宅',
  婚纱: '嫁娶', 婚礼: '嫁娶', 红包: '钱', 横财: '钱 财', 中奖: '钱 财', 彩票: '钱 财', 万字票: '钱 财', 六合彩: '钱 财', 发财: '钱 财',
  生孩子: '孕 小儿 新生男女', 生小孩: '孕 小儿 新生男女', 生仔: '孕 小儿', 生宝宝: '孕 小儿 新生男女', 浸: '水',
  // 第五轮 I-07（n2）：生了个女儿、儿子 → 书中「新生男女主大吉」
  ...Object.fromEntries(['女儿', '儿子', '女孩', '男孩'].flatMap((x) => ['生', '生了', '生个', '生了个', '生了一个'].map((v) => [v + x, '新生男女']))),
  // 第四轮试用（y4 y2 n2 n1 m1）：面试≈见官；刹车失灵、新车各对各的句子；蛇盘、缠＝绕；掉进水＝跌；粤语「甩牙」
  面试: '面对官', 见领导: '面对官', 刹车: '车不行 车轮折 车轮破', 失灵: '车不行', 新车: '驾车 车行', 开新车: '驾车 车行',
  // 第七轮 x6：「车头」不拆出「头」
  车头: '车', 车子: '车',
  // 第九轮 T1：跌咗牙同掉牙（x15-T2）；客户、别人＝书里的「他人」，送我＝送（x18-T1）；下雨天只是雨（x20-T3）
  跌咗牙: '齿 落', 跌牙: '齿 落', 牙跌: '齿 落', 客户: '他人', 别人: '他人', 人家: '他人', 同事: '他人', 送我: '送', 送给我: '送', 下雨天: '雨', 雨天: '雨',
  缠: '绕', 盘: '绕', 绕: '绕', 掉进: '落 跌', 掉到: '落 跌', 跌进: '跌', 摔进: '跌', 甩牙: '齿 落', 甩咗牙: '齿 落', 水浸: '大水', 淹水: '大水', 发大水: '大水', 洪水: '大水',
};
/** 只占位、不对应梦象的说法（「今天」不是梦见天，「手机」不是手，「最近」「发梦」（粤语：做梦）不是梦见什么）。 */
// 第六轮 I-04：今天才有的东西整词认，不拆成单字去配书（飞机≠飞、高铁≠铁、天花板≠花、举铁≠铁）
// 第七轮（x12 x10 x20）：熄火（车子熄火）不是火，漏水不对喝水、水蛭，汤圆不拆成圆；地名整词跳过（k4）
const ZG_STOP = [...PLACES, ...MODERN, '发现', '发生', '出发', '服务', /* 第八轮 P4（z10-B1）：周公书里「发」是头发、「枯木再发」，发现、出发不拆 */ '高速公路', '公路', '一地', '满地', '遍地', /* 第十轮回归 g6：洒了一地≠地裂地动；公路不对书里「四路通」 */ '熄火', '漏水', '汤圆', '湯圓', '指甲', '美甲', '盔甲', '盘子', '今天', '昨天', '明天', '天天', '白天', '那天', '每天', '前天', '后天', '几天', '日子', '生日', '个月', '手机', '手表', '东西', '地方', '心里', '自己', '出门', '最近', '发梦', '發夢', '飞机', '高铁', '动车', '地铁', '火车', '天花板', '举铁', '撸铁', '健身',
  // 第九轮 T1（y4-B2、v10-T7、z6-T5）：成语里的头、面条的面不当梦象
  '满头大汗', '大汗淋漓', '汗流浃背', '满头', '面线', '米线', '面条', '煮面', '吃面', '面馆', '泡面', '方便面', '拉面', '汤面', '的面', '面前', '一半'];
/** 凶句梦象里剩下的动作字，话里说到同义的也算对上（第六轮 I-08：「吃饭」对上「死人食」，没说站着就不列「死人立」）。 */
// 第九轮 T1（v13-B1）：「蛇绕身」的身，梦里缠的是腿、腰、手也算
const ZG_ACT: Record<string, RegExp> = { 身: /身|腿|腰|胳膊|手臂|手|脚/, 食: /吃|食|饭/, 立: /站|立/, 坐: /坐/, 行: /走|行/, 卧: /躺|睡|卧/, 哭: /哭/, 笑: /笑/, 语: /说话|讲话|语/ };

/** 疑似错字的校读（D-0019 追加确认「原文不改，白话按校读说」；表与说明见 docs/sources/books/B097.md 第五节）：原句 → [原字, 校读字]。 */
export const ZG_JIAO: Record<string, [string, string]> = {
  '蝇汸人衣必有谗': ['汸', '污'],
  '见鼓不呜凶必至': ['呜', '鸣'],
  '钟豉大鸣福禄至': ['豉', '鼓'],
  '钟磐有声远人来': ['磐', '磬'],
  '自吹臼中妻妾亡': ['吹', '炊'],
  '铅与钖者主得财': ['钖', '锡'],
  '入仓库中大吉昂': ['昂', '昌'],
  '枷销临身疾病至': ['销', '锁'],
  '蛇蛟人主得大财': ['蛟', '咬'],
  '入狱爱灾主荣贵': ['爱', '受'],
  '缓印改迁生贵子': ['缓', '绶'],
  '老君真入皆主吉': ['入', '人'],
  '众人闱炉和合吉': ['闱', '围'],
  '杀猪豖者大吉利': ['豖', '豕'],
  '手措折者主子病': ['措', '指'],
  '鹤驾车主征代事': ['代', '伐'],
  '旗旛竟出主疾病': ['竟', '竞'],
  '乔麦面饼官事迁': ['乔', '荞'],
  '蜓蚰主有小财吉': ['蜓', '蜒'],
  '蝼蝈主有不明事': ['蝈', '蛄'],
  '蚤飞不茧主小吉': ['蚤', '蚕'],
  // 第三轮 J-17 追加（典籍书页旁注同此）；「失去」的去不动，只校断语的「去退职」
  '失去冠帽去退职': ['去退职', '主退职'],
  '寻丝绢主进入口': ['入', '人'],
  '禾苗豊熟富贵长': ['豊', '丰'],
  '手中把榖主福禄': ['榖', '谷'],
  '得禾榖者主大吉': ['榖', '谷'],
};
/** 义不明的 10 句：只录原句，不写白话（「与人与斫」第三轮 J-17 第 216 条，创始人 2026-12-08 D-0020 追加）。 */
export const ZG_UNCLEAR = new Set(['天愈铙益寿命吉', '笏硫忧凶三不祥', '裁衣著孛衣皆吉', '众人著紫主情毙', '死央瓦落妇争斗', '棳盆脱底主财散', '毛肩忽持官事至', '涓麹必主枉屈事', '人砍头脑中二吉', '与人与斫大吉庆']);
/** 义不明句的疑读旁注（只作提示，不据此解释、不改匹配）。 */
export const ZG_UNCLEAR_NOTE: Record<string, string> = { 与人与斫大吉庆: '「与人与斫」疑为「与人相斫」（和人对砍）' };
/** 按校读字读的梦象与断语（用于匹配与白话；原句 ju 不动）。 */
export const zgRead = (e: ZhougongEntry): ZhougongEntry => {
  const j = ZG_JIAO[e.ju];
  return j ? { ...e, xiang: e.xiang.replace(j[0], j[1]), duan: e.duan.replace(j[0], j[1]) } : e;
};

/** fix16 E-06：话里说到高铁、地铁、公交这类今天的车，后面的「车」也指它，不对书里的车马（「赶不上车」不配「戴官登车」）。 */
// 第十轮回归 g6：车子抛锚、爆胎、出车祸的梦，不拿书里「车行百事顺和」这类吉句当好兆头（只说开车的照旧对车）
// 第八轮 P4（x6-T1）：撞墙、撞坏也是出事的车
const MODERN_RIDE = /高铁|动车|地铁|火车|公交|巴士|大巴|出租车|的士|网约车|打车|飞机|航班|抛锚|爆胎|车祸|撞车|追尾|翻车|撞墙|撞坏|撞到|撞上/;
/** 长词先认：返回认出的字词（同义说法换成书中字），已被长词占去的字不再拆。 */
function zgFind(text0: string): Set<string> {
  // 车头、车子、车厢整个盖掉（第八轮 x6-T1：只盖「车」会剩下「头」去配书）
  const text = MODERN_RIDE.test(text0) ? text0.replace(/火车|车[头子厢]?/g, (m) => '　'.repeat(m.length)) : text0;
  const words: [string, string[]][] = [
    ...ZG_WORDS.map((w): [string, string[]] => [w, [w]]),
    ...Object.entries(ZG_TONGYI).map(([k, v]): [string, string[]] => [k, v.split(' ')]),
    ...ZG_STOP.map((k): [string, string[]] => [k, []]),
  ].sort((a, b) => b[0].length - a[0].length);
  const used = new Array<boolean>(text.length).fill(false);
  const found = new Set<string>();
  for (const [w, to] of words)
    for (let at = text.indexOf(w); at >= 0; at = text.indexOf(w, at + 1)) {
      if (used.slice(at, at + w.length).some(Boolean)) continue;
      used.fill(true, at, at + w.length);
      for (const n of to) found.add(n);
    }
  return found;
}
/** matchZhougong 列出的「只沾到」的句子（句中另有梦里没有的动物；第六轮 I-07）。 */
export const LOOSE = new WeakSet<ZhougongEntry>();
/** 第八轮 P4：每句盖掉对上的字和虚字后还剩几个字（剩得多的意思对不上，只进列表、不上大字），和对上的书中字。每次 matchZhougong 按这次的梦重记。 */
export const LEFT = new WeakMap<ZhougongEntry, number>();
export const HITS = new WeakMap<ZhougongEntry, string[]>();
/** 书中的动物（第六轮 I-07）。 */
// 第十轮 I-07：「蚤飞不茧」校读作「蚕飞」，蚕也算动物（梦见自己飞起来不配蚕飞）
const ZG_ANIMAL = '蚕 龙 蛇 凤凰 凤 孔雀 鹤 鹦鹉 鸳鸯 凫 鹞 鸠 燕 鸟 鸦 雀 鸡 鹅 鸭 麒麟 象 狮子 虎 狼 狗 骆驼 熊 兔 獐 鹿 猫 鼠 猴 牛 马 驴 骡 猪 豚 羊 犬 龟 鳖 鱼 虾 螃蟹 蛤 水蛭 螺蛳 蛤蜊 飞蛾 蚤 蜂 蝶 蜣螂 蜻蜓 促织 蝙蝠 蜈蚣 蚯蚓 蚊子 蝇'.split(' ');
/** 书中名物（不含动作）。 */
const ZG_NOUNS = ZG_WORDS.filter((w) => !ZG_VERB.has(w));
/** 并列的词，里面每个字都算（日月有日也有月）；结尾字不是中心词的词（馒头不是头，历日不是日）。 */
const ZG_BOTH = new Set(['日月', '夫妻', '凤凰', '蛤蜊', '死人']);
const ZG_NOT_HEAD = new Set(['馒头', '历日', '烟火']);
/**
 * 整词对上（第七轮 x6 x10）：梦象里的 w 若只是另一个书中词的一部分（馒头的头、水蛭的水、水牛的水），而那个词话里没有，就不算对上。
 * 「大雨」「鲤鱼」这类中心词在后的仍算对上雨、鱼。
 */
const zgHas = (x: string, w: string, found: Set<string>) =>
  x.includes(w) &&
  ZG_WORDS.reduce((s, L) => (L.length > w.length && L.includes(w) && !found.has(L) && !ZG_BOTH.has(L) && (!L.endsWith(w) || ZG_NOT_HEAD.has(L)) ? s.split(L).join('　') : s), x).includes(w);
/** 话里明说起火、着火的，火是主角，不是陪衬（第七轮 k9：电脑起火）。 */
const FIRE = /起火|着火|失火|火灾|烧起来|火烧/;

/**
 * 梦里出现的象 → 《周公解梦》条目，最多 limit 句（第三轮试用 n1：最多 8 句，按贴合度排）。
 * - 长词先认；认出的长词连带它所含的短词（「大雨」也算「雨」）。
 * - 主角：话里认出的名物，不是陪衬字（ZG_WEAK）。话里有主角时，没对上主角的句子不列；只有陪衬字时，句中另有别的东西的不列。
 * - 贴合度：对上的字数多的在前，句中多出话里没有的东西的往后；同分按原书次序。
 * - 凶句不先出（第三轮 y3「狂风大雨人死亡」排第一吓人；第四轮 I-09 I-17）：凶句一律排在吉、平之后。
 * - 第四轮（k6 k8 u4 n2 m1 y3）：句中多出话里没有的凶象（死、杀、孝、无人……）或「妻」的不列；凶句的梦象要大体对上
 *   （盖掉对上的字和虚字后，剩下不超过一个字），「蛇随人去」「抱小儿女」这类只沾一个字的凶句不列；
 *   梦里丢东西不列「拾得」「还人」，中奖发财不列「分财」；怀孕、生孩子一类的梦，生贵子的句子排前。整理者定的筛法，不是书中规则。
 */
export function matchZhougong(all: ZhougongEntry[], q: string, limit = 8): ZhougongEntry[] {
  const raw = q.replace(/\s+/g, '');
  // 第八轮 P4（z10-B1）：没带、忘带、找不到的东西也不配「得到」「送来」一类的句子
  const loss = /丢|弄丢|失去|不见了|被偷|被抢|遗失|掉了钱|没带|忘带|忘了带|没拿|找不到/.test(raw);
  // 第五轮 I-06：鞋子丢了不配「著麻鞋」这类穿戴的句子
  const gain = /中奖|六合彩|彩票|万字|发财|横财|捡|拾|红包/.test(raw);
  const spouse = /妻|老婆|太太|媳妇|老公|丈夫|夫/.test(raw);
  const direct = zgFind(raw);
  const found = new Set(direct);
  for (const f of direct) for (const w of ZG_WORDS) if (w.length < f.length && f.includes(w)) found.add(w);
  const strong = new Set([...direct].filter((w) => !ZG_VERB.has(w) && (w.length > 1 || !ZG_WEAK.has(w))));
  // 第七轮 k9：话里明说起火的，火也算一种景象（句中没有别的东西的才列，同陪衬字）
  const fire = direct.has('火') && FIRE.test(raw);
  const nouns = [...found].some((w) => !ZG_VERB.has(w));
  const scored0 = all
    .map((e, i) => {
      const x = zgRead(e).xiang; // 校读字也认（如搜「咬」对上「蛇蛟人」）
      const hit = [...found].filter((w) => zgHas(x, w, found));
      if (nouns ? !hit.some((w) => !ZG_VERB.has(w)) : !hit.length) return null;
      // 「大雨」「鲤鱼」里的雨、鱼也算主角（中心词在后）；「入怀」的怀不算（「怀中琵琶」不是入怀）
      const main = hit.some((w) => strong.has(w) || [...strong].some((s) => s.length > w.length && s.endsWith(w) && !s.startsWith('入')));
      // 句中话里没有的东西：把对上的字盖掉后，再认出的名物
      const rest = hit.reduce((s, w) => s.split(w).join('　'), x);
      const extra = ZG_NOUNS.filter((w) => rest.includes(w)).length;
      // 第九轮 T1（x18-T2、x20-T3）：话里只有陪衬字（「梦见下雨」）时，句中多一样东西的也列，算「只沾到」（原来一句都不列）
      if (strong.size ? !(main || (fire && hit.includes('火') && extra === 0)) : extra > 1) return null;
      // 只放宽天气（下雨、下雪、刮风）：「火车站迷路」的路不去配「把火行路」
      const weakExtra = !strong.size && extra === 1 && hit.some((w) => '雨雪风云'.includes(w));
      if (!strong.size && extra === 1 && !weakExtra) return null;
      if (ZG_OMEN.some((w) => rest.includes(w) && !raw.includes(w))) return null;
      if (!spouse && /[妻妾夫]/.test(rest)) return null;
      if ((loss && /拾|得|受|还|著|穿|送|与/.test(x)) || (gain && /分|失|还|驼/.test(x))) return null;
      const left = rest.replace(ZG_FILLER, '');
      if (e.jx === '凶' && left.length > 1) return null;
      // 第六轮 I-08：凶句剩下的那个字（站着、吃东西……）梦里也得有，不然不列（去世的外婆来看我，不列「死人立」「死人食」）
      if (e.jx === '凶' && ZG_ACT[left] && !ZG_ACT[left].test(raw)) return null;
      // 第六轮 I-07：句中另有梦里没有的动物（追猫配「猫捕鼠」、开车配「鹤驾车」），说的是另一回事：算「只沾到」，排在贴近的后面
      // fix16 E-09：句中另有梦里没有的缠绕、入怀（蛇绕身、蛇入怀），说的也是另一回事
      // 第八轮 P4（x5-B3）：入怀的句子也看句中别的东西（小鱼入怀不配日入怀、星入怀、蛇入怀）
      const loose = weakExtra || (hit.includes('入怀') ? ZG_NOUNS.some((w) => w !== '入怀' && w !== '怀' && rest.includes(w) && !raw.includes(w)) : ZG_ANIMAL.some((w) => rest.includes(w) && !raw.includes(w)) || ['绕', '怀'].some((w) => rest.includes(w) && !found.has(w) && !raw.includes(w) && !(w === '绕' && /缠|盘/.test(raw))));
      // 第八轮 P4：意思对得上（大字能用）＝剩下没对上的字为 0，或只剩一个而梦里也说了（「食」要梦里吃了）；只对上一个陪衬字（水、屋）的、按季节断的不算
      const fit = left.length === 0 || (left.length === 1 && (raw.includes(left) || !!ZG_ACT[left]?.test(raw)));
      const weakOnly = !hit.some((w) => !ZG_WEAK.has(w) && !ZG_VERB.has(w)) && hit.length < 2;
      return { e, i, s: hit.reduce((n, w) => n + w.length, 0) * 2 + (main ? 4 : 0) - extra, loose, hit, left: fit && !weakOnly && !SEASON_JU[e.ju] ? left.length : left.length + 2 };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  // 只沾到的排在贴近的后面，总评里也说明（第六轮 I-07）
  const sorted = scored0.sort((a, b) => Number(a.loose) - Number(b.loose) || b.s - a.s || Number(a.e.jx === '凶') - Number(b.e.jx === '凶') || a.i - b.i);
  // 第七轮 k9：复合梦（起火、下大雨、掉牙）每种景象先各留最贴近的一句，再按次序补满
  const keep = new Set<(typeof sorted)[number]>();
  for (const m of [...strong, ...(fire ? ['火'] : [])]) {
    const t = sorted.find((y) => !y.loose && y.hit.some((w) => w === m || m.endsWith(w)));
    if (t && keep.size < limit) keep.add(t);
  }
  for (const y of sorted) if (keep.size < limit) keep.add(y);
  const scored = sorted
    .filter((y) => keep.has(y))
    // 第二次回归 s4 新发现 4：同一句换个梦就可能贴近（先解「飞起来」标了蚕飞只沾到，再解「蚕在飞」不能沿用），每次按这次的梦重标
    .map((x) => (x.loose ? LOOSE.add(x.e) : LOOSE.delete(x.e), LEFT.set(x.e, x.left), HITS.set(x.e, x.hit), x.e));
  if (isTaiDream(raw)) scored.sort((a, b) => Number(!/贵子|生子/.test(a.duan)) - Number(!/贵子|生子/.test(b.duan))); // 胎梦句在前
  // D-0022 第 39 点（I-14）：按和梦贴近的程度排（同样贴近的，吉、平在凶前），不再把吉句一律提到前面
  return scored;
}

/** 断语里的旧说法 → 今天的说法（只换词，不添意思）。 */
const ZG_GLOSS: Record<string, string> = {
  必主: '必定', 皆主: '都', 则主: '', 皆: '都', 大吉利: '很吉利', 大吉昌: '很吉利', 大吉庆: '很吉利', 大吉祥: '很吉利', 大吉: '很吉利', 吉昌: '吉利', 吉庆: '喜庆',
  大凶恶: '很不吉利', 大凶: '很不吉利', 凶恶: '不吉利', 凶事散: '不好的事散去', 凶事: '不好的事', 不祥: '不吉利', 凶: '不吉利', 大富贵: '大富大贵',
  口舌: '口角是非', 官事: '官司', 官讼: '官司', 词讼: '官司', 狱讼: '牢狱官司', 争讼: '争执官司', 讼: '官司', 孝服: '戴孝（家中有丧）',
  禄位: '官位', 官禄: '官位俸禄', 福禄: '福气俸禄', 横财: '意外之财', 远信: '远方的消息', 有疾: '生病', 小疾: '小病', 疾病除: '疾病消除', 旧病除: '旧病消除', 忧除: '忧愁消除',
  百忧去: '种种忧愁散去', 百忧散: '种种忧愁散去', 病欲痊: '病快好了', 痊: '痊愈', 瘥: '痊愈', 奴婢: '仆人', 奴仆: '仆人', 妻外心: '妻子有二心', 外心: '二心', 移居: '搬家', 迁官: '升官', 欲: '将要',
};
const ZG_GLOSS_RE = new RegExp(Object.keys(ZG_GLOSS).sort((a, b) => b.length - a.length).join('|'), 'g');
export const ZHOUGONG_BAIHUA = 'sources/data/B097-zhougong-baihua.json';
/** 断语的键：去掉开头的「主」，按校读字（白话表 B097-zhougong-baihua.json 的键）。 */
export const zgKey = (e: ZhougongEntry) => zgRead(e).duan.replace(/^主/, '');
/**
 * 一句白话：先查白话表（整理者逐条写的，第三轮试用：不能只在原文前加「预示」）；表里没有的才逐词换成今天的说法。
 * 义不明的不解释；吉凶两说而表里没有的，只说要看情形。
 */
/** 书里的梦象换成今天的说法（第五轮 I-48：见官就是今天的面试、见领导）。 */
// 第五轮 J-23：「自跌水中不出凶」是「跌进水里出不来，凶」（同书「落厕出吉不出凶」同一句法），白话写明，免得读成「不出凶事」
const XIANG_NOW: Record<string, string> = { 面对官: '去见官（今天可以当作面试、见领导）', 自跌水中不出: '自己跌进水里出不来' };
/** 按季节断吉凶的句子（第五轮 I-46）：说现在是什么季节。shortcut: 按公历月份粗分四季（2–4 月春……），要按节气分再改。 */
const SEASON_JU: Record<string, [string, string]> = { 钱春夏吉秋冬凶: ['春夏', '秋冬'] };
const seasonNow = (m = new Date().getMonth() + 1) => (m >= 2 && m <= 4 ? '春' : m <= 7 && m >= 5 ? '夏' : m >= 8 && m <= 10 ? '秋' : '冬');
export function zgPlain(e: ZhougongEntry, baihua: Record<string, string> = {}, month?: number): string {
  const sj = SEASON_JU[e.ju];
  if (sj) {
    const now = seasonNow(month);
    return `${sj[0]}梦见${e.xiang}是吉，${sj[1]}是凶；现在是${now}天，按这句${sj[0].includes(now) ? '偏吉' : '偏不吉'}。`;
  }
  if (ZG_UNCLEAR.has(e.ju)) return `这句有的字意思不明，暂不解释${ZG_UNCLEAR_NOTE[e.ju] ? `（${ZG_UNCLEAR_NOTE[e.ju]}）` : ''}。`;
  const own = baihua[zgKey(e)];
  // 「很吉利。」这类太省的白话，带上梦见的是什么（第四轮 I-62）
  if (own) return [...own].length <= 5 ? `梦见${XIANG_NOW[zgRead(e).xiang.replace(/者$/, '')] ?? zgRead(e).xiang.replace(/者$/, '').replace(/^见/, '')}，${own}` : own;
  e = zgRead(e);
  if ((e.duan.includes('吉') && e.duan.includes('凶')) || ['蛇赤黑口舌青吉', '洗鸡得官鸣口舌'].includes(e.ju)) return '吉凶要看梦里的情形，见原句。';
  // 「主有大吉」不说成「预示有很吉利」
  return `预示${e.duan.replace(/^主/, '').replace(/至$/, '到来').replace(ZG_GLOSS_RE, (w) => ZG_GLOSS[w]).replace(/^有(?=很?不?吉利|大吉|大凶)/, '')}。`;
}

/** 书中字说回用户的话（牙，不说书里的「齿」）：先认原话里的说法；没有就用书中字。 */
export const sayWord = (raw: string, w: string) => Object.keys(ZG_TONGYI).filter((k) => raw.includes(k) && ZG_TONGYI[k].split(' ').includes(w)).sort((a, b) => b.length - a.length)[0] ?? w;
/** 说得很重的凶句（第六轮 I-09）；第八轮 P4（x9 z9 z12 k21）：梦见过世的亲人，凶句一律收起（「死人食 会生病」不排头几条）。 */
export const zgHeavy = (e: ZhougongEntry, q = '') => e.jx === '凶' && (ZG_HEAVY.test(zgRead(e).duan) || zgFind(q.replace(/\s+/g, '')).has('先亡'));
export type DreamLead = { kind: 'one'; e: ZhougongEntry } | { kind: 'mixed'; w: string; pair: ZhougongEntry[] } | { kind: 'some'; w: string };
/**
 * 第八轮 P4：大字挑哪句——只取意思对得上的（盖掉对上的字后剩字不超过一个，LEFT ≤ 1）；同一样东西老书吉凶两说的，直说有吉有凶；
 * 都只沾一个字的，用中性说法。凶句里说得很重的不上大字。整理者定的筛法，不是书中规则。
 */
export function dreamLead(zg: ZhougongEntry[], q: string): DreamLead | null {
  const raw = q.replace(/\s+/g, '');
  const close = zg.filter((e) => !LOOSE.has(e));
  if (!close.length) return null;
  const tight = close.filter((e) => (LEFT.get(e) ?? 9) <= 1 && !zgHeavy(e, q));
  const noun = (e: ZhougongEntry) => (HITS.get(e) ?? []).filter((w) => !ZG_VERB.has(w)).sort((a, b) => b.length - a.length)[0] ?? '';
  const one = tight[0];
  // 第九轮 T1（k10-B5）：大字那句只对上梦里次要的东西（新房漏水、拿盆接→「盆」），当作没有对得上的整句：梦里最先说到的那样东西才是主体
  const nouns = [...zgFind(raw)].filter((w) => !ZG_VERB.has(w));
  const at = (w: string) => { const i = raw.indexOf(sayWord(raw, w)); return i < 0 ? Infinity : i; };
  const first = nouns.filter((w) => w.length > 1 || !ZG_WEAK.has(w)).sort((a, b) => at(a) - at(b))[0];
  const isMain = (e: ZhougongEntry) => !first || (HITS.get(e) ?? []).some((w) => w === first || first.endsWith(w) || w.endsWith(first));
  if (one && isMain(one)) {
    // 对上的字完全一样（齿＋落）、老书一句说吉一句说凶（齿落更生／齿自落）：直说有吉有凶（说得很重的凶句收起，不算）
    // 第九轮 T1（v13-B1、w3-B2、z13-A1）：只比意思也对得上的句子（梦里没长出来就不拿「齿落更生」来比、不列「蛇咬人」）
    const key = (e: ZhougongEntry) => [...(HITS.get(e) ?? [])].sort().join();
    const same = tight.filter((x) => key(x) === key(one));
    const w = noun(one);
    const word = sayWord(raw, w);
    if (w && same.some((x) => x.jx === '吉') && same.some((x) => x.jx === '凶')) return { kind: 'mixed', w: `${HITS.get(one)?.includes('落') && /掉/.test(raw) && !word.includes('掉') ? '掉' : ''}${word}`, pair: same };
    return { kind: 'one', e: one };
  }
  const w = noun(one ?? close[0]);
  return { kind: 'some', w: w ? sayWord(raw, w) : '这个梦' };
}

/**
 * 顶部一句总评（第三轮 n1 y1；第四轮 I-02 y1：要有一句结论，不只数句数）。
 * 结论只按两本书各自的说法归纳：周公按吉凶句的多少说偏吉、偏凶；西方书按作者的看法说「多半和你最近的心事有关」。
 * 西方条目名里被别的条目包含的（「牙齿」与「牙齿脱落」）只说一次（I-41）。
 */
export function dreamSummary(zg: ZhougongEntry[], west: string[], q = ''): string {
  // 第十轮 I-07：只沾到的句子不算「对上」，不进吉凶（页面也另折起来）
  const close = zg.filter((e) => !LOOSE.has(e));
  const ji = close.filter((e) => e.jx === '吉').length;
  const xiong = close.filter((e) => e.jx === '凶').length;
  const tally = `（对上 ${close.length} 句：吉 ${ji}、凶 ${xiong}）`;
  // 第六轮 I-07：只对上梦里的一部分（雪山开车差点滑下去，只对上「雪」），说出对上的是哪几样
  const raw = q.replace(/\s+/g, '');
  const words = raw ? [...zgFind(raw)].filter((w) => !ZG_VERB.has(w)) : [];
  const fw = new Set(words);
  // 第七轮 k9：「大雨」对上的是写「雨」的句子，也算对上大雨（中心词在后）；整词对上，馒头不算头
  const covers = (e: ZhougongEntry, w: string) => [w, ...ZG_WORDS.filter((s) => s.length < w.length && w.endsWith(s))].some((s) => zgHas(zgRead(e).xiang, s, fw));
  const hit0 = words.filter((w) => zg.some((e) => covers(e, w)));
  const hitW = hit0.filter((w) => !hit0.some((v) => v !== w && v.includes(w)));
  // 说用户自己的话（牙，不说书里的「齿」）
  // fix16 E-07、E-08：先认用户原话里的说法（「牙齿」不说成「齿」）；两个书中字对着同一句话的（过世的→先亡、死人）只说一次
  const say = (w: string) => sayWord(raw, w);
  const says = (ws: string[]) => [...new Set(ws.map(say))].map((w) => `「${w}」`).join('');
  const part = hitW.length && words.some((w) => !zg.some((e) => covers(e, w)) && !hitW.some((h) => h.includes(w))) ? `，只对上梦里的${says(hitW)}` : '';
  // 第八轮 P4（z13-B2）：总评跟大字同一句走（dreamLead），不各说各的
  const lead = dreamLead(zg, q);
  const first = lead?.kind === 'one' ? lead.e : close[0];
  const rest = (a: number, b: number) => (a > b ? '，其余几句多说吉' : b > a ? '，其余几句多说凶' : '');
  const head = !zg.length
    ? '《周公解梦》里没有直接对上的句子'
    : !close.length
      ? `《周公解梦》里没有贴近的句子：列出的${zg.length > 1 ? '几句' : '一句'}只沾到梦里的${says(hitW.length ? hitW : [...zgFind(raw)].filter((w) => zg.some((e) => covers(e, w)))) || '一样东西'}，说的是别的情景，只作参考`
      : lead?.kind === 'mixed'
        ? `按《周公解梦》${part}，老书说「${lead.w}」有吉有凶，好坏都有，不必当真${tally}`
      : lead?.kind === 'some'
        ? `按《周公解梦》${part}，没有意思正好对得上的句子，下面几句只是沾到梦里的字（${ji > xiong ? '多说吉' : xiong > ji ? '多说凶' : ji ? '好坏都有' : '说法平常'}），只作参考${tally}`
      : first.jx === '平'
        ? `按《周公解梦》${part}，最贴近的一句「${first.ju}」说是平常的梦${rest(ji, xiong)}，不必当真${tally}`
      // 第六轮 I-27：最贴近的一句和多数句子吉凶相反时，先说最贴近的那句，不只数句数
      : first.jx === '凶' && ji > xiong
        ? `按《周公解梦》${part}，最贴近的一句${ZG_HEAVY.test(zgRead(first).duan) ? '是凶兆（说得很重的旧说，已收起）' : `「${first.ju}」是凶兆`}，其余几句多说吉，好坏都有，不必当真${tally}`
        : first.jx === '吉' && xiong > ji
          ? `按《周公解梦》${part}，最贴近的一句「${first.ju}」是吉兆，其余几句多说凶，好坏都有，不必当真${tally}`
          : `按《周公解梦》${part}，${ji > xiong ? '大体是好兆头' : xiong > ji ? '旧说偏凶，不过梦反的说法不少，不必当真' : ji ? '好坏都有，不必当真' : '吉凶要看梦里的情形'}${tally}`;
  const names = west.filter((n) => !west.some((m) => m !== n && m.includes(n)));
  // 第九轮 T1（v9-T4）：周公书只说到梦里一部分时，说清另几样老书里没有、看西方那半边（主次）
  const told = close.length ? hitW.map(say) : [];
  const other = told.length ? names.filter((n) => !told.some((t) => n.includes(t) || t.includes(n) || (TONGYI[t] ?? '').split(' ').includes(n))) : [];
  const tail = !names.length ? '' : other.length && other.length < names.length
    ? `；梦里的${other.slice(0, 3).join('、')}${other.length > 3 ? '等' : ''}《周公解梦》没说到，西方解梦书认为多半反映你最近的心事和处境，不是吉凶预言`
    : `；西方解梦书认为，梦里的${names.slice(0, 3).join('、')}${names.length > 3 ? '等' : ''}多半反映你最近的心事和处境，不是吉凶预言`;
  return `${head}${tail}。`;
}
/** 西方解梦书的一条，用用户自己的话说（「驾驶」说回「开车」）；只借来的地方说法（店里→杂货店）不拿来当题目，返回空。 */
export function westWord(name: string, q: string): string {
  // 用户的说法比书里的词长时用用户的（「漏水」不说成「水」）
  return [...(q.includes(name) ? [name] : []), ...Object.keys(TONGYI).filter((k) => q.includes(k) && TONGYI[k].split(' ').includes(name) && !/里$/.test(k) && k !== '店')].sort((a, b) => b.length - a.length)[0] ?? '';
}
/**
 * 第九轮 T1：大字（结果头一行）。周公书有意思对得上的一句（且是梦里的主体）才拿它当题目；只沾到字、只对上次要东西的，
 * 不拿那个字当主角，直说老书里没有对得上的整句；周公书一句没有时，按西方书里梦中最先说到的那样东西（用用户的话）定题。
 */
export function dreamHeadline(o: { lead: DreamLead | null; tai: boolean; close: number; west: DreamSymbol[]; qingren: boolean; q: string; short: (e: ZhougongEntry) => string }): string {
  const { lead, tai } = o;
  if (lead?.kind === 'one' && !tai) {
    const main = lead.e;
    // 第九轮 T1（v13-B1）：对上的字都出自用户的同一个说法时（齿＋落＝掉牙），用用户的话（「梦见掉牙」，不说「梦见齿自落」）
    const ws = [...new Set((HITS.get(main) ?? []).map((w) => sayWord(o.q, w)))];
    const hits = HITS.get(main) ?? [];
    // 「牙掉了」：牙＋掉；「掉了一颗牙」：齿＋落合起来就是常说的「掉牙」
    const said = (ws.length <= 2 ? [ws.join(''), [...ws].reverse().join('')].find((t) => o.q.includes(t)) : undefined)
      ?? (hits.length > 1 ? Object.keys(ZG_TONGYI).filter((k) => hits.every((w) => ZG_TONGYI[k].split(' ').includes(w)) && ZG_TONGYI[k].split(' ').length === hits.length).sort((a, b) => a.length - b.length)[0] : undefined);
    const x = (LEFT.get(main) ?? 9) === 0 && said ? said : zgRead(main).xiang.replace(/者$/, '').replace(/^见/, ''); // 不出「梦见见先亡尊长」
    const own = o.short(main);
    const short = [...own].length <= 9 && !/[，；]/.test(own);
    return `梦见${x}：${main.jx === '凶' ? '旧说要留意，不必当真' : short ? own : main.jx === '吉' ? '老书说是好兆头' : '老书说是平常的梦'}`;
  }
  if (lead?.kind === 'mixed') return `梦见${lead.w}：老书有吉有凶`;
  if (lead?.kind === 'some') return '这个梦：老书里没有对得上的整句';
  if (o.close && !tai) return '这个梦：旧说偏凶，不必当真';
  const pos = (n: string) => { const w = westWord(n, o.q); const i = w ? o.q.indexOf(w) : -1; return i < 0 || o.q[i - 1] === '在' ? Infinity : i; };
  const w0 = [...o.west].sort((a, b) => pos(a.name) - pos(b.name)).find((d) => pos(d.name) < Infinity);
  if (w0) return `梦见${westWord(w0.name, o.q)}：多和心事有关`;
  if (o.qingren) return '梦见旧情人：多和感情有关';
  return o.west.length ? '这个梦：多和心事有关' : '这个梦：换个写法再看';
}
/** 说得很重的凶句（死亡、戴孝、私情……；第六轮 I-09）：页面上收起来，点开才看。 */
// 第八轮 P4（x9 z9 z12 k21）：生病、「妻妾有奸佞」（白话「不正当的事」）也算说得很重
export const ZG_HEAVY = /死|亡|丧|孝|私情|外心|二心|病|奸/;
