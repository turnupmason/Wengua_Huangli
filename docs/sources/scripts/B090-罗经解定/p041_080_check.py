"""B090 p041–p080 机读表自检：格数齐全 + 原书例题复核推法。

用法：python -I p041_080_check.py <B090-p041-080.json>
"""
import json, sys
sys.stdout.reconfigure(encoding="utf-8")

d = json.load(open(sys.argv[1], encoding="utf-8"))

# 五家五行：24 山齐、各家组数与诀文一致
t = d["五家五行"]["表"]
assert len(t) == 24 and len({r["山"] for r in t}) == 24
cnt = lambda key: {w: sum(1 for r in t if r[key] == w) for w in "金木水火土"}
assert cnt("正五行") == {"金": 5, "木": 5, "水": 4, "火": 4, "土": 6}
assert cnt("雙山五行") == {"金": 6, "木": 6, "水": 6, "火": 6, "土": 0}
assert cnt("八卦五行") == {"金": 6, "木": 6, "水": 4, "火": 4, "土": 4}
assert cnt("玄空五行") == {"金": 4, "木": 4, "水": 8, "火": 4, "土": 4}
assert cnt("洪範五行") == {"金": 4, "木": 3, "水": 8, "火": 4, "土": 5}
by = {r["山"]: r for r in t}
assert by["巽"]["正五行"] == "木" and by["酉"]["正五行"] == "金"          # p041 巽龙兑向例
assert by["亥"]["雙山五行"] == "木" and by["丑"]["雙山五行"] == "金"      # p043
assert by["乾"]["洪範五行"] == "金" and by["乾"]["洪範墓"] == "丑"        # p053 乾山墓丑
assert sum(len(v) for v in d["五家五行"]["大玄空三卦"].values()) == 24
assert sum(len(r["所剋山"]) for r in d["陰府"]["表"]) == 24

# 纳音：p059 推法复算 p060 全表
for r in d["納音"]["表"]:
    wx = d["納音"]["餘數→五行"][str(r["餘"])]
    assert r["納音"].endswith(wx), r
assert len(d["納音"]["表"]) == 30

# 山家墓运 p053 例：癸亥年金山（墓丑）遁得乙丑金；乙亥时纳音火克之
assert d["山家墓運"]["表"]["戊癸年"]["丑"] == {"干支": "乙丑", "納音": "海中金"}

# 穿山七十二龙
c = d["穿山七十二龍"]["表"]
assert len(c) == 72 and len({x["龍"] for x in c}) == 72
assert sum(1 for x in c if x["龍"].startswith("正")) == 12
assert sum(1 for x in c if "差錯空亡(乂)" in x["標記"]) == 12
zi = [x["龍"] for x in c if x["山"] == "子"]
assert zi == ["丙子", "戊子", "庚子"]                                     # p058：戊子正在子中
assert [x["龍"] for x in c if x["山"] == "壬"] == ["癸亥", "正壬", "甲子"]

# 节气局数：24 气齐，每气三局相差 6（模 9）
j = d["節氣局數"]["表"]
assert len(j) == 24
for q, v in j.items():
    a, b, cc = v["上中下"]
    step = 6 if v["遁"] == "陽" else 3
    assert (a + step - 1) % 9 + 1 == b and (b + step - 1) % 9 + 1 == cc, q

# 透地六十龙
td = d["透地六十龍"]["表"]
assert len(td) == 60 and len({r["龍"] for r in td}) == 60
assert sum(len(r["所屬"]) for r in td) == 72                              # 12 支中龙各分前后半
row = {r["龍"]: r for r in td}
assert row["甲子"]["管山禽"] == "角" and row["癸亥"]["管山禽"] == "房"     # p071
def half(gz, n=0):
    return row[gz]["所屬"][n]
h = half("甲子"); assert (h["卦"], h["持世干支"], h["持世宿"]) == ("坎為水", "戊子", "星")   # p071
h = half("庚子")                                                              # p069–p078 例 1
assert (h["節氣"], h["局"], h["卦"], h["持世干支"], h["持世宿"], h["七元管局禽"], h["四吉宮"]) == \
       ("冬至", "中局7", "雷水解", "戊辰", "心", "鬼", [1])
assert h["休門宮"] == 7
h = half("丙午")                                                              # 例 2
assert (h["節氣"], h["局"], h["卦"], h["持世干支"], h["持世宿"], h["七元管局禽"], h["四吉宮"]) == \
       ("夏至", "下局6", "地火明夷", "癸丑", "井", "氐", [4])
assert (half("戊子", 0)["卦"], half("戊子", 1)["卦"]) == ("地水師", "山水蒙")  # p070
h = half("己酉")                                                              # p071 贾似道例（印作「巳酉」）
assert (h["卦"], h["持世干支"], h["持世宿"], h["七元管局禽"]) == ("雷澤歸妹", "丁丑", "壁", "畢")
assert row["丁酉"]["管山禽"] == "尾"
for g in "坎艮震巽離坤兌乾":                                                   # p069 各卦七龙半
    n = sum(0.5 if len(r["所屬"]) == 2 and len({x["下卦"] for x in r["所屬"]}) == 2 and g in {x["下卦"] for x in r["所屬"]}
            else (1 if all(x["下卦"] == g for x in r["所屬"]) else 0) for r in td)
    assert n == 7.5, (g, n)

# 四吉立成：p079–p080 看图所录各行
lc = d["四吉立成"]["表"]
assert len(lc) == 7 and all(len(v) == 9 for v in lc.values())
seen = {
    "日虛": "虛觜角女 危參亢虛 室井氐危 壁鬼房室 奎柳心壁 婁星尾奎 胃張箕婁 昴翼斗胃 畢軫牛昴",
    "月鬼": "鬼房室井 柳心壁鬼 星尾奎柳 張箕婁星 翼斗胃張 軫牛昴翼 角女畢軫 亢虛觜角 氐危參亢",
    "火箕": "箕婁星尾 斗胃張箕 牛昴翼斗 女畢軫牛 虛觜角女 危參亢虛 室井氐危 壁鬼房室 奎柳心壁",
    "水畢": "畢軫牛昴 觜角女畢 參亢虛觜 井氐危參 鬼房室井 柳心壁鬼 星尾奎柳 張箕婁星 翼斗胃張",
    "木氐": "氐危參亢 房室井氐 心壁鬼房 尾奎柳心 箕婁星尾 斗胃張箕",
    "金奎": "奎柳心壁 婁星尾奎 胃張箕婁 昴翼斗胃 畢軫牛昴 觜角女畢",
    "土翼": "翼斗胃張 軫牛昴翼 角女畢軫 亢虛觜角 氐危參亢 房室井氐",
}
for k, s in seen.items():
    assert lc[k][:len(s.split())] == s.split(), k

assert len(d["演禽吞啗"]["表"]) == 28 and len(d["二十八宿分支"]["七政"]) == 28
assert sum(len(v) for v in d["二十八宿分支"]["表"].values()) == 28
assert len(d["八卦火坑"]["表"]) == 8 and len(d["七元管局禽"]["表"]) == 7
print("B090 p041–p080 自检通过")
