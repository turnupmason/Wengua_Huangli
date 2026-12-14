# 古籍补齐第 10 批状态（分支 claude/guji-b10-7745b6，2026-12-14 换账号时中断）

批次：B092–B097、Downloads《解梦灵书》、Downloads 杂项四个。依据 docs/sources/STANDARD.md（S1–S10）、BUQI-BRIEF.md。
主会话要求换账号，子代理全部停止；已达标的照常提交，没做完的按书提交为 WIP。WIP 提交里的内容**子代理中途写的，我没有逐项复核**。

## 合并前必看

- WIP 提交改了 App 读取的数据文件：`docs/sources/data/B092-zi-wuxing.json`（f27b8d9，「卞」「芉」两字改正）、`docs/sources/data/B096-yitizi.json`（3d8855e）。`apps/huangli/src/domain/qiming.ts` 与 `scripts/build-qiming.ts` 读它们。合并前要对图复核这几处改字，再跑 `cd apps/huangli && npm test && npm run build`。
- 另有改正：B092-zi-all.json，B093-81shu／jianfan／wuge-full.json，B096-jiancha-all.json。都是 WIP，未复核。
- B094 旧脚本（p041_p080、xingshi、zidian、merge_lizhi）一跑就会用 CRLF 重写 json，跑完要还原。Node 脚本要设 `LUNAR_JS=D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript`，因为工作树里没装依赖。

## 逐本

| 书 | 状态 | 提交 | 已到 | 还差（S 项） | 下一步从哪接 |
|---|---|---|---|---|---|
| Downloads 杂项四个 | **已完成** | a3872fd | 逐个过目：TIMUTRUE＝B064 `地母经.pdf` 同 sha；a53-005＝B055 `道门定制.pdf` 同 sha；CHC1M39P 是理工大学课程表，不收；005e533b 是《黄帝内经研究大成》第六编素问校勘札记（现代汇编），不收 | — | 见 books/待定-Downloads杂项过目-20261214.md 末节「BOOKS.md 应改为」 |
| B097 周公解梦 | **已达标**（S1–S9 ✓，S10 部分） | 4ccc6db | 段覆盖表 366 段漏 0（差距表「367 段」错）；txt 3 份；疑误 37 条据《解梦灵书》卷一核定；check.py 12 项，退出码 0；App 读取的两份 json 没动 | S10：版本字段，由主会话统一加。建议填「七言本，27 门 988 条（明清坊刻《解梦全书》一系；整理本，底本出处未注）」 | 待创始人定 4 处：义不明 7 句可据灵书解；「蝼蝈」撤校读；「竞」「伐」两句；「得失金／得拾金」吉凶。见 books/B097.md 第五、八节 |
| B094 宝宝起名实用宝典 | WIP（差一项） | 040fac6 | S1 页脚逐页核：p007–p170＝书页 1–164，p171–p218＝书页 166–213，缺书页 165；S2 223/223；S3；S5 selfcheck_s5.py 通过；S6 疑误 107 条在 books/B094/yiwu.md；S7 candidates 4 条，建议改 0；S8；S9 | **S4**：附录历法表日行约 6 100 行×6 格只录了 400 行（B094-lifa-chouzha.json）。**S10**：版本字段，建议填「气象出版社 2009 年 1 月版（扫描本，无版权页；SS 12191785）」 | 用历法库按本书口径生成全部日行，存 B094-lifa-rixing.json＋txt；附录逐页渲染对图，每页一行记进 books/B094/lifa-duitu.md；不合的格记进 yiwu；自检断言总行数和日期连续；然后把盘点 S4 改 ✓。书页 165 要创始人补扫 |
| B092 五行起名详解 | WIP | f27b8d9 | S4：10 份 txt 已生成（make_txt.py）；新表 B092-xingshi-liebiao.json＋txt；S1 页脚脚本 s1_yejiao.py；check_all.py；books/B092/yiwu.md 草稿；知识库各篇有小改 | S1 结果没写进盘点；S2 断言；S5 汇总；S6 结论没复核；S7–S10；**盘点 B092.md 没动**，缺「按 STANDARD 逐项」和「BOOKS／AUDIT 应改为」两节。书页 179、219 要创始人补扫 | 先跑 s1_yejiao.py 和 check_all.py，结果写进 B092.md；再复核 yiwu.md 与字库两处改字，然后补 S7–S10 两节 |
| B093 姓名判断术批判 | WIP | a138f6c | S1 页脚核（footer_check.py／footer_read.txt）；S4：txt 9 份，新表 3 份（cankao-shumu、p051-p056-yongzi-zibei、p136-p146-biao）；hujian.py 互核；candidates 草稿；B093.md 部分改；知识库修订。中断时在改知识库总纲 | S5 结果写进盘点；S6 偏旁两条的结论要复核；盘点缺「按 STANDARD 逐项」和「BOOKS／AUDIT 应改为」两节；S10。附录 13 笔以后要创始人补扫 | 从知识库总纲 docs/knowledge/qiming/B093-姓名判断术批判.md 接着改；跑 hujian.py、json2txt.py，写盘点末两节 |
| B095 易经与起名 | WIP | b446537 | S4：txt 21 份（含两份中文名 json），新表 B095-xiaobiao；selfcheck_all.py、check_years_all.cjs；candidates 草稿；books/B095/ 下有文件。中断时在写知识库总纲的复核节 | 盘点 B095.md 只改了 2 行，缺 S1、S2 断言结果和 S5 结果、S6 复核、S10，以及末两节。书页 105、179 要创始人补扫 | 跑 s1_footer_sheets.py、coverage_table.py、selfcheck_all.py，结果写进 B095.md；补末两节 |
| B096 起名指南 | WIP | 3d8855e | S4：txt 8 份；补遗表 B096-buyi.json＋txt；buqi_build.py、buqi_check.py；books/B096/yitizi-hedian.md；yitizi、jiancha-all 改字。中断时 S1 页脚核刚开始（folio_sheet.py） | S1、S2 断言；S5 汇总；S6–S10；**盘点 B096.md 没动**。书页 82 要创始人补扫 | 从 S1 接：跑 folio_sheet.py 逐页核页脚；再跑 buqi_check.py；复核 yitizi 改字；写盘点末两节 |
| 解梦灵书（编号待定） | WIP（刚开头） | 1e22f91 | 只有 scripts/待定-解梦灵书/render.py。已知的情况：63 页扫描；sha256 `c89c31cb…f8daca`，18 542 671 字节；Downloads 里 (1)、(2) 两份 sha 相同，是重复下载；京大藏留耕堂刻本，书林杨玉琳发行；上栏有「逐月出行吉日」表（择日相关），下栏是梦象断语。B097 代理已读过卷一（PDF p002–p037）的图做对校 | S1–S10 全部要做 | 从 PDF p001 开始逐页渲染，照 BUQI-BRIEF 做全；出行吉日表逐格机读，与 yuxiaji.ts 出行比对，写 candidates/待定-解梦灵书-buqi.md |

## 分支提交顺序

a3872fd（杂项）→ 4ccc6db（B097）→ f27b8d9（B092 WIP）→ a138f6c（B093 WIP）→ 040fac6（B094 WIP）→ b446537（B095 WIP）→ 3d8855e（B096 WIP）→ 1e22f91（解梦灵书 WIP）→ 本文件。
