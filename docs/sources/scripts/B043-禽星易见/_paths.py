# B043 共用路径与 docx 切段。书文件不进 Git：默认是创始人 Mac 上的位置，可用环境变量 B043_DOCX、B043_PDF、B043_OUT 改。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
import os, re, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
DOCX = os.environ.get('B043_DOCX', '/Users/masonliu/Desktop/Mac数据/Huangli/Recorded/禽星易见.docx')
PDF = os.environ.get('B043_PDF', '/Users/masonliu/Desktop/Mac数据/Downloads里的书/NTUT-9910016158_禽星易見.pdf')
OUT = Path(os.environ.get('B043_OUT', '/private/tmp/claude-501/s/346655218260/scratchpad/B043'))  # 渲染图、切段文本（草稿，不进 Git）
DATA = ROOT / 'docs/sources/data'


def segs():
    """docx 只有 1 个段落；按两个以上全角空格切成 281 段（0 起），即盘点与知识库的「段 N」。"""
    x = zipfile.ZipFile(DOCX).read('word/document.xml').decode('utf8')
    paras = re.findall(r'<w:p[ >].*?</w:p>', x, re.S)
    txt = '\n'.join(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)) for p in paras)
    return [s.strip() for s in re.split(r'[　]{2,}', txt)]


if __name__ == '__main__':  # 写出 b043.txt（每行「【段号】文字」）
    OUT.mkdir(parents=True, exist_ok=True)
    s = segs()
    (OUT / 'b043.txt').write_text(''.join(f'【{i}】{t}\n' for i, t in enumerate(s)), encoding='utf8')
    print(len(s), OUT / 'b043.txt')
