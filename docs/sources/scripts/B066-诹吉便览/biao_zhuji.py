# 《诹吉便览》六十甲子逐日页「各行」「命宜忌」两行的断句：由 B066-zhuji.json 生成，写进 docs/dianji/B066-表.md
# 用法（仓库根目录）：python -X utf8 docs/sources/scripts/B066-诹吉便览/biao_zhuji.py [--write]
#   不带 --write 只比对，不一样就退出码 1。
# 原书这两处一列一列竖排，列尾正好断在一句中间；JSON 按列存。照列尾断会成「…同取旺；于春令…」，
# 所以：列尾先接起来；「各行」只在原书空格处断；「命宜忌」只在「某命为／平／值／忌／用／传」「又」前面断。
import json, os, re, sys

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..")
PAGE = os.path.join(R, "dianji", "B066-表.md")
Z = "[子丑寅卯辰巳午未申酉戌亥]"

# JSON 照原书录；页面用改正后的字（见 docs/sources/books/B066.md），七天的末句按「三合一组」改正
FIX = {
    "甲子": ("又戌寅午戌命", "又戊寅午戌命"), "乙丑": ("又戌寅午戌命", "又戊寅午戌命"),
    "丙寅": ("又巳巳酉丑命", "又己巳酉丑命"), "丁卯": ("又巳巳酉丑命", "又己巳酉丑命"),
    "甲戌": ("又巳亥卯未命", "又己亥卯未命"), "壬午": ("子辰命劫煞日", "子辰命灾煞日"), "丙申": ("又辛亥未命", "又辛亥卯未命"),
}


def lines(d):
    return "各行：" + "；".join(re.split(r"[ 　]+", "　".join(d["lines"]).strip())) + "。"


def mingyi(d):
    """列尾用「；」接，不在新一句开头的「；」去掉；原书的空格断成「；」。"""
    t = re.sub("；(?!" + Z + "(?:" + Z + "|甲){0,4}命(?:为|平|值|忌|用|传)|又)", "", "；".join(d["mingyi"]))
    a, b = FIX.get(d["day"], ("", ""))
    assert a in t, d["day"]
    return "命宜忌：" + re.sub(r"[ 　]+", "；", t.replace(a, b) if a else t) + "。"


def main():
    days = json.load(open(os.path.join(R, "sources", "data", "B066-zhuji.json"), encoding="utf-8"))["days"]
    s = open(PAGE, encoding="utf-8", newline="").read()
    page = s.split("\n")
    at = {k: [i for i, l in enumerate(page) if l.startswith(k)] for k in ("各行：", "命宜忌：")}
    assert all(len(v) == len(days) == 60 for v in at.values()), {k: len(v) for k, v in at.items()}
    bad = 0
    for k, make in (("各行：", lines), ("命宜忌：", mingyi)):
        for i, d in zip(at[k], days):
            cr = "\r" if page[i].endswith("\r") else ""
            new = make(d)
            if page[i].rstrip("\r") != new:
                bad += 1
                print(f"{d['day']} 第 {i + 1} 行\n  页 {page[i].strip()}\n  新 {new}")
            page[i] = new + cr
    print("不一样", bad)
    if "--write" in sys.argv:
        open(PAGE, "w", encoding="utf-8", newline="").write("\n".join(page))
    return bad


if __name__ == "__main__":
    sys.exit(1 if main() and "--write" not in sys.argv else 0)
