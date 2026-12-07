P = r"D:\Wengua_Huangli\apps\huangli\server\yuxiaji.ts"
s = open(P, encoding="utf-8").read()

def rep(old, new, n=1):
    global s
    assert s.count(old) == n, (s.count(old), old[:80])
    s = s.replace(old, new)

# header
rep(" * yuxiaji-compat@1.7.0（2026-12-06，创始人裁决 ZHENGLI R11）：天贼改用通书排法（正月辰……），影响动土、上梁、安葬、分家、伐木。\n",
    " * yuxiaji-compat@1.7.0（2026-12-06，创始人裁决 ZHENGLI R11）：天贼改用通书排法（正月辰……），影响动土、上梁、安葬、分家、伐木。\n"
    " * yuxiaji-compat@1.8.0（2026-12-06，创始人「按建议执行」ZHENGLI 第六节；记录 R-YXJ-180-001）：\n"
    " *   R18 门光星大月「十一」认作「十二」；R22 纳猫「乙辰」认作「乙丑」；\n"
    " *   R20 安葬补判原文所列重丧、重复（巳亥）、天罡、河魁、阴错、阳错；\n"
    " *   R26 补判原文已列而未判的忌项：裁衣天贼火星、上梁伐木入学正四废、动土开池塘土瘟、开池塘魁罡。\n"
    " *   另只加提醒（不降级）：R19 十恶异文、R23 婚嫁本命三杀三刑回头贡杀、R24 官修删大利月、R25 嫁娶周堂与俗忌、R27 入宅归忌往亡、R28 安门债木日。\n")

# R22: 乙辰→乙丑 in ganzhiList
rep(".replace(/王午/g, '壬午');", ".replace(/王午/g, '壬午').replace(/乙辰/g, '乙丑');")
rep("    // 原文「乙辰」不成立，未收。\n", "    // 原文「乙辰」不成立；1.8.0 起认作「乙丑」（ZHENGLI R22：《永吉通书》纳猫吉日作乙丑）。\n")
rep("listQuote: '甲子，丙午，丙辰，壬午，庚午，壬子（原文另有「乙辰」，不成立）。宜天德、月德、生气日。忌飞廉日。',",
    "listQuote: '甲子，乙丑（原文作「乙辰」，据《永吉通书》认作乙丑），丙午，丙辰，壬午，庚午，壬子。宜天德、月德、生气日。忌飞廉日。',")

# R18
rep("/** 门光星（农历日）。原文大月一行误作「六月」，与下文「小月」对举，校作大月。 */\nconst MENGUANG_BIG = [1, 2, 3, 7, 8, 11, 13, 14, 18, 19, 20, 24, 25, 29, 30];",
    "/**\n * 门光星（农历日）。原文大月一行误作「六月」，与下文「小月」对举，校作大月。\n"
    " * 原文「初八十一」缺逗号；1.8.0 起认作「初八、十二」（ZHENGLI R18：《剋择讲义》门光星诗推法与定局、《永吉通书》吉凶图均为大月初九至十一凶、十二吉）。\n */\n"
    "const MENGUANG_BIG = [1, 2, 3, 7, 8, 12, 13, 14, 18, 19, 20, 24, 25, 29, 30];")

# new tables after TIANZEI
rep("const TIANZEI: Record<string, string> = { 寅: '辰', 卯: '酉', 辰: '寅', 巳: '未', 午: '子', 未: '巳', 申: '戌', 酉: '卯', 戌: '申', 亥: '丑', 子: '午', 丑: '亥' };\n",
    "const TIANZEI: Record<string, string> = { 寅: '辰', 卯: '酉', 辰: '寅', 巳: '未', 午: '子', 未: '巳', 申: '戌', 酉: '卯', 戌: '申', 亥: '丑', 子: '午', 丑: '亥' };\n"
    "// ---- 1.8.0（ZHENGLI R20、R26）：原文已列的忌项，推法取多书一致者。\n"
    "/** 正四废（按节气季）：春庚申辛酉、夏壬子癸亥、秋甲寅乙卯、冬丙午丁巳（《永吉通书》《剋择讲义》《董公》一致）。 */\n"
    "const SIFEI = ['庚申辛酉', '壬子癸亥', '甲寅乙卯', '丙午丁巳'];\n"
    "const isSiFei = (f: DayFacts) => SIFEI[Math.floor((f.monthNo - 1) / 3)].includes(f.ganzhi);\n"
    "/** 土瘟（节气月→日支）：正辰、二巳……十二卯（《永吉通书》卷十、《剋择讲义》动土忌例一致）。 */\n"
    "const tuWen = (f: DayFacts) => ZHI[(f.monthNo + 3) % 12];\n"
    "/** 天罡、河魁（节气月→日支；《永吉通书》嫁娶凶日表，与《协纪》同）。 */\n"
    "const TIANGANG = '巳子未寅酉辰亥午丑申卯戌';\n"
    "const HEKUI = '亥午丑申卯戌巳子未寅酉辰';\n"
    "const kuiGang = (f: DayFacts) => (TIANGANG[f.monthNo - 1] === f.zhi ? '天罡' : HEKUI[f.monthNo - 1] === f.zhi ? '河魁' : null);\n"
    "/** 阳错、阴错（节气月→日干支；《永吉通书》嫁娶凶日表，与《协纪》同）。 */\n"
    "const YANGCUO = ['甲寅', '乙卯', '甲辰', '丁巳', '丙午', '丁未', '庚申', '辛酉', '庚戌', '癸亥', '壬子', '癸丑'];\n"
    "const YINCUO = ['庚戌', '辛酉', '庚申', '丁未', '丙午', '丁巳', '甲辰', '乙卯', '甲寅', '癸丑', '壬子', '癸亥'];\n"
    "/** 重丧（节气月→日干）：正甲二乙三戊四丙五丁六己七庚八辛九戊十壬十一癸十二己（《永吉通书》卷十三、《剋择讲义》三表一致）。 */\n"
    "const ZHONGSANG = '甲乙戊丙丁己庚辛戊壬癸己';\n"
    "/** 归忌（正丑二寅三子，三月一轮）、往亡（正寅二巳三申……）：入宅提醒用（ZHENGLI R27）。 */\n"
    "const GUIJI = '丑寅子';\n"
    "const WANGWANG = '寅巳申亥卯午酉子辰未戌丑';\n")

# R26 caiyi
rep("    extraJi: (f) => (isLongShort(f) ? '长短星日：忌裁衣' : null),\n  },",
    "    extraJi: (f) => [\n"
    "      isLongShort(f) && '长短星日：忌裁衣',\n"
    "      TIANZEI[f.monthZhi] === f.zhi && '天贼日：《合帐裁衣吉日》所忌（排法据通书）',\n"
    "      isHuoxing(f) && '火星日：《合帐裁衣吉日》所忌',\n"
    "    ].filter((x): x is string => !!x),\n  },")

# R26 ruxue
rep("    extraJi: (f) => (['乙丑', '丙寅', '辛未'].includes(f.ganzhi) ? '先贤死葬日（孔子乙丑日死、葬；仓颉丙寅日死、辛未日葬）：忌入学求师' : null),",
    "    extraJi: (f) => [\n"
    "      ['乙丑', '丙寅', '辛未'].includes(f.ganzhi) && '先贤死葬日（孔子乙丑日死、葬；仓颉丙寅日死、辛未日葬）：忌入学求师',\n"
    "      isSiFei(f) && `正四废日（${f.ganzhi}）：《入学吉日》所忌四废日`,\n"
    "    ].filter((x): x is string => !!x),")

# R26 dongtu 土瘟
rep("      if (f.tuWang) out.push('土王用事后（至四立前一日）：忌兴造动土（《协纪辨方书》卷十）');\n",
    "      if (f.tuWang) out.push('土王用事后（至四立前一日）：忌兴造动土（《协纪辨方书》卷十）');\n"
    "      if (tuWen(f) === f.zhi) out.push('土瘟日：《动土开基吉日》所忌（推法据《永吉通书》《剋择讲义》）');\n")

# R26 shangliang 四正废
rep("      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：「定磉」所忌天地贼（排法据通书）');\n",
    "      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：「定磉」所忌天地贼（排法据通书）');\n"
    "      if (isSiFei(f)) out.push(`正四废日（${f.ganzhi}）：「定磉」所忌四正废`);\n")

# R26 famu
rep("      if (isHuoxing(f)) out.push('火星日：《入山伐木吉日》所忌');\n",
    "      if (isHuoxing(f)) out.push('火星日：《入山伐木吉日》所忌');\n"
    "      if (isSiFei(f)) out.push(`正四废日（${f.ganzhi}）：《入山伐木吉日》所忌`);\n")

# R26 kaitang
rep("    extraJi: (f) => (TIANBAIKONG.includes(f.lunarDay) ? `天百空亡（${LUNAR_DAY[f.lunarDay]}）：开凿池塘所忌` : null),",
    "    extraJi: (f) => {\n"
    "      const kg = kuiGang(f);\n"
    "      return [\n"
    "        TIANBAIKONG.includes(f.lunarDay) && `天百空亡（${LUNAR_DAY[f.lunarDay]}）：开凿池塘所忌`,\n"
    "        kg && `${kg}日（魁罡）：开凿池塘所忌`,\n"
    "        tuWen(f) === f.zhi && '土瘟日：开凿池塘所忌（推法据《永吉通书》《剋择讲义》）',\n"
    "      ].filter((x): x is string => !!x);\n"
    "    },")

# R20 anzang
rep("      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：《安葬吉日》所忌（排法据通书）');\n      const sp = suiPo(f);",
    "      if (TIANZEI[f.monthZhi] === f.zhi) out.push('天贼日：《安葬吉日》所忌（排法据通书）');\n"
    "      if (ZHONGSANG[f.monthNo - 1] === f.gan) out.push(`重丧日（${MONTH_CN[f.monthNo]}月${f.gan}日）：《安葬吉日》所忌`);\n"
    "      if (f.zhi === '巳' || f.zhi === '亥') out.push(`重复日（天地重复，每月巳、亥日）：《安葬吉日》所忌`);\n"
    "      const kg = kuiGang(f);\n"
    "      if (kg) out.push(`${kg}日：《安葬吉日》所忌`);\n"
    "      if (YANGCUO[f.monthNo - 1] === f.ganzhi) out.push('阳错日：《安葬吉日》所忌');\n"
    "      if (YINCUO[f.monthNo - 1] === f.ganzhi) out.push('阴错日：《安葬吉日》所忌');\n"
    "      const sp = suiPo(f);")
rep("'重丧、重复、阴错阳错、土禁尚未计入，请师傅复核'],",
    "'勾绞、土禁、八座冰消尚未计入，请师傅复核'],")

# R27 banjia notes
rep("    listQuote: '甲子，乙丑，丙寅，戊辰，庚午，丁丑，戊寅，乙酉，庚寅，壬辰，癸巳，乙未，壬寅，癸卯，甲辰，丙午，辛亥，癸丑，丙辰，丁巳，壬戌。',\n  },",
    "    listQuote: '甲子，乙丑，丙寅，戊辰，庚午，丁丑，戊寅，乙酉，庚寅，壬辰，癸巳，乙未，壬寅，癸卯，甲辰，丙午，辛亥，癸丑，丙辰，丁巳，壬戌。',\n"
    "    // ZHENGLI R27（1.8.0）：《玉匣记》入宅无宜忌文字，只加提醒，不降级。\n"
    "    notes: (f) => [\n"
    "      GUIJI[(f.monthNo - 1) % 3] === f.zhi && '归忌日：《协纪》《象吉通书》《永吉通书》《剋择讲义》均忌入宅、移徙；本口径从《玉匣记》，只作提醒',\n"
    "      WANGWANG[f.monthNo - 1] === f.zhi && '往亡日：《协纪》《永吉通书》《剋择讲义》均忌入宅、移徙；本口径从《玉匣记》，只作提醒',\n"
    "    ].filter((x): x is string => !!x),\n  },")

# R28 anmen notes
rep("    notes: (f) => [`${['', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬', '冬', '冬'][f.monthNo]}不作${['', '东', '东', '东', '南', '南', '南', '西', '西', '西', '北', '北', '北'][f.monthNo]}门`],",
    "    notes: (f) => [\n"
    "      `${['', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬', '冬', '冬'][f.monthNo]}不作${['', '东', '东', '东', '南', '南', '南', '西', '西', '西', '北', '北', '北'][f.monthNo]}门`,\n"
    "      // ZHENGLI R28（1.8.0）：安门周堂债木日，只作提醒。\n"
    "      (f.lunarMonthDays === 30 ? [3, 11, 19, 27] : [2, 10, 18, 26]).includes(f.lunarDay) &&\n"
    "        '安门周堂值「债木」：《剋择讲义》《永吉通书》（债不星日）均忌安门；本口径从《玉匣记》门光星，只作提醒',\n"
    "    ].filter((x): x is string => !!x),")

# R19 十恶 note
rep("  if (SHIE[group][f.monthNo]?.includes(f.ganzhi)) out.push({ name: '十恶大败日', quote: '十干无禄……人依禄养生，禄空何以养命？所以谓「十恶大败」。百事忌。' });",
    "  if (SHIE[group][f.monthNo]?.includes(f.ganzhi)) {\n"
    "    // ZHENGLI R19（1.8.0）：只加注异文，判定从《玉匣记》。\n"
    "    const alt = group === '甲己' && f.monthNo === 12 ? '（《元经》（见《永吉通书》）与《董公选择日要览》作十一月丁亥；本口径从《玉匣记》作十二月。）' : '';\n"
    "    out.push({ name: '十恶大败日', quote: `十干无禄……人依禄养生，禄空何以养命？所以谓「十恶大败」。百事忌。${alt}` });\n"
    "  }")

# marriage R23/R24/R25
rep("  const star = jiuxing(f);\n  if (!star.good) ji.push(`九星值${star.star}：${star.text}`);",
    "  // ZHENGLI R23（1.8.0）：闽台通书（《剋择讲义》）本命三杀、三刑、回头贡杀，只作提醒。\n"
    "  const yz = [f.yearZhi, f.monthZhi, f.zhi];\n"
    "  for (const [who, z] of [['女方', c.bride], ['男方', c.groom]] as const) {\n"
    "    if (SANSHA[z] === f.zhi) cautions.push(`${f.zhi}日为${who}本命（属${ANIMAL[z]}）三杀：《剋择讲义》列为大忌；本口径从《玉匣记》，只作提醒`);\n"
    "    if (SANXING[z].includes(f.zhi)) cautions.push(`${f.zhi}日与${who}本命（属${ANIMAL[z]}）相刑：《剋择讲义》称有三合、六合、贵人可化`);\n"
    "    const hit = HUITOU[z];\n"
    "    if (hit) {\n"
    "      const have = [...hit].filter((x) => yz.includes(x));\n"
    "      if (have.length === 3) cautions.push(`年月日三合${hit}全，犯${who}本命（属${ANIMAL[z]}）回头贡杀：《剋择讲义》称大凶不能制化`);\n"
    "      else if (have.length === 2) cautions.push(`年月日已有${have.join('')}，${who}属${ANIMAL[z]}：时辰勿取${[...hit].find((x) => !yz.includes(x))}时（回头贡杀，《剋择讲义》）`);\n"
    "    }\n"
    "  }\n"
    "  // ZHENGLI R25（1.8.0）：嫁娶周堂与俗忌，《剋择讲义》列为嫁娶忌，官修不忌；只作提醒。\n"
    "  if ([1, 7, 9, 15, 17, 23, 25].includes(f.lunarDay)) cautions.push(`农历${LUNAR_DAY[f.lunarDay]}周堂值夫或值妇：《剋择讲义》《永吉通书》忌嫁娶（官修已删周堂）`);\n"
    "  const m = f.monthNo - 1;\n"
    "  const folk: [string, boolean][] = [\n"
    "    ['月厌（有翁则忌）', '戌酉申未午巳辰卯寅丑子亥'[m] === f.zhi],\n"
    "    ['厌对（有姑则忌）', '辰卯寅丑子亥戌酉申未午巳'[m] === f.zhi],\n"
    "    ['往亡', WANGWANG[m] === f.zhi],\n"
    "    ['归忌', GUIJI[m % 3] === f.zhi],\n"
    "    ['受死', '戌辰亥巳子午丑未寅申卯酉'[m] === f.zhi],\n"
    "    ['披麻', '子酉午卯'[m % 4] === f.zhi],\n"
    "    ['红纱', '酉巳丑'[m % 3] === f.zhi],\n"
    "  ];\n"
    "  for (const [name, on] of folk) if (on) cautions.push(`${name}日：《剋择讲义》列为嫁娶忌（官修不忌）`);\n"
    "  // ZHENGLI R24（1.8.0）：大利月出《玉匣记》，官修已删，只作说明。\n"
    "  cautions.push('女命行嫁大利月出《玉匣记》；官修《协纪辨方书》与胡晖《选择求真》（引乾隆钦天监奏）以大利月、周堂为不经，已删');\n"
    "  const star = jiuxing(f);\n  if (!star.good) ji.push(`九星值${star.star}：${star.text}`);")

rep("const step = (z: string, n: number) => ZHI[(ZHI.indexOf(z) + n + 120) % 12];\n",
    "const step = (z: string, n: number) => ZHI[(ZHI.indexOf(z) + n + 120) % 12];\n"
    "/** 本命三杀（申子辰命杀未……）、三刑（《剋择讲义》嫁娶便例要诀表，上册书页 78）、回头贡杀（辰戌丑未命忌三合全）。 */\n"
    "const SANSHA: Record<string, string> = { 申: '未', 子: '未', 辰: '未', 巳: '辰', 酉: '辰', 丑: '辰', 寅: '丑', 午: '丑', 戌: '丑', 亥: '戌', 卯: '戌', 未: '戌' };\n"
    "const SANXING: Record<string, string> = { 子: '卯', 丑: '戌', 寅: '巳', 卯: '子', 辰: '辰', 巳: '申寅', 午: '午', 未: '戌', 申: '巳', 酉: '酉', 戌: '未', 亥: '亥' };\n"
    "const HUITOU: Record<string, string> = { 丑: '寅午戌', 辰: '巳酉丑', 未: '申子辰', 戌: '亥卯未' };\n")

open(P, "w", encoding="utf-8", newline="\n").write(s)
print("patched")
