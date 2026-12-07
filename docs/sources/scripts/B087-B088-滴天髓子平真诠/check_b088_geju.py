"""自检 docs/sources/data/B088-geju.json，并用书中例命验证「月令取格」步骤。

用法：python -I check_b088_geju.py <仓库根>
取格步骤见 docs/knowledge/bazi/B088-子平真诠.md「取用神步骤」第 1–4 步；本脚本只做取格候选，不判成败。
"""
import json, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # -I 会忽略 PYTHONIOENCODING

root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[4]
d = json.loads((root / "docs/sources/data/B088-geju.json").read_text(encoding="utf8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
WX = "木木火火土土金金水水"

# 一、格数完整
assert d["source"]["ledger"] == "B088" and d["pages"] == "p001-p027"
assert set(d["canggan"]) == set(ZHI), "藏干 12 支"
assert set(d["lu"]) == set(GAN) and set(d["changsheng_start"]) == set(GAN), "禄、长生 10 干"
assert set(d["yangren"]) == set(GAN[0::2]), "阳刃只有五阳"
assert len(d["changsheng_stages"]) == 12 and set(d["zixi"]["stage_count"]) == set(d["changsheng_stages"])
assert set(d["siku_wuxing"]) == set("辰戌丑未")
names = [g["name"] for g in d["zhengge"]]
assert names == ["正官", "财", "印绶", "食神", "偏官", "伤官", "阳刃", "建禄月劫"], names
for g in d["zhengge"]:
    for k in ("cheng", "bai", "jiuying", "fenju", "xi"):
        assert g[k], (g["name"], k)
    assert g["shunni"] in ("顺", "逆")
assert [g["name"] for g in d["zhengge"] if g["shunni"] == "顺"] == ["正官", "财", "印绶", "食神"]
assert len(d["zage"]) == 10 and len(d["feige"]) == 15 and len(d["qihou"]) >= 20


def pages(s):
    return [int(x) for x in re.findall(r"p(\d{3})", s)]


for x in [*d["canggan"].values(), *d["zage"], *d["qihou"], *d["examples"]] + [f for g in d["zhengge"] for f in g["fenju"]]:
    for p in pages(x.get("page", "")):
        assert 1 <= p <= 27, x


# 二、取格
def shishen(day, g):
    a, b = GAN.index(day), GAN.index(g)
    rel = ("木火土金水".index(WX[b]) - "木火土金水".index(WX[a])) % 5  # 0 同 1 我生 2 我克 3 克我 4 生我
    same = a % 2 == b % 2
    return [["比肩", "劫财"], ["食神", "伤官"], ["偏财", "正财"], ["七煞", "正官"], ["偏印", "正印"]][rel][0 if same else 1]


GE = {"正官": "正官", "七煞": "偏官", "正财": "财", "偏财": "财", "正印": "印绶", "偏印": "印绶", "食神": "食神", "伤官": "伤官"}


HE = {frozenset(x) for x in ("甲己", "乙庚", "丙辛", "丁壬", "戊癸")}


def ge_of(day, g):
    return GE.get(shishen(day, g), "建禄月劫")  # 比劫＝月劫（p006：本身不可为用）


def qu_ge(bazi):
    """返回候选格（按先后），第一个为首选。步骤见知识稿「取用神步骤」第 1–4 步。"""
    p = bazi.split()
    day, mz = p[2][0], p[1][1]
    tou = [p[0][0], p[1][0], p[3][0]]  # 年、月、时干（日干是本身）
    if frozenset(tou[:2]) in HE:  # 年月两干相合，彼此合去，不作透（p004、p017「壬财丁印，二者相合」）
        tou = tou[2:]
    if day in d["yangren"] and d["yangren"][day] == mz:
        return ["阳刃"]
    if d["lu"][day] == mz:
        return ["建禄月劫"]
    cang = d["canggan"][mz]["gan"]
    if mz in d["siku_wuxing"]:
        # 杂气：透干按五行认，一透一用、兼透兼用（p010）；比劫透最后；都不透取本气土
        hit = [t for c in cang for t in tou if WX[GAN.index(t)] == WX[GAN.index(c)]]
        seq = [t for t in hit if ge_of(day, t) != "建禄月劫"] + [cang[0]] + hit
    else:
        # 四生四正：本气为首；他藏干透出（非比劫）为变化候选（p007 透丙则同知作主，但书中例命多仍按本气论）
        seq = [cang[0]] + [t for c in cang[1:] for t in tou if t == c and ge_of(day, t) != "建禄月劫"]
    cands = []
    for g in seq:
        if ge_of(day, g) not in cands:
            cands.append(ge_of(day, g))
    return cands


ok = first = 0
for e in d["examples"]:
    p = e["bazi"].split()
    assert len(p) == 4 and all(len(x) == 2 and x[0] in GAN and x[1] in ZHI and GAN.index(x[0]) % 2 == ZHI.index(x[1]) % 2 for x in p), e
    if not e["test"]:
        continue
    c = qu_ge(e["bazi"])
    assert e["ge"] in c, (e["who"], e["bazi"], e["ge"], c)
    ok += 1
    first += c[0] == e["ge"]
    if c[0] != e["ge"]:
        print("  非首选：", e["page"], e["who"], e["bazi"], "书作", e["ge"], "程序候选", c)
print(f"B088-geju.json 自检通过：例命 {len(d['examples'])} 个，取格自检 {ok} 个，书中格在候选内 {ok}，为首选 {first}")
