# Compare y17.json (image reading) with the OCR draft B007-nianbiao.json for 甲午—癸卯; prints markdown rows.
import json, re, os
H = os.path.dirname(os.path.abspath(__file__))
D = json.load(open("D:/Wengua_Huangli/.claude/worktrees/book-xieji-fcb258/docs/sources/data/B007-nianbiao.json", encoding="utf-8"))
Y = json.load(open(os.path.join(H, "y17.json"), encoding="utf-8"))["years"]
GZ = [y["year"] for y in Y]
BY = {y["year"]: y for y in Y}
F = "B007-nianbiao.json"

def page_of(y, key):  # month-table page: 2nd page = 开山立向修方吉 table, 3rd = 三奇/开山凶/修方凶, 4th = 劫煞…月厌
    p = y["pages"]
    if key in ("劫煞", "灾煞", "月煞", "月刑", "月害", "月厌"): return p[3]
    if key in ("天道", "天德", "天德合", "月德", "月德合", "月空", "阳贵人", "阴贵人", "飞天禄", "飞天马") or key.startswith("月紫白"): return p[1]
    return p[2]

def norm(c):  # draft cell → same convention as y17 (stacked, no slash) for comparison
    return c.replace("/", "").replace("-", "")

rows = []
# ---- month tables
for gz in GZ:
    dm = D["years"][gz]["月表"]
    if not dm:
        rows.append(f"| {F} | years.{gz}.月表 | （空；OCR 注「月表未能逐格取全」） | 31 行 ×12 格＋三奇 8 节×3 全部据图录入 | {'、'.join('p%d' % p for p in BY[gz]['pages'][1:])} |")
        continue
    mine = BY[gz]["month_tables"]
    for k, v in dm.items():
        if k not in mine:
            # stray key: find best-matching row among all my years
            best = min(((sum(norm(a) != norm(b) for a, b in zip(v, BY[g]["month_tables"][kk])), g, kk)
                        for g in GZ for kk in BY[g]["month_tables"]), key=lambda t: t[0])
            rows.append(f"| {F} | years.{gz}.月表.{k}（非表头名） | {' '.join(x or '空' for x in v)} | 删除；此行实为 {best[1]} 年「{best[2]}」（差 {best[0]} 格） | p{page_of(BY[best[1]], best[2])} |")
            continue
        m = mine[k]
        diff = [i for i, (a, b) in enumerate(zip(v, m)) if norm(a) != norm(b)]
        if not diff:
            continue
        if len(diff) > 3:
            best = min(((sum(norm(a) != norm(b) for a, b in zip(v, BY[g]["month_tables"][k])), g) for g in GZ), key=lambda t: t[0])
            src = f"（草稿此行与 {best[1]} 年同行仅差 {best[0]} 格，属错年串行）" if best[1] != gz and best[0] <= 1 else "（OCR 列位错乱）"
            rows.append(f"| {F} | years.{gz}.月表.{k} 整行 | {' '.join(x or '空' for x in v)} | {' '.join(x or '空' for x in m)}{src} | p{page_of(BY[gz], k)} |")
        else:
            for i in diff:
                rows.append(f"| {F} | years.{gz}.月表.{k} {Y[0] and ['正','二','三','四','五','六','七','八','九','十','十一','十二'][i]}月 | {v[i] or '空'} | {m[i] or '空'} | p{page_of(BY[gz], k)} |")
    for k in mine:
        if k not in dm:
            rows.append(f"| {F} | years.{gz}.月表.{k} | （缺） | {' '.join(x or '空' for x in mine[k])} | p{page_of(BY[gz], k)} |")
    rows.append(f"| {F} | years.{gz}.三奇 | （缺） | 乙 {' '.join(BY[gz]['sanqi']['乙'])}；丙 {' '.join(BY[gz]['sanqi']['丙'])}；丁 {' '.join(BY[gz]['sanqi']['丁'])} | p{BY[gz]['pages'][2]} |")

# ---- text: tokenize the whole draft blob and match key/value blocks to years
KEYS = ["岁德合", "岁支德", "岁德", "阳贵人", "阴贵人", "岁禄", "岁马", "奏书", "博士", "贪狼", "巨门", "武曲", "文曲",
        "三合前方", "三合后方", "神后", "功曹", "天罡", "胜光", "传送", "河魁", "太阳", "太阴", "龙德", "龙徳", "福德",
        "太岁", "岁破", "三煞", "坐煞向煞", "浮天空亡", "年克山家", "阴府太岁", "六害", "死符", "灸退", "巡山罗喉", "病符",
        "天官符", "地官符", "大煞", "大将军", "力士", "蚕室", "蚕官", "蚕命", "岁刑", "黄幡", "豹尾", "飞廉", "丧门", "吊客",
        "白虎", "金神", "独火", "破败五鬼", "五鬼"]
STOP = "开山立向修方吉|开山立向修方凶|开山凶|立向凶|修方凶|三元紫白|盖山黄道|通天窍|走马六壬|四利三元|十二吉山宜|月正|上元|中元|下元|纳音|干"
blob = "\n".join("\n".join(D["years"][g]["文字"]) for g in GZ)
pat = re.compile("(" + "|".join(sorted(KEYS, key=len, reverse=True)) + ")")
toks = []
for line in blob.split("\n"):
    parts = pat.split(line)
    for i in range(1, len(parts), 2):
        val = re.split(STOP, parts[i + 1])[0].strip(" -—·丄")
        toks.append((parts[i].replace("龙徳", "龙德"), val))

def mine_items(y):
    j, x = y["ji_text"], y["xiong_text"]
    d = {k: j[k] for k in ["岁德", "岁德合", "岁支德", "阳贵人", "阴贵人", "岁禄", "岁马", "奏书", "博士"]}
    d.update(j["盖山黄道"]); d.update({k: v for k, v in j["走马六壬"].items() if k != "十二吉山宜"}); d.update(j["四利三元"])
    d["三合前方"] = j["通天窍"]["三合前方"].replace(" ", ""); d["三合后方"] = j["通天窍"]["三合后方"].replace(" ", "")
    for blk in x.values():
        for k, v in blk.items():
            d["巡山罗喉" if k == "巡山罗睺" else k] = v.replace(" ", "")
    return d

MI = {g: mine_items(BY[g]) for g in GZ}
GROUPS = [["岁德", "岁德合", "岁支德", "阳贵人", "阴贵人", "岁禄", "岁马", "奏书", "博士"], ["贪狼", "巨门", "武曲", "文曲"],
          ["神后", "功曹", "天罡", "胜光", "传送", "河魁"], ["太阳", "太阴", "龙德", "福德"], ["三合前方", "三合后方"],
          ["太岁", "岁破", "三煞", "坐煞向煞", "浮天空亡"], ["年克山家", "阴府太岁", "六害", "死符", "灸退"], ["巡山罗喉", "病符"],
          ["天官符", "地官符", "大煞", "大将军", "力士", "蚕室", "蚕官", "蚕命", "岁刑", "黄幡", "豹尾", "飞廉", "丧门", "吊客", "白虎", "金神", "独火", "五鬼", "破败五鬼"]]
seen = set(); txt_rows = []; found = {g: set() for g in GZ}
i = 0
while i < len(toks):
    for G in GROUPS:
        if toks[i][0] == G[0]:
            blk = []
            j = i
            while j < len(toks) and len(blk) < len(G) and toks[j][0] == G[len(blk)]:
                blk.append(toks[j][1]); j += 1
            if len(blk) >= 2 and all(blk) and not (G[0] == "太岁" and len(blk[0]) != 1):
                score = lambda g: sum(MI[g].get(k) == v for k, v in zip(G, blk))
                g = max(GZ, key=score)
                for g2 in GZ:  # identical blocks are shared by several years
                    if score(g2) == len(blk): found[g2].update(G[:len(blk)])
                key = (g, G[0], tuple(blk))
                if key not in seen:
                    seen.add(key)
                    for k, v in zip(G, blk):
                        found[g].add(k)
                        if MI[g].get(k) != v:
                            txt_rows.append((g, k, v, MI[g].get(k)))
            break
    i += 1

if __name__ == "__main__":
    print("## 月表\n"); print("\n".join(rows))
    print("\n## 文字（草稿碎片按内容归年后比对）\n")
    for g, k, v, m in txt_rows:
        print(f"| {F} | years.{g}.文字 {k} | {v} | {m} | p{BY[g]['pages'][0]}–{BY[g]['pages'][1]} |")
    print("\n## 草稿中找不到的文字项（全部据图补录）\n")
    for g in GZ:
        miss = [k for k in MI[g] if k not in found[g]]
        print(f"- {g}: {len(MI[g]) - len(miss)}/{len(MI[g])} 项可在草稿碎片中找到；缺 {len(miss)} 项" + (f"：{'、'.join(miss)}" if miss else ""))
