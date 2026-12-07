"""B090《罗经解定》卷二 p094–p120 诸小表 录入 → JSON + 自检（一个脚本完成生成与断言）。

逐格看扫描图录入（Claude，2026-12-07；AI 录入整理；创始人 2026-12-06 授权默认审定）。
用法：python -I juan2_tables.py <输出 json 路径>
表：
  黃泉曜煞   p094 八卦黃泉曜煞方位（八純卦內三爻／外三爻納甲與標記）
  歸藏分金卦 p096 陳希夷分金法：六十甲子（透地次序）配地元歸藏卦
  四正司氣   p097 四正卦分司四時二十四氣
  正神零神   p102 十二月正神、零神
  主客氣     p106–p107 六十年主客氣立成（六氣 × 六组年支）
  分金生旺   p109–p110 分金生死旺衰剋泄立成（附上中下等第）
  盈縮龍名   p119–p120 六十龍吉凶歌 + 六十龍名（天機素書）
书印与推算不合处照书保留，脚本只打印，不改数据。
"""
import json, sys

G = "甲乙丙丁戊己庚辛壬癸"; Z = "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
# 透地次序：每支五龙，陽支甲丙戊庚壬、陰支乙丁己辛癸
TOUDI = [g + z for i, z in enumerate(Z) for g in ("甲丙戊庚壬" if i % 2 == 0 else "乙丁己辛癸")]
NAYIN = "金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水"  # 每两甲子一纳音
WX = {**dict.fromkeys("亥子", "水"), **dict.fromkeys("寅卯", "木"), **dict.fromkeys("巳午", "火"),
      **dict.fromkeys("申酉", "金"), **dict.fromkeys("辰戌丑未", "土")}
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
MU = {"水": "辰", "土": "辰", "木": "未", "火": "戌", "金": "丑"}


def ny(gz):
    return NAYIN[JZ.index(gz) // 2]


HUANGQUAN = """
乾	金	甲子 壬午 曜|甲寅 壬申 煞|甲辰 壬戌 -
坎	水	戊寅 戊申 -|戊辰 戊戌 曜墓|戊午 戊子 煞
艮	土	丙辰 丙戌 墓|丙午 丙子 煞|丙申 丙寅 曜
震	木	庚子 庚午 -|庚寅 庚申 曜|庚辰 庚戌 煞
巽	木	辛丑 辛未 墓煞|辛亥 辛巳 -|辛酉 辛卯 曜
離	火	己卯 己酉 煞|己丑 己未 -|己亥 己巳 曜
坤	土	乙未 癸丑 -|乙巳 癸亥 煞|乙卯 癸酉 曜
兌	金	丁巳 丁亥 曜|丁卯 丁酉 煞|丁丑 丁未 墓
"""

GUICANG = """
甲子頤 丙子中孚 戊子復 庚子屯 壬子謙
乙丑睽 丁丑升 己丑臨 辛丑小過 癸丑蒙
甲寅益 丙寅漸 戊寅泰 庚寅需 壬寅隨
乙卯晉 丁卯解 己卯大壯 辛卯豫 癸卯訟
甲辰蠱 丙辰革 戊辰夬 庚辰旅 壬辰師
乙巳比 丁巳小畜 己巳乾 辛巳大有 癸巳家人
甲午井 丙午咸 戊午姤 庚午鼎 壬午豐
乙未渙 丁未履 己未遯 辛未恒 癸未節
甲申同人 丙申損 戊申否 庚申巽 壬申萃
乙酉大畜 丁酉賁 己酉觀 辛酉歸妹 癸酉无妄
甲戌明夷 丙戌困 戊戌剝 庚戌艮 壬戌既濟
乙亥噬嗑 丁亥大過 己亥坤 辛亥未濟 癸亥蹇
"""
# 孟喜/京房六日七分卦氣序（中孚起冬至），用于核对
GUAQI = ("中孚 復 屯 謙 睽 升 臨 小過 蒙 益 漸 泰 需 隨 晉 解 大壯 豫 訟 蠱 革 夬 旅 師 比 小畜 乾 大有 家人 井 咸 姤 鼎 豐 "
         "渙 履 遯 恒 節 同人 損 否 巽 萃 大畜 賁 觀 歸妹 无妄 明夷 困 剝 艮 既濟 噬嗑 大過 坤 未濟 蹇 頤").split()

SIZHENG = """
坎	初六戊寅 立冬 乾|九二戊辰 小雪 亥|六三戊午 大雪 壬|六四戊申 冬至 子|九五戊戌 小寒 癸|上六戊子 大寒 丑
震	初九庚子 立春 艮|六二庚寅 雨水 寅|六三庚辰 驚蟄 甲|九四庚午 春分 卯|六五庚申 清明 乙|上六庚戌 穀雨 辰
離	初九己卯 立夏 巽|六二己丑 小滿 巳|九三己亥 芒種 丙|九四己酉 夏至 午|六五己未 小暑 丁|上九己巳 大暑 未
兌	初九丁巳 立秋 坤|九二丁卯 處暑 申|六三丁丑 白露 庚|九四丁亥 秋分 酉|九五丁酉 寒露 辛|上六丁未 霜降 戌
"""

ZHENGLING = "正寅艮甲 二卯甲乙 三辰乙巽 四巳巽丙 五午丙丁 六未丁坤 七申坤庚 八酉庚辛 九戌辛乾 十亥乾壬 十一子壬癸 十二丑癸艮"
SHAN24 = "壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥"

# 六氣：主氣、六组年支之客氣與受邪（書印）
ZHUKE = """
初	風木	子午 寒水 土|卯酉 溼土 土|寅申 君火 金|巳亥 燥金 木|辰戌 相火 金|丑未 風木 土
二	君火	子午 風木 土|卯酉 相火 金|寅申 溼土 水|巳亥 寒水 火|辰戌 燥金 木|丑未 君火 金
三	相火	子午 君火 金|卯酉 燥金 金|寅申 相火 金|巳亥 風木 金|辰戌 寒水 火|丑未 溼土 水
四	溼土	子午 溼土 水|卯酉 寒水 水|寅申 燥金 木|巳亥 君火 水|辰戌 風木 土|丑未 相火 水
五	燥金	子午 相火 金|卯酉 風木 木|寅申 寒水 火|巳亥 溼土 木|辰戌 君火 金|丑未 燥金 木
六	寒水	子午 燥金 火|卯酉 君火 火|寅申 風木 土|巳亥 相火 火|辰戌 溼土 水|丑未 寒水 火
"""
QI6 = ["風木", "君火", "溼土", "相火", "燥金", "寒水"]  # 客氣輪序
QIWX = {"風木": "木", "君火": "火", "相火": "火", "溼土": "土", "燥金": "金", "寒水": "水"}
SITIAN = {"子午": "君火", "丑未": "溼土", "寅申": "相火", "卯酉": "燥金", "辰戌": "寒水", "巳亥": "風木"}

FENJIN = """
子	甲子金泄下 丙子水旺上上 戊子火胎中下 庚子土旺上 壬子木敗中下
丑	乙丑金庫中 丁丑水衰中 己丑火泄下 辛丑土養中上 癸丑木財中下
寅	甲寅水病下 丙寅火生上上 戊寅土病下 庚寅木官中上 壬寅金絕下
卯	乙卯水死下 丁卯火沐中下 己卯土死下 辛卯木旺上上 癸卯金胎上
辰	甲辰火泄中下 丙辰土庫中 戊辰木財中下 庚辰金養上 壬辰水庫下
巳	乙巳火官中 丁巳土生中上 己巳木衰下 辛巳金生上 癸巳水財中下
午	甲午金敗下下 丙午水財上上 戊午火旺中下 庚午土胎上上 壬午木死下下
未	乙未金冠中 丁未水養中 己未火泄下 辛未土旺上 癸未木庫中下
申	甲申水生中上 丙申火病中 戊申土泄下 庚申木絕中 壬申金官中
酉	乙酉水沐下 丁酉火財中上 己酉土敗下下 辛酉木胎上上 癸酉金旺中
戌	甲戌火庫下 丙戌土冠上 戊戌木財中下 庚戌金衰中上 壬戌水冠中下
亥	乙亥火絕下 丁亥土官上 己亥木生中下 辛亥金泄中上 癸亥水官中
"""
CS = "生 沐 冠 官 旺 衰 病 死 庫 絕 胎 養".split()  # 書中以「沐」「敗」指沐浴，「庫」指墓
CS_START = {"木": "亥", "火": "寅", "金": "巳", "水": "申", "土": "申"}  # 土隨水

# 六十龍名（p120）：按甲子順序，「名」照書；丙子「氣氣」首字存疑，戊午第二字不清
LONGMING = ("天魁 金福 天仙 六秀 龍德 德化 天馬 金華 天貴 天雄 天尾 天刑 氣氣 金庫 天貴 天寶 進神 御帶 福壽 紫袍 天仙 天成 大庫 天官 "
            "退祿 遊煞 天瑞 大震 受煞 劫傷 天病 天劫 進德 天孤 遊神 死氣 五福 金印 天煞 合氣 隱濟 宮庫 助祿 天財 天慶 天運 金藏 福吉 "
            "廣相 天授 天慶 文筆 顯位 旺氣 文□ 應德 天殀 天職 印庫 主福").split()
LONGMING_ORDER = JZ  # p120 五栏各 12 龙，按六十甲子顺序：甲子…乙亥、丙子…丁亥……
# 六十龍吉凶歌（p119；「巳」據全表反推為「己」之形誤，見知識稿疑點）
JI = "丙子 庚子 壬子 乙丑 丁丑 丙寅 戊寅 癸卯 庚辰 辛巳 乙巳 壬午 丙午 甲戌 丙戌 庚戌 己酉 辛酉 癸未 丁未 己未 壬申 戊申 甲申 乙亥 丁亥 辛亥".split()
XIONG = "甲子 戊子 己丑 辛丑 庚寅 壬寅 甲寅 丁卯 辛卯 乙卯 己巳 癸巳 戊辰 丙辰 壬辰 庚午 甲午 戊午 辛未 癸酉 乙酉 丁酉 丙申 庚申 戊戌 壬戌 癸亥 己亥".split()
BAN = "癸丑 己卯 甲辰 丁巳 乙未".split()


def changsheng(wx, zhi):
    s = Z.index(CS_START[wx])
    return CS[(Z.index(zhi) - s) % 12]


def build():
    out = {}
    hq = []
    for line in HUANGQUAN.strip().splitlines():
        gua, wx, rest = line.split("\t")
        for n, cell in enumerate(rest.split("|"), 1):
            nei, wai, mark = cell.split()
            hq.append({"山": gua, "山五行": wx, "爻位": n, "內": nei, "外": wai, "書標": "" if mark == "-" else mark})
    out["黃泉曜煞"] = {"pages": "p094", "rows": hq}
    gc = [{"龍": x[:2], "卦": x[2:]} for x in GUICANG.split()]
    out["歸藏分金卦"] = {"pages": "p096", "rows": gc}
    sz = []
    for line in SIZHENG.strip().splitlines():
        gua, rest = line.split("\t")
        for cell in rest.split("|"):
            yao, qi, shan = cell.split()
            sz.append({"卦": gua, "爻": yao[:2], "納甲": yao[2:], "節氣": qi, "山": shan})
    out["四正司氣"] = {"pages": "p097", "rows": sz}
    out["正神零神"] = {"pages": "p102", "rows": [{"月": x[:-3], "正神": x[-3], "零神": x[-2:]} for x in ZHENGLING.split()]}
    zk = []
    for line in ZHUKE.strip().splitlines():
        step, zhu, rest = line.split("\t")
        for cell in rest.split("|"):
            yr, ke, xie = cell.split()
            zk.append({"氣": step, "主氣": zhu, "年支": yr, "客氣": ke, "受邪": xie})
    out["主客氣"] = {"pages": "p106–p107", "rows": zk}
    fj = []
    for line in FENJIN.strip().splitlines():
        gong, rest = line.split("\t")
        for x in rest.split():
            fj.append({"宮": gong, "分金": x[:2], "納音": x[2], "狀": x[3], "等": x[4:]})
    out["分金生旺"] = {"pages": "p109–p110", "rows": fj}
    lm = [{"龍": gz, "納音": ny(gz), "名": nm + "龍",
           "歌訣": "吉" if gz in JI else "不吉" if gz in XIONG else "半吉凶"} for gz, nm in zip(LONGMING_ORDER, LONGMING)]
    out["盈縮龍名"] = {"pages": "p119–p120", "rows": lm}
    return out


def check(out):
    p = []
    # 黃泉曜煞：内外各 3 爻 × 8 山；标记按「爻剋山=曜、山剋爻=煞、山之墓支=墓（黃泉）」推算
    rows = out["黃泉曜煞"]["rows"]; assert len(rows) == 24
    for r in rows:
        want = ""
        for gz in (r["內"], r["外"]):
            w = WX[gz[1]]
            if KE[w] == r["山五行"]: want += "曜"
            if KE[r["山五行"]] == w: want += "煞"
            if gz[1] == MU[r["山五行"]]: want += "墓"
        if set(want) != set(r["書標"]):
            p.append(f"黃泉曜煞 {r['山']}{r['爻位']}: 书={r['書標'] or '无'} 推={want or '无'}")
    # 歸藏：60 齐、透地次序、与卦气序一致（甲子頤起，随后中孚…）
    gc = out["歸藏分金卦"]["rows"]
    assert [r["龍"] for r in gc] == TOUDI and len({r["卦"] for r in gc}) == 60
    assert [r["卦"] for r in gc] == [GUAQI[-1]] + GUAQI[:-1], "歸藏卦序与卦气序不合"
    assert not {"坎", "離", "震", "兌"} & {r["卦"] for r in gc}
    # 四正：24 气、24 山齐全
    sz = out["四正司氣"]["rows"]; assert len(sz) == 24
    assert set(r["山"] for r in sz) == set(SHAN24) and len({r["節氣"] for r in sz}) == 24
    # 正神零神：零神 = 二十四山中正神左右两位
    for r in out["正神零神"]["rows"]:
        i = SHAN24.index(r["正神"])
        assert set(r["零神"]) == {SHAN24[i - 1], SHAN24[(i + 1) % 24]}, r
    # 主客氣：客氣 = 司天退二起初氣；受邪核对两种归纳
    zk = out["主客氣"]["rows"]; assert len(zk) == 36
    n1 = n2 = 0
    for r in zk:
        st = int("初二三四五六".index(r["氣"]))
        assert r["客氣"] == QI6[(QI6.index(SITIAN[r["年支"]]) - 2 + st) % 6], r
        k, m = QIWX[r["客氣"]], QIWX[r["主氣"]]
        simple = KE[k]  # 归纳一：客氣所剋者受邪
        if KE[k] == m: rule2 = m        # 归纳二：客剋主→主受邪
        elif KE[m] == k: rule2 = k      # 主剋客→客受邪
        elif SHENG[m] == k: rule2 = KE[k]  # 主生客→客所剋者
        else: rule2 = KE[m]             # 客生主或比和→主所剋者
        n1 += simple == r["受邪"]; n2 += rule2 == r["受邪"]
        if rule2 != r["受邪"]:
            p.append(f"主客氣 {r['氣']}氣 {r['年支']}: 书受邪={r['受邪']} 归纳二={rule2} 归纳一={simple}")
    p.append(f"主客氣 受邪相符：归纳一（客剋）{n1}/36，归纳二（主客生剋）{n2}/36")
    # 分金生旺：60 齐、纳音无误；狀与十二长生/生剋对照
    fj = out["分金生旺"]["rows"]; assert sorted(r["分金"] for r in fj) == sorted(JZ)
    cnt = {"長生": 0, "生剋": 0, "皆非": 0}
    for r in fj:
        assert r["納音"] == ny(r["分金"]), r
        cs = changsheng(r["納音"], r["宮"])
        cs = {"沐": "沐敗", "庫": "庫"}.get(cs, cs)
        gw = WX[r["宮"]]; w = r["納音"]
        sk = "泄" if SHENG[w] == gw else "財" if KE[w] == gw else "官" if KE[gw] == w else "生" if SHENG[gw] == w else "旺"
        if r["狀"] in cs: cnt["長生"] += 1
        elif r["狀"] == sk: cnt["生剋"] += 1
        else:
            cnt["皆非"] += 1; p.append(f"分金生旺 {r['分金']}在{r['宮']}: 书={r['狀']} 長生={cs} 生剋={sk}")
    p.append(f"分金生旺 狀：合十二長生 {cnt['長生']}，合宮支生剋 {cnt['生剋']}，皆非 {cnt['皆非']}")
    # 盈縮龍名：60 齐，吉 27、不吉 28、半 5
    lm = out["盈縮龍名"]["rows"]; assert sorted(r["龍"] for r in lm) == sorted(JZ)
    assert len(JI) == 27 and len(XIONG) == 28 and len(BAN) == 5 and set(JI) | set(XIONG) | set(BAN) == set(JZ)
    return p


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    out = build()
    probs = check(out)
    doc = {"source": {"書名": "羅經解定", "版本": "上海文明書局印行 石印本（扫描 PDF）", "台賬": "B090"},
           "pages": "PDF p094–p120（卷二版心 二八–五四）",
           "note": "卷二诸小表逐格看图录入；书印照录，自检结果见 juan2_tables.py 输出与知识稿疑点。AI 录入整理；创始人 2026-12-06 授权默认审定。",
           "tables": out}
    with open(sys.argv[1], "w", encoding="utf-8") as fp:
        json.dump(doc, fp, ensure_ascii=False, indent=1)
    for x in probs:
        print(x)
    print("ok", {k: len(v["rows"]) for k, v in out.items()})


if __name__ == "__main__":
    main()
