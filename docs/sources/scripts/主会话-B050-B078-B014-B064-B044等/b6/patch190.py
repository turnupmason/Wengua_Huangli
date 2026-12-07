P = r"D:\Wengua_Huangli\apps\huangli\server\yuxiaji.ts"
s = open(P, encoding="utf-8").read()

def rep(old, new, n=1):
    global s
    assert s.count(old) == n, (s.count(old), old[:80])
    s = s.replace(old, new)

rep(" *   另只加提醒（不降级）：R19 十恶异文、R23 婚嫁本命三杀三刑回头贡杀、R24 官修删大利月、R25 嫁娶周堂与俗忌、R27 入宅归忌往亡、R28 安门债木日。\n",
    " *   另只加提醒（不降级）：R19 十恶异文、R23 婚嫁本命三杀三刑回头贡杀、R24 官修删大利月、R25 嫁娶周堂与俗忌、R27 入宅归忌往亡、R28 安门债木日。\n"
    " * yuxiaji-compat@1.9.0（2026-12-06，创始人「确定入口如果有新的就加新的」；记录 R-YXJ-C41-001）：\n"
    " *   新增 41 个入口，均据《玉匣记》本篇（盖屋、平基、筑墙、起工架马、定磉、竖柱、开沟、谢土、安碓磨、安机经络、彩画、写真、作染、学技艺、\n"
    " *   断乳、穿耳、造船、渔猎、收蜜、造酒、合酱、上书、受封、兴贩、浸谷、下秧、栽禾、割禾、入仓、养蚕、马厩、牛栏、买猪、猪圈、买禽、禽舍、\n"
    " *   抱雏、破土、合寿木、塑像、开光）；原有入口与婚嫁逐日结论不变。\n")

rep("const WANGWANG = '寅巳申亥卯午酉子辰未戌丑';\n",
    "const WANGWANG = '寅巳申亥卯午酉子辰未戌丑';\n"
    "// ---- 1.9.0 新入口所用（推法见 docs/rules/R-YXJ-C41-001.md）\n"
    "/** 月厌（节气月→日支）：正戌逆行。 */\n"
    "const YUEYAN = '戌酉申未午巳辰卯寅丑子亥';\n"
    "/** 血忌：正丑二未三寅四申五卯六酉七辰八戌九巳十亥十一午十二子（《六壬大全》《剋择讲义》一致）。 */\n"
    "const XUEJI = '丑未寅申卯酉辰戌巳亥午子';\n"
    "/** 血支：正丑顺行十二（《六壬大全》）。 */\n"
    "const xueZhi = (f: DayFacts) => ZHI[f.monthNo % 12];\n"
    "/** 破群日（《玉匣记》买猪篇）：庚寅、庚申、壬辰、戊辰、甲寅、己卯。 */\n"
    "const POQUN = ['庚寅', '庚申', '壬辰', '戊辰', '甲寅', '己卯'];\n"
    "/** 傍四废（按节气季，日干）：春庚辛、夏壬癸、秋甲乙、冬丙丁。 */\n"
    "const PANGSIFEI = ['庚辛', '壬癸', '甲乙', '丙丁'];\n"
    "/** 造酒灭没日（《玉匣记》造曲造酒篇，按节气季的值日宿）：春氐箕、夏亢、秋奎、冬危。 */\n"
    "const JIU_MIEMO = ['氐箕', '亢', '奎', '危'];\n"
    "/** 季序：节气月寅卯辰为春（0）……亥子丑为冬（3）。 */\n"
    "const jiOf = (f: DayFacts) => Math.floor((f.monthNo - 1) / 3);\n"
    "/** 反支日（《玉匣记》进表上疏篇）：初一日支子丑→初六，寅卯→初五，辰巳→初四，午未→初三，申酉→初二，戌亥→初一。 */\n"
    "function isFanZhi(f: DayFacts): boolean {\n"
    "  const first = dayFacts(Solar.fromYmd(...(f.date.split('-').map(Number) as [number, number, number])).getLunar().next(1 - f.lunarDay).getSolar().toYmd()).zhi;\n"
    "  return f.lunarDay === 6 - Math.floor(ZHI.indexOf(first) / 2);\n"
    "}\n")

ENTRIES = r"""
  // ---------------- 1.9.0 新增（创始人「确定入口如果有新的就加新的」；规则记录 docs/rules/R-YXJ-C41-001.md）。均据《玉匣记》本篇。
  {
    id: 'gaiwu', label: '盖屋封顶', section: '盖屋吉日',
    // 原文另有「乙癸」不成立，未收。
    list: ganzhiList('甲子，戊子，壬子，乙巳，辛丑，甲寅，戊寅，庚寅，己卯，癸卯，甲辰，戊辰，己巳，癸巳，癸未，己未，乙亥，甲申，戊申，癸酉，乙酉，己亥，辛亥。'),
    listQuote: '甲子，戊子，壬子，乙巳，辛丑，甲寅……乙酉，乙癸（原文如此，不成立），己亥，辛亥。',
    extraJi: (f) => (f.zhi === '午' ? '彭祖百忌：午不苫盖，室主更张' : null),
  },
  {
    id: 'pingji', label: '平整地基', section: '平基吉日', yi: '除定执成开', ji: '建破平收', wantDe: true,
    list: ganzhiList('甲子，乙丑，丁卯，戊辰，庚午，辛未，己卯，辛巳，甲申，乙未，丁酉，己亥，丙午，丁未，壬子，癸丑，甲寅，乙卯，庚申，辛酉。'),
    listQuote: '甲子，乙丑，丁卯，戊辰……庚申，辛酉。宜忌同前（《动土开基吉日》：宜天德、月德、月空、天恩、黄道，及除、定、执、成、开日；忌土瘟、土府、土忌、天贼……与建、破、平、收日）。',
    extraJi: (f) => [
      TUFU[f.monthZhi] === f.zhi && '土符日：平基动土所忌（推法据《协纪辨方书》卷六）',
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：平基动土所忌（排法据通书）',
      tuWen(f) === f.zhi && '土瘟日：平基动土所忌',
      f.tuWang && '土王用事后：忌兴造动土',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'zhuqiang', label: '筑墙修墙', section: '平基吉日（筑墙）',
    match: (f) => {
      const a = isFuduan(f);
      const b = f.jianchu === '闭';
      if (!a && !b) return null;
      return { top: a && b, reason: [a && `伏断日（${f.zhi}日${f.xiu}宿），筑墙所宜`, b && '闭日，筑墙所宜'].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日既非伏断日，亦非闭日（筑墙宜伏断、闭日）`,
    listQuote: '筑墙宜伏断日、闭日，吉。',
  },
  {
    id: 'jiama', label: '起工架马', section: '起工架马吉日', wantDe: true, star: ['造作', '起造', '起盖', '修造'],
    list: ganzhiList('己巳，辛未，甲戌，乙亥，戊寅，己卯，壬午，甲申，乙酉，戊子，庚寅，乙未，己亥，壬寅，癸卯，丙午，戊申，己酉，壬子，乙卯，己未，庚申，辛酉。'),
    listQuote: '己巳，辛未，甲戌，乙亥……庚申，辛酉。宜天德、月德、月空、三奇、帝星诸吉神。忌正四废、天地贼、火星、月破、荒芜、四绝、灭没、赤口、大小空亡、斧头杀、木马杀、刀砧杀、凶败日。',
    extraJi: (f) => [
      isSiFei(f) && `正四废日（${f.ganzhi}）：起工架马所忌`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：起工架马所忌（排法据通书）',
      isHuoxing(f) && '火星日：起工架马所忌',
    ].filter((x): x is string => !!x),
    notes: () => ['荒芜、灭没、赤口、大小空亡、斧头杀、木马杀、刀砧杀未计，请师傅复核'],
  },
  {
    id: 'dingsang', label: '定磉立柱础', section: '定磉扇架吉日', yi: '满平成闭', wantDe: true, star: ['造作', '起造', '起盖', '修造'],
    list: ganzhiList('甲子，乙丑，丙寅，戊辰，己巳，庚午，辛未，甲戌，己亥，戊寅，己卯，辛巳，壬午，癸未，甲申，丁亥，戊子，己丑，庚寅，癸巳，乙未，丁酉，戊戌，己亥，庚子，壬寅，癸卯，丙午，戊申，己酉，壬子，癸丑，甲寅，乙卯，丙辰，丁巳，己未，庚申，辛酉。'),
    listQuote: '甲子，乙丑，丙寅……庚申，辛酉。宜天月德、天月德合、天福、天富、天喜、天恩、月恩，及满、平、成、闭日，吉。忌四正废、天地贼、天地火日。',
    extraJi: (f) => [
      isSiFei(f) && `正四废日（${f.ganzhi}）：定磉所忌四正废`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：定磉所忌天地贼（排法据通书）',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'shuzhu', label: '竖柱', section: '竖柱吉日',
    match: (f) => (SHUZHU.has(f.ganzhi) ? { top: true, reason: `${f.ganzhi}日在《竖柱吉日》之列` } : '寅申巳亥'.includes(f.zhi) ? { top: false, reason: `${f.zhi}日：寅、申、巳、亥为四柱日` } : null),
    miss: (f) => `${f.ganzhi}日不在《竖柱吉日》之列，亦非寅申巳亥四柱日`,
    listQuote: '丙寅，辛巳，戊申，己亥，又宜寅、申、巳、亥为四柱日。若竖柱、上梁同日，则不必再择日。',
    notes: () => ['若竖柱、上梁同日，则不必再择日（上梁另看「上梁」）'],
  },
  {
    id: 'kaigou', label: '开沟排水', section: '开沟吉日', yi: '开平',
    list: ganzhiList('甲子，乙丑，辛未，己卯，庚辰，丙戌，戊申。'),
    listQuote: '甲子，乙丑，辛未，己卯，庚辰，丙戌，戊申。宜开、平日。',
    extraJi: (f) => (f.gan === '壬' ? '彭祖百忌：壬不决水，难更堤防' : null),
  },
  {
    id: 'xietu', label: '谢土', section: '谢土吉日',
    list: ganzhiList('庚午，丁丑，甲申，癸巳，庚子，丁未，甲寅，癸亥。'),
    listQuote: '庚午，丁丑，甲申，癸巳，庚子，丁未，甲寅，癸亥。',
  },
  {
    id: 'andui', label: '安碓磨', section: '安碓磨吉日',
    list: ganzhiList('甲戌，乙亥，庚申，庚寅，辛酉，庚子，庚午。'),
    listQuote: '甲戌，乙亥，庚申，庚寅，辛酉，庚子，庚午。',
  },
  {
    id: 'anji', label: '安装机器', section: '安机经络吉日', yi: '平定满成开',
    list: ganzhiList('甲子，乙丑，丁卯，癸酉，甲戌，丁丑，己卯，癸未，甲申，辛巳，壬申，丁亥，戊子，己丑，壬辰，癸巳，甲午，丙申，丁酉，戊戌，己亥，壬寅，甲辰，乙巳，辛亥，壬子，癸丑，甲寅，丙辰。'),
    listQuote: '甲子，乙丑，丁卯……甲寅，丙辰。宜平、定、满、成、开日。（安机经络：原指安装织机、纺车）',
    extraJi: (f) => (f.gan === '庚' ? '彭祖百忌：庚不经络，织机虚张' : null),
  },
  {
    id: 'caihua', label: '彩画装饰', section: '彩画绳墨吉日', wantDe: true,
    match: (f) => ('成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《彩画绳墨吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《彩画绳墨吉日》所宜之成、开日`,
    listQuote: '宜天德、月德、天月德合、天月恩、天福、天喜、显星、黄道，上吉。及成、开日。忌火星、天火、地火、独火，凶日。',
    extraJi: (f) => (isHuoxing(f) ? '火星日：彩画所忌' : null),
  },
  {
    id: 'xiezhen', label: '拍照画像', section: '写真画像吉日', ji: '建破',
    list: ganzhiList('甲子，丙寅，丁卯，戊辰，己巳，乙丑，辛巳，壬午，癸未，庚寅，辛卯，壬辰，癸巳，己亥，庚子，辛丑，乙巳，丁巳，甲申，庚申，壬寅，癸卯。'),
    listQuote: '甲子，丙寅，丁卯……壬寅，癸卯。宜天月德、天恩……生气、阴德、益后、续世日。忌天瘟、受死、独火、四废、勾绞、神隔及建、破日。',
    extraJi: (f) => (isSiFei(f) ? `正四废日（${f.ganzhi}）：写真画像所忌` : null),
  },
  {
    id: 'ranbu', label: '染布作染', section: '起缸作染吉日',
    match: (f) => ('除成定危开闭'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《起缸作染吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《起缸作染吉日》所宜之除、成、定、危、开、闭日`,
    listQuote: '宜黄道、天月德、天月德合……及除、成、定、危、开、闭日。忌河魁、天贼、地贼、天瘟、月厌、火星、死气、正四废、天休废、空亡、灭没、伏断、荒芜、月破日。',
    wantDe: true,
    extraJi: (f) => [
      kuiGang(f) === '河魁' && '河魁日：作染所忌',
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：作染所忌（排法据通书）',
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：作染所忌',
      isHuoxing(f) && '火星日：作染所忌',
      isSiFei(f) && `正四废日（${f.ganzhi}）：作染所忌`,
      isFuduan(f) && '伏断日：作染所忌',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'xueyi', label: '学手艺', section: '学技艺吉日', wantDe: true,
    match: (f) => ('满成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《学技艺吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《学技艺吉日》所宜之满、成、开日`,
    listQuote: '宜天德、月德、天月德合、黄道、普护、福生、月空，及满、成、开日。忌正四废、赤口、六不成、十恶大败、荒芜、破日。',
    extraJi: (f) => (isSiFei(f) ? `正四废日（${f.ganzhi}）：学技艺所忌` : null),
  },
  {
    id: 'duanru', label: '小儿断奶', section: '小儿断乳吉日',
    match: (f) => (isFuduan(f) ? { top: false, reason: `伏断日（${f.zhi}日${f.xiu}宿），断乳所宜` } : null),
    miss: (f) => `${f.ganzhi}日非伏断日（断乳宜伏断日）`,
    listQuote: '宜伏断日，忌五月、七月。',
    extraJi: (f) => (f.monthNo === 5 || f.monthNo === 7 ? `${MONTH_CN[f.monthNo]}月：断乳所忌（忌五月、七月）` : null),
  },
  {
    id: 'chuaner', label: '穿耳洞', section: '女子穿耳吉日',
    match: () => ({ top: false, reason: '《女子穿耳吉日》只言「宜吉日」，本日无所忌' }),
    listQuote: '宜吉日，忌月厌、血忌、血支，每月十五日。',
    extraJi: (f) => [
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：穿耳所忌',
      XUEJI[f.monthNo - 1] === f.zhi && '血忌日：穿耳所忌',
      xueZhi(f) === f.zhi && '血支日：穿耳所忌',
      f.lunarDay === 15 && '每月十五日：穿耳所忌',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'zaochuan', label: '造船修船', section: '修造舟楫吉日', ji: '执破', wantDe: true,
    match: (f) => ('平定成'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《修造舟楫吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《修造舟楫吉日》所宜之平、定、成日`,
    listQuote: '宜天恩、月恩、天月德合、要安、月财，平、定、成日。忌风波、白浪、河伯、张宿、咸池、水痕、触水龙日……船开头忌天贼、地贼、火星、伏断、正四废、执、破、灭没、受死日。新船下水与出行日同，申日不宜。',
    extraJi: (f) => [
      f.xiu === '张' && '张宿值日：修造舟楫所忌',
      (f.lunarMonthDays === 30 ? SHUIHEN_BIG : SHUIHEN_SMALL).includes(f.lunarDay) && `水痕日（${LUNAR_DAY[f.lunarDay]}）：修造舟楫所忌`,
      ['丙子', '癸丑', '癸未'].includes(f.ganzhi) && '触水龙日：修造舟楫所忌',
    ].filter((x): x is string => !!x),
    notes: (f) => (f.zhi === '申' ? ['申日：新船下水不宜'] : []),
  },
  {
    id: 'diaoyu', label: '钓鱼捕鱼', section: '畋猎网鱼吉日', ji: '开',
    match: (f) => {
      const a = '执危收'.includes(f.jianchu);
      const b = f.ganzhi === '壬寅' || f.ganzhi === '癸卯';
      if (!a && !b) return null;
      return { top: b, reason: [a && `${f.jianchu}日，《畋猎网鱼吉日》所宜`, b && `${f.ganzhi}日，江河合，宜渔猎`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日非执、危、收日，亦非江河合日`,
    listQuote: '宜月杀、飞廉、上朝及执、危、收日。壬寅、癸卯日，江河合，宜渔猎。霜降后立春前执、危、收日，宜猎兽。雨水后立夏前执、危、收日，宜捕鱼。忌天恩、天赦、月恩、五虚、大小空亡日及开日。',
  },
  {
    id: 'gemi', label: '收蜂割蜜', section: '收蜂割蜜吉日', wantDe: true,
    match: (f) => ('除危定执'.includes(f.jianchu) ? { top: true, reason: `${f.jianchu}日：除、危、定、执旺蜂家` } : '成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日：成、开宜可用` } : null),
    miss: (f) => `${f.jianchu}日：${'建满平收'.includes(f.jianchu) ? '建、满、平、收生黑鸦' : '破、闭从来不用他'}`,
    listQuote: '宜天德、月德、天月德合、月财、母仓、五福日。忌天贼、天瘟、受死、大耗、小耗、月厌、月杀、月破、天火、九空、四方耗。宜忌诗：除、危、定、执旺蜂家，建、满、平、收生黑鸦；更有成、开宜可用，破、闭从来不用他。',
    extraJi: (f) => [
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：收蜂割蜜所忌（排法据通书）',
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：收蜂割蜜所忌',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'zaojiu', label: '酿酒造曲', section: '造曲造酒吉日', yi: '成开',
    match: (f) => {
      const a = ZAOJIU.has(f.ganzhi);
      const b = ZAOQU.has(f.ganzhi);
      if (!a && !b) return null;
      return { top: false, reason: [a && `${f.ganzhi}日在《造酒吉日》之列`, b && `${f.ganzhi}日在《造曲吉日》之列`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《造曲造酒吉日》之列`,
    listQuote: '造曲吉日：辛未，乙未，庚子，三伏日。忌六甲句蛙日。造酒吉日：丁卯，癸未，庚午，甲午，己未。宜成、开日。忌灭没日，春，氐、箕；夏，亢；秋，奎；冬，危。',
    extraJi: (f) => (JIU_MIEMO[jiOf(f)].includes(f.xiu) ? `灭没日（${f.xiu}宿）：造酒所忌` : null),
  },
  {
    id: 'hejiang', label: '做酱', section: '合酱吉日',
    list: ganzhiList('丙寅，丁卯，戊子，丙申，乙未。'),
    listQuote: '丙寅，丁卯，戊子，丙申，乙未。忌水痕日，不生虫。',
    extraJi: (f) => [
      (f.lunarMonthDays === 30 ? SHUIHEN_BIG : SHUIHEN_SMALL).includes(f.lunarDay) && `水痕日（${LUNAR_DAY[f.lunarDay]}）：合酱所忌`,
      f.gan === '辛' && '彭祖百忌：辛不合酱，主人不尝',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'shangshu', label: '上书陈情', section: '进表上疏吉日', wantDe: true,
    match: (f) => ('定成'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《进表上疏吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《进表上疏吉日》所宜之定、成日`,
    listQuote: '宜天月德、天月德合、月空、圣心、母仓、解神。定成日。忌反支、天狱、天吏、临日、癸日，及建、破、平、收、满、闭日。反支日：初一子丑初六反支，初一寅卯初五反支，初一辰巳初四反支，初一午未初三反支，初一申酉初二反支，初一戌亥本日反支。忌进表上疏陈词讼。',
    extraJi: (f) => [
      f.gan === '癸' && '癸日：进表上疏所忌（彭祖百忌：癸不词讼）',
      isFanZhi(f) && '反支日：忌进表上疏、陈词讼',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'shoufeng', label: '受封授职', section: '袭爵受封吉日', ji: '破平收闭',
    list: ganzhiList('甲子，丙寅，丁卯，庚午，丙子，戊寅，甲申，辛卯，癸巳，丁酉，壬午，己亥，庚子，壬寅，癸卯，辛亥，壬子，丁巳，戊午，庚申。'),
    listQuote: '甲子，丙寅，丁卯……戊午，庚申。宜天恩、天德、天赦、岁德、月德、旺、官、民、相、守、天喜，上吉日。忌破、平、收、闭、黑道、荒芜、伏断、灭没、受死、休废、凶败日。',
    extraJi: (f) => (isFuduan(f) ? '伏断日：袭爵受封所忌' : null),
  },
  {
    id: 'xingfan', label: '外出经商', section: '商贾兴贩吉日', yi: '成开',
    list: ganzhiList('己卯，丙戌，壬寅，丁未，己酉，甲寅。'),
    listQuote: '己卯，丙戌，壬寅，丁未，己酉，甲寅。宜成、开日。',
  },
  {
    id: 'jingu', label: '浸种', section: '浸谷吉日',
    list: ganzhiList('甲戌，乙亥，壬午，乙酉，壬辰，乙卯。'),
    listQuote: '甲戌，乙亥，壬午，乙酉，壬辰，乙卯。',
  },
  {
    id: 'xiayang', label: '下秧育苗', section: '下秧吉日',
    list: ganzhiList('辛未，癸酉，壬午，庚寅，甲辰，乙巳，丙午，丁未，戊申，己酉，乙卯，辛酉。'),
    listQuote: '辛未，癸酉，壬午，庚寅，壬午（原文重出），甲辰，乙巳，丙午，丁未，戊申，己酉，乙卯，辛酉。',
  },
  {
    id: 'zaihe', label: '插秧', section: '栽禾吉日', yi: '开收',
    list: ganzhiList('庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。'),
    listQuote: '庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。宜开、收日。',
  },
  {
    id: 'gehe', label: '收割', section: '割禾吉日', yi: '收成开',
    list: ganzhiList('庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。'),
    listQuote: '庚午，壬申，癸酉，己卯，辛巳，壬午，癸未，甲午，癸卯，甲辰，己酉。宜收、成、开日。',
  },
  {
    id: 'rucang', label: '粮食入仓', section: '五谷入仓吉日', yi: '平满收', wantDe: true,
    list: ganzhiList('庚午，己卯，辛巳，壬午，癸未，乙酉，己丑，庚寅，癸卯。'),
    listQuote: '庚午，己卯，辛巳，壬午，癸未，乙酉，己丑，庚寅，癸卯。宜天、月德，平、满、收日。',
  },
  {
    id: 'yangcan', label: '养蚕', section: '养浴蚕吉日（附出蚕）',
    match: (f) => {
      const a = YANGCAN.has(f.ganzhi);
      const b = CHUCAN.has(f.ganzhi);
      if (!a && !b) return null;
      return { top: a && b, reason: [a && `${f.ganzhi}日在《养浴蚕吉日》之列`, b && `${f.ganzhi}日在《出蚕吉日》之列`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日不在《养浴蚕吉日》《出蚕吉日》之列`,
    listQuote: '养浴蚕：甲子，丁卯，庚午，壬午，戊午。附出蚕吉日：甲子，庚午，癸酉……甲寅，戊午。宜收、成、开日。',
  },
  {
    id: 'majiu', label: '建马厩', section: '作马枋吉日',
    list: ganzhiList('甲子，丁卯，辛未，己亥，己卯，甲申，辛卯，丁酉，戊戌，庚子，壬寅，乙巳，壬子。'),
    listQuote: '甲子，丁卯，辛未，己亥，己卯，甲申，辛卯，丁酉，戊戌，庚子，壬寅，乙巳，壬子。',
  },
  {
    id: 'niulan', label: '建牛栏', section: '作牛栏吉日',
    list: ganzhiList('甲子，己巳，庚午，甲戌，乙亥，丙子，庚辰，壬午，癸未，庚寅，庚子，戊辰，戊午，己未，辛酉。'),
    listQuote: '甲子，己巳，庚午，甲戌，乙亥，丙子，庚辰，壬午，癸未，庚寅，庚子。《牛黄经》又有四吉日：戊辰，戊午，己未，辛酉。',
  },
  {
    id: 'maizhu', label: '买猪', section: '买猪吉日',
    list: ganzhiList('甲子，乙丑，癸未，乙未，甲辰，壬子，癸丑，丙辰，壬戌。'),
    listQuote: '甲子，乙丑，癸未，乙未，甲辰，壬子，癸丑，丙辰，壬戌。忌破群日。附出猪凶日：亥不出猪。破群日：庚寅及庚申，壬辰与戊辰，甲寅并己卯，六日是破群。',
    extraJi: (f) => (POQUN.includes(f.ganzhi) ? '破群日：买猪所忌' : null),
    notes: (f) => (f.zhi === '亥' ? ['亥日不出猪（卖猪）'] : []),
  },
  {
    id: 'zhujuan', label: '建猪圈', section: '作猪圈吉日',
    list: ganzhiList('甲子，戊辰，壬申，甲戌，庚辰，戊子，辛卯，辛巳，甲午，乙未，庚子，壬寅，癸卯，甲辰，乙巳，戊申，壬子。'),
    listQuote: '甲子，戊辰，壬申……戊申，壬子。附修猪圈吉日：宜申子辰日。忌正四废、飞廉、刀砧、天地贼、受死日。',
    extraJi: (f) => [
      isSiFei(f) && `正四废日（${f.ganzhi}）：修猪圈所忌`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：修猪圈所忌（排法据通书）',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'maiqin', label: '买鸡鸭鹅', section: '买鸡鹅鸭吉日',
    // 原文另有「甲亥」不成立，未收。
    list: ganzhiList('甲子，乙丑，壬申，甲戌，壬午，癸未，甲午，丁未，乙巳。'),
    listQuote: '甲子，乙丑，壬申，甲戌，壬午，癸未，甲午，丁未，甲亥（原文如此，不成立），乙巳。忌破、群日。',
    extraJi: (f) => (POQUN.includes(f.ganzhi) ? '破群日：买鸡鹅鸭所忌' : null),
  },
  {
    id: 'qinshe', label: '建鸡鸭舍', section: '作鸡鹅鸭栖吉日', yi: '满成开',
    list: ganzhiList('乙丑，戊辰，癸酉，辛巳，壬午，癸未，庚寅，辛卯，壬辰，乙未，丁酉，庚子，辛丑，甲辰，乙巳，壬子，丙辰，丁巳，戊午，壬戌。'),
    listQuote: '乙丑，戊辰，癸酉……戊午，壬戌。宜满、成、开日。忌刀砧、大小耗、四废。',
    extraJi: (f) => (isSiFei(f) ? `正四废日（${f.ganzhi}）：作鸡鹅鸭栖所忌` : null),
  },
  {
    id: 'baochu', label: '孵小鸡鸭', section: '抱鸡鹅鸭吉日', ji: '闭',
    match: (f) => {
      const de = deShen(f);
      const hd = huangHei(f.jianchu).label === '黄道';
      if (!de.length && !hd) return null;
      return { top: de.length > 0 && hd, reason: [de.length > 0 && `值${de.join('、')}`, hd && `${f.jianchu}日，黄道`].filter(Boolean).join('；') };
    },
    miss: (f) => `${f.ganzhi}日既非黄道，亦无天德、月德`,
    listQuote: '宜天月德、生气、福生、益后、黄道日。忌月杀、月厌、月破、血忌、血支、死气、受死、休废、四废、天地贼、大小耗、天瘟、空亡、闭日。',
    extraJi: (f) => [
      YUEYAN[f.monthNo - 1] === f.zhi && '月厌日：抱鸡鹅鸭所忌',
      XUEJI[f.monthNo - 1] === f.zhi && '血忌日：抱鸡鹅鸭所忌',
      xueZhi(f) === f.zhi && '血支日：抱鸡鹅鸭所忌',
      isSiFei(f) && `正四废日（${f.ganzhi}）：抱鸡鹅鸭所忌`,
      TIANZEI[f.monthZhi] === f.zhi && '天贼日：抱鸡鹅鸭所忌（排法据通书）',
    ].filter((x): x is string => !!x),
  },
  {
    id: 'pochou', label: '斩草破土（葬）', section: '逐月斩草破土吉日',
    byMonth: {
      1: ganzhiList('丁卯，壬午，庚午'), 2: ganzhiList('庚午，壬午，甲午，丙午'), 3: ganzhiList('壬申，甲申'),
      4: ganzhiList('甲子，乙丑，丁卯，庚午，庚辰，壬午，辛卯，壬辰，庚子，癸卯，甲辰，癸丑'), 5: ganzhiList('壬寅，癸卯，甲寅'),
      6: ganzhiList('丁卯，壬申，甲申，辛卯，丙申，癸卯，乙卯'), 7: ganzhiList('甲子，丁卯，己卯，壬午，辛卯，壬辰，甲辰，癸丑'),
      8: ganzhiList('乙丑，壬辰，甲辰，癸丑'), 9: ganzhiList('丁卯，庚午，壬午，辛卯，癸卯，丙午，乙卯'), 10: ganzhiList('甲子，丁卯，庚午，辛未，丙午，乙卯'),
      11: ganzhiList('戊辰，己巳，壬申，甲申，乙未，丙申'), 12: ganzhiList('壬申，甲申，丙申，壬寅，甲寅，戊申'),
    },
    listQuote: '逐月斩草破土吉日（正月：丁卯，壬午，庚午；二月：庚午，壬午，甲午，丙午……）。吉宿：房，尾，斗，室，壁，胃，毕，鬼，张，轸。余宿不利。忌天瘟、土瘟、重丧、重复、天贼、地破、四时大墓、阴阳错重日。',
    extraJi: (f) => {
      const out: string[] = [];
      if (ZHONGSANG[f.monthNo - 1] === f.gan) out.push(`重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：斩草破土所忌`);
      if (f.zhi === '巳' || f.zhi === '亥') out.push('重复日（每月巳、亥日）：斩草破土所忌');
      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：斩草破土所忌（排法据通书）');
      if (tuWen(f) === f.zhi) out.push('土瘟日：斩草破土所忌');
      if (YANGCUO[f.monthNo - 1] === f.ganzhi || YINCUO[f.monthNo - 1] === f.ganzhi) out.push('阴阳错日：斩草破土所忌');
      return out;
    },
    notes: (f) => ['房尾斗室壁胃毕鬼张轸'.includes(f.xiu) ? `${f.xiu}宿值日，破土吉宿` : `${f.xiu}宿值日：《斩草破土》云「余宿不利」`],
  },
  {
    id: 'shoumu', label: '合寿木开生坟', section: '合寿木开生坟吉日', ji: '建破',
    match: (f) => (isSiFei(f) ? { top: true, reason: `正四废日（${f.ganzhi}），合寿木所宜` } : PANGSIFEI[jiOf(f)].includes(f.gan) ? { top: false, reason: `傍四废日（${f.gan}日），合寿木所宜` } : null),
    miss: (f) => `${f.ganzhi}日非正四废、傍四废日（合寿木以四废、空亡为吉）`,
    listQuote: '宜大小空亡、正四废、傍四废、通天窍日，吉。忌天瘟、重丧、受死、月建、转杀、木呼、木髓及建、破日，凶。',
    extraJi: (f) => (ZHONGSANG[f.monthNo - 1] === f.gan ? `重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：合寿木所忌` : null),
    notes: () => ['合寿木以正四废、傍四废、空亡为吉，与他事相反；大小空亡、通天窍未计'],
  },
  {
    id: 'suxiang', label: '雕塑神像', section: '雕塑神像吉日', wantDe: true,
    match: (f) => ('除满成开'.includes(f.jianchu) ? { top: false, reason: `${f.jianchu}日，《雕塑神像吉日》所宜` } : null),
    miss: (f) => `${f.jianchu}日，非《雕塑神像吉日》所宜之除、满、成、开日`,
    listQuote: '宜天月德、天月德合、黄道、生气、福生、显星及除、满、成、开日。忌神号鬼哭、日月厌黑道诸凶日。',
    extraJi: (f) => (YUEYAN[f.monthNo - 1] === f.zhi ? '月厌日：雕塑神像所忌' : null),
  },
  {
    id: 'kaiguang', label: '神像开光', section: '神像开光吉日',
    match: (f) => {
      const want = jiOf(f) === 0 || jiOf(f) === 2 ? '心危毕张' : '房虚昴星';
      return want.includes(f.xiu) ? { top: false, reason: `${f.xiu}宿值日，${jiOf(f) === 0 || jiOf(f) === 2 ? '春秋用心危毕张（太阴）' : '夏冬用房虚昴星（太阳）'}` } : null;
    },
    miss: (f) => `${f.xiu}宿值日，非本季开光所用之宿`,
    listQuote: '春秋二季，用心、危、毕、张四宿值日，属太阴，吉。夏冬二季，用房、虚、昴、星四宿值日，属太阳，吉。',
  },
];
"""

rep("      f.monthNo < 10 ? ['官修《星历考原》：伐木宜立冬后、立春前；《四民月令》：正月至六月不可伐竹木。本口径从《玉匣记》，不限季节'] : [],\n  },\n];\n",
    "      f.monthNo < 10 ? ['官修《星历考原》：伐木宜立冬后、立春前；《四民月令》：正月至六月不可伐竹木。本口径从《玉匣记》，不限季节'] : [],\n  },"
    + ENTRIES)

rep("const QIUYI = ganzhiList('己酉，丙辰，壬辰。');\n",
    "const QIUYI = ganzhiList('己酉，丙辰，壬辰。');\n"
    "const SHUZHU = ganzhiList('丙寅，辛巳，戊申，己亥。');\n"
    "const ZAOJIU = ganzhiList('丁卯，癸未，庚午，甲午，己未。');\n"
    "const ZAOQU = ganzhiList('辛未，乙未，庚子。');\n"
    "const YANGCAN = ganzhiList('甲子，丁卯，庚午，壬午，戊午。');\n"
    "const CHUCAN = ganzhiList('甲子，庚午，癸酉，庚辰，乙酉，甲午，乙巳，甲申，壬午，乙未，癸卯，丙午，丁未，戊申，甲寅，戊午。');\n")

open(P, "w", encoding="utf-8", newline="\n").write(s)
print("ok")
