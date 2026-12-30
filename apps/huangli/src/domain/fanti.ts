/**
 * 繁体显示（D-0019 第 12 条，创始人 2026-12-07「做，按系统语言自动＋顶栏切换」）。
 * 做法：界面照旧用简体写；选了繁体时，把页面上的文字节点和几个提示属性逐字转成繁体，
 * MutationObserver 跟着 React 的每次更新再转（在同一帧绘制之前，不闪）。换回简体时把记下的原字放回去。
 * 不转：标了 data-nofan 的块（KEEP）、输入框里用户打的字。古书引文与「」里的原文也转（第三轮 K-01）。
 * 字表：fantiData.ts（起名字库生成，见 scripts/build-fanti.ts）；这里补台湾、香港通行字形，和黄历里一简对多繁的字、词。
 */
import { FAN, JIAN } from './fantiData';
import { currentLang, plugFan } from './lang';
export { currentLang, follow, initialLang, setLang, type Lang } from './lang';

// 字库的首选繁体是 OpenCC 标准字形（爲、啓、衆），换成台湾、香港通行的写法
const SHAPE: Record<string, string> = { 爲: '為', 啓: '啟', 僞: '偽', 竈: '灶', 衆: '眾', 裏: '裡', 綫: '線', 鉢: '缽', 醖: '醞', 録: '錄', 凈: '淨', 勛: '勳', 彞: '彝', 鑒: '鑑', 謚: '諡', 閑: '閒' };
// 单字在黄历里的默认写法：丑、干、斗是地支天干星宿；冲煞写「沖」；黄历的「历」是「曆」；纳采的「采」不作「採」……
const CHAR: Record<string, string> = {
  丑: '丑', 干: '干', 斗: '斗', 咸: '咸', 冲: '沖', 历: '曆', 钟: '鐘', 台: '台', 签: '簽', 伙: '伙', 克: '剋', 采: '采', 辟: '辟',
  着: '著', 艳: '豔', 卧: '臥', 账: '帳', 霉: '霉', 喂: '餵', 腌: '醃', 谷: '穀', 征: '征', 范: '范', 馀: '餘', 碱: '鹼', 卺: '巹', 飚: '飆',
};
// 词：一简对多繁、要看上下文的（界面、判语、白话里实际出现的为主）。写成「简 繁」成对，空白分开。
const WORDS = `
头发 頭髮 理发 理髮 剃发 剃髮 胎发 胎髮 剪发 剪髮 白发 白髮 毛发 毛髮 发型 髮型 削发 削髮 落发 落髮 束发 束髮 发髻 髮髻 须发 鬚髮 脱发 脫髮 结发 結髮
后土 后土 天后 天后 皇后 皇后 太后 太后 王后 王后 后妃 后妃
历史 歷史 经历 經歷 历代 歷代 历来 歷來 阅历 閱歷 来历 來歷 学历 學歷 简历 簡歷 履历 履歷 历经 歷經 历届 歷屆 历时 歷時 历程 歷程 游历 遊歷 亲历 親歷 病历 病歷 历历 歷歷
划船 划船 院里约 院裡約 松一些 鬆一些 植发 植髮 咸的 鹹的 土干了 土乾了
干净 乾淨 一冬干 一冬乾 干燥 乾燥 干旱 乾旱 干枯 乾枯 晒干 曬乾 晾干 晾乾 吹干 吹乾 擦干 擦乾 焙干 焙乾 烘干 烘乾 风干 風乾 干货 乾貨 饼干 餅乾 干杯 乾杯 干脆 乾脆 干涸 乾涸 干爽 乾爽 干湿 乾濕
干活 幹活 干部 幹部 能干 能幹 骨干 骨幹 树干 樹幹 主干 主幹 干什么 幹什麼 干嘛 幹嘛 苦干 苦幹 实干 實幹 干劲 幹勁 才干 才幹 干练 幹練
庙里 廟裡 公里 公里 千里 千里 里程 里程 邻里 鄰里 故里 故里 乡里 鄉里 里长 里長
面条 麵條 面粉 麵粉 寿面 壽麵 面食 麵食
台风 颱風
斗争 鬥爭 战斗 戰鬥 打斗 打鬥 争斗 爭鬥 斗殴 鬥毆 斗嘴 鬥嘴 斗气 鬥氣
丑陋 醜陋 出丑 出醜 丑恶 醜惡 丑闻 醜聞
咸菜 鹹菜 咸味 鹹味 咸淡 鹹淡 咸鱼 鹹魚
冲突 衝突 冲动 衝動 冲击 衝擊 冲刺 衝刺 冲锋 衝鋒
抽签 抽籤 求签 求籤 签诗 籤詩 签文 籤文 灵签 靈籤 竹签 竹籤
合伙 合夥 伙伴 夥伴
克服 克服 攻克 攻克 克隆 克隆 千克 千克 公克 公克 克勤 克勤 克己 克己
制作 製作 制造 製造 制品 製品 缝制 縫製 绘制 繪製 复制 複製 炮制 炮製 裁制 裁製 印制 印製 特制 特製
批准 批准 准许 准許 准予 准予 准考证 准考證 状子都不准 狀子都不准
重复 重複 复杂 複雜 复印 複印 答复 答覆 回复 回覆 反复 反覆 复核 複核 复查 複查 复数 複數 复式 複式 复合 複合 繁复 繁複 复姓 複姓 覆盖 覆蓋
关系 關係 囚系 囚繫 联系 聯繫 维系 維繫 系上 繫上 系鞋带 繫鞋帶
一只 一隻 两只 兩隻 几只 幾隻 每只 每隻
谷雨 穀雨 五谷 五穀 稻谷 稻穀 谷物 穀物 谷子 穀子
天才干。 天才乾。 天才干活 天才幹活 是干什么 是幹什麼 干什 幹什
云： 云： 云︰ 云︰ 云: 云: 云「 云「 云《 云《 云周 云周 氏云 氏云 传云 傳云 记云 記云 易云 易云 礼云 禮云 志云 志云 赋云 賦云 谚云 諺云 所云 所云 有云 有云
彻复 徹複 复袷 複袷 复衣 複衣 复襦 複襦 复裤 複褲 夹复 裌複 故制新 故製新
生姜 生薑 干姜 乾薑 种姜 種薑 糟姜 糟薑 老姜 老薑 嫩姜 嫩薑 紫姜 紫薑 鲜姜 鮮薑 姜汤 薑湯 姜汁 薑汁 姜片 薑片 姜丝 薑絲 姜末 薑末 姜糖 薑糖 姜茶 薑茶 姜醋 薑醋 姜母 薑母 姜别沾 薑別沾 吃姜 吃薑 姜蒜 薑蒜 葱姜 蔥薑 姜葱 薑蔥 姜枣 薑棗 姜桂 薑桂 姜附 薑附 炮姜 炮薑 良姜 良薑 姜黄 薑黃 煨姜 煨薑 猪脚姜 豬腳薑
作曲酿 作麴釀 作曲， 作麴， 作曲。 作麴。 作曲、 作麴、 渍曲 漬麴 曲泽 麴澤 曲室 麴室 神曲 神麴 麦曲 麥麴 曲糵 麴糵 曲蘖 麴蘖 踏曲 踏麴 初七作曲 初七作麴 酿曲 釀麴 制曲 製麴 曲、酱 麴、醬 曲酱 麴醬 曲末 麴末 酒、曲 酒、麴 做曲 做麴
腠理发 腠理發 头发横 頭發橫 当头发用 當頭發用 畜发 畜髮 蓄发 蓄髮 主发干枯 主髮乾枯 发干枯 髮乾枯 乱发 亂髮 蓬发 蓬髮 留长发 留長髮 剪长发 剪長髮 沐发 沐髮 洗发 洗髮 梳发 梳髮 断发 斷髮 披发 披髮 散发披 散髮披 长发齐 長髮齊 染发 染髮 烫发 燙髮 护发 護髮 发乳 髮乳 发膏 髮膏 毫发 毫髮 鬓发 鬢髮 须发 鬚髮
采艾 採艾 采菊 採菊 采桑 採桑 采茶 採茶 采莲 採蓮 采花 採花 辟谬 闢謬 汇辑 彙輯
采用 採用 采取 採取 采集 採集 采纳 採納 采摘 採摘 采购 採購 采访 採訪 采伐 採伐 采药 採藥 采矿 採礦 采石 採石 采光 採光 开采 開採 采买 採買
放松 放鬆 宽松 寬鬆 松动 鬆動 蓬松 蓬鬆 松土 鬆土 松开 鬆開
旅游 旅遊 出游 出遊 游玩 遊玩 游览 遊覽 郊游 郊遊 游客 遊客
精致 精緻 细致 細緻 别致 別緻
杂志 雜誌 标志 標誌 日志 日誌
注释 註釋 注解 註解 批注 批註 附注 附註 备注 備註 注册 註冊 注明 註明
老板 老闆 手表 手錶 钟表 鐘錶
舍弃 捨棄 舍得 捨得 不舍 不捨 施舍 施捨 取舍 取捨 舍不得 捨不得
胡须 鬍鬚 胡子 鬍子
三尸 三尸
收获 收穫
词汇 詞彙 汇总 彙總 汇编 彙編
开辟 開闢
出征 出征 征伐 征伐 征讨 征討 征战 征戰 远征 遠征 征途 征途 长征 長征
五脏 五臟 脏腑 臟腑 心脏 心臟 内脏 內臟 肝脏 肝臟
恶心 噁心
尽管 儘管 尽量 儘量 尽早 儘早
钟情 鍾情 钟馗 鍾馗 钟爱 鍾愛 钟义明 鍾義明
茶几 茶几 几案 几案 凭几 憑几
云云 云云 诗云 詩云 书云 書云 又云 又云 注云 註云 亦云 亦云 人云 人云 子云 子云
合并 合併 吞并 吞併
萝卜 蘿蔔
托名 託名 委托 委託 嘱托 囑託 寄托 寄託 托付 託付
吊丧 弔喪 吊客 弔客 吊唁 弔唁
酒曲 酒麴 造曲 造麴
饥荒 饑荒
周期 週期 周一 週一 周二 週二 周三 週三 周四 週四 周五 週五 周六 週六 周日 週日 周末 週末
干这个 幹這個 干这种 幹這種 干这行 幹這行 干这事 幹這事 干这活 幹這活 干那个 幹那個 干那种 幹那種 干那事 幹那事
阴干 陰干 阳干 陽干 能干预 能干預 干预 干預
丑事 醜事 家丑 家醜 丑化 醜化 丑态 醜態 献丑 獻醜 丑八怪 醜八怪
历尽 歷盡 历劫 歷劫 历练 歷練 历险 歷險 历遍 歷遍
鬼谷 鬼谷 谷价 穀價 谷熟 穀熟 谷贵 穀貴 谷贱 穀賤 米谷 米穀 禾谷 禾穀 谷米 穀米 百谷 百穀 六谷 六穀 九谷 九穀 谷类 穀類 谷仓 穀倉 谷物 穀物 新谷 新穀
神后 神后 发际 髮際 钟氏 鍾氏 钟按 鍾按 钱钟书 錢鍾書 钟会 鍾會 钟离 鍾離 钟山 鍾山 钟聚 鍾聚 所钟 所鍾 钟灵 鍾靈
十里 十里 百里 百里 万里 萬里 一里 一里 里数 里數 里差 里差 里许 里許
一云 一云 经云 經云 法云 法云 》云 》云 或云 或云 古云 古云 帝云 帝云 歌云 歌云 诀云 訣云 曰云 曰云
系辞 繫辭 系于 繫於 谷将 穀將 相斗 相鬥 斗讼 鬥訟 奋斗 奮鬥 奏准 奏准 范蠡 范蠡 范鸣琼 范鳴瓊 郁达夫 郁達夫
北征 北征 南征 南征 西征 西征 东征 東征 征服 征服 专征 專征 征凶 征凶 征吉 征吉
退出登录 登出 登录 登入 账号 帳號 邮箱地址 電郵地址 邮箱 電郵 粘贴 貼上 获取验证码 取得驗證碼 手机号码 手機號碼 手机号 手機號碼 打印 列印 点击 按此
家里 家裡 回避 迴避 重新获取 重新取得 导出 匯出 导入 匯入 委托文件 委託檔案 导出的文件 匯出的檔案 这个文件 這個檔案 设备 裝置 机器设备 機器設備
链接 連結 绑卡 綁定信用卡 屏宽 螢幕寬度 服务器 伺服器 默认 預設 原书繁体，这里转为简体 原書繁體
农历冬月 農曆十一月 农历腊月 農曆十二月 数到冬月 數到十一月 数到腊月 數到十二月 闰冬月 閏十一月 闰腊月 閏十二月 冬月初 十一月初 冬月十 十一月十 冬月二十 十一月二十 冬月廿 十一月廿 冬月三十 十一月三十
腊月初 十二月初 腊月十 十二月十 腊月二十 十二月二十 腊月廿 十二月廿 腊月三十 十二月三十
数到冬月 數到十一月 数到腊月 數到十二月 冬月的家事 十一月的家事 腊月的家事 十二月的家事 冬月主要 十一月主要 腊月主要 十二月主要 闰冬月 閏十一月 闰腊月 閏十二月
黄历 黃曆 农历 農曆 日历 日曆 阳历 陽曆 阴历 陰曆 公历 公曆 旧历 舊曆 皇历 皇曆 授时历 授時曆 大统历 大統曆 元历 元曆 宣明历 宣明曆 制历 制曆 缩历 縮曆 盈历 盈曆
这周 這週 下周 下週 上周 上週 本周 本週 每周 每週 一周 一週 两周 兩週 几周 幾週 三周 三週 五周 五週 满四周 滿四週 周年 週年 周岁 週歲 一周天 一周天
占着 佔著 占了 佔了 占了卦 占了卦 占了一 占了一 占了不 占了不 占也 占也 占一边 佔一邊 占理 佔理 占得住 佔得住 占多数 佔多數 占据 佔據 占用 佔用 占地 佔地 霸占 霸佔 占满 佔滿
德里 德里 布里斯班 布里斯班 卡尔加里 卡爾加里 蒿里 蒿里 里差 里差 里约 里約 里斯本 里斯本 奥克兰 奧克蘭 哈利法克斯 哈利法克斯 安克雷奇 安克雷奇 麦克风 麥克風 李克强 李克強
标签 標籤 日签 日籤 书签 書籤 解签 解籤 上签 上籤 下签 下籤 签筒 籤筒 签语 籤語
别人干 別人幹 说干就干 說幹就幹 公干 公幹 天干活 天幹活 认干亲 認乾親 认干爹 認乾爹 干爹 乾爹 干妈 乾媽 干娘 乾娘 别干等 別乾等 干冷 乾冷 井干 井榦
牛只 牛隻 船只所 船隻所 哪只 哪隻 三只禽 三隻禽 匹马只轮 匹馬隻輪
标注 標註 加注 加註 详注 詳註 旁注 旁註 夹注 夾註 小注 小註 原注 原註 补注 補註 校注 校註 注销 註銷 注家 註家
轻松 輕鬆 松口 鬆口 松快 鬆快 松一松 鬆一鬆 一松 一鬆 松紧 鬆緊 松弛 鬆弛 栏杆松 欄杆鬆 肉松 肉鬆
汇集 彙集 汇辑 彙輯 汇刊 彙刊 汇考 彙考 汇报 彙報 家伙 傢伙 全屋定制 全屋定製
拉面 拉麵 煮面 煮麵 吃面 吃麵 面馆 麵館 泡面 泡麵 方便面 方便麵 汤面 湯麵 面包 麵包 面饼 麵餅 麦面 麥麵
五岳 五嶽 东岳 東嶽 西岳 西嶽 南岳 南嶽 北岳 北嶽 中岳 中嶽
采茶 採茶 采蜜 採蜜 采食 採食 采艾 採艾 采菊 採菊 采花 採花 采宝 採寶 采松 採松 采叶 採葉 采枝 採枝 采子 採子 采根 採根 采麻 採麻 采一 採一 可采 可採 人采 人採
染发 染髮 烫发 燙髮 洗发 洗髮 个发 個髮 留发 留髮 披发 披髮 截发 截髮 鬓发 鬢髮 华发 華髮 假发 假髮 护发 護髮
复试 複試 复诊 複診 复习 複習 复测 複測 复名 複名 反复习 反複習
尝尝 嚐嚐 品尝 品嚐 尝鲜 嚐鮮 水电表 水電錶 别扭 彆扭 纸扎 紙紮 包扎 包紮 扎营 紮營 扎寨 紮寨 驻扎 駐紮 剪彩 剪綵 张灯结彩 張燈結綵 尽快 儘快
托人 託人 托梦 託夢 拜托 拜託 伪托 偽託 依托 依託 假托 假託 所托 所託 托管 託管 托运 託運
并州 并州 并骨 併骨 并合 併合 并入 併入 一并 一併 并成 併成 并到 併到 兼并 兼併
痊愈 痊癒 病愈 病癒 治愈 治癒 愈合 癒合 守御 守禦 抵御 抵禦 防御 防禦 御寇 禦寇 御寒 禦寒 想象 想像 沈阳 瀋陽
后稷 后稷 周杰伦 周杰倫 李连杰 李連杰 后羿 后羿 风后简 風后簡 风后演 風后演 风后删 風后刪 后冠 后冠 年谷 年穀 种谷 種穀 谷穗 穀穗 谷食 穀食 谷收 穀收
系绳 繫繩 丝系臂 絲繫臂 龙须 龍鬚 虎须 虎鬚 舍本 捨本 几杖 几杖 几上有 几上有 授几 授几 范公 范公 范文正 范文正 范县 范縣 范冰冰 范冰冰
游戏 遊戲 导游 導遊 自驾游 自駕遊 梦游 夢遊 云游 雲遊 远游 遠遊 巡游 巡遊 漫游 漫遊 同游 同遊 游子 遊子 游荡 遊蕩 游山 遊山 游船 遊船 游乐 遊樂 游猎 遊獵 好游 好遊 夜游 夜遊 日游夜 日遊夜 夜游神 夜遊神
发簪 髮簪 黄发 黃髮 发厚 髮厚 蓄发 蓄髮 掉发 掉髮 美发 美髮 齿发 齒髮 修理发 修理髮 一出戏 一齣戲 竹签 竹籤 舍去 捨去
十干部 十干部 北斗气 北斗氣 行里数到 行裡數到 周三径 周三徑 后周 後周 后周年 後週年 好斗 好鬥 拮据 拮据 万俟 万俟 涂月 涂月 系数 係數 万钟 萬鍾 钟祥 鍾祥
阳谷雨 陽穀雨 盧谷 盧谷 山谷 山谷 上谷 上谷 岩谷 岩谷 溪谷 溪谷 旸谷 暘谷 阳谷 陽谷 悲谷 悲谷 蒙谷 蒙谷 函谷 函谷 寒谷 寒谷 曼谷 曼谷 低谷 低谷 长谷汇 長谷匯 平谷 平谷 宁谷 寧谷 府谷 府谷 丹谷 丹谷 禄谷寨 祿谷寨 大谷县 大谷縣 峡谷 峽谷 空谷 空谷 幽谷 幽谷 深谷 深谷 谷道 谷道 谷底 谷底 谷风 谷風
象征 象徵 特征 特徵 纳征 納徵 征召 徵召 征兆 徵兆 征候 徵候 征象 徵象 体征 體徵 表征 表徵 征集 徵集 征求 徵求 征收 徵收 征婚 徵婚 征文 徵文 征用 徵用 征税 徵稅 征信 徵信 征询 徵詢 应征 應徵
范围 範圍 规范 規範 示范 示範 模范 模範 洪范 洪範 玑范围 璣範圍 范本 範本 范例 範例 范式 範式 范畴 範疇 典范 典範 防范 防範 风范 風範
多斗诤 多鬥諍 斗战 鬥戰 斗打 鬥打 斗闹 鬥鬧 斗骂 鬥罵 斗鸡 鬥雞 格斗 格鬥 敌斗 敵鬥 龙斗 龍鬥 斗加季 鬥加季 斗地主 鬥地主 北斗战 北斗戰 丑妇 醜婦 防备最松 防備最鬆
衣系红 衣繫紅 如系 如係 虽系 雖係 山系冬 山係冬 竹签，签 竹籤，籤 采信 採信 复审 複審 占夺 佔奪
舍本逐末 捨本逐末
新设备上 新裝置上 新设备 新設備 搬设备 搬設備 挪设备 挪設備 买设备 買設備 装设备 裝設備 桌椅、设备 桌椅、設備 设备、招 設備、招 设备层 設備層 设备调试 設備調試
「保存」 「儲存」
`;
// 第四轮 K-06：台湾农民历、香港通胜都写「十一月」「十二月」；日历格里单独的「冬月」「腊月」（初一）整段对上才换，古书原文里的「腊月」不动
const EXACT: Record<string, string> = { 自定: '自訂', 保存: '儲存', 冬月: '十一月', 腊月: '十二月', 闰冬月: '閏十一月', 闰腊月: '閏十二月' };
// 带空格的词（WORDS 按空白分）：Apple 的繁体按钮写「使用 Apple 登入」（第四轮 K-07）
const PHRASES: [string, string][] = [['通过 Apple 登录', '使用 Apple 登入'], ['通过 Google 登录', '使用 Google 登入'], [' TA ', '對方'], [' TA', '對方'], ['TA ', '對方']];
// 界面上的词照台湾、香港手机系统的叫法（盲审 s16、s17）：只在这两地换；「设置」当动词用的几处不换
const UI_WORDS = '设置 設定 设置障碍 設置障礙 设置的障碍 設置的障礙 设置百官 設置百官 设置也 設置也 锁屏 鎖定畫面 锁定屏幕 鎖定畫面 添加小组件 加入小工具 小组件 小工具 「自定 「自訂 自定日期 自訂日期 自定的日 自訂的日 领证 登記結婚 “文件” “檔案” 从文件 從檔案 备份文件 備份檔案 下载的文件 下載的檔案 选文件 選檔案 选择文件 選擇檔案 存不了文件 存不了檔案 委托文件 委託檔案 文件里 檔案裡 文件读取 檔案讀取 那个文件 那個檔案 个文件 個檔案 成文件 成檔案 存过文件 存過檔案 过的文件 過的檔案 进文件 進檔案 单子文件 單子檔案 日历文件 日曆檔案 文件内同号 檔案內同號 文件： 檔案： ，文件 ，檔案 文件已保存 檔案已儲存 检查文件 檢查檔案 导入的文件 匯入的檔案 已保存 已儲存 未保存 未儲存 还没保存 還沒儲存 能保存 能儲存 先保存 先儲存 再保存 再儲存 新保存 新儲存 同步保存 同步儲存 或保存 或儲存 图片保存 圖片儲存 放到桌面 放到主畫面 张到桌面 張到主畫面 桌面和锁屏 主畫面和鎖定畫面 锁屏和桌面 鎖定畫面和主畫面 桌面和首页 主畫面和首頁 桌面上看 主畫面上看 桌面：长按 主畫面：長按 桌面有两款 主畫面有兩款';
// 港澳另用的写法（香港标准字形「裏」「着」、「公历」叫「西曆」、「睡房」「帳戶」，第四轮 K-01、K-03、K-15）
// 第四轮 O-06：同是东八区，港澳写「香港／北京時間」，台湾写「台灣時間」
// 第五轮 O-02：出生地第一项整句另写，不让「北京時間」换成「香港／北京時間」「台灣時間」后变成「中國大陸（台灣時間…）」
const HK_WORDS = '中国大陆（北京时间） 中國大陸（與香港同時區） 公历 西曆 卧房 睡房 账号 帳戶 北京时间 香港／北京時間 提车 取車 婚庆 婚禮統籌 随礼红包 人情紅包 白事随礼 白事帛金 随礼 做人情';
const HK_CHAR: Record<string, string> = { 里: '裏', 着: '着' };
// 台湾的说法（第四轮 K-10、K-11、K-16）：时刻同为东八区，「北京时间」写「北京時間（台灣同一時間）」（第六轮 O-07：交节时刻是北京时间这件事不换，人在厦门看「台灣時間」怪）；婚礼用台湾叫法；称呼举例不用粤语
const TW_WORDS = '合同 合約 适合同 適合同 合同一 合同一 三合同 三合同 六合同 六合同 五合同 五合同 契合同 契合同 集合同 集合同 共合同 共合同 上古合同 上古合同 月德合同 月德合同 合同心 合同心 合同於 合同於 合同于 合同於 合同支 合同支 合同道 合同道 合同宫 合同宮 合同类 合同類 德合同 德合同 相合同 相合同 干合同 干合同 合同宿 合同宿 合同光 合同光 合同情 合同情 登上坟 登上墳 上坟顶 上墳頂 收款码 收款條碼 发消息 傳訊息 发个消息 傳個訊息 发条消息 傳則訊息 回消息 回訊息 回个消息 回個訊息 回回消息 回回訊息 扫墓、上坟 掃墓 上坟、扫墓 掃墓 上坟 掃墓 公历 國曆 二维码 QR碼 提车 交車 婚庆 婚顧 随礼红包 禮金紅包 白事随礼 白事奠儀 随礼 包禮金 中国大陆（北京时间） 中國大陸（與台灣同時區） 北京时间 北京時間（台灣同一時間） 纳采（过大礼） 訂婚（文定・納采） 过大礼（纳采） 文定（納采） 嫁娶（迎亲） 嫁娶（迎娶） 「阿仔」「新抱」 「兒子」「媳婦」';
export type Region = 'hk' | 'tw' | '';
const regionOf = (lang = ''): Region => (/^zh-(hk|mo)\b/i.test(lang) ? 'hk' : /^zh-tw\b/i.test(lang) ? 'tw' : '');

/** 按地区建字表：先放地区的词（同长时先放的先对上），港澳把词里的「裡」也写成「裏」。 */
function tables(region: Region) {
  const M = new Map<string, string>();
  const j = [...JIAN];
  const f = [...FAN];
  j.forEach((c, i) => M.set(c, SHAPE[f[i]] ?? f[i]));
  for (const [k, v] of Object.entries({ ...CHAR, ...(region === 'hk' ? HK_CHAR : {}) })) M.set(k, v);
  /** 首字 → [简, 繁][]，长词在前。 */
  const W = new Map<string, [string, string][]>();
  const t = `${region ? `${region === 'hk' ? HK_WORDS : TW_WORDS} ${UI_WORDS}` : ''} ${WORDS}`.trim().split(/\s+/);
  const pairs: [string, string][] = [...PHRASES];
  for (let i = 0; i < t.length; i += 2) pairs.push([t[i], t[i + 1]]);
  for (const [a, b] of pairs) {
    const list = W.get(a[0]) ?? [];
    list.push([a, region === 'hk' ? b.replace(/裡/g, '裏') : b]);
    W.set(a[0], list.sort((x, y) => y[0].length - x[0].length));
  }
  return { M, W };
}

/** 某地区的简 → 繁（测试与官网字表用）。 */
const NUM_BEFORE = /[\d〇一二两三四五六七八九十几百千]\s?$/;
export function toFanFor(region: Region, o: { e8?: boolean } = { e8: true }): (s: string) => string {
  // 简体首屏无需创建整套字表。首次真正转换时同步建立，避免繁体首帧闪回简体。
  let cached: ReturnType<typeof tables> | undefined;
  return (s) => {
    if (!s) return s;
    if (EXACT[s]) return EXACT[s];
    const { M, W } = cached ??= tables(region), glued = s.includes('\u2060');
    let out = '';
    let changed = false;
    for (let i = 0; i < s.length; ) {
      const c = s[i];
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
      if (!w && c === '里' && /[一二三四五六七八九十百千万几两半]$/.test(s.slice(0, i)) && !/初.$/.test(s.slice(0, i))) { out += c; i++; continue; }
      if (w) {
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

/**
 * 繁体 → 简体，只给搜索比对用（第四轮 Q-08、K-08：繁体打「裝修」「訂婚」「入厝」要搜得到）。
 * 用同一张字表反查：先按词（頭髮→头发），再逐字；台湾、香港两种字形（爲、為）都认，另补几个异体（樑、牀）。
 */
function searchTables() {
  const RJ = new Map<string, string>([['遊', '游'], ['樑', '梁'], ['牀', '床'], ['祕', '秘'], ['峯', '峰'], ['羣', '群'], ['衞', '卫'], ['菸', '烟'], ['舖', '铺'], ['媽', '妈'], ['週', '周'], ['複', '复'], ['製', '制'], ['薑', '姜'], ['罈', '坛'], ['弔', '吊'], ['綵', '彩'], ['厠', '厕'], ['脩', '修'], ['懃', '勤'], ['煖', '暖']]); // fix15 T11（m2）：「週歲」搜不到（週在字表里只按「週一」这类词转）
  const j = [...JIAN];
  [...FAN].forEach((f, i) => {
    if (!RJ.has(f)) RJ.set(f, j[i]);
    if (SHAPE[f] && !RJ.has(SHAPE[f])) RJ.set(SHAPE[f], j[i]);
  });
  for (const [k, v] of Object.entries({ ...CHAR, ...HK_CHAR })) if (k !== v && !RJ.has(v)) RJ.set(v, k);
  if (!RJ.has('髮')) RJ.set('髮', '发'); // 表里只有「頭髮」这类整词，「飛髮」「電髮」也要认（盲审 s16）
  RJ.delete('苧'); // 苧也是简体字
  const RW = new Map<string, [string, string][]>();
  const t = `${WORDS} ${HK_WORDS}`.trim().split(/\s+/);
  for (let i = 0; i < t.length; i += 2) {
    const list = RW.get(t[i + 1][0]) ?? [];
    list.push([t[i + 1], t[i]]);
    RW.set(t[i + 1][0], list.sort((a, b) => b[0].length - a[0].length));
  }
  return { RJ, RW };
}
let reverse: ReturnType<typeof searchTables> | undefined;
export function toJian(s: string): string {
  if (!s) return s;
  const { RJ, RW } = reverse ??= searchTables();
  let out = '';
  for (let i = 0; i < s.length; ) {
    const w = RW.get(s[i])?.find(([a]) => s.startsWith(a, i));
    if (w) {
      out += w[1];
      i += w[0].length;
    } else out += RJ.get(s[i++]) ?? s[i - 1];
  }
  return out;
}

/** 简体 → 繁体：先按词，再逐字；不在表里的字（含已是繁体的字、标点、字母）原样。港澳、台湾按浏览器语言用各自的说法。 */
const TZ_REGION: Record<string, Region> = { 'Asia/Taipei': 'tw', 'Asia/Hong_Kong': 'hk', 'Asia/Macau': 'hk' }; // 人在台湾、香港，手机是英文或简体的：选了繁体也照当地说法（盲审 s16、s17）
export const toFan = toFanFor(regionOf(typeof navigator !== 'undefined' ? navigator.language : '') || (typeof navigator !== 'undefined' && TZ_REGION[Intl.DateTimeFormat().resolvedOptions().timeZone]) || '', { e8: new Date().getTimezoneOffset() === -480 }); // e8：手机在东八区（台湾本地）才注「台灣同一時間」

// ---------------------------------------------------------------- 用户自己填的字

/**
 * 第六轮 K-02：用户自己填的称呼、人名、店名不转（「阿杰」不显示成「阿傑」）。
 * 从本机「我家」与出日课委托里读出这些字，转换时原样留下；本机记录没变就不重读。
 */
const OWN_KEYS = ['huangli.jia.v2', 'huangli.pro.v1', 'huangli.kept.v1', 'huangli.picked.info.v1'];
let ownRaw = '';
let own: string[] = [];
type Named = { name?: string; nanName?: string; nvName?: string; kids?: Named[]; elders?: Named[]; places?: (Named & { partner?: Named })[]; partners?: Named[]; office?: string; master?: string; client?: string; addr?: string; family?: (Named & { rel?: string })[]; finals?: Named[] };
/** 定日子的叫法里哪一段是他自己的：到店名、公司名为止（旺角店开业 → 旺角店），或人家（阿杰家、子涵家）。shortcut: 光写人名、没有「店、家」这类字的认不出，照常转；要认得就在存叫法时另记一格是不是自己写的。 */
const COMMON_SHOP = /^(?:开|去|回|到|看|退|租|装|买|卖|新|老|小|[一二三两]|饭|酒|书|药|花|网|奶茶|理发|美发|美容|服装|便利|咖啡|宠物|茶|旅|宾|武|这家?|那家?)+[店铺馆]?$|登记|注册|老家|娘家|婆家|新家|搬家|我家|人家|^.?公司$/;
const ownPart = (n = ''): string => { const w = /^.{1,12}(?:店|铺|馆|坊|堂|轩|阁|记|公司|工作室)|^.{1,6}?家/.exec(n)?.[0] ?? ''; return COMMON_SHOP.test(w) ? '' : w; };
/** 一份本机记录里用户填的名字（只留转了会变的，长的在前）。 */
export function ownNamesIn(jiaRaw: string | null, proRaw: string | null, keptRaw: string | null = null, infoRaw: string | null = null): string[] {
  const out = new Set<string>();
  const add = (v: unknown) => typeof v === 'string' && v.trim() && toFan(v.trim()) !== v.trim() && out.add(v.trim());
  try {
    for (const j of (JSON.parse(jiaRaw || '{}') as { sets?: Named[] }).sets ?? []) {
      // App 自己起的套名（我们家、我、第 N 套）照常转，只留用户自己填的
      if (j.name && !/^(我家|我们家|我|第\d+套)$/.test(j.name)) add(j.name);
      [j.nanName, j.nvName].forEach(add);
      // 第八轮 D14（k1、w5）：孩子称呼没填时存的是 App 补的「宝宝」，不当用户自填的名字，照常转成「寶寶」
      for (const x of [...(j.kids ?? []), ...(j.elders ?? []), ...(j.places ?? []), ...(j.partners ?? [])]) if (x?.name !== '宝宝') add(x?.name);
      for (const p of j.places ?? []) add(p?.partner?.name);
    }
  } catch {
    /* 坏记录：不留 */
  }
  try {
    // 定过稿的那几版各存着当时的馆号、称呼、地址，重印要照那时写的
    for (const c of (JSON.parse(proRaw || '[]') as Named[]) ?? []) {
      for (const v of [c, ...(c?.finals ?? [])]) [v?.office, v?.master, v?.client, v?.addr].forEach(add);
      for (const p of c?.family ?? []) if (p?.rel === '合伙人') add(p.name);
    }
  } catch {
    /* 同上 */
  }
  try {
    // 首页倒数、「我的」里的店名：单子上带来的、选日子里自己写的
    for (const k of Object.values(JSON.parse(keptRaw || '{}') as Record<string, { shop?: string }[]>).flat()) add(k?.shop);
    // 定日子的叫法多半是 App 自己的话（开工、领证、装修开工）：整句都当成他写的，全站的「开工」就都不转了（盲审三 t17m-4）
    for (const i of Object.values(JSON.parse(infoRaw || '{}') as Record<string, { n?: string }>)) add(ownPart(i?.n));
  } catch {
    /* 同上 */
  }
  return [...out].sort((a, b) => b.length - a.length);
}
function ownNames(): string[] {
  let saved: (string | null)[];
  try {
    saved = OWN_KEYS.map((k) => localStorage.getItem(k));
  } catch {
    return own;
  }
  const raw = JSON.stringify(saved);
  if (raw !== ownRaw) {
    ownRaw = raw;
    own = ownNamesIn(saved[0], saved[1], saved[2], saved[3]);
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
const ATTRS = ['placeholder', 'title', 'aria-label', 'aria-description', 'alt', 'data-k', 'data-at' /* 九宫格正中「大门口」是样式里画出来的字 */]; // data-k：打印单窄屏卡片的栏名（第四轮 G-33）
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
/** 同 keepOwn，但按整句认名字：tidy 把一句拆成好几小段（「陈东风」「（老客）」各在一个 span），单看一段认不出是用户填的。 */
function keepOwnIn(t: Text, s: string, names: string[]): string {
  if (!names.length || toFan(s) === s) return toFan(s);
  let blk = t.parentElement!;
  while (blk.tagName === 'SPAN' && blk.parentElement) blk = blk.parentElement;
  let all = '', at = 0;
  const it = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT);
  for (let n = it.nextNode(); n; n = it.nextNode()) { if (n === t) at = all.length; all += n === t ? s : origOf(n as Text); }
  return keepIn(all, at, s, toFan, names);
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
    else if (r.type === 'characterData') text(r.target as Text, names);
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
