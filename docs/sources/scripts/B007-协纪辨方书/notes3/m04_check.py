# 月表四月（卷二十三，下册 PDF p5–p25）：由 m04_raw.txt（逐日照图录）生成 m04.json，并做三项检查。
# python -W ignore m04_check.py   （先生成 JSON，再报告；违例只报告，不改）
import json, re, importlib.util
from pathlib import Path

H = Path(__file__).resolve().parent
REPO = Path("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data")
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]

# 印本明显误字：印本 → 应作（列表里保留印本字样，此表供下游归一）
ERRATA = {"继世": "续世", "龙爵受封": "袭爵受封", "会亲龙": "会亲友", "修饰浴墙": "修饰垣墙", "天建": "月建",
          "扫舍": "扫舍宇", "定光": "宝光", "五虎": "白虎", "牲亡": "往亡", "明阴": "时阴", "上符": "土符",
          "同德合": "月德合", "玄武": "元武"}

HEAD = ("立夏四月节，天道西行，宜向西行，宜修造西方。天德在辛，天德合在丙，月德在庚，月德合在乙，月空在甲，宜修造、取士。"
        "月建在己，月破在亥，月厌在未，月刑在申，月害在寅，劫煞在寅，灾煞在卯，月煞在辰，忌修造、取土。初九日长星，二十五日短星。"
        "立夏前一日四绝、后八日往亡。小满四月中，日躔在申宫为四月将，宜用甲丙庚壬时。")
ZIBAI = {"孟年": [["黄", "白", "紫"], ["碧", "白", "绿"], ["赤", "白", "黑"]],
         "仲年": [["黑", "赤", "白"], ["紫", "黄", "白"], ["绿", "碧", "白"]],
         "季年": [["白", "绿", "碧"], ["白", "黑", "赤"], ["白", "紫", "黄"]]}
TAIL = "右六十干支，从建巳者。始立夏，终小满。其神煞吉凶，用事宜忌，具于表。"


def build():
    days, cur = {}, None
    for line in (H / "m04_raw.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            gz, p = re.match(r"## (\S+) p=(\d+)", line).groups()
            cur = days[gz] = {"page": int(p)}
        elif cur is not None and re.match(r"[HJXYNEZ]: ?", line):
            k, v = line[0], line[3:].strip()
            sp = lambda s: [x for x in s.split("、") if x]
            if k == "H": cur["header"] = v
            if k == "J": cur["ji"] = sp(v)
            if k == "X": cur["xiong"] = sp(v)
            if k == "Y": cur["yi"] = sp(v)
            if k == "N": cur["ji_shi"] = sp(v)
            if k == "E": cur["extra"] = v
            if k == "Z": cur["zhushi_buyi"] = v == "1"
    for d in days.values():
        e = {n: ERRATA[n] for n in d["ji"] + d["xiong"] + d["yi"] + d["ji_shi"] if n in ERRATA}
        if e: d["printed_errata"] = e
    out = {"month": 4, "juan": 23, "pages": [5, 25], "volume": "下册", "printed_pages": [876, 896],
           "conventions": ["名目照印本；印本误字保留，另在 printed_errata 给应作字（含「玄武」= 四库本避讳字「元武」）。",
                           "印本把单一用事拆印的「开仓库、出货财」「立券、交易」「平治、道涂」「破屋、坏垣」按用事全名合录；"
                           "印本「碓碨」「道涂」照仓库通用词表写作「安碓硙」「平治道途」（字形归一，非改字）。"],
           "head": {"text": HEAD, "zibai": ZIBAI, "month_table": {"甲己年": "建己巳", "乙庚年": "建辛巳", "丙辛年": "建癸巳",
                                                                  "丁壬年": "建乙巳", "戊癸年": "建丁巳"}},
           "days": days, "tail": TAIL}
    (H / "m04.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    return out


def main():
    out = build(); days = out["days"]; bad = []
    # 1 结构
    if list(days) != JIAZI: bad.append("干支次序不合六十甲子")
    for i, gz in enumerate(JIAZI):
        d = days.get(gz, {})
        if not d.get("header", "").startswith(gz) or not d["header"].endswith("日"): bad.append(f"{gz} 日头 {d.get('header')}")
        if d.get("page") != 6 + i // 3: bad.append(f"{gz} 页 {d.get('page')}")
        if not d.get("ji") or not d.get("xiong"): bad.append(f"{gz} 缺吉神/凶神")
        if not (d.get("yi") or d.get("ji_shi") or d.get("zhushi_buyi")): bad.append(f"{gz} 缺宜忌")
        if d.get("zhushi_buyi") and (d.get("yi") or d.get("ji_shi")): bad.append(f"{gz} 诸事不宜却有宜忌")
        for k in ("ji", "xiong", "yi", "ji_shi"):
            if len(set(d[k])) != len(d[k]): bad.append(f"{gz} {k} 有重复：" + "、".join(x for x in set(d[k]) if d[k].count(x) > 1))
    # 已知周期：建除（四月建巳）、纳音
    JC = "建除满平定执破危成收开闭"
    NAYIN = "海中金炉中火大林木路傍土剑锋金山头火涧下水城头土白蜡金杨柳木泉中水屋上土霹雳火松柏木长流水砂石金山下火平地木壁上土金箔金覆灯火天河水大驿土钗钏金桑柘木大溪水沙中土天上火石榴木大海水"
    for i, gz in enumerate(JIAZI):
        h = days[gz]["header"]; ny = NAYIN[(i // 2) * 3:(i // 2) * 3 + 3]
        jc = JC[(ZHI.index(gz[1]) - ZHI.index("巳")) % 12]
        if h[2:5] != ny: bad.append(f"{gz} 纳音印「{h[2:5]}」，推「{ny}」")
        if h[-2] != jc: bad.append(f"{gz} 建除印「{h[-2]}」，推「{jc}」")
    # 紫白：四月入中 孟年八白、仲年五黄、季年二黑（卷八）；印本格式：左列=南侧，右列=北侧，上行=西侧，下行=东侧
    NAME = {1: "白", 2: "黑", 3: "碧", 4: "绿", 5: "黄", 6: "白", 7: "赤", 8: "白", 9: "紫"}
    POS = [["西南", "西", "西北"], ["南", "中", "北"], ["东南", "东", "东北"]]
    STEP = {"中": 0, "西北": 1, "西": 2, "东北": 3, "南": 4, "北": 5, "西南": 6, "东": 7, "东南": 8}  # 顺飞次序
    for yr, c in (("孟年", 8), ("仲年", 5), ("季年", 2)):
        g = out["head"]["zibai"][yr]
        for r in range(3):
            for k in range(3):
                want = NAME[(c - 1 + STEP[POS[r][k]]) % 9 + 1]
                if g[r][k] != want: bad.append(f"紫白 {yr} 第{r+1}行第{k+1}格 印「{g[r][k]}」推「{want}」")
    print("== 1 结构/周期：", len(bad), "条"); [print("  ", b) for b in bad]

    # 2 规则对照
    sp = importlib.util.spec_from_file_location("ys", REPO / "B007-yueshen.py"); ys = importlib.util.module_from_spec(sp); sp.loader.exec_module(ys)
    KEEP = {"王日", "官日", "守日", "相日", "民日", "临日", "复日", "重日"}
    print("== 2 与 B007-yueshen.shensha(4, gz) 不合（印本误字已按 printed_errata 归一后比较）：")
    n2 = 0
    for gz in JIAZI:
        r = ys.shensha(4, gz); r = set(r) if not isinstance(r, dict) else set(r.get("吉神", [])) | set(r.get("凶神", []))
        r = {x for x in r if not x.endswith("日") or x in KEEP}
        d = days[gz]; got = {ERRATA.get(x, x) for x in d["ji"] + d["xiong"]}
        if r != got:
            n2 += 1; print(f"   {gz}  书多：{sorted(got - r)}  推多：{sorted(r - got)}")
    print("   合计", n2, "日")

    # 3 与 OCR 底稿之差
    draft = json.loads((REPO / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"]["4"]["日"]
    print("== 3 与 B007-yuebiao.json 四月底稿之差（加/减）：")
    tot = 0
    for gz in JIAZI:
        o, d = draft[gz], days[gz]; parts = []
        for k, ok in (("ji", "吉神"), ("xiong", "凶神"), ("yi", "宜"), ("ji_shi", "忌")):
            a, b = o.get(ok) or [], d[k]
            add = [x for x in b if x not in a]; rem = [x for x in a if x not in b]
            if b.count("出行") > a.count("出行") and "出行" not in add: add.append("（重出一段）")
            if add or rem: parts.append(f"{ok} +{add} -{rem}"); tot += len(add) + len(rem)
        if o.get("诸事不宜") != d["zhushi_buyi"]: parts.append("诸事不宜 变"); tot += 1
        if o.get("来源") != "docx": parts.append("（底稿缺日，以 B066 补）")
        if parts: print("  ", gz, "；".join(parts))
    print("   名目增删合计", tot)


main()
