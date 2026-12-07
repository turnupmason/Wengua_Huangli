# build m01.json from m01_src.txt (hand transcription from page images)
import json, re
from pathlib import Path
D = Path(__file__).parent
MERGE = {("开仓库", "出货财"): "开仓库出货财", ("乘船", "渡水"): "乘船渡水"}

def items(s, mis):
    out = []
    for x in [t for t in s.split("、") if t]:
        if "=" in x:
            p, c = x.split("="); mis[p] = c; x = c
        if out and (out[-1], x) in MERGE:
            out[-1] = MERGE[(out[-1], x)]
        else:
            out.append(x)
    return out

days = {}
for ln in (D / "m01_src.txt").read_text(encoding="utf-8").splitlines():
    if not ln or ln.startswith("#"): continue
    gz, pg, hd, ji, xi, yi, js, *ex = ln.split("|")
    mis = {}
    d = {"page": int(pg), "header": hd, "ji": items(ji, mis), "xiong": items(xi, mis)}
    if yi == "诸事不宜":
        d.update(yi=[], ji_shi=[], zhushi_buyi=True)
    else:
        d.update(yi=items(yi, mis), ji_shi=items(js, mis), zhushi_buyi=False)
    d["extra"] = (ex[0] if ex else "")
    if mis: d["misprints"] = mis
    days[gz] = d

head = ("正月：甲己年建丙寅；乙庚年建戊寅；丙辛年建庚寅；丁壬年建壬寅；戊癸年建甲寅。"
        "立春正月节，天道南行，宜向南行，宜修造南方。"
        "天德在丁，天德合在壬，月德在丙，月德合在辛，月空在壬，宜修造、取土。"
        "月建在寅，月破在申，月厌在戌，月刑在巳，月害在巳，劫煞在亥，灾煞在子，月煞在丑，忌修造、取土。"
        "初七日长星，二十一日短星。"
        "立冬前一日四绝，后七日往亡。"
        "雨水正月中，日躔在亥宫为正月将，宜用甲丙庚壬时。")
zibai = {"孟年": [["白", "绿", "碧"], ["白", "黑", "赤"], ["白", "紫", "黄"]],
         "仲年": [["黄", "白", "紫"], ["碧", "白", "绿"], ["赤", "白", "黑"]],
         "季年": [["黑", "赤", "白"], ["紫", "黄", "白"], ["绿", "碧", "白"]]}
out = {"month": 1, "juan": 20, "pages": [385, 420],
       "conventions": ["列表名均按图录；印本明显误字以正字入表，原印形记于 misprints（印→正）。",
                       "印本「开仓库、出货财」「乘船、渡水」中间有顿号，按协纪用事名各合为一事。",
                       "zibai 照印本格式（印本九宫格为通行洛书方位顺时针转 90°：左列为南）。",
                       "日头 header 照印本原样（含误字）。"],
       "head": {"text": head, "zibai": zibai,
                "head_notes": "「立冬前一日四绝」印本如此，正月当作立春。"},
       "days": days,
       "tail": "右六十干支，从建寅者始立春，终雨水。其神煞吉凶，用事宜忌，具于表。"}
(D / "m01.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(days), "days")
