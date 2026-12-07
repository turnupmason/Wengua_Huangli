# Builds SCRATCH/notes/p041-077.json from the tables read on PDF pp.41-77 and checks them.
import json, os
G = "甲乙丙丁戊己庚辛壬癸"
Z = "子丑寅卯辰巳午未申酉戌亥"
JZ = [G[i % 10] + Z[i % 12] for i in range(60)]
HERE = os.path.dirname(os.path.abspath(__file__))

# --- 纳音 (names: 陶宗仪 text p066-067; 行: 五音表 p065) ---
NAYIN_NAMES = ["海中金","炉中火","大林木","路傍土","剑锋金","山头火","涧下水","城头土","白镴金","杨柳木",
 "井泉水","屋上土","霹雳火","松柏木","长流水","砂石金","山下火","平地木","壁上土","金箔金",
 "覆灯火","天河水","大驿土","钗钏金","桑柘木","大溪水","沙中土","天上火","石榴木","大海水"]
nayin = {JZ[i]: NAYIN_NAMES[i // 2] for i in range(60)}
# 五音表 p065 transcribed cell by cell: 音 -> (属, 生, [子丑 row pairs], [午未 row pairs])
WUYIN = {
 "宫": ("属土","生金", ["甲子乙丑","壬申癸酉","庚辰辛巳"], ["甲午乙未","壬寅癸卯","庚戌辛亥"]),
 "商": ("属金","生水", ["丙子丁丑","甲申乙酉","壬辰癸巳"], ["丙午丁未","甲寅乙卯","壬戌癸亥"]),
 "角": ("属木","生火", ["戊子己丑","丙申丁酉","甲辰乙巳"], ["戊午己未","丙寅丁卯","甲戌乙亥"]),
 "徵": ("属火","生土", ["庚子辛丑","戊申己酉","丙辰丁巳"], ["庚午辛未","戊寅己卯","丙戌丁亥"]),
 "羽": ("属水","生木", ["壬子癸丑","庚申辛酉","戊辰己巳"], ["壬午癸未","庚寅辛卯","戊戌己亥"]),
}
# 先天数 p062-063: 甲己子午9 乙庚丑未8 丙辛寅申7 丁壬卯酉6 戊癸辰戌5 巳亥4
NUM = {**{g: 9 - (G.index(g) % 5) for g in G}, **{z: (9 - (Z.index(z) % 6)) for z in Z}}
assert NUM["巳"] == 4 and NUM["亥"] == 4 and NUM["戊"] == 5 and NUM["子"] == 9
SHENG = {"水": "木", "火": "土", "木": "火", "金": "水", "土": "金"}
def kaoyuan(a, b):  # 大衍49法 p063-064
    s = sum(NUM[c] for c in a + b); r = (49 - s) % 10
    el = {1:"水",6:"水",2:"火",7:"火",3:"木",8:"木",4:"金",9:"金",5:"土",0:"土"}[r]
    return SHENG[el], s
def ruigui(a, b):  # 《瑞桂堂暇录》 p063: 末位 4/9金 3/8木 5/0水 1/6火 2/7土
    s = sum(NUM[c] for c in a + b)
    return {4:"金",9:"金",3:"木",8:"木",5:"水",0:"水",1:"火",6:"火",2:"土",7:"土"}[s % 10]
pairs = []
for k in range(30):
    a, b = JZ[2*k], JZ[2*k+1]
    el = NAYIN_NAMES[k][-1]
    k_el, s = kaoyuan(a, b)
    assert k_el == el, (a, b, k_el, el)
    assert ruigui(a, b) == el, (a, b)
    pairs.append({"干支": a + b, "纳音": NAYIN_NAMES[k], "行": el, "干支数和": s, "49减余": (49 - s) % 10})
for yin, (shu, sheng, r1, r2) in WUYIN.items():
    for p in r1 + r2:
        assert nayin[p[:2]][-1] == sheng[-1] and nayin[p[2:]][-1] == sheng[-1], (yin, p)
# 隔八相生 check (沈括 p059): 甲子->(隔八)壬申->庚辰 ; 同位娶妻 = 下一位
assert JZ.index("壬申") - JZ.index("甲子") == 8 and JZ.index("庚辰") - JZ.index("壬申") == 8
# 五子归庚 (蠡海集 p060): 甲子金7 戊子火3 壬子木9 丙子水5 庚子土1
def to_geng(g): return (G.index("庚") - G.index(g)) % 10 + 1
assert [to_geng(g) for g in "甲戊壬丙庚"] == [7, 3, 9, 5, 1]

# --- 长生十二宫 (p048 图 + 考原 + 按 p049) ---
STAGES = ["长生","沐浴","冠带","临官","帝旺","衰","病","死","墓","绝","胎","养"]
START = {"甲":"亥","丙":"寅","戊":"寅","庚":"巳","壬":"申","乙":"午","丁":"酉","己":"酉","辛":"子","癸":"卯"}
changsheng = {}
for g in G:
    yang = G.index(g) % 2 == 0
    s = Z.index(START[g]); row = {}
    for i, st in enumerate(STAGES):
        row[Z[(s + i) % 12] if yang else Z[(s - i) % 12]] = st
    changsheng[g] = [row[z] for z in Z]
# diagram spot checks actually read on p048 zoom
spot = {("甲","亥"):"长生",("丙","亥"):"绝",("庚","亥"):"病",("壬","亥"):"临官",("乙","亥"):"死",("丁","亥"):"胎",
        ("辛","亥"):"沐浴",("癸","亥"):"帝旺",("甲","子"):"沐浴",("丙","子"):"胎",("庚","子"):"死",("壬","子"):"帝旺",
        ("乙","子"):"病",("丁","子"):"绝",("辛","子"):"长生",("癸","子"):"临官",("甲","丑"):"冠带",("丙","丑"):"养",
        ("庚","丑"):"墓",("壬","丑"):"衰",("乙","丑"):"衰",("丁","丑"):"墓",("辛","丑"):"养",("癸","丑"):"冠带",
        ("甲","寅"):"临官",("丙","寅"):"长生",("庚","寅"):"绝",("壬","寅"):"病",("乙","寅"):"帝旺",("丁","寅"):"死",
        ("辛","寅"):"胎",("癸","寅"):"沐浴",("甲","卯"):"帝旺",("丙","卯"):"沐浴",("庚","卯"):"胎",("壬","卯"):"死",
        ("乙","卯"):"临官",("丁","卯"):"病",("辛","卯"):"绝",("癸","卯"):"长生",("甲","酉"):"胎",("丙","酉"):"死",
        ("庚","酉"):"帝旺",("壬","酉"):"沐浴",("甲","戌"):"养",("丙","戌"):"墓",("庚","戌"):"衰",("壬","戌"):"冠带"}
for (g, z), st in spot.items():
    assert changsheng[g][Z.index(z)] == st, (g, z)
# 阳死阴生 (p049): 甲死午=乙生午, 丙戊死酉=丁己生酉, 庚死子=辛生子, 壬死卯=癸生卯
for a, b in ["甲乙", "丙丁", "戊己", "庚辛", "壬癸"]:
    assert changsheng[a].index("死") == changsheng[b].index("长生")
    # 阳临官则阴帝旺
    assert changsheng[a].index("临官") == changsheng[b].index("帝旺")
wuxing_cs = {"木":"甲","火":"丙","土(寄生于寅, 阴阳选择家用)":"戊","金":"庚","水":"壬"}
# 土生于申 (洪范家, 五行之体) variant = 壬水 row
wuxing_cs_rows = {k: changsheng[v] for k, v in wuxing_cs.items()}
wuxing_cs_rows["土(生于申, 洪范家)"] = changsheng["壬"]

# --- 五鼠遁 / 五虎遁 (p055-056) ---
def dun(g, first_zhi_idx, start_gan):
    s = G.index(start_gan)
    return [G[(s + i) % 10] + Z[(first_zhi_idx + i) % 12] for i in range(12)]
SHU = {"甲":"甲","己":"甲","乙":"丙","庚":"丙","丙":"戊","辛":"戊","丁":"庚","壬":"庚","戊":"壬","癸":"壬"}
HU = {"甲":"丙","己":"丙","乙":"戊","庚":"戊","丙":"庚","辛":"庚","丁":"壬","壬":"壬","戊":"甲","癸":"甲"}
wushu = {g: dun(g, 0, SHU[g]) for g in G}   # 子..亥 时
wuhu = {g: dun(g, 2, HU[g]) for g in G}     # 正月寅..十二月丑
# chaining check (考原): 甲日子时起甲子, 次日子时=丙子; 甲年正月丙寅, 次年正月戊寅
for i, g in enumerate(G):
    nxt = G[(i + 1) % 10]
    assert JZ[(JZ.index(wushu[g][0]) + 12) % 60] == wushu[nxt][0]
    assert JZ[(JZ.index(wuhu[g][0]) + 12) % 60] == wuhu[nxt][0]

# --- 二十八宿 (p041 图, p042-045 text) ---
XIU = "角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸"
YAO = "木金土日月火水"
QIN = ["蛟","龙","貉","兔","狐","虎","豹","獬","牛","蝠","鼠","燕","猪","貐","狼","狗","雉","鸡","乌","猴","猿","犴","羊","獐","马","鹿","蛇","蚓"]
xiu_list = [{"宿": XIU[i], "七曜": YAO[i % 7], "禽": QIN[i]} for i in range(28)]
BOOK_YAO = {"日":"虚昴星房","月":"危毕张心","火":"室觜翼尾","水":"壁参轸箕","木":"奎井角斗","金":"娄鬼亢牛","土":"胃柳氐女"}
for y, xs in BOOK_YAO.items():
    for x in xs:
        assert xiu_list[XIU.index(x)]["七曜"] == y, (x, y)
GONG = {"子":"女虚危","丑":"斗牛","寅":"尾箕","卯":"氐房心","辰":"角亢","巳":"翼轸","午":"柳星张","未":"井鬼",
        "申":"觜参","酉":"胃昴毕","戌":"奎娄","亥":"室壁"}
assert sorted("".join(GONG.values())) == sorted(XIU)
YUAN_START = ["虚","奎","毕","鬼","翼","氐","箕"]
for k in range(7):
    assert XIU[(XIU.index("虚") + 60 * k) % 28] == YUAN_START[k]
assert XIU[(XIU.index("虚") + 420) % 28] == "虚"
qiyuan = {f"{k+1}元": [XIU[(XIU.index(YUAN_START[k]) + i) % 28] for i in range(60)] for k in range(7)}

# --- 三合 / 六合 / 五合 / 纳甲 ---
sanhe = {"水局": ["申(生)","子(旺)","辰(墓)"], "木局": ["亥(生)","卯(旺)","未(墓)"],
         "火局": ["寅(生)","午(旺)","戌(墓)"], "金局": ["巳(生)","酉(旺)","丑(墓)"],
         "土局(淮南子, 附载备一义)": ["午(生)","戌(壮)","寅(死)"]}
liuhe = {"子":"丑","丑":"子","寅":"亥","亥":"寅","卯":"戌","戌":"卯","辰":"酉","酉":"辰","巳":"申","申":"巳","午":"未","未":"午"}
for a, b in liuhe.items():
    assert (Z.index(a) + Z.index(b)) % 12 == 1  # 月建+月将 sum ≡ 1
yuejiang_ci = {"亥":"娵訾","戌":"降娄","酉":"大梁","申":"实沈","未":"鹑首","午":"鹑火","巳":"鹑尾","辰":"寿星","卯":"大火","寅":"析木","丑":"星纪","子":"玄枵"}
shier_shenjiang = dict(zip(Z, ["神后","大吉","功曹","太冲","天罡","太乙","胜光","小吉","传送","从魁","河魁","登明"]))
wuhe = {"甲己":"土","乙庚":"金","丙辛":"水","丁壬":"木","戊癸":"火"}
najia = {"乾":["甲(内卦)","壬(外卦)"],"坤":["乙(内卦)","癸(外卦)"],"震":["庚"],"巽":["辛"],"坎":["戊"],"离":["己"],"艮":["丙"],"兑":["丁"]}
# 纳十二支图 p074, 初爻->上爻 (diagram is printed 上->初)
najia_zhi = {"乾":"子寅辰午申戌","震":"子寅辰午申戌","坎":"寅辰午申戌子","艮":"辰午申戌子寅",
             "坤":"未巳卯丑亥酉","巽":"丑亥酉未巳卯","离":"卯丑亥酉未巳","兑":"巳卯丑亥酉未"}
for gua, s in najia_zhi.items():
    step = 2 if gua in "乾震坎艮" else -2  # 阳支皆顺行, 阴支皆逆转
    for i in range(5):
        assert (Z.index(s[i+1]) - Z.index(s[i])) % 12 == step % 12, gua
yuexiang = {"震":"庚 生明(初三) 初昏见庚方","兑":"丁 上弦(初八) 初昏见丁方","乾":"甲 望(十五) 初昏见甲方",
            "巽":"辛 生魄(十六) 平明见辛方","艮":"丙 下弦(二十三) 平明见丙方","坤":"乙 晦(三十) 平明见乙方",
            "坎":"戊 居中不用(日月本体)","离":"己 居中不用(日月本体)"}

out = {
 "range": "PDF p041-077 (书页 19-55)", "source": "协纪辨方书 卷一 本原一 (刘道超译注本)",
 "tables": [
  {"table":"十二宫二十八宿禽星","pages":[41,42,43],"note":"图 p041 外圈 + 《考原》p042-043; 宿名后七曜由 p044《考原》七曜表",
   "宫":GONG,"宿":xiu_list},
  {"table":"二十八宿配日七元","page":44,"rule":"一元甲子日起虚, 二元奎, 三元毕, 四元鬼, 五元翼, 六元氐, 七元箕; 七元420日一周",
   "cols":JZ,"rows":qiyuan},
  {"table":"五行用事","page":47,"rows":{"木":"立春后72日(寅卯辰)","火":"立夏后72日(巳午未)","金":"立秋后72日(申酉戌)",
   "水":"立冬后72日(亥子丑)","土":"四立之前各18日(辰未戌丑), 合72日"}},
  {"table":"十干长生十二宫","page":48,"rule":"阳干顺行, 阴干逆行; 戊随丙(寄生于寅), 己随丁","cols":list(Z),"rows":changsheng},
  {"table":"五行长生十二宫","page":48,"cols":list(Z),"rows":wuxing_cs_rows},
  {"table":"三合","page":53,"rows":sanhe},
  {"table":"六合","page":54,"rows":liuhe,"月将次名":yuejiang_ci,"十二神将":shier_shenjiang},
  {"table":"五鼠遁(日干起时)","page":55,"cols":list(Z),"rows":wushu},
  {"table":"五虎遁(年干起月)","page":56,"cols":["正月寅","二月卯","三月辰","四月巳","五月午","六月未","七月申","八月酉","九月戌","十月亥","十一月子","十二月丑"],"rows":wuhu},
  {"table":"五合化气","page":57,"rows":wuhe},
  {"table":"六十甲子纳音","pages":[59,65,66,67],"cols":["干支","纳音","行","干支数和","49减余"],"rows":pairs},
  {"table":"纳音五音表","page":65,"rows":{k:{"属":v[0],"生":v[1],"子丑巳":v[2],"午未亥":v[3]} for k,v in WUYIN.items()}},
  {"table":"纳音干支起数(先天数)","page":62,"rows":{"甲己子午":9,"乙庚丑未":8,"丙辛寅申":7,"丁壬卯酉":6,"戊癸辰戌":5,"巳亥":4}},
  {"table":"纳甲","page":73,"rows":najia,"月象":yuexiang},
  {"table":"纳甲纳十二支(初爻→上爻)","page":74,"rows":{k:list(v) for k,v in najia_zhi.items()}},
 ]}
for t in out["tables"]:
    if "cols" in t and isinstance(t["rows"], dict):
        for k, r in t["rows"].items():
            assert len(r) == len(t["cols"]), (t["table"], k)
with open(os.path.join(HERE, "p041-077.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print("ok", len(out["tables"]), "tables")
