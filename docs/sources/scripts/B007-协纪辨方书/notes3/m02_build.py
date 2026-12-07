# 由 m02_tr.txt（逐日看图录文；「=」表示与 OCR 稿同、已逐名核图）生成 m02.json
import json
R = "D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-yuebiao.json"
D = json.load(open(R, encoding="utf8"))["months"]["2"]["日"]
K = {"吉": ("ji", "吉神"), "凶": ("xiong", "凶神"), "宜": ("yi", "宜"), "忌": ("ji_shi", "忌")}
days, cur = {}, None
for ln in open("m02_tr.txt", encoding="utf8").read().splitlines():
    if not ln.strip(): continue
    if ln[0] == "@":
        gz, p, h = ln[1:].split(); cur = days[gz] = {"page": int(p), "header": h, "zhushi_buyi": False, "extra": ""}
    elif ln == "Z":
        cur.update(zhushi_buyi=True, yi=[], ji_shi=[], extra="诸事不宜")
    elif ln[0] in "NX":
        k = "note" if ln[0] == "N" else "extra"
        cur[k] = (cur.get(k, "") + "；" if cur.get(k) else "") + ln[2:]
    else:
        f, src = K[ln[0]]
        if ln[1:2] == "=":
            cur[f] = [n.replace("平治道途", "平治道涂") for n in (D[gz][src] or [])]
        else:
            cur[f] = ln[1:].split()
head = ("惊蛰二月节，天道西南行，宜向西南行，宜修造西南维。天德在坤，月德在甲，月德合在己，月空在庚，宜修造、取土。"
        "月建在卯，月破在酉，月厌在酉，月刑在子，月害在辰，劫煞在申，灾煞在酉，月煞在戌，宜修造、取土。"
        "初四日长星，十九日短星。惊蛰后十四日往亡，春分前一日四离。春分二月中，日躔在戌宫为二月将，宜用艮巽坤乾时。")
out = {"month": 2, "juan": 21, "pages": [421, 442],
       "head": {"text": head,
                "jian": {"甲己年": "建丁卯", "乙庚年": "建己卯", "丙辛年": "建辛卯", "丁壬年": "建癸卯", "戊癸年": "建乙卯"},
                "zibai": {"孟年": [["赤", "碧", "黑"], ["黄", "白", "白"], ["紫", "白", "绿"]],
                          "仲年": [["绿", "紫", "白"], ["黑", "赤", "碧"], ["白", "黄", "白"]],
                          "季年": [["白", "白", "黄"], ["白", "绿", "紫"], ["碧", "黑", "赤"]]}},
       "conventions": "名目照印本字形（含印本误字，见各日 note）；「开仓库、出货财」「立券、交易」为现代标点所断，按一事录作「开仓库出货财」「立券交易」；「平治道涂」照印本作涂。",
       "days": days,
       "print_errata": {"月官": "月害", "开吏": "天吏", "扫摇": "招摇", "金田": "金匮", "身忌": "血忌", "身支": "血支", "朋建": "月建", "天时": "大时", "大财": "大败", "成池": "咸池", "往日": "往亡", "竖拄上梁": "竖柱上梁", "收养": "牧养", "破屋坏墙": "破屋坏垣", "龙爵受封": "袭爵受封", "喜铸": "鼓铸", "临政新民": "临政亲民", "临政亲世": "临政亲民", "上官放任": "上官赴任", "沐洛": "沐浴", "乙卯城头土伐建日": "己卯城头土伐建日", "庚于壁上土宝收日": "庚子壁上土宝收日"},
       "print_errata_note": "印本（2012 排印本）误字→当作；JSON 各日照印本字形。「玄武」为印本用字（推算表作元武，避讳异写），「平治道涂」为印本用字，均非误。",
       "tail": "右六十干支，从建卯者，始惊蛰，终春分。其神煞吉凶，用事宜忌，具于表。"}
out_path = "m02.json"
json.dump(out, open("m02.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(len(days))
