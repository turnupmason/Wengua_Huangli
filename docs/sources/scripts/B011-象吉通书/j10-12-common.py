# B011 卷十至十二 共用：读 j10-12-dump.py 生成的去重读本、干支、繁简（鳌头互核用）、写 json/txt。
# 被 j10-12-60nian.py、j10-12-shan.py、j10-12-qin.py 以 importlib 载入。
import ctypes, json, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[4]
DATA = ROOT / 'docs/sources/data'
import os
# 读本目录（j10-12-dump.py 的输出目录）：环境变量 B011_SCR 指定，例如 export B011_SCR=<草稿区>/B011/j10-12
SCR = Path(os.environ.get('B011_SCR', 'B011-j10-12-未设置B011_SCR'))
REVIEW = 'AI 录入整理；创始人 2026-12-06 授权默认审定'
SRC = 'B011《象吉通书》（清魏明远；中医古籍出版社 2010，陈明注）docx 三册 OCR；段号＝word/document.xml 全文顺序数 <w:p>，从 1 起'
GAN, ZHI = '甲乙丙丁戊己庚辛壬癸', '子丑寅卯辰巳午未申酉戌亥'
JZ = [GAN[i % 10] + ZHI[i % 12] for i in range(60)]
SH = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'
MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
NOISE = re.compile(r'(中国古代[民氏夫]俗\s*[文丈秉X支\.又]*\s*集|象\s*吉\s*通\s*书\s*全\s*集|国古代[民氏]俗[文丈]集|新镌历法总览象吉备要通书卷之[十一二]+)')


def rows(vol, a, b):
    """(册, 段号, 标记, 文字)；文字已去页眉页脚噪声。读本由 j10-12-dump.py 生成到 SCR。"""
    out = []
    for line in open(SCR / f'j10-12-{vol}.tsv', encoding='utf-8'):
        n, t, x = line.rstrip('\n').split('\t', 2)
        n = int(n)
        if a <= n <= b:
            out.append((vol, n, t, NOISE.sub('', x).strip()))
    return out


_k = ctypes.WinDLL('kernel32') if sys.platform == 'win32' else None


def t2s(s):
    """繁转简（Windows LCMapStringEx；「乾」「著」保留）。只用于与鳌头繁体录文互核。
    shortcut: 非 Windows 用 python opencc（未装则原样返回，鳌头互核会少配上一些），需要时 pip install opencc-python-reimplemented。"""
    if not s:
        return s
    if _k is None:
        try:
            from opencc import OpenCC
        except ImportError:
            return s
        t = OpenCC('t2s').convert(s)
        return s if len(t) != len(s) else ''.join(a if a in '乾著' else b for a, b in zip(s, t))
    n = len(s)
    buf = ctypes.create_unicode_buffer(n * 2 + 2)
    r = _k.LCMapStringEx('zh-CN', 0x02000000, s, n, buf, n * 2 + 2, None, None, 0)
    t = buf.value[:r]
    return s if len(t) != n else ''.join(a if (a in '乾著' or b == '?') else b for a, b in zip(s, t))


def dump(name, obj, txt_lines):
    (DATA / f'{name}.json').write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (DATA / f'{name}.txt').write_text('\n'.join(txt_lines) + '\n', encoding='utf-8')
    print('写出', name, '.json/.txt')
