"""B090 p201–p240 机读表自检。用法：python -I -X utf8 p201_240_check.py <数据目录=docs/sources/data>"""
import json, sys, pathlib

D = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "docs/sources/data")
d = json.loads((D / "B090-p201-240-juan4-fulu.json").read_text(encoding="utf-8"))
ZHI = "子丑寅卯辰巳午未申酉戌亥"
SHAN = list("壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥")
GUA_ZHI = {"坎": "子", "震": "卯", "離": "午", "兌": "酉"}
chong = lambda z: ZHI[(ZHI.index(z) + 6) % 12]

# 1 洪范五音配山：24 山不重不漏
ws = [GUA_ZHI.get(s, s) for v in d["wuyin_shan_hongfan"].values() for s in v["山"]]
assert sorted(ws) == sorted(SHAN), set(SHAN) ^ set(ws)

# 2 五音男女定位：长/中/小女为长/中/小男之冲；妇冲壻；女财冲男财；男财=本音长生、壻=本音墓（大墓主壻财）
L = d["wuyin_nannv"]["labels"]; assert len(L) == 11
SHENG = {"角": "亥", "徵": "寅", "商": "巳", "宮羽": "申"}
MU = {"角": "未", "徵": "戌", "商": "丑", "宮羽": "辰"}
for yin, row in d["wuyin_nannv"]["rows"].items():
    r = dict(zip(L, row)); assert len(row) == 11
    for a, b in (("長男", "長女"), ("中男", "中女"), ("小男", "小女"), ("壻", "婦"), ("男財", "女財")):
        assert r[b] == chong(r[a]), (yin, a, b)
    assert ZHI.index(r["中男"]) == (ZHI.index(r["長男"]) + 1) % 12 and ZHI.index(r["小男"]) == (ZHI.index(r["長男"]) + 2) % 12
    assert r["男財"] == SHENG[yin] and r["壻"] == MU[yin] and r["壻財"] == r["壻"], yin

# 3 三十八将：内17 + 外21，总断名单与凶/平位互补
nei = [x["将"] for x in d["neicong17"]]; wai = [x["将"] for x in d["waicong21"]]
assert len(nei) == 17 == len(set(nei)) and len(wai) == 21 == len(set(wai)) and not set(nei) & set(wai)
assert set(d["neicong_ji13"]) | set(d["neicong_ping4"]) == set(nei) and len(d["neicong_ji13"]) == 13
assert len(set(wai) - set(d["waicong_xiong"])) == 19
assert len(d["zuoxue8"]) == 8 and sum(x["吉凶"] == "吉" for x in d["zuoxue8"]) == 5

# 4 起建层：12 双山覆盖 24 山，建除/月将各 12 不重
qj = d["qijian12"]; assert len(qj) == 12
assert sorted(c for r in qj for c in r["双山"]) == sorted(SHAN)
assert "".join(r["建除"] for r in qj) == "建除滿平定執破危成收開閉"
assert len({r["月将"] for r in qj}) == 12 and len({r["身位"] for r in qj}) == 12

# 5 排神两序各 12；二十四位九星合计 24 位、48 名
assert all(len(v) == 12 for k, v in d["shenlong_paishen"].items() if k != "起例")
jx = d["jiuxing24"]; assert len(jx) == 9
assert sum(v["位数"] for v in jx.values()) == 24
assert all(len(v["位"]) == v["位数"] for v in jx.values())
names = [n for v in jx.values() for p in v["位"] for n in (p["吉名"], p["凶名"])]
assert len(names) == 48

# 6 将星起例 8 组覆盖 24 山（三合支 + 八干四维）；十二将星齐
grp = "".join(x["山组"] for x in d["jiangxing_qili"])
assert sorted(GUA_ZHI.get(c, c) for c in grp) == sorted(SHAN)
assert len(d["jiangxing12"]) == 12

# 7 十全吉砂：四方各六山、十砂；紫微/少微、左辅/食禄、右弼/天禄 逐方转 90°（24 山 6 位）
sq = d["shiquan_jisha"]; assert sorted(c for v in sq.values() for c in v["六山"]) == sorted(SHAN)
for v in sq.values():
    assert len(v) == 11
step = lambda a, b: (SHAN.index(b) - SHAN.index(a)) % 24
for sha in ("紫微", "少微", "左輔", "食祿", "右弼", "天祿"):
    seq = [sq[f][sha] for f in "北東南西"]
    assert all(step(seq[i], seq[i + 1]) == 6 for i in range(3)), (sha, seq)

# 8 曜煞黄泉
assert len(d["bayao_sha"]) == 8 and len(d["huangquan_silu"]) == 8 and len(d["huangquan_dizhi"]) == 4
bh = "".join(x["山组"] for x in d["baihu_huangquan"])  # 纳甲八组，坎离震兑代子午卯酉
assert len(d["baihu_huangquan"]) == 8 and sorted(GUA_ZHI.get(c, c) for c in bh) == sorted(SHAN)

# 9 宿度过宫 12 宫齐；子、午宫取中复算
assert sorted(x["宫"] for x in d["xiu_guogong"]) == sorted(ZHI)
for g, v in d["ziwu_qu_zhong"].items():
    full = [x["全度"] for x in v["宿"]]
    start = next(x["起度"] for x in d["xiu_guogong"] if x["宫"] == g)                 # 首宿起度
    nxt = {"子": 13, "午": 15}[g]                                                         # 末宿过下一宫之度
    seg = [full[0] - start + 1, full[1], nxt - 1]
    assert sum(seg) == v["宫度"] == 31, (g, seg)
    mid = sum(seg) / 2 - seg[0]                                                           # 落在第二宿内的度数
    assert 5 < mid <= 6, (g, mid)                                                         # 「虛六度上」「星六度上」
print("OK: 洪范五音 24 山；男女定位 4×11（冲、长生、墓）；内17外21将；起建层 12；九星 24 位 48 名；将星 8 组；"
      "十全吉砂 4 方（三对转 90°）；曜煞黄泉；宿度过宫 12；子午宫各 31 度取中虚六/星六")
