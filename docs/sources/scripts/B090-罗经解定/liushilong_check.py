"""B090 六十龍立成 自检：格数齐全 + 按书中所述推法重算，列出与书印不符之格。

用法：python -I liushilong_check.py <B090-六十龍立成.json>
推法（据 p081 图例、p083 表头、p090 说明归纳）：
- 九宫排六十甲子：甲子起于「局」数之宫，陽遁顺（1→9）、陰遁逆，逐位一干支，宫数含中五。
- 三奇：六儀戊己庚辛壬癸、三奇丁丙乙接排，即乙在第 9 位、丙第 8、丁第 7。
- 子父財官：取本卦京房八宫之宫五行，按納甲六爻干支定六親（去兄），各干支所落宫数。
- 祿馬貴人：本龍天干起五子遁（甲己甲子、乙庚丙子、丙辛戊子、丁壬庚子、戊癸壬子），
  取祿支（天干之祿）、馬支（本龍地支三合之驛馬）、貴人二支所遁得之干支，查其落宫。
中五：书中或印「中/五」，或寄坤印「二」，两者都算相符（另计数）。
断言失败 = 录入缺格；推算不符只打印（照书保留，作疑点）。
"""
import json, sys

G = "甲乙丙丁戊己庚辛壬癸"; Z = "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
NUM = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "中": 5, "六": 6, "七": 7, "八": 8, "九": 9}
YANG = set("冬至 小寒 大寒 立春 雨水 驚蟄 春分 清明 穀雨 立夏 小滿 芒種".split())
NAJIA = {"乾": ("甲子 甲寅 甲辰", "壬午 壬申 壬戌"), "坤": ("乙未 乙巳 乙卯", "癸丑 癸亥 癸酉"),
         "震": ("庚子 庚寅 庚辰", "庚午 庚申 庚戌"), "巽": ("辛丑 辛亥 辛酉", "辛未 辛巳 辛卯"),
         "坎": ("戊寅 戊辰 戊午", "戊申 戊戌 戊子"), "離": ("己卯 己丑 己亥", "己酉 己未 己巳"),
         "艮": ("丙辰 丙午 丙申", "丙戌 丙子 丙寅"), "兌": ("丁巳 丁卯 丁丑", "丁亥 丁酉 丁未")}
GUA = {"坎": "坎坎", "困": "坎兌", "師": "坎坤", "蒙": "坎艮", "解": "坎震", "渙": "坎巽", "未濟": "坎離",
       "遯": "艮乾", "漸": "艮巽", "艮": "艮艮", "小過": "艮震", "謙": "艮坤", "旅": "艮離",
       "无妄": "震乾", "頤": "震艮", "隨": "震兌", "噬嗑": "震離", "震": "震震", "屯": "震坎", "復": "震坤",
       "姤": "巽乾", "巽": "巽巽", "升": "巽坤", "鼎": "巽離", "大過": "巽兌", "恒": "巽震", "蠱": "巽艮",
       "豐": "離震", "家人": "離巽", "離": "離離", "明夷": "離坤", "既濟": "離坎", "革": "離兌",
       "萃": "坤兌", "豫": "坤震", "晉": "坤離", "觀": "坤巽", "坤": "坤坤", "否": "坤乾",
       "兌": "兌兌", "歸妹": "兌震", "中孚": "兌巽", "損": "兌艮", "履": "兌乾",
       "夬": "乾兌", "大有": "乾離", "需": "乾坎", "大壯": "乾震", "泰": "乾坤", "乾": "乾乾"}
PALACE = {"金": "乾 姤 遯 否 觀 剝 晉 大有 兌 困 萃 咸 蹇 謙 小過 歸妹", "水": "坎 節 屯 既濟 革 豐 明夷 師",
          "土": "艮 賁 大畜 損 睽 履 中孚 漸 坤 復 臨 泰 大壯 夬 需 比",
          "木": "震 豫 解 恒 升 井 大過 隨 巽 小畜 家人 益 无妄 噬嗑 頤 蠱", "火": "離 旅 鼎 未濟 蒙 渙 訟 同人"}
WX = {**dict.fromkeys("亥子", "水"), **dict.fromkeys("寅卯", "木"), **dict.fromkeys("巳午", "火"),
      **dict.fromkeys("申酉", "金"), **dict.fromkeys("辰戌丑未", "土")}
SHENG = {"木": "火", "火": "土", "土": "金", "金": "水", "水": "木"}
KE = {"木": "土", "土": "水", "水": "火", "火": "金", "金": "木"}
LU = dict(zip(G, "寅卯巳午巳午申酉亥子"))
MA = {**dict.fromkeys("申子辰", "寅"), **dict.fromkeys("寅午戌", "申"), **dict.fromkeys("巳酉丑", "亥"), **dict.fromkeys("亥卯未", "巳")}
GUI = {**dict.fromkeys("甲戊庚", "丑未"), **dict.fromkeys("乙己", "子申"), **dict.fromkeys("丙丁", "亥酉"), "辛": "午寅", **dict.fromkeys("壬癸", "卯巳")}
DUN = dict(zip(G, "甲丙戊庚壬甲丙戊庚壬"))  # 五子遁起干


def gong(start, yang, k):
    return ((start - 1 + (k if yang else -k)) % 9) + 1


def nums(s):
    return {NUM[c] for c in s if c in NUM}


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    rows = data["rows"]
    names = {r["龍"] for r in rows}
    # 六十透地龍：甲丙戊庚壬配子寅辰午申戌、乙丁己辛癸配丑卯巳未酉亥 = 60 甲子全
    assert names == set(JZ), sorted(set(JZ) - names)
    assert len(rows) == 72, len(rows)  # 60 龙 + 12 条跨节气双栏
    assert all(len(r) == len(data["columns"]) for r in rows)
    pal = {g: wx for wx, s in PALACE.items() for g in s.split()}
    bad = ji = 0
    for r in rows:
        tag = f'{r["龍"]}({r["節氣"]},{r["頁"]})'
        yang = r["節氣"] in YANG
        start = NUM[r["局"][1]]
        exp = {}
        for qi, k in zip("乙丙丁", (8, 7, 6)):
            exp[qi] = {gong(start, yang, k)}
        lo, up = GUA[r["卦"]]
        lines = NAJIA[lo][0].split() + NAJIA[up][1].split()
        e = pal[r["卦"]]
        rel = {"子": SHENG[e], "父": [k for k, v in SHENG.items() if v == e][0], "財": KE[e], "官": [k for k, v in KE.items() if v == e][0]}
        for q, w in rel.items():
            exp[q] = {gong(start, yang, JZ.index(x)) for x in lines if WX[x[1]] == w}
        g, z = r["龍"]
        d0 = JZ.index(DUN[g] + "子")
        def dun(b):
            for i in range(12):
                if JZ[(d0 + i) % 60][1] == b:
                    return gong(start, yang, (d0 + i) % 60)
        exp["祿"] = {dun(LU[g])}
        exp["馬"] = {dun(MA[z])}
        exp["貴"] = {dun(b) for b in GUI[g]}
        for col, want in exp.items():
            v = r[col]
            got = set() if v.startswith("○") else nums(v.split(":")[0])
            if got == want:
                continue
            if got == {2 if x == 5 else x for x in want} or got == {2 if x == 5 else x for x in want} | {5}:
                ji += 1  # 中五寄坤二（p081 图「中五 寄坤」）
                continue
            if got != want:
                bad += 1
                print(f"不符 {tag} {col}: 书={v} 推={sorted(want) or '○'}")
    print(f"rows={len(rows)} 龙={len(names)} 中五寄坤二格={ji} 不符格={bad}")


if __name__ == "__main__":
    main()
