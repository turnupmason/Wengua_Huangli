"""相主扶山（1.15.0，D-0011）：从协纪年表抽出「开山」用的年神，按年干支列出，供 server/xiangzhu.ts 判坐山受克。

输入 docs/sources/data/B007-nianbiao.json（协纪卷十四至十九年表，AI 录入整理；创始人 2026-12-06 授权默认审定）。
输出 docs/sources/data/B007-kaishan.json 与 apps/huangli/server/data/B007-kaishan.json（逐字节相同）。
每年：岁破（支）、三煞（三支）、坐煞（二干）、年克山家（山名，卦名照录；「二十四山并无克，冬至后克某某」者另列冬至后）、阴府太岁（卦名）。
运行：python -X utf8 docs/sources/scripts/xiangzhu/build_kaishan.py
"""
import json
from pathlib import Path

R = Path(__file__).resolve().parents[4]
src = json.loads((R / "docs/sources/data/B007-nianbiao.json").read_text(encoding="utf-8"))
ZUO = {"巳午未": "丙丁", "亥子丑": "壬癸", "申酉戌": "庚辛", "寅卯辰": "甲乙"}
ZHI = "子丑寅卯辰巳午未申酉戌亥"
SHA = {"申子辰": "巳午未", "亥卯未": "申酉戌", "寅午戌": "亥子丑", "巳酉丑": "寅卯辰"}
# 岁破、三煞按年支推（与印本逐格对照，印误照记）：乙未年三煞印「申寅戌」、丁巳年岁破印「寅」三煞印「亥卯辰」
KNOWN_MISPRINT = {"乙未", "丁巳"}
out = {}
for y in src["years"]:
    a = y["xiong_text"]["开山立向修方凶"]
    b = y["xiong_text"]["开山凶"]
    t = b["年克山家"].replace("巴", "巳")  # 丙申、庚戌两年印「巴」，当为「巳」
    ke, dongzhi = t, ""
    if t.startswith("二十四山并无克"):
        ke, dongzhi = "", t.split("冬至后克")[1]
    yz = y["year"][1]
    po = ZHI[(ZHI.index(yz) + 6) % 12]
    sha = next(v for k, v in SHA.items() if yz in k)
    assert (a["岁破"], a["三煞"]) == (po, sha) or y["year"] in KNOWN_MISPRINT, (y["year"], a)
    out[y["year"]] = {
        "岁破": po,
        "三煞": sha,
        "坐煞": ZUO[sha],  # 按三煞方定（己酉年原格「甲乙庚辛」连印）
        "年克山家": ke.rstrip("山"),
        "冬至后年克山家": dongzhi.rstrip("山"),
        "阴府太岁": b["阴府太岁"],
    }
assert len(out) == 60, len(out)
OK = set("壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥坎离震兑")
for k, v in out.items():
    assert len(v["岁破"]) == 1 and v["三煞"] in ZUO, (k, v)
    assert set(v["年克山家"] + v["冬至后年克山家"]) <= OK and set(v["阴府太岁"]) <= set("乾坤艮巽坎离震兑"), (k, v)
doc = {"source": "协纪年表开山凶神（B007-nianbiao.json 抽出；build_kaishan.py）。AI 录入整理；创始人 2026-12-06 授权默认审定。", "years": out}
text = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
for p in [R / "docs/sources/data/B007-kaishan.json", R / "apps/huangli/server/data/B007-kaishan.json"]:
    p.write_text(text, encoding="utf-8", newline="")
print("ok", len(text))
