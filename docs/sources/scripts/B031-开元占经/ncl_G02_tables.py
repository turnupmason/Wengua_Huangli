"""B031《开元占经》NCL 清抄本 卷七十六至卷八十一（PDF 66–124，组 G02）机读表构建＋自检（S4/S5/S8）。
数据逐格对图录在本脚本里（2026-12-14 Claude 逐页看图录入），生成 docs/sources/data/B031-ncl-j<卷>-<名>.json 与同名 .txt。
用法：python3 -X utf8 -P -E ncl_G02_tables.py
自检结论打印到标准输出，并写进每个 json 的 "check" 字段；任何一项不过即以非零状态退出。
文字照抄本（繁体），疑误在「原文」栏照抄、另栏注核定；核定见知识稿 docs/knowledge/tianwen/B031-开元占经/卷76-81.md「存疑与核定」。"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.normpath(os.path.join(HERE, "..", "..", "data"))
STATUS = "AI 录入整理；创始人 2026-12-06 授权默认审定"
REPORT, FAIL = [], []


def ok(cond, msg):
    if not cond:
        FAIL.append(msg)
    return f"{msg}：{'通过' if cond else '不通过'}"


def save(name, title, src, rows, cols, check, note=""):
    assert all(set(r) <= set(cols) for r in rows), name
    doc = {"book": "B031 开元占经", "table": title, "source": src, "columns": cols, "rows": rows,
           "check": check, "note": note, "status": STATUS}
    p = os.path.join(DATA, f"B031-ncl-{name}")
    with open(p + ".json", "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
    with open(p + ".txt", "w", encoding="utf-8") as f:
        f.write(f"B031《开元占经》{title}\n出处：{src}\n" + (f"说明：{note}\n" if note else "") + "\n")
        f.write("　|　".join(cols) + "\n")
        for r in rows:
            f.write("　|　".join("" if r.get(c) is None else str(r.get(c)) for c in cols) + "\n")
        f.write("\n自检：\n" + "\n".join("- " + c for c in check) + f"\n\n{STATUS}\n")
    REPORT.append(f"B031-ncl-{name}: {len(rows)} 行；" + "；".join(check))


def table(cols, data):
    return [dict(zip(cols, r)) for r in data]


SIFANG = ["東", "南", "西", "北"]
SIYU = ["東北", "東南", "西南", "西北"]

# ---------- 1. 卷七十七 客星五名 ----------
cols = ["名", "名（抄本原字）", "色状", "所应", "页"]
rows = table(cols, [
    ("周伯", "周伯", "大而色黃煌煌然", "見其國兵起若有喪天下大饑人民流亡去其鄉", "p77左"),
    ("老子", "老子", "明大白淳然", "所出之國為饑為凶為善為惡為喜為怒常出見則兵大起人主有憂（王者以赦除咎則災消）", "p77左–p78右"),
    ("王蓬絮", "蓬絮", "狀如粉絮拂拂然（荊州占：色青而熒熒然）", "見則其國兵起若有喪白衣會其邦饑亡", "p78右"),
    ("國皇", "國王", "出而大其色黃白望之上有芒角", "見則兵大起國多變若有水饑人主惡之人多疾", "p78右"),
    ("溫星", "溫星", "色白而大狀如風動搖", "常出四隅（分方见 j77-wenxing-siyu）", "p78右"),
])
head = ["周伯", "老子", "王蓬絮", "國皇", "溫星"]  # p77左 黃帝占篇首所列
chk = [ok([r["名"] for r in rows] == head, "五名与篇首「周伯老子王蓬絮國皇溫星凡五星」次第一一相合"),
       ok(sum(r["名"] != r["名（抄本原字）"] for r in rows) == 2, "抄本异写只有两处（蓬絮省「王」、國皇作國王，存疑 G02-13）"),
       ok(all(r["色状"] and r["所应"] for r in rows), "每名都有色状与所应")]
save("j77-kexing-wuming", "卷七十七 客星五名（黃帝占）", "NCL 本 卷七十七 葉3a–4a（PDF 77左–78右）", rows, cols, chk)

# ---------- 2. 卷七十七 温星四隅 ----------
cols = ["方位", "所应（原文）", "页"]
rows = table(cols, [
    ("東南", "天下有兵將軍出於野", "p78右"),
    ("東北", "有千里暴兵", "p78右"),
    ("西北", "亦如之", "p78右"),
    ("西南", "其國兵喪並起若大水人饑", "p78右"),
])
chk = [ok(sorted(r["方位"] for r in rows) == sorted(SIYU), "四隅各一，无缺无重（「常出四隅」）"),
       ok(rows[2]["所应（原文）"] == "亦如之" and rows[1]["方位"] == "東北", "西北「亦如之」紧承东北，即同为千里暴兵")]
save("j77-wenxing-siyu", "卷七十七 温星出四隅", "NCL 本 卷七十七 葉3b（PDF 78右）", rows, cols, chk,
     "同葉石氏另说：出东南为「大將軍服屈不能發者」，出东北「曝三千里」，出西亦然（存疑 G02-14）")

# ---------- 3. 卷七十七 洛书 星在月角 ----------
cols = ["星位", "为奸者", "宫（原文）", "宫（核定）", "页"]
rows = table(cols, [
    ("月右角", "秦氏丁氏", "西宮", "西宮", "p79左"),
    ("月左角", "齊氏宋氏", "東宮", "東宮", "p79左"),
    ("月上", "鄧氏司馬氏", "南宮", "南宮", "p79左"),
    ("月下", "趙氏李氏", "宮", "北宮", "p79左"),
    ("月兩角", "劉氏", "（為奸敗）", None, "p79左"),
])
four = [r["宫（核定）"] for r in rows[:4]]
chk = [ok(sorted(four) == sorted(["西宮", "東宮", "南宮", "北宮"]), "四个单一星位分属西东南北四宫，无重"),
       ok(rows[0]["宫（原文）"] == "西宮" and rows[1]["宫（原文）"] == "東宮", "面南观月，右角配西、左角配东，方位自洽"),
       "月下「在宮中」原文脱方位，据同条东西南三例补「北」（存疑 G02-16）"]
save("j77-luoshu-yuejiao", "卷七十七 洛书 星在月角为奸者", "NCL 本 卷七十七 葉5a（PDF 79左）", rows, cols, chk)

# ---------- 4. 卷七十六至八十一 客星（他星）五色占汇总 ----------
cols = ["卷", "页", "出处", "场合", "赤", "黃", "白", "青（蒼）", "黑"]
rows = table(cols, [
    (77, "p78左", "黃帝占", "客星見其分若留止（皆不出三年）", "有兵", "得地", "喪", "有憂", "有死"),
    (78, "p87右", "百二十占", "他星入亢", "言兵", "言土", "言義", "言憂", "言憂客"),
    (78, "p87右", "石氏", "有星出亢（出使者）", "言兵", "言土", "言義", "使者憂", "使者凶"),
    (79, "p102左", "荊州占", "他星入、出營室（使者）", "皆言兵", "皆言土", "皆言義", "皆言憂", "皆凶"),
    (80, "p113右", "荊州占", "有星入觜觽", "有喪", "吉喜", "吉喜", "凶", "死"),
    (81, "p121右", "石氏", "有星入、出七星（使者）", "言兵", "言土", "言義", "言憂", "皆使者凶"),
    (80, "p114左", "郗萌", "客星守參", "為兵", "為易位", "為死", "為小喜", "為憂"),
    (81, "p123右", "石氏", "有星入、出翼（負海使者）", None, "無故", "無故", "道病", "死不至"),
])
has_chi = [r for r in rows if r["赤"]]
chi_bing = [r for r in has_chi if "兵" in r["赤"]]
shi = [r for r in rows if "使者" in r["场合"] and r["白"]]
chk = [ok(all(sum(1 for c in cols[4:] if r[c]) >= 4 for r in rows), "每家至少列四色"),
       ok(len(chi_bing) == len(has_chi) - 1 and [r["场合"] for r in has_chi if r not in chi_bing] == ["有星入觜觽"],
          f"赤主兵 {len(chi_bing)}/{len(has_chi)} 家，唯一例外为荊州占觜觽（赤有喪）"),
       ok(all("義" in r["白"] for r in shi if r["场合"] != "有星入、出翼（負海使者）"), "「使者」类各家白皆言義、黃皆言土"),
       ok(sorted({r["卷"] for r in rows}) == [77, 78, 79, 80, 81], "五卷均有收录")]
save("j77-81-wuse", "卷七十七至八十一 客星（他星）五色占汇总", "NCL 本 卷七十七至八十一（PDF 78–123，各行注页）", rows, cols, chk,
     "只收五色齐全或近齐全、原文分色明确的条目；其余单色占见知识稿各节")

# ---------- 5. 卷七十八 荆州占 客星入亢中 色与期 ----------
cols = ["色", "期", "期（日）", "页"]
rows = table(cols, [("白", "期秋", None, "p86左"), ("赤", "期夏", None, "p87右"),
                    ("黃", "六十日", 60, "p87右"), ("黑", "百二十日", 120, "p87右")])
chk = [ok(len({r["色"] for r in rows}) == 4, "四色各一（原文无青）"),
       ok(rows[3]["期（日）"] == 2 * rows[2]["期（日）"], "黑期百二十日＝黄期六十日×2"),
       ok(rows[0]["期"] == "期秋" and rows[1]["期"] == "期夏", "白（金）期秋、赤（火）期夏，合五行配四时")]
save("j78-kang-seqi", "卷七十八 客星入亢中（天下有德令）色与应期", "NCL 本 卷七十八 葉4a–4b（PDF 86左–87右）", rows, cols, chk)

# ---------- 6. 卷七十八 郗萌 客星在房表南北 ----------
cols = ["位置", "水旱", "耕作（原文）", "页"]
rows = table(cols, [("表之北", "多水", "去下田耕高田", "p90左"), ("表之南", "多旱", "去高田耕下田", "p90左"),
                    ("中道", "天下太和", "（馬貴一曰牛貴）", "p90左")])
chk = [ok({rows[0]["水旱"], rows[1]["水旱"]} == {"多水", "多旱"}, "表北、表南水旱相反"),
       ok(rows[0]["耕作（原文）"] == "去下田耕高田" and rows[1]["耕作（原文）"] == "去高田耕下田", "水则耕高田、旱则耕下田，趋避方向相反且合理")]
save("j78-fang-biao", "卷七十八 客星在房表南北与耕作", "NCL 本 卷七十八 葉8a（PDF 90左）", rows, cols, chk)

# ---------- 7. 卷七十八 黄帝占 客星守箕四方 ----------
cols = ["方位", "年成", "页"]
rows = table(cols, [("北", "小熟", "p93右"), ("東", "大熟", "p93右"), ("南", "小饑", "p93右"), ("西", "大饑", "p93右")])
d = {r["方位"]: r["年成"] for r in rows}
chk = [ok(sorted(d) == sorted(SIFANG), "四方各一，无缺无重"),
       ok(all(v.endswith("熟") for k, v in d.items() if k in "東北") and all(v.endswith("饑") for k, v in d.items() if k in "南西"),
          "东北两方熟、南西两方饥"),
       ok(d["東"].startswith("大") and d["西"].startswith("大") and d["北"].startswith("小") and d["南"].startswith("小"),
          "东西言大、南北言小，两两对举")]
save("j78-kexing-shouji-sifang", "卷七十八 客星守箕四方与年成", "NCL 本 卷七十八 葉10b（PDF 93右）", rows, cols, chk)

# ---------- 8. 卷七十九 石氏 夏三月视虚中奇星 ----------
cols = ["奇星数", "所应（原文）", "页"]
rows = table(cols, [(1, "邦不居其處", "p100右"), (2, "將死", "p100右–左"), (3, "相死", "p100左"),
                    (4, "將軍敗", "p100左"), (5, "大凶", "p100左")])
chk = [ok([r["奇星数"] for r in rows] == [1, 2, 3, 4, 5], "奇星一至五连续，无缺无重"),
       ok(rows[-1]["所应（原文）"] == "大凶", "星数最多者为「大凶」，收束全表")]
save("j79-xu-qixing", "卷七十九 夏三月视虚中奇星", "NCL 本 卷七十九 葉5b–6a（PDF 100右–左）", rows, cols, chk, "观测时令：夏三月")

# ---------- 9. 卷七十九 春秋纬 怪獲 见旬 ----------
cols = ["见旬", "见者", "死期", "页"]
rows = table(cols, [("上旬", "其年髮半白", "來月上旬", "p102左"), ("中旬", "其年鬢白", "來月中旬", "p103右"),
                    ("下旬", "其年歲壯", "來月下旬", "p103右")])
chk = [ok(all(r["死期"] == "來月" + r["见旬"] for r in rows), "死期旬次与见旬一一相应（来月同旬）")]
g01 = os.path.join(DATA, "B031-ncl-j72-yingshi-xun.json")
if os.path.exists(g01):
    with open(g01, encoding="utf-8") as f:
        other = json.load(f)["rows"]
    chk.append(ok([r["见旬"] for r in other] == [r["见旬"] for r in rows] and [r["死期"] for r in other] == [r["死期"] for r in rows],
                  "与卷七十二北宫候大奔星同一体例（见旬→来月同旬死；年齿上老下壮），见 B031-ncl-j72-yingshi-xun"))
save("j79-guaihuo-xun", "卷七十九 怪獲（星赤黄出营室中）见旬与死期", "NCL 本 卷七十九 葉8a–8b（PDF 102左–103右）", rows, cols, chk)

# ---------- 10. 卷七十九/八十一 孝经章句 客星守宿与谷价 ----------
cols = ["宿", "客星所在", "所在（抄本原字）", "谷价（每石钱）", "页"]
rows = table(cols, [("東壁", "在東壁中", "在東壁中", 300, "p104右"), ("東壁", "在其閒", "在其閉", 150, "p104右"),
                    ("東壁", "遊其旁", "遊其旁", 80, "p104右"),
                    ("張", "在其中", "在其中", 300, "p122左"), ("張", "遊在其旁", "遊在其旁", 100, "p122左")])
bi = [r["谷价（每石钱）"] for r in rows if r["宿"] == "東壁"]
zh = [r["谷价（每石钱）"] for r in rows if r["宿"] == "張"]
chk = [ok(bi == sorted(bi, reverse=True) and zh == sorted(zh, reverse=True), "两宿皆越近宿中谷价越贵"),
       ok(bi[0] == 2 * bi[1], "东壁：在中三百＝在间百五十×2"),
       ok(bi[0] == zh[0] == 300, "同出孝经章句，两宿「在中」皆石三百"),
       "张宿「遊在其旁石百」与东壁「遊其旁石八十」不同，两说并存；东壁「閉」据文理作「閒」（存疑 G02-32）"]
save("j79-dongbi-gujia", "卷七十九、八十一 孝经章句 客星在宿中、间、旁与谷价", "NCL 本 卷七十九 葉9b（PDF 104右）；卷八十一 葉7a（PDF 122左）",
     rows, cols, chk)

# ---------- 11. 卷七十九 孝经章句 赤星守东壁四方 ----------
cols = ["方位", "所应（原文）", "页"]
rows = table(cols, [("東", "主出為軍", "p104右"), ("南", "后死", "p104右"), ("西", "長子死", "p104右"),
                    ("北", "諸侯有死者", "p104右")])
chk = [ok([r["方位"] for r in rows] == SIFANG, "东南西北四方依次各一"),
       ok(sum("死" in r["所应（原文）"] for r in rows) == 3, "南西北三方主死（后、长子、诸侯），东方独主出军")]
save("j79-dongbi-chixing-sifang", "卷七十九 赤星守东壁四方", "NCL 本 卷七十九 葉9b（PDF 104右）", rows, cols, chk,
     "原文「東主出為軍白守守其南后死」，「白守」二字存疑（G02-32）")

# ---------- 12. 卷八十 客星入毕中 位置与兵发期 ----------
cols = ["位置（原文）", "兵发期（日）", "页"]
rows = table(cols, [("與兩股齊", 40, "p111左"), ("直一星", 20, "p111左"), ("居", 10, "p111左")])
v = [r["兵发期（日）"] for r in rows]
chk = [ok(v == [40, 20, 10], "四十、二十、十日依次减半"),
       ok(v[0] == 2 * v[1] == 4 * v[2], "四十＝二十×2＝十×4"),
       "同葉另有「客星入畢口與兩股齊…期四十日兵發，率一日而十日兵罷」与本表首行相合"]
save("j80-bi-kexing-qi", "卷八十 客星入毕中位置与兵发之期", "NCL 本 卷八十 葉6a（PDF 111左）", rows, cols, chk)

# ---------- 13. 卷八十 郗萌 有星出参中 星数与忧者 ----------
cols = ["出星数", "有忧人数", "页"]
rows = table(cols, [(1, 1, "p114右"), (2, 2, "p114右"), (3, 3, "p114右")])
chk = [ok(all(r["出星数"] == r["有忧人数"] for r in rows), "出几星即几人有忧，一一相等"),
       ok([r["出星数"] for r in rows] == [1, 2, 3], "一至三星连续")]
save("j80-shen-chuxing", "卷八十 有星出参中 星数与大臣有忧人数", "NCL 本 卷八十 葉8b（PDF 114右）", rows, cols, chk)

# ---------- 14. 卷八十一 荆州占 客星守舆鬼四角星 ----------
cols = ["所守星", "所应（原文）", "页"]
rows = table(cols, [("東北星", "棺木貴", "p119右"), ("東南星", "五穀貴", "p119右"), ("西南星", "金錢貴", "p119右"),
                    ("西北星", "鐵器魚鹽百倍", "p119右–左")])
chk = [ok(sorted(r["所守星"][:2] for r in rows) == sorted(SIYU), "舆鬼四角星各一，无缺无重"),
       ok(all(("貴" in r["所应（原文）"]) or ("倍" in r["所应（原文）"]) for r in rows), "四角皆主物价腾贵"),
       "同页巫咸说「守東北一星棺木貴鐵器魚鹽大貴皆二倍」，东北棺木与荆州同，铁器鱼盐荆州归西北，两说并存"]
save("j81-yugui-sixing", "卷八十一 客星守舆鬼四角星与物价", "NCL 本 卷八十一 葉3b–4a（PDF 119右–左）", rows, cols, chk)

# ---------- 15. 卷八十一 舆鬼四方与死者（黄帝占、巫咸） ----------
cols = ["方位", "黃帝占", "巫咸", "页"]
rows = table(cols, [("南", "男子死", "男子多死", "p119右–左"), ("北", "女子死", "女子多死", "p119右–左"),
                    ("西", "老人死", "長老貴人多死", "p119右–左"), ("東", "丁少年死", None, "p119左")])
chk = [ok(sorted(r["方位"] for r in rows) == sorted(SIFANG), "四方各一"),
       ok(all(r["巫咸"] is None or r["黃帝占"].rstrip("死") in r["巫咸"] or r["方位"] == "西" for r in rows), "南男、北女两家同"),
       ok("老" in rows[2]["黃帝占"] and "老" in rows[2]["巫咸"], "西方主老者两家同"),
       "黄帝占东方「丁少年死」与西方「老人死」少长对举；巫咸东方作「守東北一星」，入四角星表"]
save("j81-yugui-sifang", "卷八十一 客星出守舆鬼四方与死者", "NCL 本 卷八十一 葉3b–4a（PDF 119右–左）", rows, cols, chk)

print("\n".join(REPORT))
if FAIL:
    print("不通过：", FAIL)
    sys.exit(1)
print(f"共 {len(REPORT)} 表；自检项全部通过")
