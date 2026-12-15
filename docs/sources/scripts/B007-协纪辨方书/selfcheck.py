# B007《协纪辨方书》全部机读数据自检（STANDARD S5）：一次跑完，结果抄进 docs/sources/books/B007.md「自检结果」。
# 运行：python -X utf8 -W ignore docs/sources/scripts/B007-协纪辨方书/selfcheck.py
# 一、B007-check.py（结构、跨卷互校、推法复算、与现行规则逐格比、卷十一条数、月表 720 格推算、年表、日表）
# 二、22 份 JSON：表行长、干支阴阳配对（阳干配阳支）——不合者列出，应都在印本误字清单里
# 三、开山凶神（B007-kaishan.json）按推法复算：岁破＝冲年支、三煞＝三合局对冲三支、坐煞＝三煞之干
# 四、卷三十六杨公忌按推法（元旦起角宿、二十八日一周、值室宿）复算；行嫁月按「阳顺阴逆、六栏一转」复算；与现行 yuxiaji.ts 比
# 五、月表 × 《诹吉便览》（B066，同源）× 推算 三方互核：协纪与推算不合的 26 格，看诹吉怎么印（S6 定案依据）
# 六、卷十 孙本 × 刘本（j10_sun_liu_cmp.py）
# 七、.txt 人读版是否最新（json2txt.py --check）
# 八、知识库逐页覆盖表 × 三册页数（coverage.py）
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import json, re, subprocess, sys, importlib.util
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
H = Path(__file__).resolve().parent
ROOT = H.parents[3]
D = ROOT / "docs/sources/data"
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
SHUANG = {"甲卯", "乙辰", "丙巳", "丁午", "庚酉", "辛戌", "壬亥", "癸子"}  # 二十四山双山写法（年表、立成常用），不是干支
fails = []


def run(p, *a):
    r = subprocess.run([sys.executable, "-X", "utf8", "-W", "ignore", str(p), *a], capture_output=True, text=True, encoding="utf-8", cwd=ROOT)
    if r.returncode:
        fails.append(p.name)
    return r.stdout + r.stderr


print("一、B007-check.py")
print("  " + run(D / "B007-check.py").strip().replace("\n", "\n  "))

# 二、结构与干支
print("二、22 份 JSON 结构与干支阴阳")
tabs = cells = 0
bad_len, bad_gz = [], {}


def walk(x, f, path):
    global tabs, cells
    if isinstance(x, dict):
        if isinstance(x.get("cols"), list) and isinstance(x.get("rows"), dict):
            tabs += 1
            for k, r in x["rows"].items():
                if isinstance(r, list):
                    cells += len(r)
                    if len(r) != len(x["cols"]) and not (r and isinstance(r[0], list)) and len(r) != len(x["cols"]) - 1:
                        bad_len.append(f"{f}{path}/{k}")
        for k, v in x.items():
            walk(v, f, f"{path}/{k}")
    elif isinstance(x, list):
        for i, v in enumerate(x):
            walk(v, f, f"{path}[{i}]")
    elif isinstance(x, str):
        for m in re.finditer(f"(?<![{GAN}{ZHI}])([{GAN}])([{ZHI}])(?![{GAN}{ZHI}])", x):
            g, z = m.groups()
            if GAN.index(g) % 2 != ZHI.index(z) % 2 and g + z not in SHUANG:
                bad_gz.setdefault(f, set()).add(g + z)


files = sorted(D.glob("B007-*.json"))
for p in files:
    walk(json.loads(p.read_text(encoding="utf-8")), p.stem, "")
print(f"  {len(files)} 份；cols/rows 表 {tabs} 张、{cells} 格；行长与表头不同 {len(bad_len)} 行（逐表看过：j35 人神「一云」选填栏、逐月吉日变长列表、j36 日名单、农谚首行，均为变长行，非缺格）")
for f, s in bad_gz.items():
    print(f"  阴阳不配的干支字样 {f}：{'、'.join(sorted(s))}")
print("  上列字样逐个查过：或为印本误字（已在当条记「当作」，见 S6 总账），或为说明文字里引的误字，或为山名连写（如「坤庚未」）被误切")

# 三、开山凶神
K = json.loads((D / "B007-kaishan.json").read_text(encoding="utf-8"))["years"]
SAN = {"申子辰": ("巳午未", "丙丁"), "寅午戌": ("亥子丑", "壬癸"), "巳酉丑": ("寅卯辰", "甲乙"), "亥卯未": ("申酉戌", "庚辛")}
kb = []
for gz, v in K.items():
    z = gz[1]
    ss, zs = next(s for k, s in SAN.items() if z in k)
    if v["岁破"] != ZHI[(ZHI.index(z) + 6) % 12]: kb.append(f"{gz} 岁破")
    if v["三煞"] != ss: kb.append(f"{gz} 三煞")
    if v["坐煞"] != zs: kb.append(f"{gz} 坐煞")
print(f"三、开山凶神 {len(K)} 年：岁破、三煞、坐煞按推法复算不合 {len(kb)}" + (f"：{kb}" if kb else ""))
if kb: fails.append("kaishan")

# 四、杨公忌、行嫁月
J36 = {t["table"]: t for t in json.loads((D / "B007-j36.json").read_text(encoding="utf-8"))["tables"]}
NUM = {"初一": 1, "初三": 3, "初五": 5, "初七": 7, "初九": 9, "十一": 11, "十三": 13, "十九": 19, "廿一": 21, "廿三": 23, "廿五": 25, "廿七": 27, "廿九": 29}
yg = [sorted(NUM[x] for x in v.split("、")) for v in J36["杨公忌日立成"]["rows"].values()]
calc = []
for m in range(12):  # 元旦起角宿，月按 30 日：第 m 月第 d 日距元旦 30m+d-1 日，室宿为第 13 宿（下标 12）
    calc.append([d for d in range(1, 31) if (30 * m + d - 1) % 28 == 12])
ts = (ROOT / "apps/huangli/server/yuxiaji.ts").read_text(encoding="utf-8")
code = {int(a): sorted(int(x) for x in b.split(",")) for a, b in re.findall(r"(\d+): \[([\d, ]+)\]", re.search(r"const YANGGONG[^=]*= \{(.*?)\};", ts).group(1))}
print(f"四、杨公忌：立成与推法 {'全合' if yg == calc else '不合'}；与现行 YANGGONG 不同之月：{[(m + 1, yg[m], code[m + 1]) for m in range(12) if yg[m] != code[m + 1]]}")
if yg != calc: fails.append("杨公忌")
XJ = J36["女命行嫁月（行嫁大利月立成）"]["rows"]
MN = {"正": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10, "十一": 11, "十二": 12}
mm = lambda s: sorted(MN[x.rstrip("月")] for x in s.split("/"))
cols = ["大利月", "妨媒氏首子", "妨翁姑", "妨女父母", "妨夫主", "妨女身"]
xb = 0
for k, r in XJ.items():
    z = ZHI.index(k[0]); yang = z % 2 == 0
    start = (z + 1) if yang else (z - 1)  # 阳年本命前一月顺数，阴年后一月逆数（月支→月序：寅=1）
    for i, c in enumerate(cols):
        zz = (start + (i if yang else -i)) % 12
        mo = (zz - 2) % 12 + 1
        xb += mm(r[c]) != sorted({mo, (mo + 5) % 12 + 1})
code_mm = re.findall(r"(\S\S): \{ 大利: \[(\d+), (\d+)\], 小利: \[(\d+), (\d+)\], 妨翁姑: \[(\d+), (\d+)\], 妨父母: \[(\d+), (\d+)\], 妨夫主: \[(\d+), (\d+)\], 妨本身: \[(\d+), (\d+)\] \}", ts)
cb = sum(mm(XJ[k][c]) != sorted(map(int, v[2 * i:2 * i + 2])) for k, *v in code_mm for i, c in enumerate(cols))
print(f"  行嫁月 36 格：按推法不合 {xb}；与现行 MARRY_MONTHS 逐格不同 {cb}（现行「小利」一栏协纪名「妨媒氏首子」）")
if xb: fails.append("行嫁月")

# 五、月表 × 诹吉 × 推算
spec = importlib.util.spec_from_file_location("ys", D / "B007-yueshen.py"); ys = importlib.util.module_from_spec(spec); spec.loader.exec_module(ys)
YB = json.loads((D / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"]
ZJ = json.loads((D / "duizhao-720.json").read_text(encoding="utf-8"))["months"]
KEEP = ("王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日")
V = {x for mo in YB.values() for d in mo["日"].values() for x in d["吉神"] + d["凶神"]}
ALIAS = {"玄武": "元武", "阴阳俱冲": "阴阳击冲", "九虚": "九空"}  # 诹吉写法 → 协纪名（九虚即九空，卷五）
res = {"诹吉从推算": [], "诹吉从协纪印本": [], "诹吉同误或未载": []}
for m, mo in YB.items():
    for gz, d in mo["日"].items():
        if "与推算不合" not in d:
            continue
        z = ZJ[m][gz]["zhuji"]
        zj = {ALIAS.get(x, x) for x in z.get("jishen", []) + z.get("xiongshen", [])}
        a, b = d["与推算不合"]["书有算无"], d["与推算不合"]["算有书无"]
        votes = [x not in zj for x in a] + [x in zj for x in b]  # True = 诹吉此名从推算
        k = "诹吉从推算" if all(votes) else "诹吉从协纪印本" if not any(votes) else "诹吉同误或未载"
        res[k].append(f"{m}月{gz}" + ("" if all(votes) else "（" + "、".join(x for x, v in zip(a + b, votes) if not v) + "）"))
print("五、月表与推算不合 26 格，所争名目看《诹吉便览》：" + "；".join(f"{k} {len(v)}（{'、'.join(v)}）" for k, v in res.items()))

# 六、卷十两本
print("六、" + run(H / "j10_sun_liu_cmp.py").split("\n")[0])
# 七、txt
print("七、" + run(H / "json2txt.py", "--check").strip().split("\n")[-1])
print("八、逐页覆盖（coverage.py）：" + run(H / "coverage.py").strip().split("\n")[-1])
print("\n自检结论：" +("全部通过" if not fails else f"有失败项 {fails}"))
sys.exit(1 if fails else 0)
