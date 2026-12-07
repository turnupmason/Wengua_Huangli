# D-0004 官网黄历介绍页路由（2026-12-06，提议，待创始人在原仓库落地）

- 选择：`https://wengualabs.com/huangli`。实现为静态页 `site/public/huangli/index.html`（原仓库），由官网 Worker 的静态资源优先返回；不改 `/`、`/app`、`/about`、`/company` 等现有路由。
- 依据：官网 Worker（原仓库 `site/worker.js`）先发 `site/public/` 中的文件，其余转给 `wengua-app`；`html_handling: auto-trailing-slash` 使 `/huangli` 可直接访问、刷新与分享。
- 影响：新增路由，不动旧链接。
- 状态：页面与图片在本仓库 `site/huangli/`；接入步骤见 docs/site/INTEGRATION.md。
- 补充（2026-12-07，创始人「介绍页＋网页版都上」）：网页版在 `https://wengualabs.com/huangli/app/`，接口在 `/huangli/api/*`；官网 Worker 去掉前缀后经服务绑定转给黄历 Worker `wengua-huangli`。接口不用根路径 `/api/almanac`，因为那是原问卦 App（规则 1.0.0）仍在用的接口。构建用 `npm run build:site`（`.env.site`：`VITE_API_BASE=/huangli`）。步骤见 docs/site/INTEGRATION.md。
- 补充（2026-12-07，创始人「wengualabs.com 是我们的主页，不是梅花易数的首页」）：`/` 改为公司主页（两款产品并列），梅花易数介绍挪到 `/meihua`；黄历 Worker 由 Cloudflare 从本仓库自动部署（`apps/huangli`，`npm run build:site`）。原仓库改动在其分支 `site/wengualabs-home`，未合并 main。
