/**
 * 拼音、夹英文、粤语、老叫法，先换成普通话的写法，再去认时间、认事（第十轮盲测：「xia ge yue banjia」「next week 想 move」「搬屋得唔得」）。
 * 只换认得的词，认不得的原样留着。求助的话不靠这里认：那边看的是原话。
 */
import { toJian } from './fanti';

/** 拼音：连着写、分开写都认；整段都拆得开才换，拆不开的多半是英文。 */
export const PY: Record<string, string> = Object.fromEntries((
  'jintian 今天 mingtian 明天 houtian 后天 dahoutian 大后天 jinnian 今年 mingnian 明年 zhege 这个 zhe 这 xia 下 ben 本 ge 个 yue 月 zhou 周 xingqi 星期 libai 礼拜 zhoumo 周末 tian 天 ri 日 hao 号 yi 一 er 二 san 三 si 四 wu 五 liu 六 qi 七 ba 八 jiu 九 shi 十 '
  + 'yuedi 月底 yuechu 月初 niandi 年底 nianqian 年前 nianhou 年后 guonian 过年 guowannian 过完年 chunjie 春节 zhengyue 正月 layue 腊月 chuyi 初一 chusi 初四 chuliu 初六 chuba 初八 qingming 清明 wuyi 五一 guoqing 国庆 yuandan 元旦 zhongqiu 中秋 duanwu 端午 dongzhi 冬至 zuijin 最近 yihou 以后 yiqian 以前 zhiqian 之前 zhihou 之后 qian 前 hou 后 li 里 dao 到 '
  + 'banjia 搬家 banxinjia 搬新家 ban 搬 jia 家 xinjia 新家 ruzhai 入宅 qiaoqian 乔迁 jiehun 结婚 hunli 婚礼 lingzheng 领证 dinghun 订婚 tiqin 提亲 lifa 理发 jianfa 剪头发 jiantou 剪头 jiantoufa 剪头发 tifa 剃发 titou 剃头 ranfa 染发 tangfa 烫发 kaiye 开业 kaizhang 开张 kaidian 开店 kaigong 开工 dongtu 动土 donggong 动工 zhuangxiu 装修 fangzi 房子 fang 房 maifang 买房 maiche 买车 tiche 提车 che 车 xinche 新车 qianyue 签约 qianhetong 签合同 hetong 合同 qian 签 '
  + 'chuqu 出去 chumen 出门 chuyuanmen 出远门 chuxing 出行 lvyou 旅游 lvxing 旅行 luyou 旅游 chuguo 出国 huiguo 回国 huijia 回家 mianshi 面试 kaoshi 考试 ruzhi 入职 shangban 上班 ruxue 入学 kaixue 开学 anchuang 安床 anmen 安门 shangxiang 上香 baishen 拜神 baifo 拜佛 jizu 祭祖 saomu 扫墓 anzang 安葬 xiazang 下葬 manyuejiu 满月酒 manyue 满月 qingke 请客 yanke 宴客 bayan 拔牙 baya 拔牙 kanbing 看病 kanya 看牙 zhongshu 种树 zhongcai 种菜 maimao 买猫 yangmao 养猫 yanggou 养狗 '
  + 'qing 请 qingwen 请问 wen 问 wo 我 women 我们 xiang 想 yao 要 qu 去 de 的 ma 吗 ne 呢 le 了 he 和 gen 跟 zai 在 neng 能 keyi 可以 heshi 合适 natian 哪天 na 哪 najitian 哪几天 shenmeshihou 什么时候 haobuhao 好不好 xingbuxing 行不行 rizi 日子 haorizi 好日子 xuan 选 tiao 挑 kan 看 gei 给 dai 带 mama 妈妈 baba 爸爸 baobao 宝宝 haizi 孩子 bu 不 bimian 避免 bikai 避开 '
  + 'xing 行 buxing 不行 zhongxun 中旬 shangxun 上旬 xiaxun 下旬 chuxi 除夕 yuanxiao 元宵 qixi 七夕 chongyang 重阳 shangwu 上午 xiawu 下午 wanshang 晚上 zaoshang 早上 shoushu 手术 tijian 体检 chuchai 出差 xiaohai 小孩 laopo 老婆 laogong 老公 nver 女儿 erzi 儿子 gongsi 公司 dian 店 kai 开 zhuang 装 chufang 厨房 hunshazhao 婚纱照 paizhao 拍照 xinfang 新房 tiaocao 跳槽 cizhi 辞职 qifu 祈福 huanyuan 还愿 kaiguang 开光 dingqin 定亲 jieqin 接亲 jiehunzheng 结婚证 ling 领 zuo 做 qing 请 man 满 banshi 办事 bangongshi 办公室 daren 大人 jiamen 家门 huan 换 xiaxingqi 下星期 yiding 一定 xiangwen 想问 '
  + 'xiazhou 下周 xiayue 下月 jihao 几号 ji 几 nage 哪个 naer 哪儿 hao 好 haoma 好吗 keyima 可以吗 shenme 什么 shihou 时候 heshihou 何时 kuai 快 zuihao 最好 zuihaode 最好的 shihe 适合 kanrizi 看日子 tiaorizi 挑日子 xuanrizi 选日子 huangli 黄历 '
  + 'chi 吃 chifan 吃饭 pengyou 朋友 tongxue 同学 tongshi 同事 kehu 客户 laoban 老板 jiaren 家人 fumu 父母 laoren 老人 yeye 爷爷 nainai 奶奶 waipo 外婆 waigong 外公 gege 哥哥 jiejie 姐姐 didi 弟弟 meimei 妹妹 '
  + 'mai 买 maidiannao 买电脑 maifangzi 买房子 zufang 租房 zufangzi 租房子 zu 租 qianzi 签字 qianzheng 签证 huzhao 护照 guohu 过户 jiaofang 交房 daikuan 贷款 jiezhang 结账 shouzhang 收账 taozhai 讨债 jieqian 借钱 '
  + 'hunyan 婚宴 jiuxi 酒席 baijiu 摆酒 banjiu 办酒 shengri 生日 guoshengri 过生日 bairiyan 百日宴 baitian 百天 qiuhun 求婚 xiangqin 相亲 jianfumu 见父母 paihunshazhao 拍婚纱照 '
  + 'zuotoufa 做头发 toufa 头发 jian 剪 ran 染 tang 烫 meirong 美容 meijia 美甲 wenmei 纹眉 daerdong 打耳洞 xiya 洗牙 zhongya 种牙 kanyisheng 看医生 yiyuan 医院 zhuyuan 住院 chuyuan 出院 '
  + 'xueche 学车 kaojiazhao 考驾照 jiazhao 驾照 baoming 报名 shangxue 上学 kaiche 开车 feiji 飞机 zuofeiji 坐飞机 fei 飞 huoche 火车 chufa 出发 luxing 旅行 '
  + 'guazhaopai 挂招牌 zhaopai 招牌 kaigongsi 开公司 zhucegongsi 注册公司 zhuce 注册 canting 餐厅 fandian 饭店 naichadian 奶茶店 lifadian 理发店 shengyi 生意 zuoshengyi 做生意 '
  + 'diaoyu 钓鱼 zhongdi 种地 zhonghua 种花 kanshu 砍树 xiufang 修房 xiufangzi 修房子 gaifang 盖房 gaifangzi 盖房子 gai 盖 xiu 修 chaifang 拆房 chai 拆 dajing 打井 anzao 安灶 men 门 chuang 床 kongtiao 空调 zhuangkongtiao 装空调 zhuangmen 装门 huanmen 换门 huanchuang 换床 '
  + 'zuzong 祖宗 zuxian 祖先 shaoxiang 烧香 simiao 寺庙 miao 庙 baibai 拜拜 mubei 墓碑 libei 立碑 qianfen 迁坟 chubin 出殡 mao 猫 gou 狗 xiaomao 小猫 xiaogou 小狗 '
  + 'xiage 下个 xiagexingqi 下个星期 xiagelibai 下个礼拜 zhegeyue 这个月 shangbannian 上半年 xiabannian 下半年 chuntian 春天 xiatian 夏天 qiutian 秋天 dongtian 冬天 shujia 暑假 hanjia 寒假 jieri 节日 jiaqi 假期 yuanxiaojie 元宵节 duanwujie 端午节 zhongqiujie 中秋节 shengdan 圣诞 shengdanjie 圣诞节 fen 份 yuefen 月份 zhongxin 中心 ruzhu 入住 yuezi 月子 yuezizhongxin 月子中心 mo 末 gaotie 高铁 jiudian 酒店 shangpai 上牌 shoufang 收房 gongzuo 工作 huanfang 换房 zhuanxue 转学 jiaxiao 驾校 kao 考 xue 学 erdong 耳洞 yake 牙科 jiancha 检查 chanjian 产检 fuzha 复查 dayimiao 打疫苗 zhusu 住宿 banzou 搬走 cizhuan 瓷砖 shuaqiang 刷墙 juhui 聚会 kaiban 开班 jianli 简历 lichun 立春 bannian 半年 nian 年 nongli 农历 yinli 阴历 chuer 初二 chusan 初三 chuwu 初五 chuqi 初七 chujiu 初九 chushi 初十 shiwu 十五 '
  + 'zhouyi 周一 zhouer 周二 zhousan 周三 zhousi 周四 zhouwu 周五 zhouliu 周六 zhouri 周日 xingqiliu 星期六 xingqitian 星期天 libaitian 礼拜天 huo 或 huozhe 或者 zhi 只 zhiyou 只有 zhineng 只能 dou 都 ye 也 hai 还 meiyou 没有 you 有 shi 是 jiu 就 dasao 打扫'
).split(' ').reduce<[string, string][]>((a, w, i, xs) => (i % 2 ? [...a, [xs[i - 1], w]] : a), []));
const PY_MAX = Math.max(...Object.keys(PY).map((x) => x.length));
/** 一段字母拆成拼音词，用词最少的；拆不开给空 */
function pinyin(run: string): string {
  const s = run.toLowerCase().replace(/[^a-z]/g, ''), at: ({ k: number; t: string } | undefined)[] = [{ k: 0, t: '' }];
  for (let i = 0; i < s.length; i++) for (let n = 1; at[i] && n <= PY_MAX && i + n <= s.length; n++) {
    const x = s.slice(i, i + n), w = Object.prototype.hasOwnProperty.call(PY, x) ? PY[x] : undefined;
    if (w && (!at[i + n] || at[i + n]!.k > at[i]!.k + 1)) at[i + n] = { k: at[i]!.k + 1, t: at[i]!.t + w };
  }
  const got = at[s.length]?.t ?? '';
  return got.length > (/\s/.test(run.trim()) ? 1 : 2) || Object.prototype.hasOwnProperty.call(PY, s) ? got : ''; // 只有一个词、拆成两个字的多半是英文（china、line）
}

const MON = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec'.split('|'), DAYS = 'mon|tue|wed|thu|fri|sat|sun'.split('|');
const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?', DAY = '(mon|tues?|wed|thur?s?|fri|sat|sun)(?:day|nesday|urday)?s?';
const mo = (w: string) => MON.indexOf(w.slice(0, 3).toLowerCase()) + 1, wk = (w: string) => '一二三四五六日'[DAYS.indexOf(w.slice(0, 3).toLowerCase())];
/** 夹在中文里的英文：[说法, 换成]。长的在前。 */
const EN: [RegExp, string | ((...m: string[]) => string)][] = [
  [/\b(?:chinese\s+new\s+year|lunar\s+new\s+year|spring\s+festival|cny)\b/gi, '春节'], [/\bnew\s+year'?s?\s+eve\b/gi, '12月31日'], [/\bbefore\s+春节/gi, '春节之前'], [/\bafter\s+春节/gi, '春节之后'],
  [new RegExp(`\\b${MONTH}\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|–|~|to|到|至)\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'gi'), (_, m, a, b) => `${mo(m)}月${a}日到${b}日`],
  [new RegExp(`\\b${MONTH}\\s*(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)`, 'gi'), (_, m, a) => `${mo(m)}月${a}日`],
  [new RegExp(`\\b(next|this)\\s+${DAY}\\b`, 'gi'), (_, a, b) => `${/next/i.test(a) ? '下' : '这'}周${wk(b)}`],
  [new RegExp(`\\b(?:every\\s+)${DAY}\\b`, 'gi'), (_, b) => `每周${wk(b)}`],
  [/\b(?:in|this|next)?\s*(spring|summer|autumn|winter)(?!\s*(?:break|roll))\b/gi, (_, a) => ({ spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' })[a.toLowerCase()]!], [/\bin\s+(\d{1,2}|a|two|three)\s+(day|week|month)s?\b/gi, (_, n, u) => `${({ a: 1, two: 2, three: 3 } as Record<string, number>)[n.toLowerCase()] ?? n}${({ day: '天', week: '周', month: '个月' } as Record<string, string>)[u.toLowerCase()]}后`],
  [/\bnext\s+weekend\b/gi, '下周末'], [/\bweekends?\s+only\b/gi, '只要周末'], [/\bweekdays?\s+only\b/gi, '只要工作日'], [new RegExp(`\\b${DAY}\\s+only\\b`, 'gi'), (_, b) => `只要周${wk(b)}`], [/\b(?:this\s+)?weekends?\b/gi, '周末'], [/\bweekdays?\b/gi, '工作日'], [/\bnext\s+week\b/gi, '下周'], [/\bthis\s+week\b/gi, '这周'], [/\bnext\s+month\b/gi, '下个月'], [/\bthis\s+month\b/gi, '这个月'], [/\bnext\s+year\b/gi, '明年'],
  [/\b(?:the\s+)?day after tomorrow\b/gi, '后天'], [/\btomorrow\b/gi, '明天'], [/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?\b/gi, (_, a) => `周${wk(a)}`], [/\btoday\b/gi, '今天'], [/\bthanksgiving\b/gi, '感恩节'], [/\b(?:christmas|xmas)\b/gi, '圣诞节'], [/\bnew\s+year'?s?(?:\s+day)?\b/gi, '元旦'], [/\bvalentine'?s?(?:\s+day)?\b/gi, '情人节'], [/\blabor\s+day\b/gi, '9月第一个周一'], [/\bspring\s+break\b/gi, '春假'],
  [new RegExp(`\\b(?:in\\s+)?(early|mid|middle\\s+of|late|end\\s+of)[\\s-]*(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\\b`, 'gi'), (_, k, m) => `${mo(m)}月${/^m/i.test(k) ? '中旬' : /^e.*y$/i.test(k) ? '上旬' : '下旬'}`],
  [new RegExp(`\\b(?:in\\s+)?(january|february|march|april|june|july|august|september|october|november|december|jan|feb|apr|jun|jul|aug|sept?|oct|nov|dec)\\b`, 'gi'), (_, m) => `${mo(m)}月`],
  [/\bin\s+may\b/gi, '5月'], [/\b(?:good\s+|lucky\s+|best\s+|auspicious\s+)?(?:dates?|days?)\b/gi, '日子'],
  [/\bopen(?:ing)?\s*(?:一?个|an?)?\s*(?:new\s+)?(?:bank\s*)?(?:account|户口|账户)\b/gi, '开户'], [/\bopen(?:ing)?\s+(?:my|our|the|a|an)\s+(?:new\s+)?(?:shop|store|bakery|restaurant|cafe|salon|studio|business|bar|clinic|office)\b/gi, '开业'], [/\b(?:grand|store|shop|restaurant|salon|business|studio)\s+open(?:ing|s)\b/gi, '开业'], [/\bclosing\b/gi, '过户'], [/\b(?:cut|trim|dye)\s+(?:my\s+|the\s+)?hair\b/gi, '剪头发'], [/\bopen\s+house\b/gi, '看房'], [/\bmove[\s-]*in(?:to)?\b/gi, '搬进'], [/\bmove[\s-]*out\b/gi, '搬家'], [/\b(?:move|moving)\b/gi, '搬家'], [/\b(?:sign(?:ing)?)\s*(?:the\s+|a\s+|(?:一?[个份]|the|a)\s*)?lease\b|\blease\b/gi, '签租约'],
  [/\b(?:marriage\s+registry|registry\s+marriage|(?:get\s+)?marriage\s+licen[sc]e|city\s+hall\s+wedding|civil\s+ceremony)\b/gi, '领证'], [/\b(?:get\s+married|marriage)\b/gi, '结婚'], [/\bwedding\b/gi, '婚礼'], [/\bengage(?:ment|d)\b/gi, '订婚'], [/\bpropose\b/gi, '求婚'], [/\bbaby\s+shower\b/gi, '宴客'], [/\b(?:grand\s+)?open(?:ing)?\b(?!\s*house)/gi, '开'], [/(?:\bopen(?:ing)?|开)\s*(?:(?:a|an|my|our|the|new|一?[个家]|我的)\s*)*gym\b/gi, '开店'], [/\bgym\b/gi, '健身房'], [/\b(?:\w+\s+)?(?:shop|store|restaurant|cafe|salon|studio|bar)\b/gi, '店'], [/(?:签|接|拿到?|sign|accept)\s*(?:个|the\s+|my\s+)?offer\b/gi, '签offer'], [/\bhouse\s*warming(?:\s+party)?\b/gi, '请客'], [/\b(?:road|driving|behind[\s-]the[\s-]wheel)\s+test\b/gi, '考驾照'], [/\bdmv\b/gi, '车管所'], [/\bhair\s*(?:dye|color(?:ing)?)\b/gi, '染发'], [/\bbuy(?:ing)?\s+(?:a\s+)?car\b/gi, '买车'], [/\b(?:birthday\s+)?party\b/gi, '聚会'],
  [/\bhair\s*cut\b/gi, '剪头发'], [/\broad\s*trip\b/gi, '自驾'], [/\b(?:travel(?:l?ing)?|trip|flight|fly|vacation)\b/gi, '出远门'], [/\b(?:job\s+)?interview\b/gi, '面试'], [/\bon\s*board(?:ing)?\b/gi, '入职'], [/\b(?:surgery|operation)\b/gi, '手术'], [/\bdentist\b/gi, '看牙'], [/\broot\s*canals?\b/gi, '根管治疗'], [/\b(?:car|truck|suv)\s+(?:pick\s*-?up|delivery)\b/gi, '提车'], [/\b(?:doctor'?s?\s+appointment|see\s+(?:a|the|my)\s+doctor|check\s*-?up)\b/gi, '看医生'], [/\b(?:pick\s*up|get)\s*(?:the\s+|my\s+)?(?:new\s+)?(?:car|tesla)\b/gi, '提车'], [/\b(?:renovat(?:e|ion|ing)|remodel(?:ing)?)\b/gi, '装修'], [/\bfuneral\b/gi, '出殡'], [/\b(?:final\s+)?exam\b/gi, '考试'],
  [/\b(?:buy(?:ing)?|purchase)\s+(?:an?\s+|the\s+|our\s+|my\s+)?(?:new\s+)?(?:house|home|condo|apartment|townhouse|property)\b/gi, '买房'], [/\b(?:rent(?:ing)?|sign(?:ing)?)\s+(?:an?\s+|the\s+)?(?:new\s+)?(?:apartment|house|condo|contract|papers?|deal|agreement)\b/gi, '签合同'], [/\b(?:passport|visa)\b/gi, '护照'], [/\b(?:start(?:ing)?\s+(?:a\s+|my\s+)?(?:new\s+)?(?:job|work)|first\s+day\s+(?:at|of)\s+work|new\s+job)\b/gi, '入职'], [/\bvisit(?:ing)?\s+(?:my\s+)?(?:parents|family)\b/gi, '回家'], [/\b(?:see|visit)\s+(?:a\s+|the\s+)?doctor\b|\bdoctor'?s?\s+appointment\b/gi, '看病'], [/\b(?:adopt|get)(?:ing|ting)?\s+(?:a\s+)?(?:cat|kitten)\b/gi, '养猫'], [/\b(?:adopt|get)(?:ing|ting)?\s+(?:a\s+)?(?:dog|puppy)\b/gi, '养狗'], [/\b(?:dinner|lunch|bbq|gathering)\b/gi, '请客'], [/\bstart(?:ing)?\s+(?:a\s+|my\s+)?business\b/gi, '开业'],
  [/\b(?:apartment|apt|condo|house|townhouse)\b/gi, '新家'], [/\b(?:llc|company|corp)\b/gi, '公司'],
  [/(\d{1,2}月(?:\d{1,2}日)?)\s*，?\s*(20\d\d)(?!\d|年)/g, '$2年$1'],
  [/\b(?:before|by|until)\s*((?:\d{1,2}月(?:\d{1,2}日?)?|[这下]?周[一二三四五六日末]|圣诞节|感恩节|元旦|情人节|明年))/gi, '$1之前'], [/\bafter\s*((?:\d{1,2}月(?:\d{1,2}日?)?|[这下]?周[一二三四五六日末]|圣诞节|感恩节|元旦|情人节))/gi, '$1之后'], [/(\S+)\s+or\s+(\S+)/gi, '$1或者$2'],
];
/** 换个地方、换个辈分的叫法 */
const LOCAL: [RegExp, string | ((...m: string[]) => string)][] = [
  [/咗/g, '了'], [/还剩(?:下)?(?:哪)?几天(?=能|可以|适合|好)/g, '哪天'], [/割(?:了|一)?个?(?=双眼皮)/g, '做'], [/((?:腊|正|冬|\d{1,2}|[一二三四五六七八九十]{1,2})月)二十几(?![号日])/g, '$1下旬'], [/執仔|执仔/g, '剖腹产择日'], [/([今明后昨])儿个?(?![童子女孩歌科])/g, '$1天'], [/(周|星期|礼拜)([1-7])(?![\d号日月点个天.:：])/g, (_: string, w: string, n: string) => `${w}${'一二三四五六日'[Number(n) - 1]}`], [/双休日?/g, '每个周末'], [/头发[^。]{0,12}?修(?:一修|修|一下|剪|短)/g, '剪头发'],
  [/(?:开机|激活|启用)(?:我的|个|一?[台部]|的)*新?(?:手机|电脑|平板)|新(?:手机|电脑|平板)(?:哪天|什么时候)?(?:开机|激活|启用)/g, '新手机开机'], [/(?:冬至|小寒|大寒|立[春夏秋冬]|元旦|圣诞节?|中秋节?|国庆节?|端午节?|清明节?)(?:都|也|早|已经?)+过(?:了|完了?|去了)[，\s]*(?=.{2})/g, ''],
  [/(\d{1,2}月\d{1,2})[号日]((?:宝宝|孩子)?(?:是|就|正好|刚好)*满?(?:百天|百日|一百天|月)[^。]{0,4}?[，\s]*(?:想|能|可以|要)?)提前(?=[一两二三四五\d]{1,2}天)/g, (_: string, d: string, k: string) => `${/月/.test(k) ? '满月' : '百天'}，${d}日前`],
  [/(满月|满?百[天日]|满?一百天)(?:那天)?(?:是|在)(\d{1,2}月\d{1,2})[号日]?[，\s]*(?:想|能|可以|要)?(?:提前|早)(?=[一两二三四五\d]{1,2}天)/g, '$1，$2日前'],
  [/(?:清明|冬至|中元节?|重阳节?|寒衣节)没(?:能|来得及|赶上|空|去成)?去?(扫墓|上坟|烧纸|祭祖)?[，\s]*(?=.*(?:补|前|再|后|天|月|周|号|元旦))/, '$1 '],
  [/((?:下下?个?|这个?|本)月)([二三]?十[一二三四五六七八九]?|[12]\d|3[01])(?![日号天个多几旬月点块万次家人岁周斤桌:：.\d/到至-])/g, '$1$2日'],
  [/^(?=.*(?:月|号|初[一二三四五六七八九十]|(?:周|星期|礼拜)[一二三四五六日天末]))(.*?)(?:(?:[五六七八九]十|[5-9]0)岁?大?寿|大寿)(?![宴衣命])/, '$1寿宴'],
  [/阻生[齿牙]/g, '智齿'], [/告(?=(?:房东|公司|老板|中介|商家|开发商|前公司|单位|物业)[^，]{0,3}(?:不|欠|拖|没))/g, '起诉'], [/(?:打掉|敲掉|砸掉|拆掉)(?:一[面堵道])?(?:非?承重)?墙/g, '装修砸墙'],
  [/(工作室|公司|办公室|诊所|店铺|店|厂|仓库|铺子)(?:要|想)?换个?新?地方/g, '搬$1'], [/(书桌|写字台|办公桌|电脑桌|沙发|柜子|电视|餐桌)(?:要|想)?[挪搬移换]个?(?:位置|地方)/g, '挪$1'],
  [/给?(?:小|家里的?|我家的?)?(?:猫咪?|狗狗?|兔子?|宠物)剪(?:趾|指)甲/g, '宠物修爪'],
  [/(下下?个?|这个?|本)?(?:周|星期|礼拜)六日/g, (_: string, a?: string) => `${a ?? ''}周末`], [/一个半月(?=后|以后|之后|内|之内)/g, '45天'], [/两个半月(?=后|以后|之后|内|之内)/g, '75天'], [/听晚/g, '明天晚上'], [/听朝/g, '明天早上'], [/攞(?:架|部)?(?=新?车)/g, '提'], [/农历新年/g, '过年'], [/等?((?:\d{1,2}|[一二三四五六七八九十]{1,2})月)过(?:了|完)(?!年)/g, '过完$1'], [/([测看试学考问找办查谈说见去来用装修洗算挑选住做打拜催约验量聊])过了(?=[，\s])/g, '$1好了'], [/(下下?|这|本)个?(周|星期|礼拜)([一二三四五六日天])(?:还是|或者?|和|跟|、)(?:周|星期|礼拜)?([一二三四五六日天])/g, '$1$2$3、$1$2$4'], [/([今明后]年)?秋后(?!算账)/g, '$1秋天'], [/迎(?:接)?(?:新年|新春|春节)/g, '年前'], [/(?:赶|等|来)不(?:上|及|到)(?:清明|春节|过年|中秋|冬至|端午|国庆|元旦|五一)(?:节|回[去来家])*/g, ''], [/((?:\d{1,2}|[一二三四五六七八九十]{1,2})月)[头頭](?!几|一|\d)/g, '$1上旬'], [/(月)(十[一二三四五六七八九]|\d{1,2})[和跟]?(二十|三十)(?![一二三四五六七八九天多个号日])/g, '$1$2、$3日'], [/((?:这个?|本|下下?个?|\d{1,2}|[一二三四五六七八九十]{1,2})月)([^，。\d月号日初]{2,8}[，\s]+)(\d{1,2}|[一二三四五六七八九十]{1,3})[号日](?![线楼院店铺到至前后之以、和或])/g, '$1$3号，$2'], [/(清明节?|春节|过年|中秋节?|冬至|元旦|国庆节?|五一)([^，前后]{0,8}[，\s]*)提前(半个?月|[一两]个?(?:周|星期|礼拜)|十天)(?!发|通知|订|准备|说|讲)/g, (_: string, f: string, t: string, n: string) => `${f}前${/半/.test(n) ? '15天' : n}，${t}`], [/([\d一二三四五六七八九十])月考(?!试)/g, '$1月，考试'], [/(?:不要|别|不能|不想)(?:碰到|碰上|撞上|撞到|赶上|遇到|遇上)(?:(?:我|他|她|老公|老婆|孩子|爸妈?|妈妈?)的?)?(?:生日)?(?=\d|[一二三四五六七八九十]+月)/g, '避开'], [/过年(?!前|之前|以前|后|之后)(?=[^过]*腊月[\u4e00-\u9fff]{2})/g, ''], [/(?:农历)?((?:[正二三四五六七八九十冬腊]|十[一二])月(?:初|廿)?[一二三四五六七八九十]{1,3})(?=日?，?\s*(?:是)?(?:观音|佛|菩萨|妈祖|财神|关公|文殊|土地|龙王)[^，]{0,2}(?:诞|生日|圣诞))/g, '农历$1'], [/(^|[^今明去新过大小\d〇○零一二三四五六七八九])年(初[一二三四五六七八九十])(?!二|[一-九]月)/g, '$1正月$2'], [/([日号十一二三四五六七八九\d])(?:往后|过后|之后)(?=[^，\s]{2,})(?!天|的?[几两]|\d)/g, '$1以后'], [/食饭/g, '吃饭'], [/前半个?月(?!以|之|内|后)/g, '上半月'], [/后半个?月/g, '下半月'], [/上半月(?:和|还是|跟|、|，)*下半月/g, ''], [/初(十[一二三四五六七八九])/g, '$1'], [/月底的?最后[一两二三1-3]天/g, '月底'], [/([上下]半月)[，的\s]*((?:农历|阴历)?(?:\d{1,2}|[正冬腊一二三四五六七八九十]{1,2})月)份?/g, '$2$1'], [/偶数日子?/g, '双日'], [/奇数日子?/g, '单日'], [/再过(\d{1,2}|[一二两三四五六七八九十半]{1,3})个?(天|星期|礼拜|周|月)(?!后|以后|之后)/g, (_, n, u) => `${n}${/天|周/.test(u) ? '' : '个'}${u}后`], [/((?:\d{1,2}|[一二三四五六七八九十]{1,2})月)头(?![天一-十发几七])/g, '$1初'],
  [/((?:\d{1,2}|[一二三四五六七八九十]{1,2}|这个?|本|下下?个?)月)的?(?:头|前|开头)几天/g, '$1上旬'], [/(\d{1,2}月\d{1,2})(?=(?:到|至|之前|以前|之后|以后|前|后)|[~-]\d{1,2}月)/g, '$1日'], [/([\u4e00-\u9fff])一\1(?=$|[，\s]|哪|好|行)/g, '$1'], [/月尾(?!数|号)/g, '月底'], [/年尾(?![^]*[月号日])/g, '年底'], [/不想要/g, '不要'], [/([冬腊])月(?=(?:之|以|过)后)/g, (_: string, c: string) => (c === '冬' ? '农历十一月' : '农历十二月')], [/[啟启]市/g, '开市'], [/今个月/g, '这个月'], [/初一(?:和|跟|与|、|及|或者?)十五/g, '初一十五'], [/听日/g, '明天'], [/后日/g, '后天'], [/今日/g, '今天'], [/边日|边一日/g, '哪天'], [/几时/g, '什么时候'], [/得唔得|得不得(?!已|了)|啱唔啱/g, '行不行'], [/好唔好/g, '好不好'], [/可唔可以/g, '可不可以'], [/系咪/g, '是不是'], [/嘅/g, '的'], [/喺/g, '在'], [/唔想/g, '不想'], [/唔要/g, '不要'], [/搬屋/g, '搬家'], [/覆诊|覆診/g, '复诊'], [/(大年|正月|农历|年)初([一二三四五六七八九十])[、\s]*初?([一二三四五六七八九十])(?![月个天])/g, '$1初$2、$1初$3'], [/(?:出(?:了|完|过)?|过[完了])正月(?!初|十|二|廿|三)(?:之后|以后|后)?|正月(?:之后|以后|过后|后)(?!面)/g, '过完正月'], [/出(?:了|完|过)?(三伏)(?:之后|以后|后)?/g, '$1之后'], [/(周|星期|礼拜)([一二三四五六日天])([一二三四五六日天])([一二三四五六日天])?(?![月个号点一二三四五六])/g, (_: string, w: string, a: string, b: string, c?: string) => `${w}${a}、${w}${b}${c ? `、${w}${c}` : ''}`], [/一百(?=天|日|个)/g, '100'], [/睇牙/g, '看牙'], [/睇医生/g, '看医生'], [/睇(?=戏|楼|屋|房)/g, '看'], [/仲/g, '还'], [/呢(?=[个几]|日)/g, '这'], [/冇/g, '没'], [/同埋/g, '和'], [/阿妈/g, '妈妈'], [/阿爸/g, '爸爸'], [/初几|初几日/g, '初几'], [/取(?=(?:新|二手)?车)/g, '提'], [/飞发/g, '剪头发'], [/返工/g, '上班'], [/行街/g, '逛街'], [/揾日|睇日(?!子)|睇日子|拣日(?!子)|拣日子/g, '挑日子'],
  [/((?:这个?|本|下下?个?)月|\d{1,2}月)的?月([初中底末])/g, '$1$2'], [/(\d{1,2})月(\d{1,2})[日号]?[\s、，和]+(\d{1,2})(?:[日号]?[\s、，和]+(\d{1,2}))?[日号]?(?:这?[两三]天|(?=哪|，|\s|$))/g, (_: string, m: string, a: string, b: string, c?: string) => `${m}月${a}日、${b}日${c ? `、${c}日` : ''}，`], [/(清明|春节|过年|中秋|端午|国庆|元旦|五一|冬至|重阳)(节?)(?:(?:当天|那天)[^，\s]{0,4}[，\s]+)?提前([一二两三四五六七八九十半\d]+(?:个?(?:周|星期|礼拜|月)|天))/g, '$1$2前$3'], [/考?科目?[一二三四](?![年班级])/g, '考驾照'], [/二十几[号日]/g, '20号到月底'], [/十几[号日]/g, '10号到19号'], [/结束(?:(?:之|以)?后|了?再)/g, '之后'], [/(找|挑|选|拣|哪|约)(?:个|一个)\s*(?=(?:周|星期|礼拜)[一二三四五六日天末])/g, '$1每个'], [/(?:每个?月)?逢(十)(?:的?日子|[号日])/g, '尾数是0的日子'], [/逢([一二三四五六七八九])或?者?逢([一二三四五六七八九十])(?:的?日子|[号日])?/g, (_: string, a: string, b: string) => `尾数是${a}或${b === '十' ? 0 : b}的日子`], [/过[完了]((?:元宵|春节|清明|五一|端午|中秋|国庆|元旦|圣诞|感恩|暑假|寒假|腊八|小年|除夕|重阳|七夕|情人|劳动|儿童)(?:节|假期?)?)(?!前)(?:(?:之|以)?后(?!面|天))?/g, '$1之后'], [/那阵子?|那段(?:时间|日子)/g, '那几天'], [/元月/g, '1月'], [/五月节/g, '端午节'], [/八月节/g, '中秋节'], [/冬节/g, '冬至'], [/鬼节/g, '中元节'], [/正月半/g, '元宵节'], [/阳历|新历|国历/g, '公历'], [/周天/g, '周日'], [/(下|上|这|本)(?:个)?拜([一二三四五六日天])/g, '$1周$2'], [/(\d{1,2})月(\d{1,2})(?=[\s，。？?\u4e00-\u9fff]|$)(?!\s*(?:[日号月到至个天]))/g, '$1月$2日'],
  [/周([一二三四五六日])周(?=[一二三四五六日])/g, '周$1、周'], [/(提|买|接|开)(?:一?[台辆]|个|了|新的?)*(?:特斯拉|比亚迪|宝马|奔驰|奥迪|丰田|本田|大众|别克|理想|蔚来|小鹏|问界|小米(?:su7|yu7)|suv|tesla|model ?[3ysx])/gi, '$1车'], [/\bmodel ?[3ysx]\b/gi, '新车'],
];
let last = ['', ''];
function talk(q0: string): string {
  if (last[0] === q0) return last[1];
  let q = toJian(q0.replace(/十(?=[一二]月)/g, '十\u0001')).replace(/\u0001/g, '') /* 台湾写法「十二月廿八」会被换成腊月：他打的十二月三十是公历，不换 */.replace(/[,;；。!！]+(?!\d{3})/g, '，').replace(/[０-９ａ-ｚＡ-Ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[－–—]/g, '-').replace(/[～〜]/g, '~');
  if (/[a-z]/i.test(q)) {
    q = q.replace(/[a-z]+(?:[\s']+[a-z]+)*/gi, (run) => pinyin(run) || run);
    if (/[a-z]/i.test(q)) for (const [re, w] of EN) q = q.replace(re, w as string);
  }
  for (const [re, w] of LOCAL) q = q.replace(re, w as string);
  // 「我生日前一周做头发，生日2月10号」：两处说的是同一天
  const born = /生日(?:是|在|，|\s)*(\d{1,2}月\d{1,2}[日号]?)/.exec(q);
  if (born && /生日(?=[前后那])/.test(q)) q = q.replace(born[0], '').replace(/(?:我|他|她|爸|妈|孩子)?生日(?=[前后那])/, born[1]);
  last = [q0, q];
  return q;
}
/** 半角、简体、去空格 */
export const plainTalk = (q: string): string => talk(q).replace(/\s+/g, '');
/** 同上，空格当停顿留成「，」 */
export const pauses = (q: string): string => talk(q).trim().replace(/[\s，]+/g, '，');
