# m12_tr.txt (hand transcription from page images) -> notes3/m12.json
import json
S = "C:/Users/wtmas/AppData/Local/Temp/claude/0d6902114026c363/894d4d99-652c-46b1-83ca-936e53c0bc3f/scratchpad/"
sp = lambda s: [x for x in s.split("、") if x]
days = {}
for ln in open(S + "notes3/m12_tr.txt", encoding="utf-8").read().splitlines():
    gz, pg, hd, ji, xi, yi, js, *rest = ln.split("|")
    flag = rest[0] if rest else ""
    buyi = flag == "BUYI"
    days[gz] = {"page": int(pg), "header": hd, "ji": sp(ji), "xiong": sp(xi), "yi": sp(yi), "ji_shi": sp(js),
                "zhushi_buyi": buyi, "extra": "诸事不宜。" if buyi else flag}
head = ("十二月：甲己年建丁丑，乙庚年建己丑，丙辛年建辛丑，丁壬年建癸丑，戊癸年建乙丑。"
        "小寒十二月节，天道西行，宜向西行，宜修造西方。"
        "天德在庚，天德合在乙，月德在庚，月德合在乙，月空在甲，宜修造、取土。"
        "月建在丑，月破在未，月厌有亥，月刑在戌，月害在午，劫煞在寅，灾煞在卯，月煞在辰，忌修造、取土。"
        "初九日长星，二十五日短星。"
        "小寒后三十日往亡，土王用事后忌修造动土。巳、午日添母仓。"
        "大寒十二月中，日躔在子宫为十二月将，宜用癸乙丁辛时。")
zibai = {"孟年": [["白", "黑", "白"], ["绿", "紫", "黄"], ["白", "赤", "碧"]],
         "仲年": [["碧", "白", "赤"], ["白", "白", "黑"], ["黄", "绿", "紫"]],
         "季年": [["紫", "黄", "绿"], ["赤", "碧", "白"], ["黑", "白", "白"]]}
out = {"month": 12, "juan": 31, "pages": [180, 201], "head": {"text": head, "zibai": zibai, "page": 181},
       "days": days, "tail": "右六十干支，从建丑者，始小寒，终大寒。其神煞吉凶，用事宜忌，具于表。", "tail_page": 201,
       "notes": "页 180 为卷三十一目录页（月表十二……1052）。字形照印：安碓碨（=硙）、平治道涂（=途）；「开仓库、出货财」印作两项。"}
json.dump(out, open(S + "notes3/m12.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(days))
