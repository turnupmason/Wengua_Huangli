# build m08.json from m08_src.txt (hand-corrected against PDF 下册 p93-113)
import json, re
from pathlib import Path
D = Path(__file__).parent
days = {}
for blk in D.joinpath("m08_src.txt").read_text(encoding="utf8").split("@")[1:]:
    lines = blk.strip("\n").split("\n")
    gz, pg, header = lines[0].split()
    d = {"page": int(pg[1:]), "header": header, "ji": [], "xiong": [], "yi": [], "ji_shi": [], "zhushi_buyi": False, "extra": ""}
    for ln in lines[1:]:
        k, _, v = ln.partition(" ")
        if k == "吉": d["ji"] = v.split()
        elif k == "凶": d["xiong"] = v.split()
        elif k == "宜": d["yi"] = v.split()
        elif k == "忌": d["ji_shi"] = v.split()
        elif k == "X": d["zhushi_buyi"] = True; d["extra"] = "诸事不宜。"
        elif k == "E": a, b = v.split("="); d.setdefault("errata", {})[a] = b
        elif k == "Q": d.setdefault("note", []).append(v)
        else: raise ValueError(ln)
    days[gz] = d
head = ("八月：甲己年建癸酉，乙庚年建乙酉，丙辛年建丁酉，丁壬年建己酉，戊癸年建辛酉。"
        "白露八月节，天道东北行，宜向东北行，宜修造东北维。"
        "天德在艮，月德在庚，月德合在乙，月空在甲，宜修造、取土。"
        "月建在酉，月破在卯，月厌在卯，月刑在酉，月害在戌，劫煞在寅，灾煞在卯，月煞在辰，忌修造、取土。"
        "二日、五日长星，十八日、十九日短星。"
        "白露后十八日往亡，秋分前一日四离。"
        "秋分八月中，日躔在辰宫为八月将，宜用艮巽坤乾时。")
zibai = {"孟年": [["白", "白", "黄"], ["白", "绿", "紫"], ["碧", "黑", "赤"]],
         "仲年": [["赤", "碧", "黑"], ["黄", "白", "白"], ["紫", "白", "绿"]],
         "季年": [["绿", "紫", "白"], ["黑", "赤", "碧"], ["白", "黄", "白"]]}
out = {"month": 8, "juan": 27, "pages": [93, 113], "printed_pages": [964, 984],
       "conventions": ["吉凶神与宜忌照印本顺序；印本把「立券交易」「开仓库出货财」排作「立券、交易」「开仓库、出货财」者，此处合为一项",
                       "印本明显误字：列表中用正字，errata 记 {印本字: 正字}；不能断定者照印本录，note 说明",
                       "紫白九宫格按印本行列（上→下、左→右）录"],
       "head": {"text": head, "zibai": zibai}, "days": days,
       "tail": "右六十干支，从建酉者，始白露，终秋分。其神煞吉凶，用事宜忌，具于表。"}
D.joinpath("m08.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf8")
print(len(days))
