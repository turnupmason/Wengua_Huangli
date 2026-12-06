# 问卦•黄历 · Wengua_Huangli

按要办的事选日子，查看每个候选日的传统依据。Wengua Labs 出品。

- 家庭：今日宜忌（免费）、14 件事按月选日、婚嫁合双方生肖、把选定日期分享给家人。
- 职业择日师：承接委托，纳采／安床／嫁娶或入宅分别选日、比较候选、定稿、打印带馆号与署名的 A4 日课表。

接手开发先读 [CLAUDE.md](CLAUDE.md) 与 [docs/HANDOFF.md](docs/HANDOFF.md)。

## 安装与运行（需仓库读权限）

```bash
git clone https://github.com/turnupmason/Wengua_Huangli.git
cd Wengua_Huangli/apps/huangli
npm install            # Node ≥ 20.11
npm test               # 单元与基线测试
npm run build          # 产物在 dist/
HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5180
```

打开 http://127.0.0.1:5180/ 。

- 不配置任何密钥也能运行：没有账号配置时服务器把所有人当免费；开发时用 `HUANGLI_DEV_ENTITLEMENT=member|free|error` 模拟会员状态，`HUANGLI_DEV_DELAY_MS` 模拟慢网。
- 接真账号：复制 `apps/huangli/.env.example` 为 `.env`，填 `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`（Supabase 控制台 → Project Settings → API；与原问卦项目共用时向创始人索取）。`.env` 不提交。
- 端到端：`node e2e/flow.cjs http://127.0.0.1:5180 <截图目录>`、`node e2e/pro.cjs http://127.0.0.1:5180 <输出目录>`（需要 Playwright 与 Chromium）。

## 目录

```
apps/huangli/        独立黄历（Vite + React + TypeScript；server/ 为黄历 API，worker/ 为 Cloudflare Worker）
site/huangli/        官网「问卦•黄历」介绍页（接入 wengualabs.com/huangli，见 docs/site/INTEGRATION.md）
docs/                交接、迁移清单、用事目录、来源与古籍台账、规则、决策、发布
CHANGELOG.md         每次更新记录
```

## 许可

代码沿用原问卦项目 MIT 许可的代码部分（见 LICENSE）。古籍原文、第三方资料按各自来源说明。
