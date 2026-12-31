"""诸书逐日对照表（G1）：把四部书的「月 × 日干支」逐日表合成一张，供 App 的「诸书对照／查漏补缺」用。

输入（均为本目录已录数据，AI 录入整理；创始人 2026-12-06 授权默认审定）：
- B007《协纪辨方书》月表（B007-yuebiao.json）：吉神、凶神、宜、忌；
- B013《鳌头通书》十二月逐日宜忌（B013-v6-months.json）：吉神、凶神、宜、忌（繁体转简体，t2s_terms.py）；
- B066《诹吉便览》逐日（B066-zhuji.json）：吉神、凶神、宜；
- B079《臞仙肘后神枢》逐月吉凶日（B079-zhuyue.json）：等级；
- B015《董公选择日要览》十二月 × 建除逐日（B015-dong-yueri.json）：宜、忌（1.14.0 起，D-0010）；
- B085《选择》卷五 薛凤祚《历学会通·中法选择部》逐日（B085-lixue-720.jsonl）：宜、不宜（1.14.0 起，D-0010）。
董公记票（创始人 2026-12-07「不必被《董公选》里苛刻的神煞吓到」）：只记书中点名的事——点名所忌，或原文写「百事／诸事」忌（buyi）；
点名所宜且该干支细判不为凶类者记宜。当日总断、干支细判为凶而未点名此事的，不记票。日下神煞吉凶混列，不拆入吉神／凶神栏。
输出：duizhao-720.json（本目录）与 apps/huangli/server/data/duizhao-720.json（逐字节相同）。
月一律为节气月（1 = 寅月）。运行：python -X utf8 duizhao_build.py
"""
import json
from pathlib import Path

from t2s_terms import T2S, t2s

D = Path(__file__).resolve().parent
OUT = [D / "duizhao-720.json", D.parents[2] / "apps" / "huangli" / "server" / "data" / "duizhao-720.json"]
GAN, ZHI = "甲乙丙丁戊己庚辛壬癸", "子丑寅卯辰巳午未申酉戌亥"
JIAZI = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
CN_MONTH = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"]

xieji = json.loads((D / "B007-yuebiao.json").read_text(encoding="utf-8"))["months"]
aotou = json.loads((D / "B013-v6-months.json").read_text(encoding="utf-8"))["months"]
zhuji = {d["day"]: d for d in json.loads((D / "B066-zhuji.json").read_text(encoding="utf-8"))["days"]}
quxian = json.loads((D / "B079-zhuyue.json").read_text(encoding="utf-8"))["days"]
lixue = {}
for line in (D / "B085-lixue-720.jsonl").read_text(encoding="utf-8").splitlines():
    r = json.loads(line)
    lixue[(CN_MONTH.index(r["month"]) + 1, r["day"])] = {"jishen": [], "xiongshen": [], "yi": r["yi"], "ji": r["buyi"]}
assert len(lixue) == 720

DONG_BAD = {"凶", "大凶", "不可用", "不吉", "不宜", "不利", "忌用", "忌", "更不吉", "不用（按语）"}
DONG_GOOD = {"上吉", "大吉", "吉", "次吉", "又次吉", "小吉", "可用"}
JIANCHU = "建除满平定执破危成收开闭"
dong = {}
for mo in json.loads((D / "B015-dong-yueri.json").read_text(encoding="utf-8"))["months"]:
    m = mo["month"]
    for day in mo["days"]:
        for gz in (g for g in JIAZI if g[1] == day["zhi"]):
            assert JIANCHU[(ZHI.index(gz[1]) - ZHI.index(ZHI[(m + 1) % 12])) % 12] == day["jianchu"], (m, gz)
            det = day["ganzhi"].get(gz) or day["ganzhi"].get("余" + gz[1]) or {}
            lv = det.get("level") or day["verdict"]
            ji = list(day["ji"])
            ok = lv not in DONG_BAD and (lv in DONG_GOOD or day["verdict"] in DONG_GOOD | {"分干支"})
            yi = list(day["yi"]) if ok else []
            # 1.32.0（D-0028 Q01 选 B、Q32 K1 K2）：只记点名之事——日下只写「不宜用事」的四处（正月收亥、二月建卯、三月平未、七月执丑）
            # 不折成「百事」忌；正月平巳「百事」原文没有（段 13）；四月满未「婚姻起造二事不载」是没写、不是忌（段 53）。五月余午原已只记埋葬（「别事」不算）
            if (m, gz[1]) in {(1, "亥"), (2, "卯"), (3, "未"), (7, "丑"), (1, "巳")}:
                ji = [t for t in ji if not t.startswith("百事")]
            if (m, gz[1]) == (4, "未"):
                ji = [t for t in ji if t not in ("婚姻", "起造（不载）")]
            dong[(m, gz)] = {"jishen": [], "xiongshen": [], "yi": yi, "ji": ji,
                             "buyi": any("百事" in t or "诸事" in t for t in ji)}
            # 2026-12-30（官网盲审）：这天的总断照录，只供页面如实写「说这天大凶，没点名这件事」，不记票（D-0010）
            if lv in DONG_BAD | DONG_GOOD | {"慎用", "平", "小用"}:
                dong[(m, gz)]["zd"] = lv.replace("（按语）", "") + ("，宜慎" if "宜慎" in (det.get("why") or "") else "")
            # fix14 K1：干支细判原话（「同上」「同甲申」照所指那条展开），只给页面如实说明，不记票（不改等级）
            why = det.get("why") or ""
            keys = list(day["ganzhi"])
            while why == "同上" or (why.startswith("同") and why[1:] in day["ganzhi"]):
                ref = keys[keys.index(next(k for k in keys if day["ganzhi"][k] is det)) - 1] if why == "同上" else why[1:]
                det = day["ganzhi"][ref]
                why = det.get("why") or ""
            if why:
                dong[(m, gz)]["xi"] = why
                dong[(m, gz)]["xl"] = lv
assert len(dong) == 720

assert len(set(T2S)) == len(T2S)
# 1.32.0（D-0028 Q30）：《鳌头》卷六逐日表 14 格忌栏衍字（B013 疑误五之二 Y5T-02、06、07、08、10、13、14、15、17、19、20、21、24、29），删去
AO_YAN = {(2, "己丑"): ["祭祀"], (4, "丁卯"): ["穿井"], (4, "辛卯"): ["栽种"], (5, "辛未"): ["安葬"], (6, "丙寅"): ["上官"], (6, "庚申"): ["动土"],
          (7, "癸未"): ["出行"], (7, "甲午"): ["出行", "牧养"], (7, "丙辰"): ["上梁"], (8, "丁丑"): ["牧养"], (8, "甲申"): ["交易"], (8, "辛亥"): ["移徙"], (9, "辛卯"): ["嫁娶"]}
# 1.32.0（D-0028 Q31）：《诹吉便览》宜事按存疑校正（B066-cunyi.json「据他书改作」，以协纪用事名为准）
ZHUJI_FIX = {(10, "丙寅"): {"修整垣墙": "修饰垣墙"}, (1, "辛未"): {"纳财": "纳畜"}, (4, "乙亥"): {"扫除": "解除"}, (7, "壬午"): {"求福": "祈福"},
             (9, "甲申"): {"开市穿井": "开渠穿井"}, (11, "甲申"): {"立柱上梁": "竖柱上梁"}, (4, "丁亥"): {"沐浴": "祭祀", "破土坏垣": "破屋坏垣"},
             (10, "庚寅"): {"修置垣墙": "修饰垣墙"}, (6, "甲辰"): {"纳采": "纳财"}, (1, "丙午"): {"破屋": "破土"}, (2, "丙午"): {"修补墙垣": "修饰垣墙"},
             (9, "丙午"): {"土": "动土"}, (7, "辛亥"): {"修饰墙垣": "修饰垣墙"}, (5, "辛酉"): {"扫舍": "扫舍宇"}, (4, "壬戌"): {"求衣疗病": "求医疗病"},
             (7, "癸亥"): {"修饰墙垣": "修饰垣墙"}}
# 1.32.0（D-0028 Q58 第 1、2 条）：《臞仙》六月壬子正四废误标「人和」（B085 卷二 PDF p035），按四废；《历学会通》出行同日宜忌并列的四格记「未提」
QUXIAN_FIX = {(6, "壬子"): "四废"}
LIXUE_BOTH = {(1, "甲午"), (2, "丁丑"), (2, "甲申"), (5, "丙辰")}
# 1.32.0（D-0028 Q02）：《协纪》卷三十五事类总集逐事吉日表（B007-j35.json），这九件事《协纪》一票按表；斩草排除月破日（C-B007-28）
J35 = {t["table"]: t["rows"] for t in json.loads((D / "B007-j35.json").read_text(encoding="utf-8"))["tables"]}
J35_USE = ["逐月造门吉日", "逐月作牛栏吉日", "逐月作马枋吉日", "养蚕作茧吉日", "逐月成服吉日", "逐月除服吉日", "逐月塑绘神像吉日", "定磉扇架吉日", "斩草吉日"]
def j35_of(m, gz):
    po = ZHI[(m + 1 + 6) % 12] == gz[1]
    return [t for t in J35_USE if gz in J35[t][CN_MONTH[m - 1]]["正"] + J35[t][CN_MONTH[m - 1]]["外"] and not (t == "斩草吉日" and po)]
used = set()

# 推算多出、印本漏的名里属吉神的（其余为凶神）；B007-yueshen.py 的分类
JIAO_JI = {"鸣吠", "鸣吠对", "除神", "天医", "福生", "解神", "月恩", "月德合", "阴德", "时德", "金堂", "玉宇", "时阳", "时阴", "天仓"}
months = {}
for m in range(1, 13):
    a = next(x for x in aotou if x["month"] == CN_MONTH[m - 1])
    row = {}
    for gz in JIAZI:
        x = xieji[str(m)]["日"][gz]
        o = a["byGanzhi"][gz]
        z = zhuji[gz]["months"][m - 1]
        assert z["m"] == m, (gz, m)
        aoji = [("嫁娶" if t2s(t) == "嫁取" else t2s(t)) for t in o.get("ji_", [])]  # 1.32.0（D-0028 Q58 第 3 条）：取通娶，归一
        for t in AO_YAN.get((m, gz), []):
            aoji.remove(t)
            used.add(("ao", m, gz, t))
        zy = list(z.get("yi", []))
        for wrong, right in ZHUJI_FIX.get((m, gz), {}).items():
            zy[zy.index(wrong)] = right
            used.add(("zj", m, gz, wrong))
        lx = lixue[(m, gz)]
        if (m, gz) in LIXUE_BOTH:
            assert "出行" in lx["yi"] and "出行" in lx["ji"], (m, gz)
            lx = {**lx, "yi": [t for t in lx["yi"] if t != "出行"], "ji": [t for t in lx["ji"] if t != "出行"]}
        qx = QUXIAN_FIX.get((m, gz), quxian[gz][m - 1])
        xj = {"jishen": x.get("吉神", []), "xiongshen": x.get("凶神", []), "yi": x.get("宜", []), "ji": x.get("忌", []), "buyi": bool(x.get("诸事不宜"))}
        # 1.32.0（D-0028 Q57、C-B007-21）：十二月乙巳「破土、安葬、启攒」另起一段、无宜忌字，复日逢德合「不忌亦不注宜」→不算宜
        if (m, gz) == (12, "乙巳"):
            xj["yi"] = [t for t in xj["yi"] if t not in ("破土", "安葬", "启攒")]
        # 2026-12-30：三月丙寅，四库本书影（卷二十二）「问名移徙解除求医疗病裁衣修造动土」，《诹吉便览》同；2012 年排印本漏「移徙」、衍「筑堤防」。印本照存 B007-yuebiao.json
        if (m, gz) == (3, "丙寅"):
            i = xj["yi"].index("解除")
            xj["yi"] = [t for t in [*xj["yi"][:i], "移徙", *xj["yi"][i:]] if t != "筑堤防"]
        # 1.32.0（D-0028 Q57、C-B007-23）：月表与推法不合的 26 格，另存「推算校正名」jiao（印本名照存 jishen/xiongshen），判定、排序读 jiao
        if "与推算不合" in x:
            jiao = {"jishen": list(xj["jishen"]), "xiongshen": list(xj["xiongshen"])}
            bad, add = x["与推算不合"]["书有算无"], list(x["与推算不合"]["算有书无"])
            for k in ("jishen", "xiongshen"):
                out = []
                for n in jiao[k]:
                    if n not in bad:
                        out.append(n)
                    elif add and (add[0] in JIAO_JI) == (k == "jishen") and len(bad) == len(x["与推算不合"]["算有书无"]):
                        out.append(add.pop(0))  # 一对一换名，留在原位
                jiao[k] = out
            for n in add:
                jiao["jishen" if n in JIAO_JI else "xiongshen"].append(n)
            xj["jiao"] = jiao
        if j35_of(m, gz):
            xj["j35"] = j35_of(m, gz)
        row[gz] = {
            "xieji": xj,
            "aotou": {"jishen": [t2s(t) for t in o.get("ji", [])], "xiongshen": [t2s(t) for t in o.get("xiong", [])],
                      "yi": [t2s(t) for t in o.get("yi", [])], "ji": aoji},
            "zhuji": {"jishen": z.get("ji", []), "xiongshen": z.get("xiong", []), "yi": zy},
            "quxian": qx,
            "dong": dong[(m, gz)],
            "lixue": lx,
        }
    months[str(m)] = row

assert len(used) == sum(len(v) for v in AO_YAN.values()) + sum(len(v) for v in ZHUJI_FIX.values()), used
assert quxian["壬子"][5] == "人和"

out = {
    "source": "诸书逐日对照（月×日干支 720 格）：B007 协纪月表、B013 鳌头通书逐日、B066 诹吉便览逐日、B079 臞仙逐月吉凶日、B015 董公逐日、B085 历学会通逐日。由 duizhao_build.py 从本目录数据生成；AI 录入整理；创始人 2026-12-06 授权默认审定。",
    "books": {
        "xieji": "《钦定协纪辨方书》卷二十至三十一月表（清乾隆官修）",
        "aotou": "《鳌头通书大全》十二月逐日宜忌（明熊宗立，钟义明校）",
        "zhuji": "《诹吉便览》逐日（清嘉庆，依协纪编的官修速查本）",
        "quxian": "《臞仙肘后神枢》逐月吉凶日（明朱权，成化刊本）",
        "dong": "《董公选择日要览》十二月建除逐日（清嘉庆蒋奇峰序本）",
        "lixue": "《历学会通·中法选择部》逐日宜忌（清薛凤祚；据《古今图书集成·选择部》）",
    },
    "months": months,
}
text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
for p in OUT:
    p.write_text(text, encoding="utf-8", newline="")
print("ok", len(text))
