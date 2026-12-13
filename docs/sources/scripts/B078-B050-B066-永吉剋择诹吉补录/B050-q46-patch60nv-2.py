# B050 六十女 甲子女至甲午女（上册书页 250–287、下册 288–311）按 docs/sources/data/B050-q46-60nv-heyan2.json 改正
# B050-60nv-extra.txt（注语用字、时辰忌、食神有气），存疑照录加注；再用 nv2json.py 重生成两份 B050-60nv.json。
# 与 B050-q46-patch60nv.py（乙未女至癸亥女）配套。2026-12-12，AI 录入整理；创始人 2026-12-06 授权默认审定。
# 用法：python B050-q46-patch60nv-2.py   （幂等）
import json, os, re, sys, io, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("p1", os.path.join(HERE, "B050-q46-patch60nv.py")); p1 = importlib.util.module_from_spec(spec); spec.loader.exec_module(p1)
HY = json.load(open(os.path.join(p1.DATA, "B050-q46-60nv-heyan2.json"), encoding="utf-8"))["women"]
DROP = re.compile(r"^# 存疑：(食神有气干栏印|末栏五圈印)")  # 已按原书重录，旧存疑作废
TAG = "# 复核（q46 2026-12-12）："

def patch(text):
    out = []; n = 0
    for b in re.split(r"(?m)^(?=## )", text):
        nv = b[3:5] if b.startswith("## ") else ""
        w = next((x for x in HY if x["nv"] == nv), None)
        if not w: out.append(b); continue
        lines = b.rstrip("\n").split("\n"); tail = b[len(b.rstrip("\n")):]
        new = []
        for l in lines:
            o = l
            if (w.get("shi") or w.get("ssyq")) and DROP.match(l): n += 1; continue
            if w.get("shi") and l.startswith("时 "):
                if not any(x.startswith("食神有气 ") for x in lines) and w.get("ssyq"): new.append("食神有气 " + w["ssyq"]); n += 1
                l = "时 " + w["shi"]
            if w.get("ssyq") and l.startswith("食神有气 "): l = "食神有气 " + w["ssyq"]
            for f in w["fix"]:
                if l.startswith(f["line"] + "：") and f["existing"] in l and f["printed"] not in l:
                    assert l.count(f["existing"]) == 1, (nv, f)
                    l = l.replace(f["existing"], f["printed"])
            n += l != o; new.append(l)
        have = {l for l in new if l.startswith(TAG)}
        for d in w.get("doubt", []):
            t = TAG + str(d)
            if t not in have: new.append(t); n += 1
        out.append("\n".join(new) + tail)
    return "".join(out), n

def main():
    t = open(p1.EXTRA, encoding="utf-8").read()
    t2, n = patch(t)
    for w in HY:  # 自检：fix 新文已在；时、食神有气整行已换；埋儿栏格式不变
        blk = re.search(rf"(?ms)^## {w['nv']}.*?(?=^## |\Z)", t2).group(0)
        for f in w["fix"]: assert f["printed"] in blk, (w["nv"], f["line"], f["printed"])
        if w.get("shi"):
            assert "时 " + w["shi"] in blk, w["nv"]
            assert re.search(r"(?m)^[●◐](.)时：犯埋儿杀大凶，俗忌勿用", w["shi"].split("|")[1]), w["nv"]
        if w.get("ssyq"): assert "食神有气 " + w["ssyq"] in blk, w["nv"]
    with open(p1.EXTRA, "w", encoding="utf-8", newline="\n") as f: f.write(t2)
    import subprocess, tempfile
    tmp = os.path.join(tempfile.mkdtemp(), "nv.json")
    subprocess.run([sys.executable, p1.NV2JSON, os.path.join(p1.DATA, "B050-60nv.txt"), tmp, p1.EXTRA], check=True)
    d = json.load(open(tmp, encoding="utf-8")); d["source"] = json.load(open(p1.COPIES[0], encoding="utf-8"))["source"]
    s = json.dumps(d, ensure_ascii=False, indent=1)
    for p in p1.COPIES:
        with open(p, "w", encoding="utf-8", newline="\n") as f: f.write(s)
    print("改动行数", n)

if __name__ == "__main__":
    main()
