# B092 字库改字复核（2026-12-14）

> AI 录入整理；创始人 2026-12-06 授权默认审定。复核：Claude（第二位整理者），2026-12-14。
> 范围：基线 12ca84a 之后本批对 `docs/sources/data/B092-zi-wuxing.json` 与同一提交里 `B092-zi-all.json` 的全部改字。查法：`git log -p --follow -- docs/sources/data/B092-zi-wuxing.json`（12ca84a 之后只有 f27b8d9 一个提交改过它）、`git show f27b8d9 -- docs/sources/data/B092-zi-all.json`。f27b8d9 改这两份 JSON 共 3 处（zi-wuxing 1 处连同其 `bushou_note`，zi-all 2 处）；生成脚本 `build_p001_p040.py`、`merge_all.py` 同步改了，其余改动只是写文件加 `newline='\n'`，不动内容。
> 看图：`docs/sources/scripts/B092-五行起名详解/render_crop.py` 渲染 PDF 页并裁出该字，放大 16–24 倍（图在草稿区，不进 Git）。复跑：`python3 -X utf8 -P -E render_crop.py <PDF> <输出目录> 21:0.55,0.355,0.72,0.39 43:0.59,0.15,0.66,0.185 56:0.62,0.44,0.70,0.475 --zoom 24`。

| 改动 | 页 | 图上所见 | 结论 |
|---|---|---|---|
| `B092-zi-wuxing.json` `bushou_bihua.土` 第 3 项 □ → 々；`bushou_note` 改写 | PDF p021（书页 15）「土形基本笔画和部首为：一、阝、？、幺、扌、尸、土、辰、丑、田、艮等」 | 字比左右的「幺」「扌」窄小，三笔：上面一短撇；中间一横向右再折向左下（横撇）；末笔是一短点，从横撇中段落到右下，收笔顿成点，不像「夂」那样拉出长捺 | **对，保留「々」**。字形与叠字符「々」（U+3005）同，不是「夂」（末笔长捺）。所指部件书无说明，**无从核定**（已看 B085《选择》拆字笔形、B095 凡例字形歌，都没有这张部首表），见 yiwu.md Y007 |
| `B092-zi-all.json` 「芋」→「芉」（日元木弱用字组，`riyuan_ruo_yongzi`） | PDF p043（书页 37）首段「……根、？、艺、芝……」 | 上为艹；下为两横一竖，上横短、下横长，竖笔直落到底**不带钩**。「芋」下部「于」竖末有左钩，「芊」下部「千」首笔是撇，都与图不同 | **对，保留「芉」**（照图形）。作者本意是芋、芊还是芉，**无从核定**（已看 `qiming-zi.json` 字库无芉；B093–B096 用字表无此组），见 Y057 |
| `B092-zi-all.json` 「卡」→「卞」（字型「瘦」类末字，`zixing_lei`） | PDF p056（书页 50）「瘦：匕、小、干、表、卜、子、于、千、？等汉字」 | 一点在上，下一长横，横下一竖、竖右一点。横上只有一点，**没有**「卡」上半「上」的竖笔与短横 | **对，保留「卞」**，见 Y055 |

## App 是否受影响

- App 不直接读这两份 JSON：`apps/huangli/src/domain/qiming.ts`、`apps/huangli/scripts/build-qiming.ts` 只在注释里提到 `B092-zi-wuxing.json`；`apps/huangli/tests/qiming.test.ts:189` 只读其 `shengmu_wuxing`（声母表，本批未改）。
- 部首→五行在 App 是写死的康熙部首号表（`qiming.ts` 的 `RAD_WX`，与 `docs/sources/scripts/B092-B096-起名/build_peizi.cjs` 的 `B092_RAD` 相同）：土组为 1、32、44、46、52、64、102、138、161、163、170，**不含**夂（34）、夊（35），也不含任何「々」对应项。改前□、改后々都没有进这张表，**App 无须同步**。
- `build_peizi.cjs` 读 `B092-zi-all.json` 只取 `bu_wuxing_shili`（实例补五行）；芉、卞两条只有 `riyuan_ruo_yongzi`、`zixing_lei`，不进 `qiming-peizi.json`（2026-12-14 查 `qiming-peizi.json` 无卡、卞、芋、芉四字）。`qiming-app.json` 里的「卞」「卡」「芋」是 `qiming-zi.json` 字库条目，与本批改字无关。
- 结论：三处改字都对，保留；App 侧无应同步的内容，不必重做 `qiming-peizi.json`、`qiming-app.json`。
