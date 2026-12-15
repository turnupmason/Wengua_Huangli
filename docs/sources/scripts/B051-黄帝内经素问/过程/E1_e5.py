import subprocess
R='/private/tmp/claude-501/s/346655218260/scratchpad/B051/E1/'
jobs = {
'03-卷五至六.md': [
 ("（本书无王冰注，此二字当是为注文所出），照录。","（本书无王冰注，此二字当是为注文所出），照 docx 收录，不改。"),
 ("- 按：「溉」「窳」不见本篇经文，当为注文所出，照录。","- 按：「溉」「窳」不见本篇经文，当为注文所出，照 docx 收录，不改。"),
 ("- 按：「坰」不见本篇经文，当为注文所出，照录。","- 按：「坰」不见本篇经文，当为注文所出，照 docx 收录，不改。"),
],
'07a-卷十四.md': [("逐段照录可辨的片段：","逐段照 docx 收入可辨的片段：")],
'11c-卷二十一-六元正纪.md': [("化数表照录，年表、同化表据段 361、407 标天符","化数表照 docx 不标，年表、同化表据段 361、407 标天符")],
'12a-卷二十一-刺法本病.md': [
 ("（注：工作树里另有 WIP 旧表 `B051-shengjiang`、`B051-qianzheng-tuiwei`、`B051-gangrou-shishou`、`B051-shishou-shigui`、`B051-shier-guan-ci` 收同一内容，本轮新表另起 `yipian-` 前缀，补了推法互核。）",
  "（注：另有先出的旧表 `B051-shengjiang.json`（段 475–476、494–506）、`B051-qianzheng-tuiwei.json`（段 478–479、507–508）、`B051-gangrou-shishou.json`（段 480–486、510–515）、`B051-shishou-shigui.json`（段 489、516）、`B051-shier-guan-ci.json`（段 490）收同一内容，与新表并存；新表另起 `yipian-` 前缀，补了推法互核。）"),
 ("「尸鬼」是原书说法，照录）。","「尸鬼」是原书说法，照 docx）。"),
],
'12b-卷二十一-刺法本病.md': [
 ("（表 `yipian-shigui`；「尸鬼」为原书说法，照录）。","（表 `yipian-shigui`；「尸鬼」为原书说法，照 docx）。"),
 ("均与刺法论对应段合表，见 12a 文件头清单。","均与刺法论对应段合表，见 12a 文件头清单；先出的旧表 `B051-shengjiang.json`（段 494–506）、`B051-qianzheng-tuiwei.json`（段 507–508）、`B051-gangrou-shishou.json`（段 510–515）、`B051-shishou-shigui.json`（段 516）收同一内容，与新表并存。"),
],
}
import runpy,sys
for f,E in jobs.items():
    s=open(f,encoding='utf-8').read()
    for o,n in E:
        assert s.count(o)==1,(f,o)
        s=s.replace(o,n)
    open(f,'w',encoding='utf-8').write(s); print('ok',f,len(E))
