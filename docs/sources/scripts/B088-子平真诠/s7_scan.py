# B088 S7：全书有无择日规则。扫排印本全文（PDF 文字层）与刻本逐页表（内容起讫、异文、补收三栏），数择日用语。
# 运行（仓库根目录）：python3 -X utf8 -P -E "docs/sources/scripts/B088-子平真诠/s7_scan.py" <排印本PDF：子平真诠-沈孝瞻原著.pdf>
# 刻本逐页表只录起讫与异文，刻本全文无文字层；刻有排无的段落已全部记在补收栏，故两处合扫即覆盖全书文字。
import sys, re, fitz
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[4]
pai = ''.join(p.get_text() for p in fitz.open(sys.argv[1]))
assert len(re.findall(r'[一-鿿]', pai)) > 20000, '排印本文字层不全'
kan = (ROOT / 'docs/sources/books/B088/huikan-pages.tsv').read_text(encoding='utf8')
TERMS = ['择日', '择吉', '吉日', '擇日', '擇吉', '日课', '日課', '嫁娶', '婚', '安葬', '葬', '修造', '动土', '動土', '上梁', '入宅', '出行', '移徙', '开市', '開市',
         '黄道', '黃道', '黑道', '建除', '神煞', '太岁', '太歲', '岁破', '歲破', '三煞', '坐山', '山向', '造命']
hits = {t: (pai.count(t), kan.count(t)) for t in TERMS}
for t, (a, b) in hits.items():
    if a or b:
        print(f'{t}：排印本 {a}，刻本表 {b}')
        for src, txt in (('排', pai), ('刻', kan)):
            for m in re.finditer(t, txt):
                print(f'   {src}：', txt[max(0, m.start() - 20):m.end() + 12].replace('\n', ''))
# 只许两处命中：「造命」＝第十七篇「子平先生造命，无是说也」，指推命立说；「神煞」＝第二十一篇异文注「孤辰、八煞皆神煞名」，该篇正是说星辰神煞无关格局
assert {t for t, v in hits.items() if any(v)} <= {'造命', '神煞'} and sum(map(sum, hits.values())) == 2, hits
print('S7 扫描：择日用语', len(TERMS), '个，全书只 2 处命中且都不是择日（见上）→ 择日规则 0 条')
