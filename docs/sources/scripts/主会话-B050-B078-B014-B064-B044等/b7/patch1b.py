p = r'D:\Wengua_Huangli\apps\huangli\server\yuxiaji.ts'
s = open(p, encoding='utf-8').read()


def sub(o, n, count=1):
    global s
    assert s.count(o) == count, (o[:80], s.count(o))
    s = s.replace(o, n)


# D2 栽种：第二个「乙亥」按干支序校作「己亥」（ZHENGLI 11.1 D2）
o = '丙申，戊戌，乙亥，庚子，辛丑，壬寅，癸卯，甲辰，丙午'
sub(o, '丙申，戊戌，己亥，庚子，辛丑，壬寅，癸卯，甲辰，丙午')
sub("    id: 'zaizhong', label: '栽种', section: '耕种吉日',\n",
    "    id: 'zaizhong', label: '栽种', section: '耕种吉日',\n    // 1.11.0（ZHENGLI 11.1 D2）：原文「乙亥」重出，第二处在戊戌与庚子之间，按干支序认作「己亥」（同「壬成→壬戌」之例；《永吉通书》种植吉日有己亥）。\n")

# D1 开池塘补判死气（《玉匣记》原文所列）
sub("        tuWen(f) === f.zhi && '土瘟日：开凿池塘所忌（推法据《永吉通书》《剋择讲义》）',\n      ].filter((x): x is string => !!x);\n    },\n  },\n  {\n    id: 'famu'",
    "        tuWen(f) === f.zhi && '土瘟日：开凿池塘所忌（推法据《永吉通书》《剋择讲义》）',\n        // 1.11.0（ZHENGLI 11.1 D1）：原文已列死气，先前漏算；死气正月午起顺行（《永吉通书》《鳌头通书》同）。\n        step(f.monthZhi, 4) === f.zhi && '死气日：开凿池塘所忌',\n      ].filter((x): x is string => !!x);\n    },\n  },\n  {\n    id: 'famu'")

# D3 动土补判天转、地转；D7 动土癸未提醒
sub("      if (tuWen(f) === f.zhi) out.push('土瘟日：《动土开基吉日》所忌（推法据《永吉通书》《剋择讲义》）');\n      return out;",
    "      if (tuWen(f) === f.zhi) out.push('土瘟日：《动土开基吉日》所忌（推法据《永吉通书》《剋择讲义》）');\n      // 1.11.0（ZHENGLI 11.1 D3）：原文「天地转杀」；天转、地转日据《永吉通书》《鳌头通书》《六壬大全》三书一致。\n      const zz = ZHUAN_SHA[jiOf(f)];\n      if (zz.includes(f.ganzhi)) out.push(`${zz[0] === f.ganzhi ? '天转' : '地转'}日（${f.ganzhi}）：动土所忌（天地转杀）`);\n      return out;")
sub("      ZHONG_YOU.includes(f.ganzhi) && `${f.ganzhi}日：太岁神煞出游到中宫（戊子至壬辰五日），不宜修中宫（《选择求真》；已出火移居者不拘）`,\n    ].filter((x): x is string => !!x),",
    "      ZHONG_YOU.includes(f.ganzhi) && `${f.ganzhi}日：太岁神煞出游到中宫（戊子至壬辰五日），不宜修中宫（《选择求真》；已出火移居者不拘）`,\n      f.ganzhi === '癸未' && '癸未日：《永吉通书》称土公死日，忌动土（一书之说，只作提醒）',\n    ].filter((x): x is string => !!x),")
sub("const jiOf = (f: DayFacts) => Math.floor((f.monthNo - 1) / 3);\n",
    "const jiOf = (f: DayFacts) => Math.floor((f.monthNo - 1) / 3);\n/** 天转、地转日（按季，春夏秋冬）：《永吉通书》《鳌头通书》《六壬大全》同。 */\nconst ZHUAN_SHA = [['乙卯', '辛卯'], ['丙午', '戊午'], ['辛酉', '癸酉'], ['壬子', '丙子']];\n/** 斧头杀（按季）：《鳌头通书》春辰夏未秋酉冬子。 */\nconst FUTOU = '辰未酉子';\n")

# D4 出行提醒往亡、归忌
sub("    extraJi: (f) => (f.zhi === '巳' ? '彭祖百忌：巳不远行，财物伏藏' : f.zhi === '申' ? '四逆日：申不行' : null),\n  },",
    "    extraJi: (f) => (f.zhi === '巳' ? '彭祖百忌：巳不远行，财物伏藏' : f.zhi === '申' ? '四逆日：申不行' : null),\n    // 1.11.0（ZHENGLI 11.1 D4）：《玉匣记》出行原文无往亡、归忌，只作提醒。\n    notes: (f) => [\n      WANGWANG[f.monthNo - 1] === f.zhi && '往亡日：《协纪辨方书》《永吉通书》均忌远行；本口径从《玉匣记》，只作提醒',\n      GUIJI[(f.monthNo - 1) % 3] === f.zhi && '归忌日：《协纪辨方书》忌远回、归家；本口径从《玉匣记》，只作提醒',\n    ].filter((x): x is string => !!x),\n  },")

# D5 乘船：危日改为忌，触水龙提醒
sub("    id: 'xingchuan', label: '乘船出行', section: '行船吉日', yi: '成开满', ji: '破',",
    "    // 1.11.0（ZHENGLI 11.1 D5）：危日入忌（建除歌「危……不利行船」，《永吉通书》《鳌头通书》同）。\n    id: 'xingchuan', label: '乘船出行', section: '行船吉日', yi: '成开满', ji: '破危',")
sub("      if (ls && (ls.includes(f.lunarDay) || (ls.includes(0) && f.lunarDay === f.lunarMonthDays))) out.push(`龙神会日（${LUNAR_DAY[f.lunarDay]}）：忌行船`);\n      return out;\n    },\n  },",
    "      if (ls && (ls.includes(f.lunarDay) || (ls.includes(0) && f.lunarDay === f.lunarMonthDays))) out.push(`龙神会日（${LUNAR_DAY[f.lunarDay]}）：忌行船`);\n      return out;\n    },\n    notes: (f) => [\n      ['丙子', '癸丑', '癸未'].includes(f.ganzhi) && '触水龙日：《永吉通书》《鳌头通书》忌行船（只作提醒）',\n      '江河离、河伯死日：《永吉通书》《鳌头通书》另忌，未计',\n    ].filter((x): x is string => !!x),\n  },")

# D7 斩草破土提醒
sub("    listQuote: '逐月斩草破土吉日（正月：丁卯，壬午，庚午；二月：庚午，壬午，甲午，丙午……）。",
    "    // 1.11.0（ZHENGLI 11.1 D7）：《永吉通书》另忌土府、土符、土王用事后戊己，只作提醒。\n    notes: (f) => [\n      f.jianchu === '建' && '土府日（月建）：《永吉通书》斩草破土另忌（只作提醒）',\n      TUFU[f.monthZhi] === f.zhi && '土符日：《永吉通书》斩草破土另忌（只作提醒）',\n      f.tuWang && '戊己'.includes(f.gan) && '土王用事后戊己日：《永吉通书》斩草破土另忌（只作提醒）',\n    ].filter((x): x is string => !!x),\n    listQuote: '逐月斩草破土吉日（正月：丁卯，壬午，庚午；二月：庚午，壬午，甲午，丙午……）。")

# D8 订婚、裁衣、安床：四离四绝提醒
LIJUE = "    notes: (f) => (f.siLiJue ? [`${f.siLiJue}：《剋择讲义》列为大忌；本口径从《玉匣记》，只作提醒`] : []),\n"
sub("    listQuote: '丙寅，丁卯，戊寅，己卯，丙戌，戊子，壬辰，癸巳，壬寅，癸卯，丙午，丁未，壬子，甲寅，乙卯，丁巳，戊午，己未。忌建、破、魁星、勾绞日，宜黄道、三合、定、成等日。',\n",
    "    listQuote: '丙寅，丁卯，戊寅，己卯，丙戌，戊子，壬辰，癸巳，壬寅，癸卯，丙午，丁未，壬子，甲寅，乙卯，丁巳，戊午，己未。忌建、破、魁星、勾绞日，宜黄道、三合、定、成等日。',\n" + LIJUE)
sub("      isHuoxing(f) && '火星日：《合帐裁衣吉日》所忌',\n    ].filter((x): x is string => !!x),\n",
    "      isHuoxing(f) && '火星日：《合帐裁衣吉日》所忌',\n    ].filter((x): x is string => !!x),\n" + LIJUE)
sub("    listQuote: '甲子，乙丑，丙寅，丁卯，己巳……己未，辛酉，壬戌。宜开、危日。忌建、破、平、收日，及申日。',\n",
    "    listQuote: '甲子，乙丑，丙寅，丁卯，己巳……己未，辛酉，壬戌。宜开、危日。忌建、破、平、收日，及申日。',\n" + LIJUE)

# D9 仓库甲日、牛栏癸未
sub("    listQuote: '春季：己巳，丁巳，丁未。夏季：己巳，甲午。秋季：乙亥，壬午。冬季：辛未，庚寅，壬辰，乙未，乙亥，丙辰。宜成、开日。附修仓库吉日：甲子，乙丑，丙寅，丁卯，壬午，甲午，乙未。宜满日。',\n",
    "    listQuote: '春季：己巳，丁巳，丁未。夏季：己巳，甲午。秋季：乙亥，壬午。冬季：辛未，庚寅，壬辰，乙未，乙亥，丙辰。宜成、开日。附修仓库吉日：甲子，乙丑，丙寅，丁卯，壬午，甲午，乙未。宜满日。',\n    notes: (f) => (f.gan === '甲' ? ['彭祖百忌：甲不开仓，财物耗散（《永吉通书》入仓亦引；只作提醒）'] : []),\n")
sub("    listQuote: '甲子，己巳，庚午，甲戌，乙亥，丙子，庚辰，壬午，癸未，庚寅，庚子。《牛黄经》又有四吉日：戊辰，戊午，己未，辛酉。',\n",
    "    listQuote: '甲子，己巳，庚午，甲戌，乙亥，丙子，庚辰，壬午，癸未，庚寅，庚子。《牛黄经》又有四吉日：戊辰，戊午，己未，辛酉。',\n    notes: (f) => (f.gan === '癸' ? ['《永吉通书》称作牛栏「癸日不用」，与本表癸未相悖；本口径从《玉匣记》'] : []),\n")

# D10 合寿木、起工架马提醒
sub("      '合寿木以正四废、傍四废、空亡为吉，与他事相反；大小空亡、通天窍未计',\n",
    "      '合寿木以正四废、傍四废、空亡为吉，与他事相反；大小空亡、通天窍未计',\n      ...(SHOUSI[f.monthNo - 1] === f.zhi ? ['受死日：合寿木所忌（原文列）'] : []),\n")
sub("      '荒芜、灭没、赤口、大小空亡、斧头杀、木马杀、刀砧杀未计，请师傅复核',\n",
    "      '荒芜、灭没、赤口、大小空亡、木马杀、刀砧杀未计（刀砧杀有每季一支、两支两说），请师傅复核',\n      ...(FUTOU[jiOf(f)] === f.zhi ? [`斧头杀日（${'春夏秋冬'[jiOf(f)]}${f.zhi}）：起工架马所忌（《鳌头通书》推法）`] : []),\n")

# N1 除白蚁说明
sub("'酉亥'.includes(f.zhi) ? `${f.zhi}日木气死绝，治白蚁所宜`",
    "'酉亥'.includes(f.zhi) ? `${f.zhi}日火之死绝（白蚁属火），治白蚁所宜`")
sub("或酉亥日亦可（木气死绝之日）。塞鼠穴", "或酉亥日亦可（白蚁属火，酉亥为火之死绝）。塞鼠穴")

# N9 造船：验船宜伏断
sub("      '新船下水：《选择求真》宜天德、月德、天月德合，要安平、定、成日，忌触水龙；与出行同',\n",
    "      '新船下水：《选择求真》宜天德、月德、天月德合，要安平、定、成日，忌触水龙；与出行同',\n      ...(isFuduan(f) ? ['《永吉通书》「验船日」（试水）反宜伏断，与成造船只不同事'] : []),\n")

# N3 红纱只忌季月丑日；N7 嫁娶俗忌；N8 天罡河魁、阴阳错
sub("    ['红纱', '酉巳丑'[m % 3] === f.zhi],\n  ];",
    "    // 1.11.0（ZHENGLI 11.2 N3）：《剋择讲义》红纱只忌季月丑日。\n    ['红纱', m % 3 === 2 && f.zhi === '丑'],\n    // 1.11.0（N7、N8）：《剋择讲义》《永吉通书》所列嫁娶俗忌，只作提醒。\n    ['八节当日', ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'].includes(f.jieqi)],\n    ['正四废', isSiFei(f)],\n    ['正天狗', (f.monthNo === 7 && f.zhi === '戌') || (f.monthNo === 11 && f.zhi === '寅')],\n    ['横天朱雀（初一）', f.lunarDay === 1],\n    ['天罡河魁', !!kuiGang(f)],\n    ['阳错', YANGCUO[m] === f.ganzhi],\n    ['阴错', YINCUO[m] === f.ganzhi],\n  ];")

# N5 戌命三刑另说丑未
sub("    if (SANXING[z].includes(f.zhi)) cautions.push(`${f.zhi}日与${who}本命（属${ANIMAL[z]}）相刑：《剋择讲义》称有三合、六合、贵人可化`);",
    "    if (SANXING[z].includes(f.zhi)) cautions.push(`${f.zhi}日与${who}本命（属${ANIMAL[z]}）相刑：《剋择讲义》称有三合、六合、贵人可化`);\n    else if (z === '戌' && f.zhi === '丑') cautions.push(`丑日：《剋择讲义》多处作戌刑丑未（通行戌只刑未），${who}属狗，并列两说`);")

open(p, 'w', encoding='utf-8').write(s)
print('ok')
