# D-0004 官网黄历介绍页路由（2026-12-06，提议，待创始人在原仓库落地）

- 选择：`https://wengualabs.com/huangli`。实现为静态页 `site/public/huangli/index.html`（原仓库），由官网 Worker 的静态资源优先返回；不改 `/`、`/app`、`/about`、`/company` 等现有路由。
- 依据：官网 Worker（原仓库 `site/worker.js`）先发 `site/public/` 中的文件，其余转给 `wengua-app`；`html_handling: auto-trailing-slash` 使 `/huangli` 可直接访问、刷新与分享。
- 影响：新增路由，不动旧链接。
- 状态：页面与图片在本仓库 `site/huangli/`；接入步骤见 docs/site/INTEGRATION.md。
