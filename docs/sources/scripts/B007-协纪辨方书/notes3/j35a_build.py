# Builds notes3/j35a.json: tables of B007-j35.json that fall on 下册 PDF p326-p375, corrected against the page images.
# Run: python -W ignore j35a_build.py
import json, os

SRC = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-j35.json"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "j35a.json")
D = json.load(open(SRC, encoding="utf-8"))
tabs = [dict(t) for t in D["tables"][:43]]  # 43-45 (遁甲歌/八九星/奇门式例) are on p376+
T = {t["table"]: t for t in tabs}

PAGES = {
    "推测时刻": "p327-p331", "男女九宫": "p331-p332", "逐日人神所在": "p332", "十干十二支人神所在": "p333",
    "十二时人神所在": "p333-p334", "太白逐日游方": "p334", "长星短星": "p335-p337", "百忌日": "p340",
    "祀灶日": "p340", "洗头日": "p341", "嫁娶周堂": "p342", "五姓修宅": "p343-p344", "合寿木木建日": "p348",
    "起工架马吉日": "p352", "起工通用吉日": "p353", "定磉扇架吉日": "p353-p354", "定磉扇架通吉日": "p354",
    "修厨吉日": "p355", "造门吉日": "p356", "逐月造门吉日": "p356", "门光星": "p357", "逐月塑绘神像吉日": "p357-p358",
    "作牛栏吉日": "p359", "逐月作牛栏吉日": "p359", "作马枋吉日": "p360", "逐月作马枋吉日": "p360",
    "养蚕作茧吉日": "p361", "作生坟合寿木": "p362", "斩草吉日": "p362-p363", "入棺吉时": "p363", "入殓吉时": "p364",
    "成服吉日": "p365", "逐月成服吉日": "p365-p366", "除服吉日": "p366", "逐月除服吉日": "p366-p367",
    "年干神（官星": "p369", "年干神（魁名": "p369", "年支神（三合起例 上": "p369", "年支神（三合起例 下": "p370",
    "年支神（岁厌": "p370-p371", "年干神（纳甲": "p372", "月神": "p373", "天星吉时": "p374",
}
for t in tabs:
    t["pdf_pages_xia"] = next(v for k, v in PAGES.items() if t["table"].startswith(k))
    t.pop("block", None)  # docx block numbers no longer the source


def errata(t, *items):
    t.setdefault("print_errata", []).extend({"cell": c, "printed": p, "read_as": r} for c, p, r in items)


# 推测时刻
t = T["推测时刻（京都节气日出入昼夜时刻，《通书》原表）"]
t["note"] = ("Values as printed (image p327-p330), print order. 1日=96刻, 1刻=15分. Rows every 6 or 9 degrees from 春分; "
             "'(十五度无数)' = the book names the 节 at 15度 then gives the 18度 row. Real misprints (image-confirmed) in print_errata.")
for r in t["rows"]:
    r.pop("block", None)
    if (r["宫"], r["度"]) == ("午", 24):
        r["日入"] = "酉正三刻二分"
        r["note"] = "image: 酉正三刻二分 with damaged 正/三 type (OCR read 西中二刻二分); arithmetic and mirror 酉宫6度 agree"
    if (r["宫"], r["度"]) == ("午", 18):
        r["note"] = "昼 printed 书 (misprint)"
    if (r["宫"], r["度"]) == ("寅", 3):
        r["note"] = "image-confirmed misprint: 昼三十八刻一分, 日入申正一刻八分; arithmetic & mirror (申3/丑27) need 昼三十八刻二分, 日入申正三刻一分"
    if (r["宫"], r["度"]) == ("丑", 27):
        r["note"] = "image prints 二十度 (misprint); symmetry with 未27/申3/寅3 => 二十七度"
    if (r["宫"], r["度"]) == ("寅", 15):
        r["note"] = ("image-confirmed: printed after 大寒6度 (misplaced) as 日出辰初一刻七分, 昼三十七刻二分, 日入申正三刻一分, "
                     "4th item labelled 昼三十七刻一分. Mirror of 芒种/小暑/小寒 => 昼三十七刻一分, 日入申正二刻八分, 夜五十八刻十四分")
    if (r["宫"], r["度"]) == ("亥", 18):
        r["note"] = "image-confirmed misprint 夜五十刻三分; arithmetic & mirror (辰12, 巳18) => 五十刻二分"
errata(t, ("午18 昼", "书五十五刻三分", "昼五十五刻三分"),
       ("寅3 昼/日入", "三十八刻一分 / 申正一刻八分", "三十八刻二分 / 申正三刻一分"),
       ("丑宫度数", "二十度", "二十七度"),
       ("大雪(寅15) 行", "位置在大寒6度后; 昼三十七刻二分 日入申正三刻一分 昼三十七刻一分",
        "置于寅3度与冬至间; 昼三十七刻一分 日入申正二刻八分 夜五十八刻十四分"),
       ("亥18 夜", "五十刻三分", "五十刻二分"))

# 嫁娶周堂
t = T["嫁娶周堂（逐日推算）"]
t["figure_p342"] = {"layout": "8 hand-drawn characters in a ring, south at top (Chinese map orientation)",
                    "clockwise_from_top": ["夫", "姑", "堂", "翁", "第", "灶", "妇", "厨"],
                    "as_compass": {"离(S,top)": "夫", "坤(SW)": "姑", "兑(W)": "堂", "乾(NW)": "翁", "坎(N,bottom)": "第",
                                   "艮(NE)": "灶", "震(E)": "妇", "巽(SE)": "厨"}}
t["note"] = ("Positions read from the figure (p342) and identical to the 按: 乾翁 坎第 艮灶 震妇 巽厨 离夫 坤姑 兑堂. "
             "顺 = clockwise round the drawn ring (离→坤→兑→乾→坎→艮→震→巽; modern 白话 also says 顺时针) — no longer an assumption. "
             "Usable: 第堂厨灶; 翁/姑 usable if no 翁/姑. 按: no 吉凶 inherent, 第勿拘忌.")

# 五姓修宅
t = T["五姓修宅（年；起月与年同）"]
t["rows"]["角(木)"][4] = "害财"
t["row_labels_printed"] = {"宫(土)": "宫姓属土 宜六七八十二月 不宜三九月", "商(金)": "商姓属金 宜七八十十一月 不宜六十二月",
                           "角(木)": "角姓属木 宜正二十十一月 不宜六十二月", "徵(火)": "徵姓属火 宜正二四五月 不宜三九月",
                           "羽(水)": "羽姓属水 宜正二十十一月 不宜三九月"}
t["宜月"] = {"宫(土)": [6, 7, 8, 12], "商(金)": [7, 8, 10, 11], "角(木)": [1, 2, 10, 11], "徵(火)": [1, 2, 4, 5], "羽(水)": [1, 2, 10, 11]}
t["不宜月"] = {"宫(土)": [3, 9], "商(金)": [6, 12], "角(木)": [6, 12], "徵(火)": [3, 9], "羽(水)": [3, 9]}
t["note"] = ("Image p343: every cell printed (角 辰 = 害财; the blank was OCR loss). Row labels carry 宜/不宜 months "
             "(月建 order 正寅…十二丑): 宜 = 大通 2 months + 2 of the 小通 months, 不宜 = 大墓/小墓 months — the 按's 「小通惟取两月」.")
t.pop("rows_reconstructed", None)

# 定磉扇架通吉日
t = T["定磉扇架通吉日"]
t["note"] = "Image p354 confirms 4th item printed 戊寅 (out of 甲子 order, duplicates 10th). Gap between 丙寅 and 己巳 => 丁卯 or 戊辰 [?]."
errata(t, ("日[4]", "戊寅", "丁卯 或 戊辰 [?]"))

t = T["逐月造门吉日"]
t["note"] = ("Image p356 confirms the print: '六月：庚子、壬子、八月，乙丑，外乙亥' (no 七月 line) and '九月：外庚壬、丙午'. "
             "Both are misprints in the book, not OCR.")
errata(t, ("六月/七月", "六月：庚子、壬子、八月，乙丑", "七月 缺，或「八月」二字串行 [?]"), ("九月 外", "庚壬", "庚午 或 壬午 [?]"))

t = T["门光星"]
t["printed_circles"] = "○○●●●○○●●●○○○●●●○○○●●●○○●●●○○○"
t["note"] = ("Image p357: a row of 30 circles (○ white / ● black) is printed above the 30 characters (OCR lost it); "
             "○ = 白, ● = 丫 or 人. 大月从右数至左逆行, 小月从左数至右顺行. Strip and the 按's rule agree for every day.")

t = T["作牛栏吉日"]
errata(t, ("日干", "戊、巳、庚、辛、壬、癸", "巳→己"))
t.pop("note", None)

t = T["作马枋吉日"]
t["note"] = "Title printed 作马枋吉日 (p360; also 马枋 in 事类总集 p346 and the 按 p367). OCR 马杭/马紡 resolved."

t = T["作生坟合寿木"]
t["note"] = "Image p362 confirms printed 「水土命宜申本亥子与月日」 and 「寅午戌命忌寅午辰方」 (book misprints)."
errata(t, ("水土命 宜", "申本亥子与", "申酉戌亥子"), ("寅午戌命 忌方", "寅午辰", "寅卯辰"))

t = T["斩草吉日"]
t["note"] = "Image p363: 八月 乙卯 printed (= 八月月破日, info)."

t = T["入棺吉时"]
t["note"] = "Image p363 confirms 寅日 printed 乙全 (read 乙癸 as in modern note) and 午日 丁癸 (modern note: 丁壬)."
errata(t, ("寅", "乙全", "乙癸 [?]"))

t = T["入殓吉时"]
t["note"] = ("Image p364. Book misprints: 己卯 printed 「巳卯、巳坤」 (= 己卯 巳申), 壬午 printed 「己未」 (= 巳未). "
             "壬子 printed 辰戌 (modern reads 辰申) [?]. 乙亥 printed 酉亥, 壬戌 printed 壬戌 (OCR 酒亥/壬戊 were OCR only).")
errata(t, ("己卯", "巳卯、巳坤", "己卯、巳申"), ("壬午", "己未", "巳未"))

t = T["除服吉日"]
t["note"] = "Image p366: print repeats 丙子、甲申、辛卯、丙申 twice; de-duplicated."
t = T["逐月除服吉日"]
t["note"] = "Image p367. All days are 除日 (branch = 月建+1)."
errata(t, ("十二月 外", "丙庚", "丙寅"))

t = T["定磉扇架吉日"]
t.pop("note", None)
t = T["逐月塑绘神像吉日"]
t.pop("note", None)

# 年干神（官星等）
t = T["年干神（官星等）"]
t["rows"]["官星"][8] = "己丑未"
t["rows"]["官星"][9] = "戊辰酉"
t["rows"]["飞刃"] = ["酉", "戌", "子", "丑", "子", "丑", "卯", "辰", "午", "未"]
t["rows"]["天禄星"][0] = "良寅"
t["rows"]["文昌星"][8] = "寅"
t["rows_reconstructed"] = {"官星": ["辛酉", "庚申", "癸子", "壬亥", "乙卯", "甲寅", "丁午", "丙巳", "己丑未", "戊辰戌"],
                           "天禄星": ["艮寅", "震卯", "巽巳", "离午", "巽巳", "离午", "坤申", "兑酉", "乾亥", "坎子"]}
t["note"] = ("Image p369: all cells printed (OCR had lost 官星壬, 文昌壬, 飞刃丙丁壬). 官星 壬 「己丑未」, 癸 「戊辰酉」(small 辰/酉 stacked; "
             "酉 is a misprint for 戌, cf. 催官 癸 酉卯 = 六合 of 辰戌). 天禄 甲 printed 良寅 (良→艮). 官星=正官+其禄(土干取库位); "
             "催官=其六合; 干鬼=偏官; 飞刃=羊刃对冲; 文昌=食神禄.")
errata(t, ("官星 癸", "戊辰酉", "戊辰戌"), ("天禄星 甲", "良寅", "艮寅"))

t = T["年干神（魁名星等）"]
t["rows"]["魁名星"][4] = "辰戌丑未"
t["rows"]["天财星"][6] = "辰戌丑未"
t.pop("rows_reconstructed", None)
t["note"] = "Image p369: fully printed (OCR order 戌未辰丑 and incomplete 庚 天财 戌未 were OCR). 魁名=比劫; 天财=印绶; 文魁=伤官与其六合."

# 三合 上
t = T["年支神（三合起例 上）"]
old = t["rows"]
t["rows"] = {
    "长生/生天太阳": ["巳", "寅", "亥", "申", "巳", "寅", "亥", "申", "巳", "寅", "亥", ""],
    "沐浴/大败/桃花煞": old["沐浴/魏煞[?]"],
    "冠带/豹尾": ["戌", "未", "辰", "丑", "戌", "未", "辰", "丑", "戌", "未", "辰", "丑"],
    "临官/岁德合/游祸": old["临官/岁德合/游祸"],
    "帝旺/金匮星/将星/大煞": ["子", "酉", "午", "卯", "子", "酉", "午", "卯", "子", "酉", "午", "卯"],
}
t["rows_reconstructed"] = {"长生/生天太阳": ["申", "巳", "寅", "亥", "申", "巳", "寅", "亥", "申", "巳", "寅", "亥"]}
t["row_labels_printed"] = ["长生生天太阳申", "沐浴 大败/桃花煞", "冠带豹尾", "临官 岁德合/游祸", "帝旺 金匮星/将星 大煞"]
t["note"] = ("Image p369. 长生 row is shifted one column left in the book itself: the 子 cell 申 is printed inside the label "
             "(长生生天太阳申), cells 丑…亥 move to 子…戌 and 亥 is blank. 冠带/帝旺 rows are complete (OCR blanks). "
             "Labels: 沐浴 = 大败、桃花煞 (OCR 魏煞); 帝旺 = 金匮星、将星、大煞 (OCR 备貰星).")
errata(t, ("长生 行", "整行左移一格, 申 入标签, 亥 空", "子申 丑巳 寅寅 卯亥 …"))

t = T["年支神（三合起例 下）"]
o = t["rows"]
t["rows"] = {"衰/人仓方/土瘟": o["衰/人仓方[?]/土瘟"], "病/驿马/天后": o["病/驿马/天后"], "死/灸退": o["死/灸退"],
             "墓/华盖/黄幡": o["墓/华盖/黄幡"], "绝/劫煞": o["绝/劫煞"], "胎/灾煞": o["胎/灾煞"], "养/岁煞": o["养/岁煞"]}
rr = t["rows_reconstructed"]
t["rows_reconstructed"] = {"死/灸退": rr["死/灸退"], "养/岁煞": rr["养/岁煞"]}
t["row_labels_printed"] = ["衰人仓方 土瘟", "病驿马 天后", "●灸退", "墓华盖 黄幡", "绝劫煞", "胎灾煞", "●岁煞"]
t["note"] = ("Image p370 = OCR cells. Labels 死/养 printed as ● (missing glyph). Book misprints: 死 row 午 cell blank and 未…亥 shifted "
             "one column right; 养 row 酉 cell blank and 戌亥 shifted. 衰 label printed 「人仓方」 [?].")
errata(t, ("死 行", "午空, 未酉 申午 酉卯 戌子 亥酉", "午酉 未午 申卯 酉子 戌酉 亥午"), ("养 行", "酉空, 戌辰 亥丑", "酉辰 戌丑 亥戌"))

t = T["年支神（岁厌起例）"]
t["rows"]["阴中太岁/六害"][10] = "酉"
t["rows"] = {("岁支六合/金乌星" if k.startswith("岁支六合") else k): v for k, v in t["rows"].items()}
t["note"] = "Image p370-p371: fully printed (六害 戌 = 酉; OCR blank). Label printed 「岁支六合金鸟星」 (鸟 for 乌)."
errata(t, ("岁支六合 标签", "金鸟星", "金乌星"))

t = T["年干神（纳甲遁干起例）"]
t["rows"] = {
    "天帑星(纳甲)": ["乾", "坤", "良", "兑", "坎", "离", "震", "巽", "乾", "坤"],
    "甲·穿山罗喉": ["戌", "申", "午", "辰", "寅子", "戌", "申", "午", "辰", "寅子"],
    "山家困龙(甲乙之间)": ["乾", "庚", "丁", "巽", "甲癸", "乾", "庚", "丁", "巽", "甲癸"],
    "乙·天禁朱雀": ["亥", "酉", "未", "巳", "卯丑", "亥", "酉", "未", "巳", "卯丑"],
    "丙丁·独火": ["寅子卯丑", "戌亥", "申酉", "午未", "辰巳", "寅子卯丑", "", "戌亥", "申酉", "午未"],
    "戊己·都天": ["辰巳", "寅子卯丑", "戌亥", "申酉", "午未", "辰巳", "寅子卯丑", "", "戌亥", "申酉"],
    "庚辛·天金神": ["午未", "辰巳", "寅子卯丑", "戌亥", "申酉", "午未", "辰巳", "寅子卯丑", "", "戌亥"],
    "壬癸·水德": ["申酉", "午未", "辰巳", "寅子卯丑", "戌亥", "申酉", "午未", "辰巳", "寅子卯丑", "戌亥"],
}
t["row_labels_printed"] = ["天帑星", "甲穿山罗睺", "山家困龙", "乙天禁朱雀", "●●独火", "●●都天", "●●天金神", "壬癸水德"]
t["note"] = ("Image p372. Four-branch cells are printed 2x2 「寅子/卯丑」 (= 子丑寅卯). Header is normal 甲…癸 (OCR 'O' was a stray dot). "
             "OCR losses: 天帑 己离 庚震, 穿山 庚申, 天禁 丙未, 独火 甲/己, 都天 乙. Book misprints: 天帑 丙 良(=艮); "
             "独火 庚 blank & 辛壬癸 shifted right; 都天 辛 blank & 壬癸 shifted; 天金神 壬 blank & 癸 shifted. "
             "Labels ●● = missing glyphs for 丙丁/戊己/庚辛. Rule: 年干五虎遁, branch(es) whose month-stem = target 干.")
errata(t, ("天帑星 丙", "良", "艮"), ("独火 庚-癸", "空 戌亥 申酉 午未", "戌亥 申酉 午未 辰巳"),
       ("都天 辛-癸", "空 戌亥 申酉", "戌亥 申酉 午未"), ("天金神 壬-癸", "空 戌亥", "戌亥 申酉"))

t = T["月神（四时起例）"]
t["rows"]["干支旺日"][2] = "庚申辛酉"
t["note"] = ("Image p373 is an ordinary table (not a figure). 秋 旺日 庚申/辛酉 both printed (OCR lost 庚申). "
             "夏 相日 printed 「戊辰戌 / 巳丑未」 (巳 for 己) = 戊辰戊戌己丑己未.")
errata(t, ("干支相日 夏", "戊辰戌 巳丑未", "戊辰 戊戌 己丑 己未"))

t = T["天星吉时"]
t["note"] = ("Image p374 = JSON. Column '=黄道神' comes from the 按 (p374-p375), not the table. 按 prints 「值道达通达遥还字」 "
             "(2nd 达 for 远) and 「有辵绕者为吉」.")
errata(t, ("按 诀字", "道达通达遥还", "道远通达遥还"))

out = {"source": "协纪辨方书 卷三十五 附录 前半，下册 PDF p326-p375（印本页 1197-1246），据页图逐格核对（label j35a）；"
                 "表名与 docs/sources/data/B007-j35.json 相同，取其前 43 表（遁甲歌、八九星、奇门式例在 p376 以后）。",
       "tables": tabs}
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(tabs), "tables ->", OUT)
