# build m11.json from m11_src.txt (transcribed from 下册 PDF p158-179). src "correct{printed}": list keeps printed text, misprint maps printed -> probable correct.
import json, re
from pathlib import Path
H = Path(__file__).parent
head = ("十一月：甲己年建丙子，乙庚年建戊子，丙辛年建庚子，丁壬年建壬子，戊癸年建甲子。"
        "大雪十一月节，天道东南行，宜向东南行，宜修造东南维。天德在巽，月德在壬，月德合在丁，月空在丙，宜修造、取土。"
        "月建在子，月破大午，月厌在子，月刑在卯，月害在未，劫煞在巳，灾煞在午，月煞在未，忌修造、取土"
        "十二月长星，二十二日短星。大雪后二十日往亡，冬至前一日四离。冬至十一月中，日躔在丑宫为十一月将，宜用艮巽坤乾时。")
zibai = {"孟年": [["赤", "碧", "黑"], ["黄", "白", "白"], ["紫", "白", "绿"]],
         "仲年": [["绿", "紫", "白"], ["黑", "赤", "碧"], ["白", "黄", "白"]],
         "季年": [["白", "白", "黄"], ["白", "绿", "紫"], ["碧", "黑", "赤"]]}
days, cur = {}, None
K = {"吉": "ji", "凶": "xiong", "宜": "yi", "忌": "ji_shi"}
for line in (H / "m11_src.txt").read_text(encoding="utf-8").splitlines():
    if line.startswith("@"):
        gz, hdr, pg = line[1:].split("|")
        cur = days[gz] = {"page": int(pg), "header": hdr, "ji": [], "xiong": [], "yi": [], "ji_shi": [],
                          "zhushi_buyi": False, "extra": ""}
        continue
    tag, _, rest = line.partition(" ")
    if tag == "Z":
        cur["zhushi_buyi"] = True; cur["extra"] = rest.strip()
    elif tag == "N":
        cur.setdefault("note", []).append(rest.strip())
    else:
        for item in filter(None, rest.strip().split("、")):
            m = re.fullmatch(r"(.+?)\{(.+)\}", item)
            name = m.group(2) if m else item  # list keeps the printed text
            if m:
                cur.setdefault("misprint", {})[name] = m.group(1)
            cur[K[tag]].append(name)
out = {"month": 11, "juan": 30, "pages": [158, 179], "book_pages": [1029, 1050],
       "conventions": ["下册 PDF 页；印本页 = PDF 页 + 871",
                       "「开仓库、出货财」印本以顿号分开，此处按卷十用事名合为「开仓库出货财」；「立券、交易」同理合为「立券交易」",
                       "列表照印本原字；misprint：{印本字: 当作}（如 畋错→畋猎、纳政→纳财）；note：日头误字、断句等。玄武印本作「玄」（四库原本避讳作「元武」），照印本"],
       "head": {"text": head, "zibai": zibai}, "days": days,
       "tail": "右六十干支，从建子者，始大雪，终冬至。其神煞吉凶，用事宜忌，具于表。"}
(H / "m11.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(days))
