# 规则集 1.30.0（D-0026）原派单全文（2026-12-14）

分支 `claude/r1300`（工作树 `D:\Wengua_Huangli\.claude\worktrees\agent-af9fe26b191b300ff`，WIP 提交 `2a1aaac`）。创始人原话：「没做的都赶紧做，所有细节做到极致」。

## 先读
- CLAUDE.md（第四节改规则流程、第七节数据安全；App 页面不显示规则集名、版本、内部路径、校记、●◎○□）。
- `docs/decisions/0026-b050-buqi-gujibiaozhun.md`（第 1–6 条）；`docs/decisions/0025-b050-caijue.md`（三级口径与追加，仍有效）。
- **核查报告**：`docs/rules/candidates/B050-undone-audit-20261214.md`——第 1 节每一行、「表里还有、但 16.x 没提的大忌项」表、第 2 节推法都要落实。
- `docs/rules/RULE_PROCESS.md`、`docs/rules/R-YXJ-1S0-001.md`、`docs/rules/candidates/B050-TONGSHUO.md`、`docs/rules/CHANGES.md` 1.29.0 节、`docs/rules/ZHENGLI.md` 第十六节。
- 代码：`apps/huangli/server/b050.ts`（sanji、sanOf、TABLE、EXTRA、ACT、ANZANG、ALSO、b050Hour、huibiOf）、zonghe.ts、yuxiaji.ts、xiangzhu.ts、shichen.ts、almanac.ts；`src/domain/almanacShared.ts`、`src/domain/pro.ts`、`src/ui/PickView.tsx`、`src/ui/ProView.tsx`；数据 `server/data/B050-q89-*.json`、`eclipses.json`；`docs/sources/data/B050-q46-liuqi.json`、`B050-q7-jili.json`、`B050-q7-zhoutang.json`。

## 要做（每一条都要有测试）
1. **营造各事忌例表整张照三级**：q46、q7 各表 D-0025 没点名的项全部接入（像 q89 丧葬那样走 TABLE，再用 ACT 保住 D-0025 特例与追加：周堂类最多降一等、入宅周堂只提醒、按事目归类才同说的算不同说、两书相反只提醒、修坟天牛守冢不同说等）。每项逐个核他书同说（照 B050-TONGSHUO.md 方法查 B007、B078、B013、玉匣记、象吉、B085 原文；新核的写进 B050-TONGSHUO.md 新一节）。按事忌的时辰（修坟地兵时等）进 b050Hour。核查报告点名的各项都按书中级别词归级。已有推法（f.siLiJue、isQiWang、isSiFei）复用。
2. **sanOf**：带「俗」字的混合写法一律归俗忌；1.29.0 已有判定若变，逐条写进 CHANGES.md。
3. **真灭没**（书页 632）：朔（初一）逢角；盈（十五）逢牛；上下弦＝天文上弦、下弦所在那天逢虚；望＝天文满月那天逢亢；月尾（小月廿九、大月三十）逢鬼或娄；大月廿九逢鬼娄不算。月相用 lunar-javascript 的 ShouXingUtil（msaLonT 求日月黄经差 90°/180°/270° 的时刻，加 dtT）按 App 日界落到日子；对几个已知月相日期写测试。各事级别按各表原词经 sanOf 归级。
4. **日月食**：`server/data/eclipses.json`（k、peak UTC、vis 为能看见的时区）；按办事地时区（无 tzn 用 Asia/Shanghai）把 peak 换成当地日期，当天且 vis 含该时区→按各表级别判；时区不在 16 城里只提醒、不改等级；详情说一句平实话。
5. **新入口**：糊灵厝、入灵厝、修方、附葬祖坟（B050-q89-jili.json events；入灵厝瘟入乙栏四月廿六→廿七；修方、附葬查 books/B050/q89.md、q1011.md、ZHENGLI 16C-09、16C-10）。EVENT_LIST、分组、白话名与说明、搜索别名、docs/catalog/EVENTS.md、URGENT_SANG、职业日课可选与否都接上。
6. **合寿木、开生坟**：上马杀年（岁数≡2 mod 4，干支可算）、建破魁罡年（(太岁支−本命支) mod 12 ∈ {0,3,6,9}）服务器按「我家」本人生年判，「大忌」→不能用；xianming.json「寿木全忌」接上。**上马杀日**只在手机上用「我家」生日算实际岁数，犯了在详情与日课单标不能用（前端覆盖显示，定稿快照记下），服务器不收生日、岁数。做寿材、修生基按在世的人（为谁办／我家本人），规则记录写「AI 按 D-0026 第 6 条推定，请创始人确认」。10 岁以下不判。
7. **核查报告第 1 节其余各行**：16A-05、16A-07～11、16A-19、16A-21、16A-24、16B 各行、16B-23、16B-35、16B-37（HUIBI_EV 加 chuling）、16B-40～44、16C-05/11/13/15、16B-04 删过时说明。
8. **早先已决定未落实**：N4 槟榔杀（纳采提醒）；N6 箭刃文字（D-0027 第 4 条：维持降一等，写两说）；N7 婚嫁俗忌缺的几项加提醒；N8 职业婚嫁日课安床日与嫁娶日相冲互查。
9. **地空**（16B-25）：安葬只提醒。

## 流程与验收
RULE_PROCESS 全套：规则记录 R-YXJ-1T0-001 起、RULESET.version 1.30.0、CHANGES.md 1.30.0 节（2025–2028 对照表各事变化计数与样例）、重做基线（旧基线保留）、tests/rule-1300.test.ts（每条正例、反例、边界）；旧测试因裁决变了的逐条核实再改并在提交说明列出。同步 CHANGELOG.md、docs/catalog/EVENTS.md、ZHENGLI 第十六节「创始人决定」栏、R-YXJ-1S0-001「没做」一行、CLAUDE.md 第四节加 1.30.0、第八节事项数。验证：tsc、全量 vitest、build、e2e（5811 会员、5812 免费）。
