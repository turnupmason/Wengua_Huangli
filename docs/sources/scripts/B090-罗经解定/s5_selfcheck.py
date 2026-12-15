"""B090《罗经解定》S5 总自检：一条命令跑完全部生成、自检与他书互核。

用法（在仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/B090-罗经解定/s5_selfcheck.py <草稿输出目录>
一、复刻：8 个生成脚本输出到草稿目录，与库内 16 份 JSON 逐字节比对；json2txt 生成的 16 份 .txt 也逐字节比对。
二、自检：6 个 *_check.py 对库内数据跑，退出码须为 0。
三、他书互核（同表比对，已收他书数据在 docs/sources/data/）：
  1 纳音 30 组  ↔ B008《星历考原》卷一纳音表
  2 十二辟卦 72 爻浑天纳甲 ↔ B008 纳甲表；辟卦月序 ↔ B008 月建辟卦
  3 二十八宿分十二支（p071） ↔ B008 禽象表宫分
  4 p079 恩用难仇 ↔ B014《选择求真》卷三各山恩用仇难（B014「财」＝本书「仇」）
  5 p200 三十八将 ↔ 本书 p201–p209 文字（tu_build.py 内断言）
末行打印通过项数；任一项不过即非零退出。
"""
import json, subprocess, sys, pathlib, filecmp

ROOT = pathlib.Path(__file__).resolve().parents[4]
S = ROOT / "docs/sources/scripts/B090-罗经解定"
D = ROOT / "docs/sources/data"
O = pathlib.Path(sys.argv[1])
O.mkdir(parents=True, exist_ok=True)
PY = [sys.executable, "-X", "utf8", "-P", "-E"]
ok, bad = [], []


def run(args, label):
    r = subprocess.run(PY + [str(a) for a in args], cwd=ROOT, capture_output=True, text=True)
    (ok if r.returncode == 0 else bad).append(label)
    if r.returncode:
        print("FAIL", label, r.stdout[-500:], r.stderr[-800:])
    return r.stdout


# 一、复刻
for script, arg in [("build_juan1_tables.py", O / "B090-卷一九星卦例.json"), ("p041_080_build.py", O / "B090-p041-080.json"),
                    ("liushilong_build.py", O / "B090-六十龍立成.json"), ("juan2_tables.py", O / "B090-卷二諸表.json"),
                    ("p121_160_build.py", O), ("p161_200_build.py", O), ("p201_240_build.py", O), ("tu_build.py", O)]:
    run([S / script, arg], f"生成 {script}")
run([S / "json2txt.py", O, O], "生成 json2txt.py")
for f in sorted(D.glob("B090-*.json")) + sorted(D.glob("B090-*.txt")):
    same = (O / f.name).exists() and filecmp.cmp(f, O / f.name, shallow=False)
    (ok if same else bad).append(f"复刻相同 {f.name}")
    if not same:
        print("DIFF", f.name)

# 二、自检
for script, arg in [("liushilong_check.py", D / "B090-六十龍立成.json"), ("p041_080_check.py", D / "B090-p041-080.json"),
                    ("p121_160_check.py", D), ("p161_200_check.py", D), ("p201_240_check.py", D), ("liushilong_duikan.py", D)]:
    run([S / script, arg], f"自检 {script}")

# 三、他书互核
J = lambda n: json.loads((D / n).read_text(encoding="utf-8"))
T2S = str.maketrans("復臨壯遯觀剝虛畢參張軫婁", "复临壮遁观剥虚毕参张轸娄")
b008 = J("B008-xiangshu.json")


def check(cond, label, detail=""):
    (ok if cond else bad).append(label)
    if not cond:
        print("FAIL", label, detail)


ny = J("B090-p041-080.json")["納音"]["表"]
mis = [r["干支"] for r in ny if r["納音"][-1] != b008["nayin"]["table"][r["干支"]]]
check(len(ny) == 30 and not mis, "互核1 纳音 30 组 ↔ B008", mis)

bg = J("B090-p097-101-bigua72.json")["rows"]
NJ = b008["najia"]["zhi"]
GUA = {"復": ("坤", "震"), "臨": ("坤", "兑"), "泰": ("坤", "乾"), "大壯": ("震", "乾"), "夬": ("兑", "乾"), "乾": ("乾", "乾"),
       "姤": ("乾", "巽"), "遯": ("乾", "艮"), "否": ("乾", "坤"), "觀": ("巽", "坤"), "剝": ("艮", "坤"), "坤": ("坤", "坤")}
tri = lambda r: GUA[r["辟卦"]][1] if r["爻"] <= 3 else GUA[r["辟卦"]][0]
cells = [r for r in bg if tri(r) in NJ]  # B008 只列乾坤震巽四卦六爻（坎离艮兑注「依例推」），只比这四卦所纳之爻
mis = [(r["辟卦"], r["爻"]) for r in cells if r["干支（印）"] != NJ[tri(r)][r["爻"] - 1]]
check(len(bg) == 72 and len(cells) == 60 and not mis, f"互核2a 辟卦纳甲 {len(cells)}/72 爻（乾坤震巽所纳）↔ B008 纳甲", mis)
order = ["寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥", "子", "丑"]
by_zhi = {r["支"]: r["辟卦"].translate(T2S) for r in bg}
check([by_zhi[z] for z in order] == b008["yuejian_bigua"]["gua"], "互核2b 辟卦月序 ↔ B008 月建辟卦")

xiu = J("B090-p041-080.json")["二十八宿分支"]["表"]
mis = [z for z, v in xiu.items() if v.translate(T2S) != b008["qinxiang_28"]["gong"][z]]
check(not mis, "互核3 二十八宿分十二支 ↔ B008", mis)

b014 = {}
for line in (D / "B014-qizheng.txt").read_text(encoding="utf-8").splitlines():
    if line.startswith("山 ") and "|主星" in line:
        p = dict(x.split(" ", 1) for x in line.split("|")[1:])
        b014[p["主星"]] = p
mis = []
for r in J("B090-p079-gongzhu-enchou.json")["rows"]:
    w = {"土計": "土", "木炁": "木", "火羅": "火", "水孛": "水"}.get(r["主星"], r["主星"])
    if w in b014:
        for mine, theirs in (("恩", "恩"), ("用", "用"), ("難", "难"), ("仇", "财")):
            if r[mine][0] != b014[w][theirs]:
                mis.append((r["宫"], mine, r[mine], b014[w][theirs]))
check(mis == [("卯", "仇", "木炁", "金")], "互核4 p079 恩用难仇 ↔ B014（只卯宫仇格不合，见 yiwu.md）", mis)
check(all(r["恩"] == "金水" for r in J("B090-p079-gongzhu-enchou.json")["rows"] if r["主星"] in "日月"),
      "互核4b 日月以金水为恩 ↔ B014「丙午丁未喜金水同辅」")

print(f"\n通过 {len(ok)} 项，不过 {len(bad)} 项")
sys.exit(1 if bad else 0)
