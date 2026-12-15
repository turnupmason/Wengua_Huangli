#!/usr/bin/env python3
"""B089 知识库拆分核对：zeri/B089 分段稿删去的每一段，是否完整搬到了新分类文件。

用法（仓库根目录）：
  python3 -X utf8 -P -E docs/sources/scripts/B089-造命宗镜集/check_knowledge_move.py [基线提交=12ca84a] [输出.md]

做法：
- `git diff -U0 <基线> HEAD -- docs/knowledge/zeri/B089/` 取每一条被删行；
- 目标语料只取新分类文件 knowledge/{qimen,liuren,yunqi,fengshui}/B089-*.md（不把分段稿本身算进去）；
- 比对前两边都只留汉字、字母、数字（去掉标题符、表格线、粗体、标点、空白），所以标题、排版、标点变化不算差；
- 被删行按标点、表格竖线切成字句（≥2 字），每个字句须在语料里原样找到。找不到的逐条列出。
退出码：有漏＝1，无漏＝0。
"""
import re
import subprocess
import sys
from pathlib import Path

BASE = sys.argv[1] if len(sys.argv) > 1 else "12ca84a"
OUT = sys.argv[2] if len(sys.argv) > 2 else None
ROOT = Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
KEEP = re.compile(r"[^0-9A-Za-z㐀-䶿一-鿿\U00020000-\U0002ffff〇]")
SPLIT = re.compile(r"[，。；：、！？,;:!?|（）()「」『』《》〈〉\[\]【】—…～~＝=＋+→←／/\s]+")


def norm(s: str) -> str:
    s = re.sub(r"\]\([^)]*\)", "]", s)  # 链接只留文字
    return KEEP.sub("", s)


def removed_lines():
    diff = subprocess.check_output(
        ["git", "-c", "core.quotepath=off", "diff", "-U0", BASE, "HEAD", "--", "docs/knowledge/zeri/B089/"],
        cwd=ROOT, text=True)
    cur = None
    for ln in diff.splitlines():
        if ln.startswith("--- "):
            cur = ln[6:] if ln.startswith("--- a/") else ln[4:]
        elif ln.startswith("-") and not ln.startswith("---"):
            yield cur, ln[1:]


def corpus():
    files = []
    for d in ("qimen", "liuren", "yunqi", "fengshui"):
        files += sorted((ROOT / "docs/knowledge" / d).glob("B089-*.md"))
    return files, "".join(norm(f.read_text(encoding="utf-8")) for f in files)


def main():
    files, text = corpus()
    total_lines = total_segs = whole = 0
    miss = []
    for fn, line in removed_lines():
        if not norm(line):
            continue
        total_lines += 1
        whole += norm(line) in text  # 更严：整行去排版后原样连续出现
        for seg in SPLIT.split(re.sub(r"\]\([^)]*\)", "]", line)):
            n = norm(seg)
            if len(n) < 2:
                continue
            total_segs += 1
            if n not in text:
                miss.append((Path(fn).name, seg.strip(), line.strip()))
    out = [f"# B089 知识库拆分核对结果（基线 {BASE} → HEAD）", "",
           f"- 命令：`python3 -X utf8 -P -E docs/sources/scripts/B089-造命宗镜集/check_knowledge_move.py {BASE}`",
           f"- 语料文件 {len(files)} 个：" + "、".join(str(f.relative_to(ROOT / 'docs/knowledge')) for f in files),
           f"- 被删的有字行 {total_lines} 行，切成字句 {total_segs} 个；在语料里找不到的 {len(miss)} 个。",
           f"- 更严一层：整行去排版后在语料里原样连续出现的 {whole}／{total_lines} 行。", ""]
    if miss:
        out += ["| 分段稿 | 找不到的字句 | 原行 |", "|---|---|---|"]
        out += [f"| {a} | {b} | {c[:160].replace('|', '｜')} |" for a, b, c in miss]
    res = "\n".join(out) + "\n"
    if OUT:
        Path(OUT).write_text(res, encoding="utf-8")
    print(res if len(res) < 20000 else res[:20000] + "\n……（截断，全文见输出文件）")
    return 1 if miss else 0


if __name__ == "__main__":
    sys.exit(main())
