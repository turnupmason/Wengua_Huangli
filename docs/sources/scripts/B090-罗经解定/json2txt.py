"""B090《罗经解定》机读表 → 同名 .txt 人读版（S4）。

用法：python3 -X utf8 -P -E json2txt.py [数据目录=docs/sources/data] [输出目录=同数据目录]
- 读数据目录下全部 B090-*.json，各写同名 .txt（只换扩展名）到输出目录；
- 规则：标量「键：值」；标量列表一行；字典列表按列名出表（首行「列：」，逐行用「｜」分格）；
  值都是字典的字典也按表出（首列为键）；格内嵌套压成一行（字典「键=值；」，列表「、」）。
- 只排版，不改字：断言 JSON 每个格值都原样出现在 .txt。
AI 录入整理；创始人 2026-12-06 授权默认审定。
"""
import json, sys, pathlib

D = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "docs/sources/data")
OUT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else D
SCRIPT = "docs/sources/scripts/B090-罗经解定/json2txt.py"


def inline(v):
    if isinstance(v, dict):
        return "；".join(f"{k}={inline(x)}" for k, x in v.items())
    if isinstance(v, list):
        sep = "／" if any(isinstance(x, (dict, list)) for x in v) else "、"
        return sep.join(inline(x) for x in v)
    return "" if v is None else str(v)


def is_scalar(v):
    return not isinstance(v, (dict, list))


def is_rows(v):
    return isinstance(v, list) and len(v) > 3 and all(isinstance(x, dict) for x in v)


def table(rows, lead=None, ind="  "):
    """rows: (键, dict) 对；长的字典列表格（>3 项）不压行，在本行下缩进出子表。返回行列表与数据行数。"""
    cols, subs = [], []
    for _, r in rows:
        for k, x in r.items():
            if is_rows(x):
                subs.append(k) if k not in subs else None
            elif k not in cols:
                cols.append(k)
    cols = [c for c in cols if c not in subs]
    head = ([lead] if lead else []) + cols
    out = [ind[:-2] + "列：" + "｜".join(head)]
    n = len(rows)
    for key, r in rows:
        cells = ([key] if lead else []) + [inline(r.get(c, "")) for c in cols]
        out.append(ind + "｜".join(cells))
        for c in subs:
            if c in r:
                sub = r[c] if is_rows(r[c]) else []
                out.append(f"{ind}  ［{c}］{inline(r[c]) if not sub else ''}")
                if sub:
                    lines, m = table([(None, x) for x in sub], ind=ind + "    ")
                    out.extend(lines)
                    n += m
    return out, n


def render(key, v, level, L, counter):
    h = "#" * min(level, 6)
    if is_scalar(v):
        L.append(f"{key}：{inline(v)}")
    elif isinstance(v, list) and all(is_scalar(x) for x in v):
        L.append(f"{key}（{len(v)}）：{'、'.join(inline(x) for x in v)}")
    elif isinstance(v, list) and all(isinstance(x, dict) for x in v):
        L.append(f"\n{h} {key}（{len(v)} 行）")
        lines, n = table([(None, x) for x in v])
        L.extend(lines)
        counter[0] += n
    elif isinstance(v, list):
        L.append(f"\n{h} {key}（{len(v)} 项）")
        for i, x in enumerate(v, 1):
            render(f"{key}[{i}]", x, level + 1, L, counter)
    elif v and all(isinstance(x, dict) and all(is_scalar(y) or (isinstance(y, list) and all(map(is_scalar, y))) for y in x.values()) for x in v.values()) \
            and len(v) > 1:
        L.append(f"\n{h} {key}（{len(v)} 行）")
        lines, n = table(list(v.items()), lead="键")
        L.extend(lines)
        counter[0] += n
    else:
        L.append(f"\n{h} {key}")
        for k, x in v.items():
            render(k, x, level + 1, L, counter)


def leaves(v):
    if isinstance(v, dict):
        for x in v.values():
            yield from leaves(x)
    elif isinstance(v, list):
        for x in v:
            yield from leaves(x)
    elif v not in (None, ""):
        yield str(v)


def main():
    files = sorted(D.glob("B090-*.json"))
    assert files, f"{D} 下没有 B090-*.json"
    OUT.mkdir(parents=True, exist_ok=True)
    for f in files:
        d = json.loads(f.read_text(encoding="utf-8"))
        src = d.get("source", {})
        name = src.get("书名") or src.get("書名") or "罗经解定"
        L = [f"# B090《{name}》{d.get('pages', '')}（胡国桢著；上海文明书局 1926 年印本；台账 B090）",
             f"# AI 录入整理；创始人 2026-12-06 授权默认审定；机读版 {f.name}；生成脚本 {SCRIPT}"]
        counter = [0]
        for k, v in d.items():
            if k == "pages":
                continue
            render(k, v, 2, L, counter)
        text = "\n".join(L) + "\n"
        miss = [x for x in leaves(d) if x not in text]
        assert not miss, (f.name, miss[:5])  # 每个格值都原样出现在 .txt
        (OUT / (f.stem + ".txt")).write_text(text, encoding="utf-8")
        print(f"{f.stem}.txt  表格行 {counter[0]}")


if __name__ == "__main__":
    main()
