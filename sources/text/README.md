# 入库文本（维基文库）

只收体量小、原著为公有领域、且对规则核对最关键的文本。文件是维基文库页面的**原始维基源码**（wikitext），逐字未改，便于按修订号复查。
扫描影印本、PDF 等大文件不入库，见 [docs/sources/BOOKS.md](../../docs/sources/BOOKS.md)。

| 文件 | 页面 | 修订号（revid） | 修订时间（UTC） | 取用日期 | 大小 | sha256 |
|---|---|---|---|---|---|---|
| `yuxiaji.wikisource-r2637999.wiki` | [玉匣記](https://zh.wikisource.org/wiki/%E7%8E%89%E5%8C%A3%E8%A8%98)（題許真人，東晉；維基文庫整理本，未注明底本） | 2637999 | 2025-12-31T06:22:27Z | 2026-12-06 | 164 510 字节 | `225a59e14098c01e4730f553e3c6f619bfee8c4d40f1d6dd4777e49a5ed1cc35` |
| `xiejibianfangshu-juan11.wikisource-r787353.wiki` | [欽定協紀辨方書 (四庫全書本)/卷11](https://zh.wikisource.org/wiki/%E6%AC%BD%E5%AE%9A%E5%8D%94%E7%B4%80%E8%BE%A8%E6%96%B9%E6%9B%B8_(%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC)/%E5%8D%B711)（用事） | 787353 | 2016-10-27T11:56:16Z | 2026-12-06 | 17 568 字节 | `4344610085a487d89ac6aeffa88c543a52b73415f87740bce589d85bf8ace64e` |

复查：`https://zh.wikisource.org/w/index.php?oldid=<revid>`。

## 版权与许可

- 两部原著年代久远，原文属公有领域；维基文库页面均标 `{{PD-old}}`。
- 维基文库的整理、录入、分段与页面结构按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供（见维基文库使用条款）。再分发本目录文件须署名「维基文库（zh.wikisource.org）贡献者」、附上述页面链接与修订号，并以相同许可提供。本目录文件只作规则核对的工作底本，不随 App 下发。

## 使用限制（如实）

- **维基文库本不是纸本底本。** 《玉匣記》页面未注明所据刻本、卷页；《協紀辨方書》页面注明「請根據四庫全書掃描版校對本頁」，即尚未与四库影像逐字校对。
- 据此做的核对只能写「与维基文库本一致／不一致」，不能写「已核底本」。核对记录见 [docs/rules/YUXIAJI_TEXT_CHECK.md](../../docs/rules/YUXIAJI_TEXT_CHECK.md)。
