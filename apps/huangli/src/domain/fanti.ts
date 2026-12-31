/**
 * 繁体显示（D-0019 第 12 条，创始人 2026-12-07「做，按系统语言自动＋顶栏切换」）。
 * 做法：界面照旧用简体写；选了繁体时，把页面上的文字节点和几个提示属性逐字转成繁体，
 * MutationObserver 跟着 React 的每次更新再转（在同一帧绘制之前，不闪）。换回简体时把记下的原字放回去。
 * 不转：标了 data-nofan 的块（KEEP）、输入框里用户打的字。古书引文与「」里的原文也转（第三轮 K-01）。
 * 字表：fantiData.ts（起名字库生成，见 scripts/build-fanti.ts）；这里补台湾、香港通行字形，和黄历里一简对多繁的字、词。
 */
import { FAN, JIAN } from './fantiData';
import { CHAR, HK_CHAR, HK_WORDS, SHAPE, WORDS } from './jianti';
import { EVENT_LIST } from './almanacShared';
import { dayName } from './countdown';
import { cutAfter } from './cutAfter';
import { currentLang, plugFan } from './lang';
export { currentLang, follow, initialLang, setLang, type Lang } from './lang';
export { toJian } from './jianti';

/** 只有显示繁体才用的词：反过来逐字转也是对的，搜字那边不用带（首屏少一截）。新加的词先放这里；繁体打字搜不对的才放上面。 */
const SHOW_WORDS = `
周几 週幾 三四周 三四週 四周后 四週後 四周内 四週內 四周以 四週以 到四周 到四週 考试周 考試週
头发 頭髮 理发 理髮 剃发 剃髮 胎发 胎髮 剪发 剪髮 白发 白髮 毛发 毛髮 发型 髮型 削发 削髮 落发 落髮 束发 束髮 发髻 髮髻 脱发 脫髮 结发 結髮 后土 后土 天后 天后 皇后 皇后 太后 太后 王后 王后 后妃 后妃 历史 歷史 经历 經歷 历代 歷代 历来 歷來 阅历 閱歷
来历 來歷 学历 學歷 简历 簡歷 履历 履歷 历经 歷經 历届 歷屆 历时 歷時 历程 歷程 游历 遊歷 亲历 親歷 病历 病歷 历历 歷歷 划船 划船 院里约 院裡約 植发 植髮 咸的 鹹的 干活 幹活 干部 幹部 能干 能幹 骨干 骨幹 树干 樹幹 主干 主幹 干什么 幹什麼 干嘛 幹嘛
苦干 苦幹 实干 實幹 干劲 幹勁 才干 才幹 干练 幹練 庙里 廟裡 公里 公里 千里 千里 里程 里程 邻里 鄰里 故里 故里 乡里 鄉里 斗争 鬥爭 战斗 戰鬥 打斗 打鬥 争斗 爭鬥 斗殴 鬥毆 斗嘴 鬥嘴 斗气 鬥氣 丑陋 醜陋 出丑 出醜 丑恶 醜惡 丑闻 醜聞 咸菜 鹹菜 咸味 鹹味
咸淡 鹹淡 咸鱼 鹹魚 冲突 衝突 冲动 衝動 冲击 衝擊 冲刺 衝刺 冲锋 衝鋒 抽签 抽籤 求签 求籤 签诗 籤詩 签文 籤文 灵签 靈籤 竹签 竹籤 合伙 合夥 伙伴 夥伴 克服 克服 攻克 攻克 克隆 克隆 千克 千克 公克 公克 克勤 克勤 克己 克己 制作 製作 制造 製造 制品 製品
缝制 縫製 制酱 製醬 制药 製藥 制茶 製茶 制衣 製衣 绘制 繪製 复制 複製 炮制 炮製 裁制 裁製 印制 印製 特制 特製 批准 批准 准许 准許 准予 准予 准考证 准考證 状子都不准 狀子都不准 重复 重複 复杂 複雜 复印 複印 复核 複核 复查 複查 复数 複數 复式 複式 复合 復合 繁复 繁複 复姓 複姓 覆盖 覆蓋 谷雨 穀雨
五谷 五穀 稻谷 稻穀 谷物 穀物 谷子 穀子 天才干活 天才幹活 是干什么 是幹什麼 干什 幹什 云： 云： 云︰ 云︰ 云: 云: 云「 云「 云《 云《 云周 云周 氏云 氏云 传云 傳云 记云 記云 易云 易云 礼云 禮云 志云 志云 赋云 賦云 谚云 諺云 所云 所云 彻复 徹複 复袷 複袷
复衣 複衣 复襦 複襦 复裤 複褲 故制新 故製新 生姜 生薑 种姜 種薑 糟姜 糟薑 老姜 老薑 嫩姜 嫩薑 紫姜 紫薑 鲜姜 鮮薑 姜汤 薑湯 姜汁 薑汁 姜片 薑片 姜丝 薑絲 姜末 薑末 姜糖 薑糖 姜茶 薑茶 姜醋 薑醋 姜母 薑母 姜别沾 薑別沾 吃姜 吃薑 姜蒜 薑蒜 葱姜 蔥薑
姜葱 薑蔥 姜枣 薑棗 姜桂 薑桂 姜附 薑附 炮姜 炮薑 良姜 良薑 姜黄 薑黃 煨姜 煨薑 猪脚姜 豬腳薑 腠理发 腠理發 头发横 頭發橫 当头发用 當頭發用 畜发 畜髮 蓄发 蓄髮 乱发 亂髮 蓬发 蓬髮 留长发 留長髮 剪长发 剪長髮 沐发 沐髮 洗发 洗髮 梳发 梳髮 断发 斷髮 披发 披髮
散发披 散髮披 长发齐 長髮齊 染发 染髮 烫发 燙髮 护发 護髮 发乳 髮乳 发膏 髮膏 毫发 毫髮 鬓发 鬢髮 采艾 採艾 采菊 採菊 采桑 採桑 采茶 採茶 采莲 採蓮 采花 採花 辟谬 闢謬 采用 採用 采取 採取 采集 採集 采纳 採納 采摘 採摘 采购 採購 采访 採訪 采伐 採伐
采药 採藥 采矿 採礦 采石 採石 采光 採光 开采 開採 采买 採買 旅游 旅遊 出游 出遊 游玩 遊玩 游览 遊覽 郊游 郊遊 游客 遊客 三尸 三尸 开辟 開闢 出征 出征 征伐 征伐 征讨 征討 征战 征戰 远征 遠征 征途 征途 长征 長征 钟情 鍾情 钟馗 鍾馗 钟爱 鍾愛 钟义明 鍾義明
茶几 茶几 几案 几案 凭几 憑几 云云 云云 诗云 詩云 书云 書云 又云 又云 亦云 亦云 人云 人云 子云 子云 吊丧 弔喪 吊客 弔客 吊唁 弔唁 周期 週期 周一 週一 周二 週二 周三 週三 周四 週四 周五 週五 周六 週六 周日 週日 周末 週末 干这个 幹這個 干这种 幹這種
干这行 幹這行 干这事 幹這事 干这活 幹這活 干那个 幹那個 干那种 幹那種 干那事 幹那事 阴干 陰干 阳干 陽干 能干预 能干預 干预 干預 丑事 醜事 丑态 醜態 献丑 獻醜 丑八怪 醜八怪 历尽 歷盡 历劫 歷劫 历练 歷練 历险 歷險 历遍 歷遍 鬼谷 鬼谷 谷价 穀價 谷熟 穀熟
谷贵 穀貴 谷贱 穀賤 米谷 米穀 禾谷 禾穀 谷米 穀米 百谷 百穀 六谷 六穀 九谷 九穀 谷类 穀類 谷仓 穀倉 谷物 穀物 新谷 新穀 神后 神后 发际 髮際 钟氏 鍾氏 钟按 鍾按 钱钟书 錢鍾書 钟会 鍾會 钟离 鍾離 钟山 鍾山 钟聚 鍾聚 所钟 所鍾 钟灵 鍾靈 十里 十里 百里 百里
万里 萬里 一里 一里 里数 里數 里差 里差 一云 一云 经云 經云 法云 法云 》云 》云 或云 或云 古云 古云 帝云 帝云 歌云 歌云 诀云 訣云 曰云 曰云 谷将 穀將 相斗 相鬥 斗讼 鬥訟 奋斗 奮鬥 奏准 奏准 范蠡 范蠡 范鸣琼 范鳴瓊 郁达夫 郁達夫 北征 北征 南征 南征
西征 西征 东征 東征 征服 征服 专征 專征 征凶 征凶 征吉 征吉 家里 家裡 机器设备 機器設備 黄历 黃曆 农历 農曆 日历 日曆 阳历 陽曆 阴历 陰曆 公历 公曆 旧历 舊曆 皇历 皇曆 授时历 授時曆 大统历 大統曆 元历 元曆 宣明历 宣明曆 制历 制曆 缩历 縮曆
盈历 盈曆 这周 這週 下周 下週 上周 上週 本周 本週 每周 每週 一周 一週 两周 兩週 几周 幾週 三周 三週 五周 五週 满四周 滿四週 周年 週年 周岁 週歲 一周天 一周天 占了卦 占了卦 占了一 占了一 占了不 占了不 占也 占也 德里 德里 布里斯班 布里斯班 卡尔加里 卡爾加里
蒿里 蒿里 里差 里差 里斯本 里斯本 奥克兰 奧克蘭 哈利法克斯 哈利法克斯 安克雷奇 安克雷奇 麦克风 麥克風 李克强 李克強 标签 標籤 日签 日籤 书签 書籤 解签 解籤 上签 上籤 下签 下籤 签筒 籤筒 签语 籤語 别人干 別人幹 说干就干 說幹就幹 公干 公幹 天干活 天幹活
全屋定制 全屋定製 采茶 採茶 采蜜 採蜜 采食 採食 采艾 採艾 采菊 採菊 采花 採花 采宝 採寶 采松 採松 采叶 採葉 采枝 採枝 采子 採子 采根 採根 采麻 採麻 采一 採一 可采 可採 人采 人採 染发 染髮 烫发 燙髮 洗发 洗髮 留发 留髮 披发 披髮 截发 截髮 鬓发 鬢髮
华发 華髮 假发 假髮 护发 護髮 复试 複試 复诊 複診 复习 複習 复测 複測 复名 複名 反复习 反複習 剪彩 剪綵 张灯结彩 張燈結綵 并州 并州 后稷 后稷 周杰伦 周杰倫 李连杰 李連杰 后羿 后羿 风后简 風后簡 风后演 風后演 风后删 風后刪 后冠 后冠 年谷 年穀 种谷 種穀
谷穗 穀穗 谷食 穀食 谷收 穀收 几杖 几杖 几上有 几上有 授几 授几 范公 范公 范文正 范文正 范县 范縣 范冰冰 范冰冰 游戏 遊戲 导游 導遊 自驾游 自駕遊 梦游 夢遊 云游 雲遊 远游 遠遊 巡游 巡遊 漫游 漫遊 同游 同遊 游子 遊子 游荡 遊蕩 游山 遊山 游船 遊船 游乐 遊樂
游猎 遊獵 好游 好遊 夜游 夜遊 日游夜 日遊夜 夜游神 夜遊神 日游神 日遊神 游神 遊神 游魂 遊魂 西游 西遊 东游 東遊 南游 南遊 北游 北遊 日游 日遊 月游 月遊 游年 遊年 游都 遊都 游方 遊方 游行 遊行 游宫 遊宮 游星 遊星 游仙 遊仙 游杀 遊殺 周游 周遊 神游 神遊 交游 交遊 遨游 遨遊 游走 遊走 游牧 遊牧 游艺 遊藝 发簪 髮簪 黄发 黃髮 发厚 髮厚 蓄发 蓄髮 掉发 掉髮 美发 美髮 齿发 齒髮 修理发 修理髮 竹签 竹籤 十干部 十干部 北斗气 北斗氣 行里数到 行裡數到 周三径 周三徑 后周 後周 后周年 後週年 好斗 好鬥 拮据 拮据
万俟 万俟 涂月 涂月 万钟 萬鍾 钟祥 鍾祥 阳谷雨 陽穀雨 山谷 山谷 上谷 上谷 岩谷 岩谷 溪谷 溪谷 旸谷 暘谷 阳谷 陽谷 悲谷 悲谷 蒙谷 蒙谷 函谷 函谷 寒谷 寒谷 曼谷 曼谷 低谷 低谷 长谷汇 長谷匯 平谷 平谷 宁谷 寧谷 府谷 府谷 丹谷 丹谷 禄谷寨 祿谷寨 大谷县 大谷縣
峡谷 峽谷 空谷 空谷 幽谷 幽谷 深谷 深谷 谷道 谷道 谷底 谷底 谷风 谷風 象征 象徵 特征 特徵 纳征 納徵 征召 徵召 征兆 徵兆 征候 徵候 征象 徵象 体征 體徵 表征 表徵 征集 徵集 征求 徵求 征收 徵收 征婚 徵婚 征文 徵文 征用 徵用 征税 徵稅 征信 徵信 征询 徵詢
应征 應徵 范围 範圍 规范 規範 示范 示範 模范 模範 洪范 洪範 玑范围 璣範圍 范本 範本 范例 範例 范式 範式 范畴 範疇 典范 典範 防范 防範 风范 風範 多斗诤 多鬥諍 斗战 鬥戰 斗打 鬥打 斗闹 鬥鬧 斗骂 鬥罵 斗鸡 鬥雞 格斗 格鬥 敌斗 敵鬥 龙斗 龍鬥 斗加季 鬥加季
斗地主 鬥地主 北斗战 北斗戰 丑妇 醜婦 竹签，签 竹籤，籤 采信 採信 复审 複審 新设备 新設備 搬设备 搬設備 挪设备 挪設備 买设备 買設備 装设备 裝設備 桌椅、设备 桌椅、設備 设备、招 設備、招 设备层 設備層 设备调试 設備調試 家丑不 家醜不 美丑 美醜 貌丑 貌醜 好丑 好醜
形丑 形醜 变丑 變醜 脸丑 臉醜 长相丑 長相醜 长得极丑 長得極醜 很丑 很醜 太丑 太醜 嫌丑 嫌醜 粗丑 粗醜 装丑 裝醜 扮丑 扮醜 丑声 醜聲 丑拙 醜拙 丑怪 醜怪 丑貌 醜貌 丑脸 醜臉 丑类 醜類 丑如鬼 醜如鬼 家门丑行 家門醜行 一丑人 一醜人 个丑人 個醜人 产丑女 產醜女
丑女儿 醜女兒 怪名、丑名 怪名、醜名 贱名丑名 賤名醜名 贱名、丑名 賤名、醜名 看丑的 看醜的 半面丑 半面醜 小丑 小丑 加丑 加丑 临丑 臨丑 左旋出丑 左旋出丑 右旋出丑 右旋出丑 庚出丑 庚出丑 丁出丑 丁出丑 水入堂出丑 水入堂出丑 向，出丑 向，出丑 国历史 國歷史 国历代 國歷代
历官至 歷官至 历官经 歷官經 历任 歷任 资历 資歷 敭历 敭歷 巡历 巡歷 遍历 遍歷 涉历 涉歷 历涉 歷涉 害历 害歷 历艰 歷艱 历难 歷難 历久 歷久 历世 歷世 历城 歷城 历阳 歷陽 历山 歷山 亚历 亞歷 历金陵 歷金陵 历年不 歷年不 历年安 歷年安 历年劳 歷年勞 劳历年 勞歷年
九仪历年 九儀歷年 记历年亲 記歷年親 历节汗 歷節汗 历节风 歷節風 偏历 偏歷 历兑 歷兌 历骨 歷骨 先历切 先歷切 所历 所歷 只历 只歷 前行历 前行歷 顺历 順歷 逆历 逆歷 须历丑 須歷丑 历数回 歷數回 历宋元 歷宋元 历虚 歷虛 相历 相歷 犯历 犯歷 历天苑 歷天苑 历天江 歷天江
历天一 歷天一 历太微 歷太微 历轩辕 歷軒轅 历阁道 歷閣道 历女 歷女 历牵牛 歷牽牛 历星至 歷星至 历七神 歷七神 历十二 歷十二 历三元 歷三元 历六代 歷六代 历六甲 歷六甲 历六十日 歷六十日 历六阳 歷六陽 历四方 歷四方 历四季 歷四季 历四重 歷四重 四季历 四季歷 历东 歷東
历西方 歷西方 历西部 歷西部 历南方 歷南方 历北方 歷北方 又历东 又歷東 共历 共歷 月历寅 月歷寅 月历申 月歷申 月历巳 月歷巳 月历亥 月歷亥 历己酉丑 歷己酉丑 历寅午 歷寅午 历亥卯 歷亥卯 历申子 歷申子 历寅卯 歷寅卯 历卯而 歷卯而 历巳上 歷巳上 历午未 歷午未 历未申 歷未申
历酉戌 歷酉戌 历丑逆 歷丑逆 历巽 歷巽 动以历静 動以歷靜 历仁、英 歷仁、英 历仕 歷仕 历事六 歷事六 历舜 歷舜 历阳城 歷陽城 除历 除曆 历经》 曆經》 明历经 明曆經 元历经 元曆經 与历经 與曆經 依历经 依曆經 据历经 據曆經 史历经 史曆經 原历经 原曆經 历经法 曆經法
历经时差 曆經時差 历经月食 曆經月食 历经迟疾 曆經遲疾 历经日月 曆經日月 历经所谓 曆經所謂 简历书 簡曆書 简历谱 簡曆譜 定历时 定曆時 氏历经有 氏曆經有 官历来 官曆來 云尔 云爾 故云 故云 但云 但云 不云 不云 皆云 皆云 自云 自云 末云 末云 前辈云 前輩云 俗语云 俗語云
解云 解云 后云经 後云經 后云今 後云今 聿云暮 聿云暮 而云世 而云世 而云锦 而云錦 而云玉 而云玉 既云 既云 乃云 乃云 历云 曆云 玉历云 玉曆云 历云气 曆雲氣 观云气 觀雲氣 自云端 自雲端 自云中 自雲中 不云游 不雲遊 何云本 何云本 乱者云 亂者云 所解云。 所解云。
前云。 前云。 自云。 自云。 妻云。 妻云。 此家云 此家云 彼云凶 彼云凶 法云寺 法雲寺 法云专 法云专 传云南 傳雲南 云雨 雲雨 云梦 雲夢 一里面 一裡面 二里面 二裡面 两里面 兩裡面 三里面 三裡面 几里面 幾裡面 麻里长官 麻里長官 龙里长官 龍里長官 隆里长官 隆里長官
泊里长官 泊里長官 里长官司 里長官司 里约热 里約熱 内里差 內裡差 里巷 里巷 里闾 里閭 闾里 閭里 里仁 里仁 ，里人 ，里人 平里人 平里人 入里人 入里人 里人姚 里人姚 里中赛 里中賽 ，里中 ，里中 与里中 與里中 同里中 同里中 翊里中 翊里中 里中某甲 里中某甲 归里。 歸里。
归田里 歸田里 邑里 邑里 为州里 為州里 州里蛮 州里蠻 井里（小 井里（小 合同里 合同裡 胡同里 胡同裡 戚里 戚里 东里先 東里先 廷东里 廷東里 甪里 甪里 羑里 羑里 桥里第 橋里第 兴里第 興里第 县里正 縣里正 县的里正 縣的里正 道里为 道里為 里语人君 里語人君 步里之 步里之
亚里士 亞里士 帕特里 帕特里 斯特里 斯特里 特拉里 特拉里 皮雷里 皮雷里 弗里 弗里 布里尔 布里爾 杰里米 傑里米 海因里希 海因里希 克里族 克里族 克里默 克里默 克里普 克里普 马里科 馬里科 西里西 西里西 尔别里 爾別里 拉姆里 拉姆里 里普· 里普· 伊里奇 伊里奇 里根 里根
尤克里里 尤克里里 阿里 阿里 吕后 呂后 武后 武后 韦后 韋后 贾后 賈后 甄后 甄后 窦后 竇后 贾后来 賈后來 风后 風后 先风后 先風後 母后 母后 父母后 父母後 生母后 生母後 废后 廢后 作废后 作廢後 夏后氏 夏后氏 帝后享 帝后享 帝后二星 帝后二星 备帝后 備帝后 取帝后 取帝后
帝后复 帝后復 帝后救 帝后救 二帝后， 二帝后， 灵帝后 靈帝后 列帝后 列帝后 后辟 后辟 后王夫人 后王夫人 先天元后 先天元后 那天后 那天後 当天后 當天後 每天后 每天後 祭神后 祭神後 财神后 財神後 制药 製藥 铜制 銅製 制陶 製陶 烧制 燒製 制成 製成 制成日 制成日
木制的 木製的 配制 配製 腌制 醃製 炼制 煉製 仿制 仿製 仿制三煞 仿制三煞 打制 打製 玉制 玉製 试制 試製 预制 預製 修制 修製 制简 製簡 制版 製版 制图 製圖 浸制 浸製 制为末 製為末 制板 製板 编制成 編製成 五行制成 五行制成 克制作乱 剋制作亂 制饼 製餅 制香 製香
调制 調製 研制 研製 制法 制法 制药法 製藥法 不系统 不系統 所系统 所系統 体系在 體系在 被系统 被系統 周六松 周六松 周刊 週刊 周报 週報 周会 週會 黄金周 黃金週 那周 那週 某周 某週 整周天 整周天 周天整周 周天整周 周中、 週中、 四周三角 四周三角 商周 商周
夏商周 夏商周 西周 西周 东周 東周 这周围 這周圍 圆周 圓周 五干一周 五干一周 周日行 周日行 周六十 周六十 五周岁 五週歲 周一岐 周一岐 案几 案几 隐几 隱几 几筵 几筵 玉几 玉几 屏几 屏几 几几然 几几然 几屏 几屏 伏几 伏几 短发 短髮 直发 直髮 一直发 一直發
正直发 正直發 披头散发 披頭散髮 秃发 禿髮 怒发冲 怒髮衝 发廊 髮廊 发根 髮根 发色 髮色 发钗 髮釵 发饰 髮飾 发旋 髮旋 发梢 髮梢 发肤 髮膚 发夹 髮夾 发丝 髮絲 发卡行 發卡行 带发修 帶髮修 令发长 令髮長 须发分 須發分 剪个发 剪個髮 理个发 理個髮 洗个发 洗個髮
染个发 染個髮 剃个发 剃個髮 长发垂 長髮垂 长发的 長髮的 衣长发 衣長髮 了长发 了長髮 掉长发 掉長髮 把长发 把長髮 长发两 長髮兩 长发、 長髮、 送黑发 送黑髮 黑发人 黑髮人 能长浓发 能長濃髮 又发黄 又發黃 就发黄 就發黃 亮发黄 亮發黃 会发黄 會發黃 皮肤发 皮膚發
牙齿发 牙齒發 处理发 處理發 代理发 代理發 办理发 辦理發 微细如发 微細如髮 被发缓 被髮緩 如被发 如被髮 当面糊 當面糊 门上挂面 門上掛面 里面包 裡面包 方面包 方面包 外面包 外面包 见面包 見面包 上面包 上面包 和面子 和面子 复述 複述 复本 複本 复用 複用 复检 複檢
复韵 複韻 复音 複音 复合地 複合地 复合板 複合板 复合材 複合材 复合体 複合體 复合词 複合詞 复合梦 複合夢 复合型 複合型 复赛 複賽 复眼 複眼 复复 復復 交往复 交往復 往复 往復 交往复杂 交往複雜 往复杂 往複雜 女子干政 女子干政 脑干 腦幹 勇干 勇幹 枝干 枝幹 干龙 幹龍
日干龙 日干龍 年干龙 年干龍 天干龙 天干龍 流干煞 流干煞 干水转 幹水轉 干水与 幹水與 干水曲 幹水曲 干水向 幹水向 干水来 幹水來 干水行 幹水行 靠近干水 靠近幹水 天干水 天干水 日干水 日干水 十分干事 十分幹事 老干嫩 老幹嫩 天干枯 天干枯 主干支 主干支 主干贵 主干貴
精干 精幹 天干旱 天干旱 冲进 衝進 相冲进 相沖進 冲劲 衝勁 冲刷 沖刷 征验 徵驗 征应 徵應 征聘 徵聘 休征 休徵 庶征 庶徵 咎征 咎徵 性征 性徵 合征 合徵 之征 之徵 之征伐 之征伐 之征战 之征戰 之征人 之征人 之征讨 之征討 之征途 之征途 之征行 之征行 无征验 無徵驗
诞无征 誕無徵 而有征 而有徵 有福有征 有福有徵 发福有征 發福有徵 有征。 有徵。 有征） 有徵） 亡征 亡徵 秘征 秘徵 贵征 貴徵 佳征 佳徵 吉征也 吉徵也 明征 明徵 瑞征 瑞徵 隆征 隆徵 梦征 夢徵 病外征 病外徵 败征 敗徵 雨征 雨徵 药征 藥徵 魏征 魏徵 征魏 征魏
文征明 文徵明 母征在 母徵在 征兵 徵兵 征发 徵發 征纳 徵納 征诏 徵詔 征债 徵債 征见 徵見 征为 徵為 被征 被徵 被征服 被征服 被征伐 被征伐 被征讨 被征討 征还 徵還 征大贤 徵大賢 征祥 徵祥 寿征 壽徵 角征 角徵 征羽 徵羽 征缺 徵缺 征音 徵音 字征 字徵 府征他 府徵他
征张公 徵張公 向张公征 向張公徵 祸之征 禍之徵 然谷 然谷 井谷 井谷 在谷中 在谷中 生谷中 生谷中 如谷应 如谷應 清谷天 清谷天 远谷 遠谷 龙出谷 龍出谷 龟出谷 龜出谷 岸为谷 岸為谷 峰为谷 峰為谷 谿谷 谿谷 泽谷 澤谷 谷塞 谷塞 山崩谷 山崩谷 汤谷 湯谷 嶰谷 嶰谷
斜桥谷 斜橋谷 康王谷 康王谷 怀若谷 懷若谷 谷永 谷永 长谷先 長谷先 少谷 少谷 万花谷 萬花谷 谷琦 谷琦 阴谷 陰谷 郑谷 鄭谷 黄谷柳 黃谷柳 扬谷 揚穀 签架 籤架 好签 好籤 绑签 綁籤 签子 籤子 牙签 牙籤 签牌 籤牌 卦签 卦籤 简签 簡籤 花签 花籤 墨签 墨籤 筒签 筒籤
独签 獨籤 余签 餘籤 策签 策籤 祈签 祈籤 道士运签 道士運籤 便签 便籤 奖签 獎籤 中签 中籤 中签合 中簽合 中签约 中簽約 中签字 中簽字 签刺 籤刺 签格 籤格 上签名 上簽名 上签字 上簽字 上签合 上簽合 上签约 上簽約 上签了 上簽了 上签： 上簽： 下签名 下簽名 下签字 下簽字
下签合 下簽合 下签约 下簽約 下签了 下簽了 日签字 日簽字 日签合 日簽合 日签约 日簽約 桃花签 桃花籤 钟无盐 鍾無鹽 钟进士 鍾進士 钟智深 鍾智深 孙钟 孫鍾 千钟 千鍾 钟子期 鍾子期 钟于 鍾於 气不钟 氣不鍾 钟元亮 鍾元亮 钟英 鍾英 钟志诚 鍾志誠 钟二妹 鍾二妹 钟毓 鍾毓
钟繇 鍾繇 秦钟 秦鍾 姓钟 姓鍾 崔钟 崔鍾 钟谭 鍾譚 夏钟汪 夏鍾汪 钟嵘 鍾嶸 石钟山 石鐘山 独钟 獨鍾 百姓钟 百姓鐘 就范 就範 垂范 垂範 秘范 秘範 仪范 儀範 鸿范 鴻範 师范 師範 师范仲 師范仲 师范蠡 師范蠡 后之范 后之範 懿范 懿範 遗范 遺範 闺范 閨範 阃范 閫範
轨范 軌範 仪范仲 儀范仲 采日光 採日光 采的 採的 文采的 文采的 风采的 風采的 神采的 神采的 光采的 光采的 采了 採了 采车前 採車前 采乌 採烏 采蚌 採蚌 采桃 採桃 采樵 採樵 采者 採者 采荷 採荷 采野 採野 采玫 採玫 采掘 採掘 采耳 採耳 采葸 採葸 擢采 擢採
雨后采 雨後採 雨前采 雨前採 晴采 晴採 晴天采 晴天採 晴明采 晴明採 采自 採自 兼采 兼採 采众 採眾 搜采 搜採 不采 不採 不采地 不采地 采备 採備 采珍 採珍 采猎 採獵 采择 採擇 采捕 採捕 采去 採去 采获 採獲 采萍 採萍 采其 採其 采翠 採翠 采甘 採甘 采入 採入
采来 採來 采之 採之 往采 往採 采拾 採拾 采撷 採擷 采下 採下 采石之 采石之 采石矶 采石磯 采阳 採陽 采阴 採陰 按月采 按月採 阴阳采 陰陽採 先师采 先師採 太阳采 太陽採 采太阳 採太陽 六合并 六合並 组合并 組合並 会合并 會合並 兖州并 兗州並 散伙 散夥 同伙 同夥
结伙 結夥 一伙 一夥 团伙 團夥 搭伙 搭夥 伙友 夥友 伙计 夥計 大伙 大夥 小伙 小夥 作伙 作夥 小伙食 小伙食 拉帮结伙 拉幫結夥 伙众 夥眾 开天辟 開天闢 阖辟 闔闢 一辟 一闢 开与辟 開與闢 开地辟 開地闢 地辟于 地闢於 辟四门 闢四門 动辟 動闢 夏气辟 夏氣闢 只看 只看
只眼睁 只眼睁 卷云笈 卷雲笈 仆地 仆地 僵仆 僵仆 偃仆 偃仆 颠仆 顛仆 跌仆 跌仆 仆倒 仆倒 仆继 仆繼 奴仆 奴僕 奴仆地 奴僕地 前仆后 前仆後 抱朴 抱朴 厚朴 厚朴 厚朴实 厚樸實 敦厚朴 敦厚樸 忠厚朴 忠厚樸 朴硝 朴硝 浓郁 濃郁 馥郁 馥郁 郁李 郁李 郁郁乎 郁郁乎
郁郁紫 郁郁紫 芳郁 芳郁 祭吊 祭弔 吊孝 弔孝 吊祭 弔祭 上吊客 上弔客 一吊客 一弔客 戴表元 戴表元 内舍生 內舍生 同舍生 同舍生 上舍生 上舍生 外舍生 外舍生 五入 五入 舍利 舍利 麻胡子 麻胡子 明白须 明白須 必须根 必須根 须根据 須根據 作曲家 作曲家 学作曲 學作曲
姜斋 薑齋 丰姿 丰姿 丰采 丰采 丰神 丰神 物丰神 物豐神 丰韵 丰韻 衬托 襯托 弄脏气 弄髒氣 弄脏 弄髒 酒坛 酒罈 坛子 罈子 骨坛 骨罈 坛坛罐 罈罈罐 集团子 集團子 社团子 社團子 夸父 夸父 尸解 尸解 舆尸 輿尸 尸禄 尸祿 积尸气 積尸氣 尸位 尸位 明白术 明白術
德谟克 德謨克 麦克 麥克 杰克 傑克 迈克 邁克 尼克 尼克 洛克 洛克 布鲁克 布魯克 伊拉克 伊拉克 哈萨克 哈薩克 捷克 捷克 萨克 薩克 斯克 斯克 卢克 盧克 阿克夏 阿克夏 爱克斯 愛克斯 巧克 巧克 坦克 坦克 克劳 克勞 克拉 克拉 克罗 克羅 克洛 克洛 克尔 克爾 克莱 克萊
克斯 克斯 克伦 克倫 克扣 克扣 弗克 弗克 克终 克終 相克终 相剋終 不克讼 不克訟 不克征 不克征 不克令 不克令 不克成 不克成 不克酬 不克酬 不克如 不克如 不克扣 不克扣 乃克兆 乃克兆 克谐 克諧 恭克让 恭克讓 克敌 克敵 无不克 無不克 克制自己 克制自己 克肖 克肖 克俭 克儉
历阴暗 歷陰暗 加午历 加午歷 加寅历 加寅歷 历阳历 曆陽曆 月相历 月相曆 历十二月 曆十二月 所谓后帝 所謂后帝 『后帝 『后帝 在几席 在几席 几席间 几席間 在几上 在几上 置几上 置几上 于几上 於几上 坐几上 坐几上 卧几上 臥几上 集几上 集几上 屏风桌几 屏風桌几 赤舄几几 赤舄几几
见破几 見破几 腿的小几 腿的小几 花几上 花几上 从他的发式 從他的髮式 不管理发 不管理髮 表面糊 表面糊 墙面糊 牆面糊 里面糊 裡面糊 外面糊 外面糊 挂面镜 掛面鏡 下面包 下面包 恢复 恢復 康复 康復 修复 修復 光复 光復 收复 收復 平复 平復 报复 報復 性征服 性征服
口干支 口干支 月干水 月干水 时干水 時干水 年干水 年干水 山右谷 山右谷 山左谷 山左谷 以便签 以便簽 方便签 方便簽 随便签 隨便簽 顺便签 順便簽 单独签 單獨簽 好签约 好簽約 好签合 好簽合 好签字 好簽字 好签名 好簽名 那周围 那周圍 上游 上游 下游 下游 上游玩 上遊玩
上游览 上遊覽 未尝 未嘗 何尝 何嘗 曾尝 曾嘗 马克罗 馬克羅 马克思 馬克思 马克· 馬克· ·马克 ·馬克 不克自宁 不克自寧 不克自享 不克自享 自云南 自雲南 里根本 裡根本 里根据 裡根據 里社鸣 里社鳴 夏驾里民 夏駕里民 邓里民 鄧里民 同里章 同里章 同里后 同里後 同里相 同里相
同里朱 同里朱 亲戚里 親戚裡 送表格 送表格 中心系 中心系 核心系 核心系 线系统 線系統 签系统 籤系統 无线系 無線系 几上几下 幾上幾下 丑得像 醜得像 小丑陋 小醜陋 冲撞了仪仗 衝撞了儀仗 怒发冲进 怒髮衝進 冲进破 沖進破 于风后 於風後 废后一 廢後一 卷云腋 卷雲腋 试制度 試制度
配制度 配制度 抑制成 抑制成 不复用 不復用 多复用 多復用 来复本 來復本 复本课 復本課 复本度 復本度 复合波 複合波 复合条 複合條 复合（ 複合（ 掷采的 擲采的 黄钟于 黃鐘於 老舍生 老舍生 央、卷须 央、卷須 紫白须 紫白須 须根下 須根下 始克终 始剋終 夹克终 夾剋終
所征为 所征為 之征吉 之征吉 少谷米 少穀米 阴谷（ 陰穀（ 复本宫 復本宮 故复用 故復用 而复用 而復用 当复用 當復用 纟〔 纟〔 纟／ 纟／ 饣、纟 饣、纟 废后梁 廢後梁 纳采之 納采之 纳采捕 納采捕 江采萍 江采萍 术数里 術數裡 单数里 單數裡 位数里 位數裡 双数里 雙數裡
径一周三 徑一周三 径一不止周三 徑一不止周三 日周一万 日周一萬 午周三河 午周三河 慈周三界 慈周三界 葛周三将 葛周三將 周一良 周一良 周三尺 周三尺 周三十七世 周三十七世 周三千里 周三千里 已周三百 已周三百 周五月建 周五月建 行周四季 行周四季 周四季 周四季 周二十八宿 周二十八宿
周六亿 周六億 周二十七宿 周二十七宿 过周一度 過周一度 半周一度 半周一度 十三周天 十三周天 五周天 五周天 岁一周星 歲一周星 印制伏 印制伏 印制化 印制化 胜复制化 勝復制化 窥几 窺几 送表至 送表至 曲泽 曲澤 房舍 房舍 宅舍 宅舍 屋舍 屋舍 庐舍 廬舍 田舍 田舍 畜舍 畜舍
精舍 精舍 馆舍 館舍 店舍 店舍 灰舍 灰舍 官舍 官舍 洒扫宅舍 灑掃宅舍 舍亲 舍親 不足采 不足採 狮子采， 獅子採， 时候采 時候採 前后采 前後採 谁能采 誰能採 采觇 採覘 采通书 採通書 采本书 採本書 采山 採山 采进 採進 采真 採真 采「 採「 又采 又採 采合 採合 旬采 旬採
博采 博採 采羊 採羊 多采 多採 多姿多采 多姿多采 多采多 多采多 月多采 月多採 旦」采 旦」採 再采 再採 初夏采 初夏採 采法 採法 语采 語採 采《 採《 未采 未採 采后说 採後說 采五行 採五行 所采 所採 备采 備採 不宜采 不宜採 一采就 一採就 采则 採則 采不完 採不完
采草 採草 采芹 採芹 采水芹 採水芹 采新旧 採新舊 采先天 採先天 采梁 採梁 采青 採青 采蜂 採蜂 采生「 採生「 「采生 「採生 采把 採把 采谷雨 採穀雨 采蘑 採蘑 采收 採收 采果 採果 采样 採樣 采煤 採煤 采暖 採暖 采血 採血 采葛 采葛 采薇 采薇 太上肘后 太上肘後
穴后一尺 穴後一尺 后接二十八 後接二十八 后廿七日 後廿七日 后九日入 後九日入 求后命 求後命 」后； 」後； 婚后冠 婚後冠 与后冠 與後冠 取用神后 取用神後 忌神后 忌神後 配十神后 配十神後 喜神后 喜神後 皮里 皮裡 皮里乌 皮里乌 胞里 胞裡 龈里 齦裡 唇里 唇裡 颚里 顎裡
腭里 齶裡 阴为里 陰為裡 不表不里 不表不裡 表和里 表和裡 以表知里 以表知裡 德里克 德里克
`;
// 第四轮 K-06：台湾农民历、香港通胜都写「十一月」「十二月」；日历格里单独的「冬月」「腊月」（初一）整段对上才换，古书原文里的「腊月」不动
const EXACT: Record<string, string> = { 自定: '自訂', 保存: '儲存', 文件: '檔案', 冬月: '十一月', 腊月: '十二月', 闰冬月: '閏十一月', 闰腊月: '閏十二月' };
// 带空格的词（WORDS 按空白分）：Apple 的繁体按钮写「使用 Apple 登入」（第四轮 K-07）
const PHRASES: [string, string][] = [['iPhone「设置」', 'iPhone「設定」'], ['iPad「设置」', 'iPad「設定」'], ['手机「设置」', '手機「設定」'] /* 指的是手机系统的那处，繁体系统都叫「設定」（盲审六 x21f-7） */, ['通过 Apple 登录', '使用 Apple 登入'], ['通过 Google 登录', '使用 Google 登入'], [' TA ', '對方'], [' TA', '對方'], ['TA ', '對方']];
// 界面上的词照台湾、香港手机系统的叫法（盲审 s16、s17）：只在这两地换；「设置」当动词用的几处不换
const UI_WORDS = '属相同 生肖同 属相 生肖 联系我们 聯絡我們 手续费 手續費 续费 續訂 导出的文件 匯出的檔案 自家入户门 自家大門 入户门 大門 不是楼门 不是大樓門口 新西兰 紐西蘭 儿媳妇 媳婦 儿媳 媳婦 保存或 儲存或 迪拜 杜拜 设置 設定 设置障碍 設置障礙 设置的障碍 設置的障礙 设置百官 設置百官 设置也 設置也 「自定 「自訂 自定日期 自訂日期 自定的日 自訂的日 领证 登記結婚 “文件” “檔案” 从文件 從檔案 备份文件 備份檔案 下载的文件 下載的檔案 选文件 選檔案 选择文件 選擇檔案 存不了文件 存不了檔案 委托文件 委託檔案 文件里 檔案裡 文件读取 檔案讀取 那个文件 那個檔案 个文件 個檔案 成文件 成檔案 存过文件 存過檔案 过的文件 過的檔案 进文件 進檔案 单子文件 單子檔案 日历文件 日曆檔案 文件内同号 檔案內同號 文件： 檔案： ，文件 ，檔案 文件已保存 檔案已儲存 检查文件 檢查檔案 导入的文件 匯入的檔案 已保存 已儲存 未保存 未儲存 还没保存 還沒儲存 能保存 能儲存 先保存 先儲存 再保存 再儲存 新保存 新儲存 同步保存 同步儲存 或保存 或儲存 图片保存 圖片儲存 文件叫 檔案叫 单的文件 單的檔案 」的文件 」的檔案 「文件」 「檔案」 文件夹 資料夾 个文件夹 個資料夾 图标 圖示 相册 相簿 后台划掉 後台滑掉 点开保存 點開儲存 保存，我 儲存，我 屏幕 螢幕';
/** 手机上的按钮、主画面、小工具：繁体手机照它自己的叫法。 */
const PHONE_WORDS = '存储到“文件” 儲存到『檔案』 存储到文件 儲存到檔案 添加到主屏幕 加入主畫面 主屏幕 主畫面 「添加」 「加入」 添加通知 新增通知 添加订阅 加入訂閱 桌面： 主畫面： 锁屏 鎖定畫面 锁定屏幕 鎖定畫面 添加小组件 加入小工具 小组件 小工具 放到桌面 放到主畫面 张到桌面 張到主畫面 桌面和锁屏 主畫面和鎖定畫面 锁屏和桌面 鎖定畫面和主畫面 桌面和首页 主畫面和首頁 桌面上看 主畫面上看 桌面：长按 主畫面：長按 桌面有两款 主畫面有兩款';
/** 手机是简体、只在 App 里选了繁体的：手机上的按钮还是简体，引号里照手机上的字一个不改，找得到才点得到（取消订阅关系到扣钱）。只收指着手机说的，App 自己的「设置」「日历」照常转。 */
const HANS_SAID = ['iPhone「设置」', 'iPad「设置」', '手机「设置」', '到「设置」里找到「问卦•黄历」', '手机「设置」里找到「问卦•黄历」', '进「设置」', '的「订阅」', '点「订阅」', '「移除提醒」', '「全天活动通知」', '「添加通知」', '「添加订阅」', '「添加到日历」', '「添加到主屏幕」', '「添加」', '「添加小组件」', '左上角「编辑」', '「自定」', '「锁定屏幕」', '「存储到“文件”」', '到「文件」', '选「日历」', '打开「日历」', '打开「通知」', '「动作与方向」', '「允许」', '「拷贝」', '到「下载」', '搜「黄历」', '找「黄历」', '主屏幕上的「问卦•黄历」', '「撕历」是', '「今日黄历」说', '主屏幕'];
// 港澳另用的写法（香港标准字形「裏」「着」、「公历」叫「西曆」、「睡房」「帳戶」，第四轮 K-01、K-03、K-15）
// 第四轮 O-06：同是东八区，港澳写「香港／北京時間」，台湾写「台灣時間」
// 第五轮 O-02：出生地第一项整句另写，不让「北京時間」换成「香港／北京時間」「台灣時間」后变成「中國大陸（台灣時間…）」
// 台湾的说法（第四轮 K-10、K-11、K-16）：时刻同为东八区，「北京时间」写「北京時間（台灣同一時間）」（第六轮 O-07：交节时刻是北京时间这件事不换，人在厦门看「台灣時間」怪）；婚礼用台湾叫法；称呼举例不用粤语
const TW_WORDS = '起个好名字 取個好名字 起个名字 取個名字 起了名 取了名 领导才 領導才 领导力 領導力 领导者 領導者 领导能 領導能 领导 主管 车管所 監理站 网络 網路 燃气 瓦斯 满减凑单 湊滿額 派红包 發紅包 宽带 寬頻 外卖 外送 短信 簡訊 打个视频 打個視訊 开个视频 開個視訊 家里视频 家裡視訊 几点视频 幾點視訊 先视频 先視訊 视频聊 視訊聊 视频 影片 软件 軟體 物业 管理室 地铁 捷運 坐公交 搭公車 医保 健保 社保、公积金 勞保、健保 充电宝 行動電源 保洁 清潔 打车 叫車 酒店 飯店 五行起名详解 五行起名詳解 宝宝起名实用宝典 寶寶起名實用寶典 易经与起名 易經與起名 起名指南 起名指南 起名八大要领 起名八大要領 全息起名法 全息起名法 全息吉祥起名法 全息吉祥起名法 宝宝起名实例 寶寶起名實例 吉祥起名实例 吉祥起名實例 起名基础知识 起名基礎知識 怎样给孩子起个好名字 怎樣給孩子起個好名字 历代名人起名改名 歷代名人起名改名 起名最新汉字库 起名最新漢字庫 五格数理与起名 五格數理與起名 十二生肖与起名 十二生肖與起名 工商起名 工商起名 起名常用字 起名常用字 「日历」 「行事曆」 「添加到日历」 「加入行事曆」 隐私政策 隱私權政策 身份证 身分證 一起名 一起名 起名 取名 邮箱地址 電子郵件地址 邮箱 電子郵件 沙特阿拉伯 沙烏地阿拉伯 沙特 沙烏地阿拉伯 卡塔尔 卡達 意大利 義大利 阿联酋 阿聯 悉尼 雪梨 内罗毕 奈洛比 拉各斯 拉哥斯 约翰内斯堡 約翰尼斯堡 安克雷奇 安克拉治 长辈领导 長輩主管 合同 合約 适合同 適合同 合同一 合同一 三合同 三合同 六合同 六合同 五合同 五合同 契合同 契合同 集合同 集合同 共合同 共合同 上古合同 上古合同 月德合同 月德合同 合同心 合同心 合同於 合同於 合同于 合同於 合同支 合同支 合同道 合同道 合同宫 合同宮 合同类 合同類 德合同 德合同 相合同 相合同 干合同 干合同 合同宿 合同宿 合同光 合同光 合同情 合同情 登上坟 登上墳 上坟顶 上墳頂 收款码 收款條碼 发消息 傳訊息 发个消息 傳個訊息 发条消息 傳則訊息 回消息 回訊息 回个消息 回個訊息 回回消息 回回訊息 扫墓、上坟 掃墓 上坟、扫墓 掃墓 上坟 掃墓 公历 國曆 二维码 QR碼 提车 交車 婚庆 婚顧 随礼红包 禮金紅包 白事随礼 白事奠儀 随礼 包禮金 中国大陆（北京时间） 中國大陸（與台灣同時區） 北京时间 北京時間（台灣同一時間） 纳采（过大礼） 訂婚（文定・納采） 过大礼（纳采） 文定（納采） 嫁娶（迎亲） 嫁娶（迎娶） 「阿仔」「新抱」 「兒子」「媳婦」';
const HK_SHOW = '长辈领导 長輩上司 领导才 領導才 领导力 領導力 领导者 領導者 领导能 領導能 领导 上司 车管所 運輸署 燃气 煤氣 满减凑单 滿額減 宽带 寬頻 短信 短訊 打个视频 打個視像 开个视频 開個視像 家里视频 家裡視像 几点视频 幾點視像 先视频 先視像 视频聊 視像聊 视频 影片 物业 管理處 坐公交 搭巴士 保洁 清潔'; // 只显示时换，搜字反查不用（盲审七 y47f-16）
export type Region = 'hk' | 'tw' | '';
const regionOf = (lang = ''): Region => (/^zh-(hk|mo)\b/i.test(lang) ? 'hk' : /^zh-tw\b/i.test(lang) ? 'tw' : '');

/** 按地区建字表：先放地区的词（同长时先放的先对上），港澳把词里的「裡」也写成「裏」。 */
function tables(region: Region, ui = !!region, hans = false) {
  const M = new Map<string, string>();
  const j = [...JIAN];
  const f = [...FAN];
  j.forEach((c, i) => M.set(c, SHAPE[f[i]] ?? f[i]));
  for (const [k, v] of Object.entries({ ...CHAR, ...(region === 'hk' ? HK_CHAR : {}) })) M.set(k, v);
  /** 首字 → [简, 繁][]，长词在前。 */
  const W = new Map<string, [string, string][]>();
  const t = `${region ? region === 'hk' ? `${HK_WORDS} ${HK_SHOW}` : TW_WORDS : ''} ${ui ? UI_WORDS : ''} ${ui && !hans ? PHONE_WORDS : ''} ${WORDS} ${SHOW_WORDS}`.trim().split(/\s+/);
  // 苹果自己的繁体写法：账户台湾叫「帳號」、香港叫「帳戶」；日历台湾叫「行事曆」（盲审七 y47f-10）
  const tw = region === 'tw', pairs: [string, string][] = [...(hans ? HANS_SAID.map((x): [string, string] => [x, x.replace(/「[^」]*」|./g, (c) => M.get(c) ?? c)]) : []), ...PHRASES, ...(ui && !hans ? [['苹果账户', ` Apple ${tw ? '帳號' : '帳戶'}`], ['苹果日历', ` Apple ${tw ? '行事曆' : '日曆'}`]] as [string, string][] : [])];
  for (let i = 0; i < t.length; i += 2) pairs.push([t[i], t[i + 1]]);
  for (const [a, b] of pairs) {
    const list = W.get(a[0]) ?? [];
    list.push([a, region === 'hk' ? b.replace(/裡/g, '裏') : b]);
    W.set(a[0], list.sort((x, y) => y[0].length - x[0].length));
  }
  return { M, W };
}

/**
 * 古书原文有的本来就是繁体：那一段里「云、后、里、丑、谷」已经是对的，不能再当简体转（第五轮 w47m：「夢後云」转成「夢後雲」）。
 * 按引号、括号、句子切段，几乎全是繁体字的段（夹一两个俗写不算）只转认得准的简体字；一个繁体字都没有的整句照常转。
 */
const SAME = new Set('于云丑干斗后里余台咸范征辟采几郁准朴仆尸谷克伙游布志卷升系'); // 繁体文章里本来就有的字
const TRAD = new Set([...FAN].filter((c) => !JIAN.includes(c) && !'徵乾著藉瞭'.includes(c))); // 除开简体文章里也写的「宫商角徵羽」「乾坤」
function oldParts(s: string, M: Map<string, string>): boolean[] | undefined {
  let any = false;
  for (const c of s) if (TRAD.has(c)) { any = true; break; }
  if (!any) return;
  const more = (t: string) => { let n = /[前此]后|后[各准]/.test(t) ? -3 : 0; for (const c of t) n += TRAD.has(c) ? 1 : !SAME.has(c) && (M.get(c) ?? c) !== c ? -3 : 0; return n; };
  const all = more(s) > 5, out: boolean[] = [];
  for (const t of cutAfter(s, '「」『』（）()。；|\n')) { const n = more(t), old = n > 2 || (n >= 0 && all); for (let i = 0; i < t.length; i++) out.push(old); }
  return out;
}

/** 路程的「里」：五十四里、2932 里、三十余里、行数里（「日数里」「的数里」是「裡」）。 */
const MILES = /(?:[一二三四五六七八九十百千万亿几两半\d]\s?|[十百千万][余馀多]|(?:^|[^日月层步理的个岁总算])数)$/;
/** 「只」后面接得上的：禽兽、手眼、器物，或就此断开。 */
const HEADS = /^(?:[，。、；|）」]|[羊鸡鸭鹅猪狗牛鸟燕鸦鹤龟鳖虎猫鼠兔鹿狐猴蛙虫蝇蝶耳脚手翅角鼎碗船鞋]|小(?!心)|公羊|白鹤|黑鸭|眼|青|凤|大(?!约|概|有))/;
const NUM_BEFORE = /[\d〇一二两三四五六七八九十几百千]\s?$/;
/** 转的时候顺手记下认出的词在哪（[起, 长, 繁]）；只有页面上找「一个词拆在两段里」时才开。 */
let spans: [number, number, string][] | undefined;
/** 某地区的简 → 繁（测试与官网字表用）。 */
export function toFanFor(region: Region, o: { e8?: boolean; /** App 里用（官网、商店文案不用）：照繁体手机系统写「設定」「加入小工具」（盲审六 x40f） */ ui?: boolean; /** 手机是简体的：手机按钮照手机上的字，不换叫法 */ hans?: boolean } = { e8: true }): (s: string) => string {
  // 简体首屏无需创建整套字表。首次真正转换时同步建立，避免繁体首帧闪回简体。
  let cached: ReturnType<typeof tables> | undefined;
  return (s) => {
    if (!s) return s;
    if (EXACT[s]) return EXACT[s];
    const { M, W } = cached ??= tables(region, !!region || o.ui, o.hans), glued = s.includes('\u2060'), old = oldParts(s, M);
    let out = '';
    let changed = false;
    for (let i = 0; i < s.length; ) {
      const c = s[i];
      if (old?.[i]) {
        const t = SAME.has(c) ? c : M.get(c) ?? c;
        out += t;
        changed ||= t !== c;
        i++;
        continue;
      }
      let len = 0, w = W.get(c)?.find(([a]) => (len = s.startsWith(a, i) ? a.length : glued && a.length > 1 && s.startsWith([...a].join('\u2060'), i) ? a.length * 2 - 1 : 0)); // 「登⁠录」字间夹着不断行记号的也是一个词
      // 第六轮新发现：「7 天后」「三天后」里的「天后」不是女神天后，照「後」转
      if (w && w[0] === '天后' && NUM_BEFORE.test(s.slice(Math.max(0, i - 2), i))) w = undefined;
      // 第八轮 K3-3（k6-RT8、k6-T3）：「（北京时间 22:10）」已在括号里的不再套「（台灣同一時間）」，不出两层括号
      if (w && w[0] === '北京时间' && w[1].includes('（') && s[i - 1] === '（') w = undefined;
      // 第八轮二轮 pro#1（K3-3）：后面注了当地钟点的（人在海外，不是东八区），不说「台灣同一時間」
      if (w && w[0] === '北京时间' && w[1].includes('（') && /^北京时间(?: ?\d{1,2}:\d{2})?（当地/.test(s.slice(i))) w = undefined;
      // 第九轮 DB（k6-B2）：手机不在东八区（人在洛杉矶看繁体）时不按语言猜台湾，「北京时间」不注「台灣同一時間」
      if (w && w[0] === '北京时间' && w[1].includes('（') && !o.e8) w = undefined;
      // 第三十三批 9.07：「五十四里」「九里」是路程，照「里」；「初八里」是「裡」
      if (!w && c === '里' && MILES.test(s.slice(Math.max(0, i - 4), i)) && !/初.$/.test(s.slice(0, i))) { out += c; i++; continue; }
      // 「12 周了」「过五周」是「週」；「四周」多半是四面，只认上面词表里那几句
      if (!w && c === '周' && /[\d两三五六七八九十几] ?$/.test(s.slice(0, i))) { out += '週'; changed = true; i++; continue; }
      // 「三只羊」「八十只，」是「隻」；「卷二只说」照旧是「只」
      if (!w && c === '只' && /[一二两三四五六七八九十百千万几]$/.test(s.slice(0, i)) && HEADS.test(s.slice(i + 1, i + 3))) { out += '隻'; changed = true; i++; continue; }
      if (w) {
        spans?.push([i, len, w[1]]);
        out += len > w[0].length ? [...w[1]].join('\u2060') : w[1];
        changed ||= w[0] !== w[1];
        i += len;
        if (w[1].endsWith('）') && s[i] === ' ') i++; // 第九轮 RF5：「北京時間（台灣同一時間）22:10」——括号后不留钟点前的空格
        continue;
      }
      const t = M.get(c);
      if (t !== undefined && t !== c) {
        out += t;
        changed = true;
      } else out += c;
      i++;
    }
    return changed ? out : s;
  };
}

/** 简体 → 繁体：先按词，再逐字；不在表里的字（含已是繁体的字、标点、字母）原样。港澳、台湾按浏览器语言用各自的说法。 */
const TZ_REGION: Record<string, Region> = { 'Asia/Taipei': 'tw', 'Asia/Hong_Kong': 'hk', 'Asia/Macau': 'hk' }; // 人在台湾、香港，手机是英文或简体的：选了繁体也照当地说法（盲审 s16、s17）
export const toFan = toFanFor(regionOf(typeof navigator !== 'undefined' ? navigator.language : '') || (typeof navigator !== 'undefined' && TZ_REGION[Intl.DateTimeFormat().resolvedOptions().timeZone]) || '', { e8: new Date().getTimezoneOffset() === -480, ui: true, hans: typeof navigator !== 'undefined' && /^zh(?!-(hant|tw|hk|mo)\b)/i.test(navigator.language) }); // e8：手机在东八区（台湾本地）才注「台灣同一時間」

// ---------------------------------------------------------------- 用户自己填的字

/**
 * 第六轮 K-02：用户自己填的称呼、人名、店名不转（「阿杰」不显示成「阿傑」）。
 * 从本机「我家」与出日课委托里读出这些字，转换时原样留下；本机记录没变就不重读。
 */
/** 他自己填过字的地方：头四份照位置给 ownNamesIn，后面的照键名给；另有图上加的那一行（huangli.shareNote.*）。 */
const OWN_KEYS = ['huangli.jia.v2', 'huangli.pro.v1', 'huangli.kept.v1', 'huangli.picked.info.v1', 'huangli.family.v1', 'huangli.ta.v1', 'huangli.gifts.v1', 'huangli.zuoqi.who', 'huangli.zuoqi.guest', 'huangli.shun.v1', 'huangli.donenote.v1', 'huangli.callnote.v1', 'huangli.asks', 'huangli.dreams'];
let ownRaw = '';
let own: string[] = [];
type Named = { name?: string; nanName?: string; nvName?: string; kids?: Named[]; elders?: Named[]; places?: (Named & { partner?: Named })[]; partners?: Named[]; office?: string; master?: string; client?: string; addr?: string; mateName?: string; family?: (Named & { rel?: string })[]; choices?: Record<string, { note?: string }>; items?: { note?: string }[]; finals?: Named[] };
/** 定日子的叫法里哪一段是他自己的：到店名、公司名为止（旺角店开业 → 旺角店），或人家（阿杰家、子涵家）。 */
const COMMON_SHOP = /^(?:开|去|回|到|看|退|租|装|买|卖|新|老|小|[一二三两]|饭|酒|书|药|花|网|奶茶|理发|美发|美容|服装|便利|咖啡|宠物|茶|旅|宾|武|这家?|那家?)+[店铺馆]?$|登记|注册|老家|娘家|婆家|新家|搬家|我家|人家|^.?公司$/;
const ownPart = (n = ''): string => { const w = /^.{1,12}(?:店|铺|馆|坊|堂|轩|阁|记|公司|工作室)|^.{1,6}?家/.exec(n)?.[0] ?? ''; return COMMON_SHOP.test(w) ? '' : w; };
/** 页面上到处写着的称呼：填的正好是这个，也照常转，不然全站的「妈妈」都不转了。 */
const KIN = /^(?:我|你|俺|咱)?的?(?:爸|妈|爸爸|妈妈|爸妈|爷爷|奶奶|外公|外婆|外孙女?|孙子|孙女|儿子|女儿|[大小]儿子|[大小]女儿|儿媳妇?|媳妇|老婆|老公|老伴|爱人|对象|闺女|宝宝|宝贝|婶婶?|叔叔|伯伯|姑妈|姨妈|舅妈|岳父|岳母|公婆|亲家|亲人|亲友|亲戚|嫂子|侄子|侄女|老师|师傅|师父|同学|同事|闺蜜|老板娘?|领导|客户|邻居|长辈|朋友|合伙人|宅主|女主人)$/;
/** App 自己的叫法拼得出来的（装修开工、注册公司、登记结婚、理发店开业）：分不出是他写的，照常转。 */
const COMMON_WORDS = '新 老 小 饭 酒 书 药 花 网 奶茶 美发 美容 服装 便利 咖啡 宠物 店 铺 馆 注册 公司 开 回 去 看 办 做 过 老家 新家 娘家 婆家 新店 新房 登记 结婚 领证 离婚 开工 收工 年后 放假 剪发 家里 面试 复试 笔试 初试 复诊 复查 体检 产检 检查 看病 手术 打针 疫苗 出差 旅行 旅游 出门 远门 第一次 头一次 聚会 聚餐 年会 团建 会议 见客户 谈 签 合同 还 贷款 还款 发工资 交房租 车险 续保 年检 验车 提车 交车 买车 卖车 收房 交房 过户 租房 毕业 典礼 开学 升学宴 谢师宴 纪念日 周年 一周年 三周年 生日 百日 周岁 做七 头七 二七 三七 四七 五七 六七 七七 出殡 下葬 扫墓 上坟 祭祖 拜神 还愿 观音 观世音 菩萨 妈祖 天后 娘娘 关公 关帝 关圣 帝君 文昌 财神 爷 灶王 灶君 土地 公 城隍 玄天 上帝 玉皇 大帝 三山 国王 济公 活佛 保生 圣母 天上 王爷 吕祖 祖师 释迦 牟尼 如来 佛 药师 地藏 文殊 普贤 韦驮 伽蓝 太岁 星君 诞 的 和'.split(' ');
let common: RegExp | undefined;
const isCommon = (t: string) => (common ??= new RegExp(`^(?:${[...EVENT_LIST.flatMap((e) => [e.label, ...e.label.match(/../g) ?? [] /* 理发｜剃头 */, dayName(e.id, e.label)]), ...COMMON_WORDS].sort((a, b) => b.length - a.length).join('|')})+$`)).test(t);
/** 坏记录当没有。 */
const read = <T>(raw: string | null | undefined, f: (x: T) => void) => { try { const x = JSON.parse(raw || 'null') as T | null; if (x) f(x); } catch { /* 坏记录：不留 */ } };
/** 本机记录里用户填的名字、事名、备注（只留转了会变的，长的在前）。more：别的几份，键名去掉「huangli.」。 */
export function ownNamesIn(jiaRaw: string | null, proRaw: string | null, keptRaw: string | null = null, infoRaw: string | null = null, more: Record<string, string | null> = {}): string[] {
  const out = new Set<string>();
  const add = (v: unknown) => typeof v === 'string' && v.trim() && !KIN.test(v.trim()) && toFan(v.trim()) !== v.trim() && out.add(v.trim());
  /** 事名、备注。shortcut: 三个字以内的（换锁、陪小军）多半页面上别处也写着，照常转；要连这几个也留，得在显示的地方标 data-nofan。 */
  const said = (v: unknown) => { const t = typeof v === 'string' ? v.trim() : ''; if (t.length > 3 && !isCommon(t)) add(t); };
  read<{ sets?: Named[] }>(jiaRaw, (x) => {
    for (const j of x.sets ?? []) {
      // App 自己起的套名（我们家、我、第 N 套）照常转，只留用户自己填的
      if (j.name && !/^(我家|我们家|我|第\d+套)$/.test(j.name)) add(j.name);
      [j.nanName, j.nvName].forEach(add);
      for (const v of [...(j.kids ?? []), ...(j.elders ?? []), ...(j.partners ?? [])]) add(v?.name);
      for (const p of j.places ?? []) { if (!isCommon(p?.name ?? '')) add(p?.name); add(p?.partner?.name); }
    }
  });
  // 定过稿的那几版各存着当时的馆号、称呼、地址，重印要照那时写的
  read<Named[]>(proRaw, (x) => {
    for (const c of x) {
      for (const v of [c, ...(c?.finals ?? [])]) [v?.office, v?.master, v?.client, v?.addr, v?.mateName].forEach(add);
      for (const p of c?.family ?? []) if (p?.rel === '合伙人') add(p.name);
      for (const v of [...Object.values(c?.choices ?? {}), ...(c?.finals ?? []).flatMap((x) => x?.items ?? [])]) said(v?.note);
    }
  });
  // 首页倒数、「我的」里的店名：单子上带来的、选日子里自己写的。没有网址的那几条是他在「家里的日子」里写的（FamilyDays.tsx），有网址的是 App 起的名
  read<Record<string, { name?: string; shop?: string; hash?: string; who?: string }[]>>(keptRaw, (x) => { for (const k of Object.values(x).flat()) { add(k?.shop); add(k?.who); if (!k?.hash) said(k?.name); } });
  // 定日子的叫法多半是 App 自己的话（开工、领证、装修开工）：整句都当成他写的，全站的「开工」就都不转了（盲审三 t17m-4）。一天两件的中间隔着 \t
  read<Record<string, { n?: string }>>(infoRaw, (x) => { for (const i of Object.values(x)) for (const n of (i?.n ?? '').split('\t')) { const own = ownPart(n); if (own) add(own); /* 「叶记开业」的「开业」是 App 接上去的 */ else said(n); } });
  // 家里的日子、今天和 TA、人情账、做七、每天记的那句、问过的事和梦（盲审七 y38f-11：「小汤圆」没转，「长辈22」转了）
  read<{ kind?: string; name?: string }[]>(more['family.v1'], (x) => { for (const v of x) (v?.kind === 'other' || v?.kind === 'god' ? said : add)(v?.name); });
  read<Named>(more['ta.v1'], (x) => add(x.name));
  read<Record<string, { who?: string }>>(more['gifts.v1'], (x) => { for (const v of Object.values(x)) add(v?.who); });
  for (const k of ['zuoqi.who', 'zuoqi.guest']) read<unknown[]>(more[k], (x) => add(x[1]));
  read<Record<string, { n?: string }>>(more['shun.v1'], (x) => { for (const v of Object.values(x)) said(v?.n); });
  read<Record<string, string>>(more['donenote.v1'], (x) => Object.values(x).forEach(said));
  for (const k of ['asks', 'dreams']) read<{ q?: string }[]>(more[k], (x) => { for (const v of x) said(v?.q); });
  for (const [k, v] of Object.entries(more)) if (k === 'callnote.v1' || k.startsWith('shareNote.')) said(v);
  return [...out].sort((a, b) => b.length - a.length);
}
function ownNames(): string[] {
  let saved: (string | null)[], keys: string[];
  try {
    keys = [...OWN_KEYS, ...Object.keys(localStorage).filter((k) => k.startsWith('huangli.shareNote.'))];
    saved = keys.map((k) => (k === 'huangli.zuoqi.guest' ? sessionStorage : localStorage).getItem(k));
  } catch {
    return own;
  }
  const raw = JSON.stringify(saved);
  if (raw !== ownRaw) {
    ownRaw = raw;
    own = ownNamesIn(saved[0], saved[1], saved[2], saved[3], Object.fromEntries(keys.slice(4).map((k, i) => [k.slice(8), saved[i + 4]])));
  }
  return own;
}
/** 转繁体，但用户填的名字原样。 */
export function keepOwn(s: string, conv: (x: string) => string = toFan, names = ownNames()): string {
  return keepIn(s, 0, s, conv, names);
}
const ownRes = new WeakMap<string[], RegExp>();
/** 认名字：竖排单字间夹着不断行的记号（U+2060），地址里的「8 号」写成「八号」，都算同一个。 */
function ownRe(names: string[]): RegExp {
  let re = ownRes.get(names);
  if (!re) ownRes.set(names, (re = new RegExp(names.map((n) => (n.match(/\s*\d+\s*|\s+|./gu) ?? []).map((c) => (/\d/.test(c) ? '\\s*[\\d〇零一二三四五六七八九十]+\\s*' : /\s/.test(c) ? '\\s+' : c.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'))).join('\u2060?')).join('|'), 'gu')));
  return re;
}
/** s 是整句 all 里从 at 起的一段：落在名字里的字原样，其余的转。 */
function keepIn(all: string, at: number, s: string, conv: (x: string) => string, names: string[]): string {
  if (!names.length) return conv(s);
  let out = '', i = 0;
  for (const m of all.matchAll(ownRe(names))) {
    const a = Math.max(m.index - at, i), b = Math.min(m.index + m[0].length - at, s.length);
    if (b > a) { out += (a > i ? conv(s.slice(i, a)) : '') + s.slice(a, b); i = b; }
  }
  return out + (i < s.length || !i ? conv(s.slice(i)) : '');
}
// ---------------------------------------------------------------- 页面转换

/**
 * 整块不转：特别标了 data-nofan 的原文块（底本本来就是繁体、或要照简体写的字，如起名里的规范简化字）、代码块。
 * 古书引文、「」里的原文、引文块一律转（第三轮 K-01，创始人定：典籍稿与依据原文都是简体录入的，不转只是保住了简体）。
 * 输入框里的字另见 text()（提示语照转）。
 */
export const KEEP = '[data-nofan], pre, script, style, [contenteditable]';
const ATTRS = ['placeholder', 'title', 'aria-label', 'aria-description', 'alt', 'data-k', 'data-at' /* 九宫格正中「大门口」是样式里画出来的字 */, 'data-l' /* 超大字号竖排的表：栏名也是（YearTool） */]; // data-k：打印单窄屏卡片的栏名（第四轮 G-33）
/** 节点 → { 文字或属性名: [React 写的原字, 我们显示的字] } */
const memo = new WeakMap<Node, Map<string, [string, string]>>();

function apply(node: Node, key: string, now: string, put: (v: string) => void, conv = toFan) {
  let m = memo.get(node);
  const rec = m?.get(key);
  // 页面上还是我们上次写的字，原字就是记下的那个；否则是 React 新写的
  const orig = rec && rec[1] === now ? rec[0] : now;
  const want = currentLang() === 'fan' ? conv(orig) : orig;
  if (want !== now) put(want);
  if (want !== orig) {
    if (!m) memo.set(node, (m = new Map()));
    m.set(key, [orig, want]);
  } else m?.delete(key);
}
// 「周{WEEK[d]}」在 JSX 里是两个文字节点，「周」单独转不出「週」（第三轮 K-04：列表「周四」、详情「週四」混用）
const WEEK_NEXT = /^[一二三四五六日天末]/;
const origOf = (t: Text) => { const rec = memo.get(t)?.get(''); return rec && rec[1] === t.data ? rec[0] : t.data; };
let plain: ReturnType<typeof tables> | undefined;
const UNSURE = new RegExp(`[${[...SAME].join('')}]`);
/** 拆开的一小段落在本来就是繁体的原文里（「投粽于江」单看认不出）：跟着整句，只转认得准的简体字。 */
function inOld(all: string, at: number, s: string) {
  if (![...all].some((c) => TRAD.has(c))) return undefined;
  const { M } = plain ??= tables(''), old = oldParts(all, M);
  return old?.slice(at, at + s.length).every(Boolean) ? (x: string) => [...x].map((c) => (SAME.has(c) ? c : M.get(c) ?? c)).join('') : undefined;
}
/** 往外走出断行用的 span，到这一句所在的那块。 */
const blockOf = (t: Text) => { let b = t.parentElement!; while (b.tagName === 'SPAN' && b.parentElement) b = b.parentElement; return b; };
/**
 * 断行把一个词拆在两段里（「理」｜「发」、「北京」｜「时间」），一段一段转认不出是哪个词：把这一句连起来认，跨在两段上的词分给两段（盲审七 y47f-12）。
 * 只记跨段的；字数一样的各写各的字，不一样的整个写在前一段。
 */
let line: { block: Element; split: Map<Text, [number, number, string][]>; all: string } | undefined;
function splitIn(t: Text): [number, number, string][] {
  const block = blockOf(t);
  if (line?.block !== block) {
    const nodes: Text[] = [], from: number[] = [], split = new Map<Text, [number, number, string][]>();
    let all = '';
    const it = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n = it.nextNode() as Text | null; n; n = it.nextNode() as Text | null) { if (blockOf(n) !== block) { all += '\n'; continue; } nodes.push(n); from.push(all.length); all += origOf(n); }
    if (nodes.length > 1) {
      spans = [];
      toFan(all);
      const words = spans;
      spans = undefined;
      nodes.forEach((n, k) => {
        const a = from[k], b = a + origOf(n).length;
        for (const [i, len, w] of words) if (i < b && i + len > a && (i < a || i + len > b) && all[i + len - 1] !== ' ' /* 「 TA 」末尾那个空格是后面箭头的 */) split.set(n, [...(split.get(n) ?? []), [Math.max(i, a) - a, Math.min(i + len, b) - a, w.length === len ? w.slice(Math.max(a - i, 0), b - i) : i >= a ? w : '']]);
      });
    }
    line = { block, split, all };
  }
  return line.split.get(t) ?? [];
}
/** 同 keepOwn，但按整句认名字：tidy 把一句拆成好几小段（「陈东风」「（老客）」各在一个 span），单看一段认不出是用户填的。 */
function keepOwnIn(t: Text, s: string, names: string[]): string {
  const cross = splitIn(t);
  if (cross.length && !(names.length && line!.all.search(ownRe(names)) >= 0)) {
    let out = '', at = 0;
    for (const [a, b, w] of cross) { out += (a > at ? toFan(s.slice(at, a)) : '') + w; at = b; }
    return out + toFan(s.slice(at));
  }
  const part = t.parentElement!.tagName === 'SPAN' && UNSURE.test(s);
  if ((!names.length && !part) || toFan(s) === s) return toFan(s);
  let all = '', at = 0;
  const it = document.createTreeWalker(blockOf(t), NodeFilter.SHOW_TEXT);
  for (let n = it.nextNode(); n; n = it.nextNode()) { if (n === t) at = all.length; all += n === t ? s : origOf(n as Text); }
  return keepIn(all, at, s, part && inOld(all, at, s) || toFan, names);
}
const convText = (t: Text, names: string[]) => (s: string) => {
  const f = keepOwnIn(t, s, names);
  const n = t.nextSibling;
  return f.endsWith('周') && n instanceof Text && WEEK_NEXT.test(n.data) ? `${f.slice(0, -1)}週` : f;
};
// textarea 里的字是用户打的（input 的值不是文字节点，本来就碰不到）
function text(t: Text, names: string[]) {
  const el = t.parentElement;
  if (!el || el.tagName === 'TEXTAREA') return;
  apply(t, '', t.data, (v) => (t.data = v), convText(t, names));
}
function attr(el: Element, key: string, names: string[]) {
  const v = el.getAttribute(key);
  if (v !== null) apply(el, key, v, x => el.setAttribute(key, x), s => keepOwn(s, toFan, names));
}
function attrs(el: Element, names: string[]) {
  for (const a of ATTRS) attr(el, a, names);
}
const kept = (n: Node) => !!(n instanceof Element ? n : n.parentElement)?.closest(KEEP);

function walk(root: Node, names: string[]) {
  line = undefined;
  if (kept(root)) return;
  if (root instanceof Text) return text(root, names);
  if (root instanceof Element) attrs(root, names);
  const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n instanceof Element && n.matches(KEEP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = it.nextNode(); n; n = it.nextNode()) {
    if (n instanceof Text) text(n, names);
    else attrs(n as Element, names);
  }
}

let obs: MutationObserver | null = null;
const onMutate = (list: MutationRecord[]) => {
  // 一批变动共享同一份用户称呼，避免每个文字节点反复读取两份本机资料。
  const names = ownNames();
  for (const r of list) {
    if (r.type === 'childList') r.addedNodes.forEach(n => walk(n, names));
    else if (kept(r.target)) continue;
    else if (r.type === 'characterData') { const t = r.target as Text; if (memo.get(t)?.get('')?.[1] !== t.data /* 我们自己写的不用再看 */) walk(blockOf(t), names); /* 整句重转：前后段可能和它拼成一个词 */ }
    else if (r.attributeName) attr(r.target as Element, r.attributeName, names);
  }
};

/** 照当前设置转整页。 */
function page() {
  const l = currentLang();
  const root = document.documentElement;
  // 首次以简体打开时，React 写出的就是原字，不必扫描整个页面。
  if (l === 'jian' && !obs) return;
  obs?.disconnect();
  walk(root, l === 'fan' ? ownNames() : []);
  // 首次转换写回的文字无需再由观察器处理一遍。
  if (l === 'fan') {
    obs ??= new MutationObserver(onMutate);
    obs.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  } else obs = null;
}
plugFan({ page, say: (s) => keepOwn(s) });
