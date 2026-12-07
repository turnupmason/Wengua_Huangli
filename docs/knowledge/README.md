# 知识库（问卦术数资料）

> 创始人 2026-12-06：「我们问卦不仅做黄历，后面还要做八字、六壬之类的 App，所以每本都要学透彻」。
> 本目录收录古籍里**黄历用不到、但后续 App 要用**的知识：六壬、奇门、八字合婚、天星七政、风水坐山、占候、民俗等。黄历择日规则仍走 `docs/rules/`，古籍台账仍在 `docs/sources/`。

## 规矩
- 原书文件不进 Git；这里只放整理稿：算法写成可编程的步骤与表格，断语概括要点，原文只引短句。
- 可机读的表（逐格数据）放 `docs/sources/data/`，这里链接过去。
- 每篇开头写明：来源文件、台账编号、整理人与日期、「AI 录入整理；创始人 2026-12-06 授权默认审定」。
- 不同书口径不同的，并列写出，不替作者统一。

## 目录与进度

| 领域 | 文件 | 来源 | 状态 |
|---|---|---|---|
| 六壬 | [liuren/B044-大六壬指南.md](liuren/B044-大六壬指南.md) | B044 大六壬指南（7 600 字） | 已全文通读整理：起课九宗门、月将、天将临支象名、课体 40 余、类神、断法 |
| 六壬 | [liuren/B045-六壬大全.md](liuren/B045-六壬大全.md)（总纲）＋ [liuren/B045/](liuren/B045/) 8 份分卷稿＋10 份逐段知识点稿（全书 6 130 段 0 缺段，[覆盖清单](liuren/B045/00-覆盖清单.md)）；数据 [B045-shensha.json](../sources/data/B045-shensha.json)、[B045-fenye.json](../sources/data/B045-fenye.json) | B045 六壬大全（十二卷，约 30.6 万字） | **全书逐卷读完**（2026-12-06）：起课九法、涉害计数、昼夜贵人、旬空丁马、行年、六亲、神煞 145 条（与逐月大表逐格核对）、课目六十四、课经集逐课、兵占两卷、宿度分野、毕法一百法、各类占断；已补 B044 待补并列两书分歧 |
| 奇门 | [qimen/B046-奇门遁甲统宗.md](qimen/B046-奇门遁甲统宗.md)；表 [B046-qimen-tables.json](../sources/data/B046-qimen-tables.json)、[B046-qimen-1080ju.json](../sources/data/B046-qimen-1080ju.json)；脚本 [qimen_pan.py](qimen/qimen_pan.py)、[zhirun_check.js](qimen/zhirun_check.js) | B046 奇门遁甲统宗（约 47 000 字；卷四至九局图交付本缺） | 已全文逐章整理：时家转盘起局七步、超神接气置闰（康熙例用 lunar-javascript 复核全合）、年月日家奇门、四十格、五不遇击刑入墓反伏吟门迫、八门九星逐事宜忌、八将会八门 64 条、兵占、演卦、年命、择日与太岁十二神；18 局 × 60 时推算补全，35 项例题自检全过 |
| 奇门 | [qimen/B047-御定奇门宝鉴.md](qimen/B047-御定奇门宝鉴.md)；表 [B047-qimen-tables.json](../sources/data/B047-qimen-tables.json) | B047 御定奇门宝鉴（约 36 000 字） | 已全文逐章整理：释义四十四则逐则、钓叟歌注、隐公歌、汉阴居士歌、神机指迷专征三赋、混合百神 81 格；两书异同对照表 26 项 |
| 择日 | [../sources/data/B050-60nv.json](../sources/data/B050-60nv.json) | B050《剋择讲义》六十女 | 逐女全栏录入（含六神十干、制化、时辰忌）——八字合婚可用 |
| 坐山／天星 | [../sources/data/B050-24shan.json](../sources/data/B050-24shan.json)、[B078-24shan.json](../sources/data/B078-24shan.json)、[B014-qizheng.txt](../sources/data/B014-qizheng.txt) | B050、B078、B014 | 逐格录入：时宪度、透地、三元卦运、七政主恩用财难、天星化合 |
| 年景 | [../sources/data/B064-dimujing.json](../sources/data/B064-dimujing.json) | B064 太岁地母经 | 六十年诗、卜全录（繁体），附公历年 |
| 龙运 | [../sources/data/B050-longyun.txt](../sources/data/B050-longyun.txt) | B050 二十四龙运吉凶断 | 24 龙结构化 |
| 道教科仪 | [daojiao/B055-道门定制.md](daojiao/B055-道门定制.md) | B055 道门定制（162 页道藏影印） | 已逐页看图整理：逐页覆盖表、十卷斋醮程序、章表状牒疏牓券格式、罗天神位与各道场神位、坛场方位、日时禁忌 68 条（戊辰戊戌不上章及例外、天门开时、司命日、庚申月晦等）、存疑页表 |
| 明代通书 | （待写） | B079 臞仙肘后神枢 | 已过目全书目录；逐月吉凶日 720 格待录 |
| 日本历注 | （待写） | B072 簠簋内传卷一 | 已过目 |
| 天文 | （待写） | B026 淮南子天文训 | 已读要点（八风、岁阴岁阳、太阴建除、厌日） |
| 根目录 16 文件 | （待写） | 七政推步 1–4、八字合婚、协纪辨方书、周髀算经、地理辨正疏、大统历、开元占经、中华择吉、玉管照神局、择吉术、择吉通书、永宁通书、选择、解梦大全 | 未开始 |

## 2026-12-06 合并新增（逐页／逐段整理完）
- 六壬：[liuren/B045-六壬大全.md](liuren/B045-六壬大全.md)（逐段 10 份、歌赋、课经集、毕法赋）
- 择日：[zeri/B007-协纪辨方书.md](zeri/B007-协纪辨方书.md)（上册）、[zeri/B079-臞仙肘后神枢.md](zeri/B079-臞仙肘后神枢.md)、[zeri/B084-择吉通书.md](zeri/B084-择吉通书.md)、[zeri/B081-中华择吉.md](zeri/B081-中华择吉.md)、[zeri/B083-择吉术.md](zeri/B083-择吉术.md)、[zeri/B085-选择.md](zeri/B085-选择.md)、[zeri/B012-永宁通书-天集.md](zeri/B012-永宁通书-天集.md)
- 八字：[bazi/B080-八字合婚.md](bazi/B080-八字合婚.md)；相术：[xiangshu/B082-玉管照神局.md](xiangshu/B082-玉管照神局.md)
- 天文历算：[tianwen/B010-大统历志.md](tianwen/B010-大统历志.md)、[tianwen/B029-周髀算经.md](tianwen/B029-周髀算经.md)、[tianwen/B031-开元占经.md](tianwen/B031-开元占经.md)、[tianwen/B026-淮南子天文训.md](tianwen/B026-淮南子天文训.md)
- 风水：[fengshui/B049-地理辨正疏.md](fengshui/B049-地理辨正疏.md)（实为《地理正宗》上册）；日本：[riben/B072-簠簋内传.md](riben/B072-簠簋内传.md)；民俗：[minsu/B086-解梦大全.md](minsu/B086-解梦大全.md)
- 逐本等级见 [../sources/AUDIT.md](../sources/AUDIT.md) 第四节。
- 七政：[tianwen/B033-七政推步.md](tianwen/B033-七政推步.md)
- 补读入库：[zeri/B013-鳌头通书.md](zeri/B013-鳌头通书.md)、[zeri/B008-星历考原.md](zeri/B008-星历考原.md)、[zeri/B015-董公选择日要览.md](zeri/B015-董公选择日要览.md)、[zeri/B069-天元乌兔经.md](zeri/B069-天元乌兔经.md)、[liuren/B016-神枢经.md](liuren/B016-神枢经.md)、[qinxing/B043-禽星易见.md](qinxing/B043-禽星易见.md)、[tianwen/B056-宿曜经.md](tianwen/B056-宿曜经.md)、[yunqi/B051-素问运气.md](yunqi/B051-素问运气.md)、[yunqi/B052-千金方时日.md](yunqi/B052-千金方时日.md)

## 2026-12-07 第七批（相主扶山第二层底本，分支 claude/books-b087-b091）
- 八字：[bazi/B088-子平真诠.md](bazi/B088-子平真诠.md)（47 篇全录；月令取格 12 步、成败救应、分局取运 49 条；表 [B088-geju.json](../sources/data/B088-geju.json)）
- 择日：[zeri/B089-造命宗镜集.md](zeri/B089-造命宗镜集.md)（总纲）＋ [zeri/B089/](zeri/B089/) 8 份逐段稿（11 908 段全覆盖）；数据 `docs/sources/data/B089-*.json` 21 份
- 八字：[bazi/B087-滴天髓.md](bazi/B087-滴天髓.md)（总纲：取用神 8 步、调候归纳、三书用神法对照）＋ [bazi/B087/](bazi/B087/) 两本对勘与 3 份逐页稿；数据 `B087-*.json`（命例 517 条、标注、调候归纳）
- 风水：[fengshui/B090-罗经解定.md](fengshui/B090-罗经解定.md)（总纲：罗经层次总表、正针缝针与兼向、五行用途、手机定坐山说明草稿）＋ [fengshui/B090/](fengshui/B090/) 6 份逐页稿；数据 `B090-*.json` 13 份
- 风水：[fengshui/B091-铅弹子砂水要诀.md](fengshui/B091-铅弹子砂水要诀.md)（总纲：造葬择日体系、阳宅可编程清单 H1–H15、与现行规则冲突点）＋ [fengshui/B091/](fengshui/B091/) 6 份逐页稿；数据 `B091-*.json` 8 份（含吊宫六十局）

## 2026-12-07 第八批（起名用书，分支 claude/qiming；现代著作有版权，只转述）
- [qiming/B093-姓名判断术批判.md](qiming/B093-姓名判断术批判.md)（四派方法与作者批判）＋ [qiming/B093/](qiming/B093/) 6 份逐页稿；数据 `B093-*.json`（81 数、三才、64 卦、简繁表等）
- [qiming/B092-五行起名详解.md](qiming/B092-五行起名详解.md)（五维全息起名法 10 步、五格、字五行定法）＋ [qiming/B092/](qiming/B092/) 6 份逐页稿；数据 `B092-*.json`（81 数、字五行、例名 97、姓氏读音等）
- [qiming/B094-宝宝起名实用宝典.md](qiming/B094-宝宝起名实用宝典.md)（汉字全息起名法、生肖宜忌、诗词英文名、与 B092 异同）＋ [qiming/B094/](qiming/B094/) 6 份逐页稿；数据 `B094-*.json`（生肖、例题、诗词、英文名、姓氏、75 字字库等）
- [qiming/B096-起名指南.md](qiming/B096-起名指南.md)（语言学角度：重名、生僻字、用字规范、语音、修辞；25 项检查规则）＋ [qiming/B096/](qiming/B096/) 4 份逐页稿；数据 `B096-*.json`（新百家姓、简化字总表、异体字表、男女用字、合并检查表）
- [qiming/B095-易经与起名.md](qiming/B095-易经与起名.md)（全流程：八字缺补→字库→五格→三才→81 数→生肖→六十四卦取字；工商起名）＋ [qiming/B095/](qiming/B095/) 9 份逐页稿；数据 `B095-*.json`（字库 1280 字、卦用字、生肖、81 数、三才、行业五行等）
