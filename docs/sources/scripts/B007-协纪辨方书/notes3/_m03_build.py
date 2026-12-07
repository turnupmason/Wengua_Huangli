# 由逐页录文 _m03_tr.txt（看图录入）生成 m03.json
import json, re
from pathlib import Path
H = Path(__file__).parent
JOIN = {("立券", "交易"): "立券交易", ("开仓库", "出货财"): "开仓库出货财", ("乘船", "渡水"): "乘船渡水"}

def items(s):
    a = [x for x in s.split("、") if x]
    out = []
    for x in a:
        if out and (out[-1], x) in JOIN:
            out[-1] = JOIN[(out[-1], x)]
        else:
            out.append(x)
    return out

days = {}
for ln in (H / "_m03_tr.txt").read_text(encoding="utf-8").splitlines():
    if not ln or ln.startswith("#"):
        continue
    gz, page, header, ji, xiong, yi, jishi, extra = ln.split("|")
    d = {"page": int(page), "header": header, "ji": items(ji), "xiong": items(xiong),
         "yi": items(yi), "ji_shi": items(jishi), "zhushi_buyi": extra == "诸事不宜", "extra": ""}
    if extra and extra != "诸事不宜":
        d["extra"] = extra
    days[gz] = d

head = ("三月（表头印「二月」）｜甲己年建戊卯（当作戊辰）｜乙庚年建庚辰｜丙辛年建壬辰｜丁壬年建甲辰｜戊癸年建丙辰。"
        "清明三月节，天道北行，宜向北行，宜修造北方。"
        "天德在壬，月德合在丁，月德在壬，月德合在丁，月空在丙，宜修造、取土。"
        "月建在辰，月破在戌，月厌在申，月刑在辰，月害在卯，劫煞在巳，灾煞在午，月煞在未，忌修造、取土。"
        "初一日长星，十六日短星，清明后二十一日往亡。"
        "土王用事后忌修造动土，巳、午日添母仓。"
        "谷雨三月中，日躔在酉宫为三月将，宜用癸乙丁辛时。")
zibai = {"孟年": [["白", "黑", "白"], ["绿", "紫", "黄"], ["白", "赤", "碧"]],
         "仲年": [["碧", "白", "赤"], ["白", "白", "黑"], ["黄", "绿", "紫"]],
         "季年": [["紫", "黄", "绿"], ["赤", "碧", "白"], ["黑", "白", "白"]]}
out = {"month": 3, "juan": 22, "pages": [443, 465], "volume": "中册", "printed_pages": [851, 873],
       "head": {"text": head, "page": 444, "zibai": zibai},
       "days": days,
       "tail": "右六十干支，从建辰者。始清明，终谷雨。其神煞吉凶，用事宜忌，具于表。",
       "tail_page": 464,
       "note": "宜/忌按图录；本书标点把「立券、交易」「开仓库、出货财」「乘船、渡水」点断，此处按协纪用事名合为一项。印误字照录（见 m03.md 字小／存疑）。"}
(H / "m03.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(days))
