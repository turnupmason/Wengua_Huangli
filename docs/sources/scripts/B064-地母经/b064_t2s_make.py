# 生成 b064_t2s.json：B064 年歌用到的每个字的繁→简对照（只记会变的字），供 b064_common.jian() 跨平台使用。
# 原先 jian() 调 Windows LCMapStringEx；2026-12-14 起改用本表。本表在 macOS 上用 ICU「Hant-Hans」逐字生成（需 /usr/bin/swift），
# 再由 b064_check.py 断言：用本表重做互校，405 条与 Windows 时生成的 B064-jiaokan.json 逐条相同（等于证明两张字表在本书用到的字上一致）。
# AI 录入整理；创始人 2026-12-06 授权默认审定。
# 运行（只在要重做字表时）：python3 -X utf8 -P -E b064_t2s_make.py
import json, os, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import b064_common as c

J = json.load(open(os.path.join(c.DATA, "B064-dimujing.json"), encoding="utf-8"))
B013 = json.load(open(os.path.join(c.DATA, "B013-v9-60nian-24shan.json"), encoding="utf-8"))["years"]
names = "".join(t for g in c.JIAZI for t in B013[g]["top"] if t.startswith("太歲"))  # B013 卷九六十太岁姓名，与 B011 太岁姓名互核用
chars = sorted({ch for y in J["years"] for k in ("shi", "bu") for ch in y[k]} | set("太歲年") | set(names))
SW = 'import Foundation\nlet s = String(data: FileHandle.standardInput.readDataToEndOfFile(), encoding: .utf8)!\nprint(s.applyingTransform(StringTransform("Hant-Hans"), reverse: false)!, terminator: "")\n'
with tempfile.NamedTemporaryFile("w", suffix=".swift", delete=False) as f: f.write(SW)
out = subprocess.run(["swift", f.name], input="\n".join(chars), capture_output=True, text=True, check=True).stdout.split("\n")
assert len(out) == len(chars), (len(out), len(chars))
m = {a: b for a, b in zip(chars, out) if a != b and len(b) == 1}
# ICU 与 Windows 系统字表在本书用字上的出入，按 Windows 版互校记录（B064-jiaokan.json）改回，逐条注证据：
OVERRIDE = {"徬": "旁"}  # 甲申卜「主徬徨」：jiaokan 记 B064 作「旁」、B011 作「彷」，可见 Windows 表把「徬」转成「旁」；ICU 转「彷」
m.update(OVERRIDE)
json.dump(m, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "b064_t2s.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
print(len(chars), "字，其中会变的", len(m))
