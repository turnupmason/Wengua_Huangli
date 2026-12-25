/**
 * 繁体显示（D-0019 第 12 条，创始人 2026-12-07「做，按系统语言自动＋顶栏切换」）。
 * 做法：界面照旧用简体写；选了繁体时，把页面上的文字节点和几个提示属性逐字转成繁体，
 * MutationObserver 跟着 React 的每次更新再转（在同一帧绘制之前，不闪）。换回简体时把记下的原字放回去。
 * 不转：标了 data-nofan 的块（KEEP）、输入框里用户打的字。古书引文与「」里的原文也转（第三轮 K-01）。
 * 字表：fantiData.ts（起名字库生成，见 scripts/build-fanti.ts）；这里补台湾、香港通行字形，和黄历里一简对多繁的字、词。
 */
import { FAN, JIAN } from './fantiData';

export type Lang = 'jian' | 'fan';

// 字库的首选繁体是 OpenCC 标准字形（爲、啓、衆），换成台湾、香港通行的写法
const SHAPE: Record<string, string> = { 爲: '為', 啓: '啟', 僞: '偽', 竈: '灶', 衆: '眾', 裏: '裡', 綫: '線', 鉢: '缽', 醖: '醞', 録: '錄', 凈: '淨', 勛: '勳', 彞: '彝', 鑒: '鑑', 謚: '諡' };
// 单字在黄历里的默认写法：丑、干、斗是地支天干星宿；冲煞写「沖」；黄历的「历」是「曆」；纳采的「采」不作「採」……
const CHAR: Record<string, string> = {
  丑: '丑', 干: '干', 斗: '斗', 咸: '咸', 冲: '沖', 历: '曆', 钟: '鐘', 台: '台', 签: '簽', 伙: '伙', 克: '剋', 采: '采', 辟: '辟',
  着: '著', 艳: '豔', 卧: '臥', 账: '帳',
};
// 词：一简对多繁、要看上下文的（界面、判语、白话里实际出现的为主）。写成「简 繁」成对，空白分开。
const WORDS = `
头发 頭髮 理发 理髮 剃发 剃髮 胎发 胎髮 剪发 剪髮 白发 白髮 毛发 毛髮 发型 髮型 削发 削髮 落发 落髮 束发 束髮 发髻 髮髻 须发 鬚髮 脱发 脫髮 结发 結髮
后土 后土 天后 天后 皇后 皇后 太后 太后 王后 王后 后妃 后妃
历史 歷史 经历 經歷 历代 歷代 历来 歷來 阅历 閱歷 来历 來歷 学历 學歷 简历 簡歷 履历 履歷 历经 歷經 历届 歷屆 历时 歷時 历程 歷程 游历 遊歷 亲历 親歷 病历 病歷 历历 歷歷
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
批准 批准 准许 准許 准予 准予 不准 不准
重复 重複 复杂 複雜 复印 複印 答复 答覆 回复 回覆 反复 反覆 复核 複核 复查 複查 复数 複數 复式 複式 复合 複合 繁复 繁複 复姓 複姓 覆盖 覆蓋
关系 關係 囚系 囚繫 联系 聯繫 维系 維繫 系上 繫上 系鞋带 繫鞋帶
一只 一隻 两只 兩隻 几只 幾隻 每只 每隻
谷雨 穀雨 五谷 五穀 稻谷 稻穀 谷物 穀物 谷子 穀子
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
干这 幹這 干那 幹那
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
`;
// 第四轮 K-06：台湾农民历、香港通胜都写「十一月」「十二月」；日历格里单独的「冬月」「腊月」（初一）整段对上才换，古书原文里的「腊月」不动
const EXACT: Record<string, string> = { 冬月: '十一月', 腊月: '十二月', 闰冬月: '閏十一月', 闰腊月: '閏十二月' };
// 带空格的词（WORDS 按空白分）：Apple 的繁体按钮写「使用 Apple 登入」（第四轮 K-07）
const PHRASES: [string, string][] = [['通过 Apple 登录', '使用 Apple 登入']];
// 港澳另用的写法（香港标准字形「裏」「着」、「公历」叫「西曆」、「睡房」「帳戶」，第四轮 K-01、K-03、K-15）
// 第四轮 O-06：同是东八区，港澳写「香港／北京時間」，台湾写「台灣時間」
// 第五轮 O-02：出生地第一项整句另写，不让「北京時間」换成「香港／北京時間」「台灣時間」后变成「中國大陸（台灣時間…）」
const HK_WORDS = '中国大陆（北京时间） 中國大陸（與香港同時區） 公历 西曆 卧房 睡房 账号 帳戶 北京时间 香港／北京時間';
const HK_CHAR: Record<string, string> = { 里: '裏', 着: '着' };
// 台湾的说法（第四轮 K-10、K-11、K-16）：时刻同为东八区，「北京时间」写「北京時間（台灣同一時間）」（第六轮 O-07：交节时刻是北京时间这件事不换，人在厦门看「台灣時間」怪）；婚礼用台湾叫法；称呼举例不用粤语
const TW_WORDS = '中国大陆（北京时间） 中國大陸（與台灣同時區） 北京时间 北京時間（台灣同一時間） 纳采（过大礼） 訂婚（文定・納采） 过大礼（纳采） 文定（納采） 嫁娶（迎亲） 嫁娶（迎娶） 「阿仔」「新抱」 「兒子」「媳婦」';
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
  const t = `${region === 'hk' ? HK_WORDS : region === 'tw' ? TW_WORDS : ''} ${WORDS}`.trim().split(/\s+/);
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
    const { M, W } = cached ??= tables(region);
    let out = '';
    let changed = false;
    for (let i = 0; i < s.length; ) {
      const c = s[i];
      let w = W.get(c)?.find(([a]) => s.startsWith(a, i));
      // 第六轮新发现：「7 天后」「三天后」里的「天后」不是女神天后，照「後」转
      if (w && w[0] === '天后' && NUM_BEFORE.test(s.slice(Math.max(0, i - 2), i))) w = undefined;
      // 第八轮 K3-3（k6-RT8、k6-T3）：「（北京时间 22:10）」已在括号里的不再套「（台灣同一時間）」，不出两层括号
      if (w && w[0] === '北京时间' && w[1].includes('（') && s[i - 1] === '（') w = undefined;
      // 第八轮二轮 pro#1（K3-3）：后面注了当地钟点的（人在海外，不是东八区），不说「台灣同一時間」
      if (w && w[0] === '北京时间' && w[1].includes('（') && /^北京时间(?: ?\d{1,2}:\d{2})?（当地/.test(s.slice(i))) w = undefined;
      // 第九轮 DB（k6-B2）：手机不在东八区（人在洛杉矶看繁体）时不按语言猜台湾，「北京时间」不注「台灣同一時間」
      if (w && w[0] === '北京时间' && w[1].includes('（') && !o.e8) w = undefined;
      if (w) {
        out += w[1];
        changed ||= w[0] !== w[1];
        i += w[0].length;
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
  const RJ = new Map<string, string>([['樑', '梁'], ['牀', '床'], ['祕', '秘'], ['峯', '峰'], ['羣', '群'], ['衞', '卫'], ['菸', '烟'], ['舖', '铺'], ['媽', '妈'], ['週', '周'], ['複', '复'], ['製', '制'], ['薑', '姜'], ['罈', '坛'], ['弔', '吊'], ['綵', '彩'], ['厠', '厕'], ['脩', '修'], ['懃', '勤'], ['煖', '暖']]); // fix15 T11（m2）：「週歲」搜不到（週在字表里只按「週一」这类词转）
  const j = [...JIAN];
  [...FAN].forEach((f, i) => {
    if (!RJ.has(f)) RJ.set(f, j[i]);
    if (SHAPE[f] && !RJ.has(SHAPE[f])) RJ.set(SHAPE[f], j[i]);
  });
  for (const [k, v] of Object.entries({ ...CHAR, ...HK_CHAR })) if (k !== v && !RJ.has(v)) RJ.set(v, k);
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
export const toFan = toFanFor(regionOf(typeof navigator !== 'undefined' ? navigator.language : ''), { e8: new Date().getTimezoneOffset() === -480 }); // e8：手机在东八区（台湾本地）才注「台灣同一時間」

// ---------------------------------------------------------------- 当前设置

const KEY = 'huangli.zt';
/** 用户选过就按选的；没选过看浏览器语言：zh-HK、zh-TW、zh-MO、zh-Hant 默认繁体。 */
export function initialLang(nav: { language?: string } | undefined = typeof navigator === 'undefined' ? undefined : navigator): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'jian' || v === 'fan') return v;
  } catch {
    /* 私密窗口：按浏览器语言 */
  }
  return /^zh-(hk|tw|mo|hant)\b/i.test(nav?.language ?? '') ? 'fan' : 'jian';
}

let cur: Lang = 'jian';

/**
 * 第六轮 K-02：用户自己填的称呼、人名、店名不转（「阿杰」不显示成「阿傑」）。
 * 从本机「我家」与出日课委托里读出这些字，转换时原样留下；本机记录没变就不重读。
 */
const OWN_KEYS = ['huangli.jia.v2', 'huangli.pro.v1'];
let ownRaw = '';
let own: string[] = [];
type Named = { name?: string; nanName?: string; nvName?: string; kids?: Named[]; elders?: Named[]; places?: (Named & { partner?: Named })[]; partners?: Named[]; office?: string; master?: string; client?: string };
/** 一份本机记录里用户填的名字（只留转了会变的，长的在前）。 */
export function ownNamesIn(jiaRaw: string | null, proRaw: string | null): string[] {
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
    for (const c of (JSON.parse(proRaw || '[]') as Named[]) ?? []) [c?.office, c?.master, c?.client].forEach(add);
  } catch {
    /* 同上 */
  }
  return [...out].sort((a, b) => b.length - a.length);
}
function ownNames(): string[] {
  let j: string | null = null;
  let p: string | null = null;
  try {
    [j, p] = OWN_KEYS.map((k) => localStorage.getItem(k));
  } catch {
    return own;
  }
  const raw = `${j?.length ?? -1}:${j ?? ''}${p ?? ''}`;
  if (raw !== ownRaw) {
    ownRaw = raw;
    own = ownNamesIn(j, p);
  }
  return own;
}
/** 转繁体，但用户填的名字原样。 */
export function keepOwn(s: string, conv: (x: string) => string = toFan, names = ownNames()): string {
  const hit = names.find((n) => s.includes(n));
  if (!hit) return conv(s);
  return s.split(hit).map((x) => keepOwn(x, conv, names)).join(hit);
}
/** 分享文字、分享图等不经过页面的文字：跟随当前设置。 */
export const follow = (s: string) => (cur === 'fan' ? keepOwn(s) : s);

// ---------------------------------------------------------------- 页面转换

/**
 * 整块不转：特别标了 data-nofan 的原文块（底本本来就是繁体、或要照简体写的字，如起名里的规范简化字）、代码块。
 * 古书引文、「」里的原文、引文块一律转（第三轮 K-01，创始人定：典籍稿与依据原文都是简体录入的，不转只是保住了简体）。
 * 输入框里的字另见 text()（提示语照转）。
 */
export const KEEP = '[data-nofan], pre, script, style, [contenteditable]';
const ATTRS = ['placeholder', 'title', 'aria-label', 'aria-description', 'alt', 'data-k']; // data-k：打印单窄屏卡片的栏名（第四轮 G-33）
/** 节点 → { 文字或属性名: [React 写的原字, 我们显示的字] } */
const memo = new WeakMap<Node, Map<string, [string, string]>>();

function apply(node: Node, key: string, now: string, put: (v: string) => void, conv = toFan) {
  let m = memo.get(node);
  const rec = m?.get(key);
  // 页面上还是我们上次写的字，原字就是记下的那个；否则是 React 新写的
  const orig = rec && rec[1] === now ? rec[0] : now;
  const want = cur === 'fan' ? conv(orig) : orig;
  if (want !== now) put(want);
  if (want !== orig) {
    if (!m) memo.set(node, (m = new Map()));
    m.set(key, [orig, want]);
  } else m?.delete(key);
}
// 「周{WEEK[d]}」在 JSX 里是两个文字节点，「周」单独转不出「週」（第三轮 K-04：列表「周四」、详情「週四」混用）
const WEEK_NEXT = /^[一二三四五六日天末]/;
const convText = (t: Text, names: string[]) => (s: string) => {
  const f = keepOwn(s, toFan, names);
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

export const currentLang = () => cur;
/** 设定并立刻作用到整页（save=false：开机按默认，不写进本机记录）。 */
export function setLang(l: Lang, save = true) {
  cur = l;
  if (save) {
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* 私密窗口：只在本页生效 */
    }
  }
  window.dispatchEvent(new Event('huangli:lang')); // 小组件、提醒的字形跟着换（remind.ts）
  const root = document.documentElement;
  root.lang = l === 'fan' ? 'zh-Hant' : 'zh-Hans';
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
