# B007《协纪辨方书》（刘道超注评本上册扫描）逐格数据统一校验。
# 运行：python -W ignore docs/sources/data/B007-check.py
# 一、结构：每张 cols/rows 表行长与表头一致。
# 二、跨卷互校：同一月神在 卷五/卷六 义例、卷九 立成、卷十四 年表 三处的 12 个月逐格比对。
# 三、推法复算：不将（厌前干配厌后支）、天罡河魁（平收）、阳错阴错、天贼（正丑逆行）等。
# 四、与现行规则（apps/huangli/server/yuxiaji.ts，yuxiaji-compat@1.10.0）同名表逐格比对，差异列出供 docs/rules/candidates/B007.md 引用。
# 印本误字一律照录，本脚本只报告、不改数据。
import json, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).resolve().parent
ROOT = D.parents[2]
J = {p.stem[5:]: json.loads(p.read_text(encoding="utf-8")) for p in sorted(D.glob("B007-p*.json"))}
ZHI = "子丑寅卯辰巳午未申酉戌亥"
GAN = "甲乙丙丁戊己庚辛壬癸"
MZ = "寅卯辰巳午未申酉戌亥子丑"  # 正月……十二月 的月建
problems, notes = [], []


# ---------- 一、结构 ----------
def walk(x, path=""):
    if isinstance(x, dict):
        cols, rows = x.get("cols"), x.get("rows")
        if isinstance(cols, list) and isinstance(rows, dict):
            for k, r in rows.items():
                if isinstance(r, list) and len(r) != len(cols) and not (r and isinstance(r[0], list)):
                    problems.append(f"行长不符 {path}/{k}: {len(r)} ≠ {len(cols)}")
        for k, v in x.items():
            walk(v, f"{path}/{k}")
    elif isinstance(x, list):
        for i, v in enumerate(x):
            walk(v, f"{path}[{i}]")


for k, v in J.items():
    walk(v, k)
print(f"一、结构：{len(J)} 个 JSON，行长问题 {sum('行长' in p for p in problems)} 处")


# ---------- 二、跨卷互校 ----------
def norm(name):
    return re.sub(r"[（(].*?[)）]|_.*$", "", name).strip()


src = {}  # 神煞 → {出处: 12 格}
for t in J["p194-230"]["tables"]:
    if t.get("cols") == "months" and len(t["values"]) == 12:
        src.setdefault(norm(t["神煞"]), {})["卷五义例"] = t["values"]
for k, v in J["p231-268"]["monthly"].items():
    if "旧法" not in k and "或说" not in k:
        src.setdefault(norm(k), {})["卷六义例"] = v["row"]
for t in J["p335-349"]["tables"]:
    if t.get("cols", [None])[:2] == ["正", "二"] and isinstance(t.get("rows"), dict):
        for k, r in t["rows"].items():
            if "年" not in k:  # 黄黑道表里的「天德」是黄道之一（即宝光），不是天德
                src.setdefault(("黄道" if "黄黑道" in t["table"] else "") + norm(k), {})["卷九立成"] = [c.replace("/", "") for c in r]
for y in J["p399-415"]["years"]:
    for k, r in y["month_tables"].items():
        src.setdefault(norm(k), {}).setdefault("卷十四年表", {})[y["year"]] = r
diffs = 0
for name, by in sorted(src.items()):
    nian = by.pop("卷十四年表", None)
    if nian:
        rows = {tuple(r) for r in nian.values()}
        if len(rows) == 1:
            by["卷十四年表(十年同)"] = list(next(iter(rows)))
    if len(by) < 2:
        continue
    base = next(iter(by.values()))
    for where, r in by.items():
        for i, (a, b) in enumerate(zip(base, r)):
            if a.replace("-", "") != b.replace("-", ""):
                diffs += 1
                notes.append(f"互校 {name} {i + 1}月：{next(iter(by))}「{a}」 vs {where}「{b}」")
print(f"二、跨卷互校：{sum(len(v) >= 2 for v in src.values())} 个月神有两处以上出处，逐格不合 {diffs} 格（见下，均为印本误字待核）")


# ---------- 三、推法复算 ----------
def bujiang(m):  # m = 0..11（正月起）
    yan = (10 - m) % 12  # 月厌：正戌逆行
    zhis = [ZHI[(yan + i) % 12] for i in range(1, 6)]  # 厌后五辰
    after = dict(zip(ZHI, "癸艮甲乙巽丙丁坤庚辛乾壬"))  # 二十四山：支后一位
    gans = {after[ZHI[(yan - i) % 12]] for i in range(1, 7)} & set(GAN)  # 厌前半周之干
    gans.add("己" if m in (0, 1, 2, 9, 10, 11) else "戊")
    return {g + z for g in gans for z in zhis if GAN.index(g) % 2 == ZHI.index(z) % 2}


bj = J["p154-193"]["bujiang"]["months"]
lc = next(t for t in J["p335-349"]["tables"] if "不将" in t["table"])["by_month"]
mk = list(bj)
for m in range(12):
    want = bujiang(m)
    for where, got in (("卷四圆图", bj[mk[m]]["diagram"]), ("卷九立成", lc[list(lc)[m]])):
        if set(got) != want:
            notes.append(f"不将 {m + 1}月 {where}：多 {sorted(set(got) - want)} 少 {sorted(want - set(got))}")
print("三、不将复算：规则「厌前干配厌后支」见上；不合者已列入下方说明")


# ---------- 四、与现行代码比对 ----------
ts = (ROOT / "apps/huangli/server/yuxiaji.ts").read_text(encoding="utf-8")


def rec(name):  # Record<string,string> 按月建 → 12 格（正月起）
    m = re.search(rf"const {name}: Record<string, string> = \{{(.*?)\}};", ts, re.S)
    d = dict(re.findall(r"(\S): '(\S+?)'", m.group(1)))
    return [d[z] for z in MZ]


def strconst(name):
    return list(re.search(rf"const {name} = '(\S+?)';", ts).group(1))


def arr(name):
    return re.findall(r"'(\S+?)'", re.search(rf"const {name} = \[(.*?)\];", ts, re.S).group(1))


GUA = {"坤": "申", "乾": "亥", "艮": "寅", "巽": "巳"}
jc = J["p154-193"]["jianchu_by_month"]["rows"]
jcm = [dict(zip(J["p154-193"]["jianchu_by_month"]["cols"], jc[k])) for k in jc]
lich = J["p154-193"]["lichen_p188"]["rows"]
xj = {norm(k): v["row"] for k, v in J["p231-268"]["monthly"].items()}
wu = {norm(t["神煞"]): t["values"] for t in J["p194-230"]["tables"]}
cmp = [
    ("天德（卦位折支）", [GUA.get(x, x) for x in wu["天德"]], rec("TIANDE")),
    ("月德", wu["月德"], rec("YUEDE")),
    ("月德合", wu["月德合"], rec("YUEDEHE")),
    ("土符", xj["土符"], rec("TUFU")),
    ("天贼", xj["天贼"], rec("TIANZEI")),
    ("天罡（阳月平、阴月收）", [d["平" if i % 2 == 0 else "收"] for i, d in enumerate(jcm)], strconst("TIANGANG")),
    ("河魁（阳月收、阴月平）", [d["收" if i % 2 == 0 else "平"] for i, d in enumerate(jcm)], strconst("HEKUI")),
    # 五、十一月立成列为「阴阳俱错」（丙午、壬子），现行表把它们同时算阳错、阴错，取义相同。
    ("阳错（立成；四六月另有己日，五十一月取俱错）", [(c or j).split()[0] for c, j in zip(lich["阳错"], lich["阴阳俱错"])], arr("YANGCUO")),
    ("阴错（立成；四六月另有己日，五十一月取俱错）", [(c or j).split()[0] for c, j in zip(lich["阴错"], lich["阴阳俱错"])], arr("YINCUO")),
    ("复日＝现行「重丧」表", wu["复日"], strconst("ZHONGSANG")),
    ("归忌", xj["归忌"], (strconst("GUIJI") * 4)),
    ("往亡", xj["往亡"], strconst("WANGWANG")),
    ("月厌", next(t for t in J["p335-349"]["tables"] if "月将逆行" in t["table"])["rows"]["月厌(小字:地火)"], strconst("YUEYAN")),
    ("续世（血忌）", xj["续世"], strconst("XUEJI")),
    ("正四废（春夏秋冬）", ["".join(x) for x in wu["四废"]], arr("SIFEI")),
]
ls = next(t for t in J["p335-349"]["tables"] if t["table"] == "日神按月取日数者")["rows"]
cn = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}


def num(s):  # 「二十一日」→21
    s = s.replace("日", "")
    if "十" not in s:
        return cn[s]
    a, b = s.split("十")
    return (cn[a] if a else 1) * 10 + (cn[b] if b else 0)


code_ls = {int(k): v for k, v in re.findall(r"(\d+): \[([\d, ]+)\]", re.search(r"const LONG_SHORT[^=]*= \{(.*?)\};", ts).group(1))}
cmp.append(("长星短星（立成）", [sorted(num(x) for c in (ls["长星"][i], ls["短星"][i]) for x in c.split("/")) for i in range(12)],
            [sorted(int(x) for x in code_ls[i + 1].split(",")) for i in range(12)]))
print("四、与现行规则逐格比对：")
for name, book, code in cmp:
    bad = [f"{i + 1}月 书{b} 码{c}" for i, (b, c) in enumerate(zip(book, code)) if b != c]
    print(f"  {'同' if not bad else '异'}  {name}" + ("" if not bad else "：" + "；".join(map(str, bad))))
uy = J["p385-399"]
assert [len(uy["lists"][k]) for k in ("御用", "民用", "通书")] == [67, 37, 60], "用事三表条数"
print("五、卷十一 用事：御用 67、民用 37、通书 60 条数核对通过；用事条目", len(uy["events"]))

# ---------- 六、月表（卷二十至三十一，孙本扫描影像逐日录入）----------
import importlib.util
spec = importlib.util.spec_from_file_location("ys", D / "B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
YB = json.loads((D / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"]
assert sorted(map(int, YB)) == list(range(1, 13)) and all(list(mo["日"]) == ys.JIAZI for mo in YB.values()), "月表须 12 月 × 六十甲子"
KEEP = ("王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日")
exact = stale = 0
for m, mo in YB.items():
    for gz, d in mo["日"].items():
        assert d["建除"] == next(c for c, z in ys.JCROW[int(m) - 1].items() if z == gz[1]), (m, gz)
        assert d["诸事不宜"] or d["宜"] or d["忌"] or d.get("附注"), f"宜忌皆空 {m} {gz}"
        book = set(d["吉神"]) | set(d["凶神"])
        calc = {c for c in ys.shensha(int(m), gz) if not c.endswith("日") or c in KEEP}
        exact += book == calc
        stored = d.get("与推算不合", {"书有算无": [], "算有书无": []})
        stale += (sorted(book - calc), sorted(calc - book)) != (stored["书有算无"], stored["算有书无"])
        if int(m) in (2, 5, 8, 11):
            assert "天德" not in book, f"仲月出现天德 {m} {gz}"
assert stale == 0, f"「与推算不合」字段过期 {stale} 格，请重跑生成脚本"
print(f"六、月表：720 格全部据影像；建除全对；神煞与推算全同 {exact} 格（余 {720 - exact} 格为本版印误，逐格见 JSON「与推算不合」「附注」）；四仲月无一日注天德")
yb_ls = [sorted(YB[str(i)]["月首长星"] + YB[str(i)]["月首短星"]) for i in range(1, 13)]
code_ls12 = [sorted(int(x) for x in code_ls[i].split(",")) for i in range(1, 13)]
print("  月首长星短星与现行 LONG_SHORT：" + ("全同" if yb_ls == code_ls12 else f"不同 {[(i + 1, a, b) for i, (a, b) in enumerate(zip(yb_ls, code_ls12)) if a != b]}"))
td = rec("TIANDE")
print(f"  现行 TIANDE 在四仲月取 {[td[i] for i in (1, 4, 7, 10)]} 日为天德；协纪月表四仲月不注天德（候选 C-B007-15）")

# ---------- 七、年表（卷十四至十九，孙本扫描影像逐格录入）----------
NB = json.loads((D / "B007-nianbiao.json").read_text(encoding="utf-8"))["years"]
assert [y["year"] for y in NB] == ys.JIAZI, "年表六十年"
CONST = ("天道", "天德", "天德合", "月德", "月德合", "月空", "月建", "月破", "劫煞", "灾煞", "月煞", "月刑", "月害", "月厌")
ref = J["p399-415"]["years"][0]["month_tables"]
tot = bad = 0
for y in NB:
    for k in CONST:
        row = y["month_tables"].get(k)
        assert row is not None and len(row) == 12, (y["year"], k)
        for a_, b_ in zip(ref[k], row):
            tot += 1; bad += a_ != b_
    assert all(len(r) == 12 for k, r in y["month_tables"].items()), y["year"]
liu = {y["year"]: y["month_tables"] for y in J["p399-415"]["years"]}
lt = ld = 0
for y in NB[:10]:
    for k, r in y["month_tables"].items():
        if k in liu[y["year"]]:
            for a_, b_ in zip(liu[y["year"]][k], r):
                lt += 1; ld += a_.replace("/", "") != b_.replace("/", "")
print(f"七、年表：六十年 × 各行 12 格结构全；每年相同的 14 行共 {tot} 格，与卷十四不同 {bad} 格（皆本版印误，见各年 print_notes）；卷十四两本逐格比 {lt} 格不同 {ld} 格（是非判定见知识库 15-19 篇附录 y14）")

# ---------- 八、日表（卷三十二，docx）----------
RB = json.loads((D / "B007-j32.json").read_text(encoding="utf-8"))
assert len(RB["shichen"]) == 60 and all(len(v) == 12 for v in RB["shichen"].values()), "日表六十日各十二时"
print("八、日表：六十日 × 十二时结构核对通过（逐格与卷七起例比对见 B007/32 篇）")
print("\n说明（印本互校与复算不合处，均照印本录入未改）：")
for n in notes:
    print("  -", n)
if problems:
    print("\n结构问题：", *problems, sep="\n  ")
    sys.exit(1)
