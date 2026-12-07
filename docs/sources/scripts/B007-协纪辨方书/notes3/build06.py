# m06_src.txt（逐页看图校定的工作稿）→ m06.json
import json
head = ("六月：甲己年建辛未，乙庚年建癸未，丙辛年建乙未，丁壬年建丁未，戊癸年建己未。"
        "小暑六月节，天道东行，宜向东行，宜修造东方。"
        "天德在甲，天德合在己，月德在甲，月德合在己、月空在庚，宜修造、取土。"
        "月建在未，月破在丑，月厌在巳，月刑在丑，月害在子，劫煞在申，灾煞在酉，月煞在戌，忌修造、取土。"
        "初十日长星，二十日短星，小暑后二十四日往亡。"
        "土王用事后忌修造动土，巳、午日添母仓。"
        "大暑六月中，日躔在午宫为六月将，宜用癸乙丁辛时。")
zibai = {"孟年": [["碧", "白", "赤"], ["白", "白", "黑"], ["黄", "绿", "紫"]],
         "仲年": [["紫", "黄", "绿"], ["赤", "碧", "白"], ["黑", "白", "白"]],
         "季年": [["白", "黑", "白"], ["绿", "紫", "黄"], ["白", "赤", "碧"]]}
days = {}
for blk in open("m06_src.txt", encoding="utf-8").read().split("## ")[1:]:
    L = blk.strip("\n").split("\n"); h = L[0].split()
    f = {l[0]: l[2:].split() if l[0] != "E" else l[2:] for l in L[1:] if l}
    days[h[0]] = {"page": int(h[1][1:]), "header": h[2], "ji": f.get("J", []), "xiong": f.get("X", []),
                  "yi": f.get("Y", []), "ji_shi": f.get("S", []), "zhushi_buyi": "BUYI" in h, "extra": f.get("E", "")}
out = {"month": 6, "juan": 25, "pages": [48, 69], "pdf": "下册", "printed_pages": [919, 940],
       "head": {"text": head, "zibai": zibai, "page": 49},
       "days": days, "tail": "右六十干支，从建未者，始小暑，终大暑。其神煞吉凶，用事宜，具于表。", "tail_page": 69,
       "conventions": "名目照印本（简体）。编者在复合用事中加的顿号（开仓库、出货财；立券、交易；阳破、阴冲）合并为原书一项；"
                      "印误照录不改（见 m06.md「字小／存疑」）。紫白格按印本行列照录（行＝印本自上而下）。"}
json.dump(out, open("m06.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(days))
