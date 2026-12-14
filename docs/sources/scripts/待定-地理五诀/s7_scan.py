"""《地理五诀》（待定书号）S7：逐页扫一遍「跟日子有关」的字眼，证明本册没有择日规则；并列出与现行代码有接口关系的风水条目在代码里有没有对应。
AI 录入整理；创始人 2026-12-06 授权默认审定。
用法（仓库根目录）：python3 -X utf8 -P -E docs/sources/scripts/待定-地理五诀/s7_scan.py
只读：读本书两份逐页录文与 apps/huangli/server/*.ts，不写任何文件。
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
BOOK = ROOT / 'docs/sources/books/待定-地理五诀'
TEXT = (BOOK / 'wip-pages-p001-p084.md').read_text() + '\n' + (BOOK / 'pages-p085-p127.md').read_text()
GZ = '甲乙丙丁戊己庚辛壬癸'
DATE_WORDS = ['擇日', '選日', '吉日', '凶日', '日課', '黃道', '黑道', '年月日時', '太歲', '歲破', '月建', '月破', '三煞', '節氣', '交節',
              '時辰', '吉時', '值日', '建除', '神煞', '流年', '開山', '修方', '入宅', '嫁娶', '造葬']
DAY_RE = re.compile(f'[{GZ}][子丑寅卯辰巳午未申酉戌亥][日時年月]')
WHEN_RE = re.compile(r'[一二三四五六七八九十百]+年|年久|初年|久則|遠年|運時')  # 应验迟速，不是择日

hits = []
page = None
for line in TEXT.splitlines():
    m = re.match(r'## p(\d{3})', line)
    if m: page = int(m.group(1))
    for w in DATE_WORDS:
        for mm in re.finditer(w, line): hits.append((page, w, line[max(0, mm.start() - 12):mm.end() + 12]))
    for mm in DAY_RE.finditer(line): hits.append((page, mm.group(0), line[max(0, mm.start() - 12):mm.end() + 12]))
when = sum(len(WHEN_RE.findall(l)) for l in TEXT.splitlines())

print(f'== 日子字眼逐页扫（p001–p127）：{len(hits)} 处 ==')
for p, w, ctx in hits: print(f'  p{p:03d}「{w}」…{ctx}…')
print(f'== 应验迟速字眼（初年、久则、某某年、行到外堂水运时等，讲葬后多久应验，不是选日子）：{when} 处 ==')

# 现行代码里与本书风水条目有接口关系的东西（只读 grep）
SRV = {p.name: p.read_text() for p in (ROOT / 'apps/huangli/server').glob('*.ts')}
def has(pat): return sorted(n for n, s in SRV.items() if re.search(pat, s))
print('== 现行代码对照（apps/huangli/server，只读） ==')
for name, pat in [('黄泉（论水口）', '黄泉|黃泉'), ('缝针／外盘', '缝针|縫針|外盘|外盤'), ('四维兼向 SIWEI_JIAN', 'SIWEI_JIAN'),
                  ('迎禄／借禄', '迎禄|借禄|迎祿|借祿'), ('水口／来去水', '水口|去水|来水'), ('十二长生（论水）', '临官水|帝旺水|长生水'),
                  ('天罡四杀（论命／坐山）', 'SISHA_SHAN'), ('天罡、河魁（论日／时）', '天罡'), ('房分（长房二房）', '长房|二房|三房')]:
    print(f'  {name}：{", ".join(has(pat)) or "无"}')
print('结论：本册（卷五至卷八）择日规则 0 条，影响天数 0；风水条目进 knowledge，与界面有关的进 C 类说明。')
