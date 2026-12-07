"""B090 p161–p200 机读表自检。用法：python -I -X utf8 p161_200_check.py <数据目录=docs/sources/data>"""
import json, sys, pathlib

D = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "docs/sources/data")
load = lambda n: json.loads((D / n).read_text(encoding="utf-8"))
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
SHAN = list("壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥")
# 六十甲子纳音五行（两干支一组，顺序取自通行纳音表）
NAYIN30 = "金火木土金火水土金木水土火木水金火木土金火水土金木水土火木水"
def nayin(gz):
    i = next(k for k in range(60) if GAN[k % 10] + ZHI[k % 12] == gz)
    return NAYIN30[i // 2]

# 1 分金坐度
fj = load("B090-p161-164-fenjin-zuodu.json")
rows = fj["rows"]
assert len(rows) == 60, len(rows)
for zhi in "卯酉辰戌巳亥":
    for half in "前後":
        sub = [r for r in rows if r["宫支"] == zhi and r["半"] == half]
        assert len(sub) == 5, (zhi, half)
        stems = "".join(r["分金"][0] for r in sub)
        assert stems in ("乙丁己辛癸", "甲丙戊庚壬"), (zhi, half, stems)
        for r in sub:
            assert r["分金"][1] == zhi
            assert nayin(r["分金"]) == r["穴分五行"], r
            assert r["属"] in "金木水火土" and (r["属"] or r["小注"]), r
assert set(fj["gong"]) == set("卯酉辰戌巳亥")

# 2 全用定式
qy = load("B090-p165-181-quanyong.json")
s24 = qy["shan24"]
assert [r["山"] for r in s24] == SHAN, "二十四山次序/齐全"
YIN = set("艮丙巽辛卯庚亥未酉丁巳丑")  # 净阴（震=卯、兑=酉）
for r in s24:
    assert r["阴阳"] == ("陰" if r["山"] in YIN else "陽"), r
# 孤虚旺相格与纳甲：乾纳甲壬子寅午申→孤；坤纳乙癸→虚；艮震纳丙庚→旺；巽兑及其纳支→相；辰戌丑未→「金」
RULE = {"孤": set("乾甲壬子寅午申"), "虛": set("坤乙癸"), "旺": set("艮丙庚"), "相": set("巽辛丁亥酉巳卯"), "金": set("辰戌丑未")}
for r in s24:
    assert r["山"] in RULE[r["孤虚旺相格"]], r
assert sum(len(v) for v in RULE.values()) == 24
assert len({r["天星"] for r in s24}) == 24, "天星不重复"
g12 = qy["gong12"]
assert sorted(r["支"] for r in g12) == sorted(ZHI) and len(g12) == 12
x28 = qy["xiu28"]
assert "".join(r["宿"] for r in x28) == "角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫"
assert abs(sum(r["度"] or 0 for r in x28) - 365.25) < 1e-9, "二十七宿已注度数合计应为周天 365.25（觜宿图中未注）"
assert len(qy["quanyong_layers"]) == 30 and len(qy["bianyong_layers_p180"]) == 15 and len(qy["beimian_layers_p181"]) == 10

# 3 卷四
j4 = load("B090-p185-199-juan4.json")
covered = set()
for r in j4["yanlong"]:
    covered |= set(r["龙"])
assert covered == set(SHAN), set(SHAN) - covered
hx = [x for v in j4["huoxing24"].values() for x in v]
assert len(hx) == 24 and {x["山"] for x in hx} == set(SHAN) and all(x["火星"] in SHAN for x in hx)
print("OK: 分金坐度 60 条（纳音全合）；二十四山 24（阴阳、孤虚旺相合纳甲）；十二宫 12；验龙定局覆盖 24 山；火星 24 山")
