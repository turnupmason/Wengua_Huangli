# 问卦•黄历 图标

2026-12-07 定稿（创始人要求设置黄历 logo）：**历本坤**。

## 含义

一页历本（外框、加厚的书眉、顶上两个装订环），页中是坤卦 ☷（三爻皆断）。坤为地，地色黄——《坤·文言》「天玄而地黄」，六五「黄裳元吉」。历本上写着「黄」，合起来就是「黄历」。
笔画与 Wengua Labs 母标志（问 = 门 + 兑，见原仓库 `brand/README.md`）同一套尺寸：竖横笔宽 7，爻高 6，断爻两段各 12、中空 6；颜色只用母品牌标准色。母标志本身不改；按母品牌规定「各个 App 可以有自己的图标」。

备选「门坤」（母标志的门，内换坤卦）只留作对照（`svg/alt-menkun-app-icon.svg`），**不启用**：母品牌规定其内爻必须是兑，容易被看成改动过的母标志。

## 标准色

| 名称 | 色值 | 用途 |
|---|---|---|
| 玄墨绿 | `#202724` | 图标底色；浅底上的标志 |
| 香槟金 | `#c6b18b` | 深底上的标志 |
| 米白 | `#f3ecdd` | 浅底色 |

## 文件

| 文件 | 用在哪里 |
|---|---|
| `svg/huangli-app-icon.svg` | 方形图标原件（玄墨绿底、金色标志） |
| `svg/huangli-mark-{gold,ink,cream,black,white,currentcolor}.svg` | 只放标志的地方：页头、角标、印章、水印 |
| `png/huangli-app-icon-1024.png` | App Store（不透明、直角，苹果自己切圆角） |
| `png/huangli-app-icon-{512,192,180,167,152,120,87,80,76,60,58,40,29,20}.png` | Google Play、iOS 各处、网页 |
| `png/huangli-favicon-{32,16}.png` | 网页标签页图标 |
| `png/huangli-mark-{gold,ink}-1024.png` | 透明底单独标志 |
| `apps/huangli/public/{icon.svg,favicon-32.png,apple-touch-icon.png,icon-192.png,icon-512.png}` | 黄历网页版（`manifest.webmanifest` 引用） |
| `site/huangli/img/{icon.svg,favicon-32.png,apple-touch-icon.png}` | 官网介绍页 `/huangli` |

## 使用规则

- 四周留白至少为标志宽的 1/6；最小 16 px。
- 不改坤卦三爻（必须三爻皆断），不旋转、不拉伸、不加描边或阴影。
- 深底用金或米白，浅底用玄墨绿或黑。

## 重新生成

```bash
pip install Pillow
python3 -I brand/huangli/build.py
```

## 待办

- 正式启用前查商标（与母品牌一起）。
- iOS 壳建立时（RELEASE R8）用 `png/huangli-app-icon-1024.png` 生成 Xcode 图标集。
