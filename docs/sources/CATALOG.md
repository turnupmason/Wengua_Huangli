# 来源目录

三类分开登记：**A. 产品现行规则所据**、**B. 工程引入的标准、星历与对照表**、**C. 创始人藏书（50 本古籍台账，见 [BOOKS.md](BOOKS.md)）**。
每一项写明用途（现代适用规则／历史原件展示／现代研究／计算参考）、版本、取得状态与核实状态。
「核实」只在拿到底本或可复查的影像并逐条对过之后才能写「已核」。

## A. 产品现行规则所据

| 编号 | 资料 | 版本 / 位置 | 用途 | 取得 | 核实 |
|---|---|---|---|---|---|
| A1 | 许真君《玉匣记》 | 维基文库 https://zh.wikisource.org/wiki/玉匣記 修订号 2637999（2025-12-31）；页面未注明所据刻本 | 现行规则集 `yuxiaji-compat@1.0.0` 全部 14 件事的条文与引文 | **已取得维基文库全文**（2026-12-06），入库 `sources/text/yuxiaji.wikisource-r2637999.wiki`（原文公有领域，维基文库整理按 CC BY-SA 4.0） | 代码 ↔ 维基文库本**已对照**：11 张干支表与应试逐月表逐字一致；3 处判定差异（月德二、六、十月；杨公忌六月初三；男命禁婚年卯、酉年）与「壬成」未被校正，见 [docs/rules/YUXIAJI_TEXT_CHECK.md](../rules/YUXIAJI_TEXT_CHECK.md)。**纸本底本、卷页仍未核**。创始人交付的 B018 docx 与本文逐字同本（简体），不构成独立底本，但书内另有月德歌、月德合表等旁证，见 [books/B018.md](books/B018.md) 5.1 |
| A2 | 建除、二十八宿、九星、天德月德等推法 | 写在 server/yuxiaji.ts；日历事实取 lunar-javascript | 同上 | — | 推法来源与 A1 同，底本待核 |

## B. 工程引入的标准、星历与对照

| 编号 | 资料 | 用途 | 状态 |
|---|---|---|---|
| B1 | lunar-javascript 1.7.7（npm，MIT） | 公历农历换算、干支、节气交节时刻（北京时间）、建除、二十八宿、节日 | 在用；与 B3 逐日比对已完成（2026-12-06）：1901–2100 共 73 049 天，一致 73 007，差异 42 天全部已解释（2057 九月、1912–1928 五个节气、1979 大寒），见 [docs/calendar/HKO_COMPARISON.md](../calendar/HKO_COMPARISON.md) |
| B2 | GB/T 33661-2017《农历的编算和颁行》 https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=E107EA4DE9725EDF819F33C60A44B296 | 现代农历编算口径 | 待核：标准现行状态、规定范围、历日边界与时区 |
| B3 | 香港天文台「公曆與農曆對照表」1901–2100，纯文字版 `https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T{年}c.txt`（目录页 https://www.hko.gov.hk/tc/gts/time/conversion.htm ） | 独立对照（计算参考） | **已取得**：2026-12-06 下载 200 个年度文件（UTF-8 带 BOM，不入库；各文件 sha256 记在派生数据内），解析为 `apps/huangli/tests/fixtures/hko/hko-1901-2100.json`（85 566 字节）。表内无日干支。版权属香港特区政府（香港天文台）；天文台注明同数据集亦在 DATA.GOV.HK 作开放数据发布，具体使用条款本环境未能打开核对——只作内部测试，不随产品分发；对外引用前须人工核对条款并署名「资料来源：香港天文台」。**已比对**，见 B1 |
| B4 | Jean Meeus《Astronomical Algorithms》 | 天文计算参考（现代研究与计算参考） | 已移出（创始人 2026-12-06 决定） |
| B5 | 紫金山天文台著录张培瑜等《中国古代历法》 https://pmo.cas.cn/sourcedb/cn/monograph/200907/t20090724_2235403.html | 历史历法研究参考 | 已移出（创始人 2026-12-06 决定） |

## C. 研究线索与校勘例（来自创始人开工指令，未经本项目核实）

- 《钦定协纪辨方书》卷十一用事原文：https://www.shidianguji.com/zh/book/SK1619/chapter/1l9llrr4rdde7 ；四库全书本：https://zh.wikisource.org/wiki/欽定協紀辨方書_(四庫全書本) 。**卷十一维基文库全文已入库**（修订号 787353，`sources/text/xiejibianfangshu-juan11.wikisource-r787353.wiki`；页面注明尚未按四库扫描版校对）。卷十一列御用六十七事、民用三十七事、通书选择六十事，三表有重合（待按底本核）。创始人已交付全书注译排印本（B007，中医古籍出版社 2012），卷十一与维基本逐项比对有 8 条宜忌异文（另 1 处字差、若干 docx 缺文），见 [books/B007.md](books/B007.md) 4.3。
- 《兴大中文学报》所引《选择求真》署清胡晖：https://chinese.nchu.edu.tw/files/users/189/36-3.pdf#page=21 （建档时与手中本题签、卷首、序跋核对）。
- 《增补万全玉匣记》中医古籍出版社 2012 年版目录：https://www.yes24.com/product/goods/101881916 、https://www.sanmin.com.tw/product/index/003027901 。
- 日本国立国会图书馆《簠簋内传》：https://ndlsearch.ndl.go.jp/books/R100000039-I2532305 。

## 读者可见的区分

界面上分别标示：天文历法数据（干支、农历、节气）／传统择日说法（宜忌、冲煞）／历史文化资料（尚未上线）。
