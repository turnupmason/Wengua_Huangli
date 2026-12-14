"""
B065《枕中记》自检（S1 登记、S2 逐段覆盖、S5、S6 疑误定位、S7 择日内容扫描）。
  python3 -X utf8 -P -E docs/sources/scripts/B065-枕中记/check.py [枕中记.docx]
不给路径时用 Mac 默认位置。查：
 ①字节数、sha256 与台账一致；②docx 只有 7 个段落、0 张表、0 个脚注；
 ③盘点 books/B065.md 覆盖表逐段字数＝原文实数，段号 ¶1–¶7 不缺不重，字数总和＝原文总字数；
 ④知识库 minsu/B065-枕中记.md 有 ¶1–¶6 每个非空段的梗概；
 ⑤盘点疑误表每条所引原字确在所记段内；全角／半角空格数与盘点一致；
 ⑥择日内容扫描：干支 0、宜 0、吉 0、凶 0；「忌」「甲」各 1 处且不是择日用语。
"""
import hashlib, re, sys, zipfile
from pathlib import Path

import docx

F = Path(sys.argv[1] if len(sys.argv) > 1 else '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/枕中记.docx')
ROOT = Path(__file__).resolve().parents[4]
BOOK = (ROOT / 'docs/sources/books/B065.md').read_text(encoding='utf-8')
KB = (ROOT / 'docs/knowledge/minsu/B065-枕中记.md').read_text(encoding='utf-8')
SHA, SIZE = '17112555279ebbae8c9ebbd6deafb2e654d66190b98640c5ef602b62a2039c34', 16453

bad, ok = [], []
def check(cond, msg):
    (ok if cond else bad).append(msg)

raw = F.read_bytes()
check(len(raw) == SIZE, f'字节数 {len(raw)}＝{SIZE}')
check(hashlib.sha256(raw).hexdigest() == SHA, 'sha256 与台账一致')

xml = zipfile.ZipFile(F).read('word/document.xml').decode('utf-8')
ps = [p.text for p in docx.Document(F).paragraphs]
check(len(ps) == 7 and len(re.findall(r'<w:p[ >]', xml)) == 7, f'段落数 {len(ps)}＝7')
check('<w:tbl' not in xml and 'footnoteReference' not in xml, '0 张表、0 个脚注')
check(ps[6] == '' and all(ps[:6]), '¶1–¶6 有字，¶7 空段')

rows = {int(n): int(c) for n, c in re.findall(r'^\| ¶(\d+) \| (\d+) \|', BOOK, re.M)}
check(sorted(rows) == list(range(1, 8)), f'覆盖表段号 {sorted(rows)}＝¶1–¶7')
check(all(rows.get(i + 1) == len(p) for i, p in enumerate(ps)), '覆盖表逐段字数＝原文实数')
total = sum(len(p) for p in ps)
check(sum(rows.values()) == total == 1424, f'字数总和 {sum(rows.values())}＝原文 {total}＝1424')

for i in range(1, 7):
    check(re.search(rf'^### ¶{i}\b', KB, re.M) is not None, f'知识库有 ¶{i} 梗概')

doubts = re.findall(r'^\| Y(\d+) \| ¶(\d)[^|]*\| 「([^」]+)」', BOOK, re.M)
check(len(doubts) >= 8, f'疑误表 {len(doubts)} 条')
for no, para, s in doubts:
    check(s in ps[int(para) - 1], f'Y{no}「{s}」在 ¶{para}')
check(sum(p.count('　') for p in ps) == 4 and sum(p.count(' ') for p in ps) == 4, '全角空格 4、半角空格 4')

t = ''.join(ps)
check(not re.search('[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]', t), '干支 0 处')
check(all(t.count(c) == 0 for c in '宜吉凶'), '宜、吉、凶 0 处')
check(t.count('忌') == 1 and '時宰所忌' in t, '「忌」1 处＝時宰所忌（嫉忌）')
check(t.count('甲') == 1 and '甲第' in t, '「甲」1 处＝甲第（宅第）')

print('\n'.join('✓ ' + m for m in ok))
print('\n'.join('✗ ' + m for m in bad) if bad else f'自检通过：{len(ok)} 项全过。')
sys.exit(1 if bad else 0)
