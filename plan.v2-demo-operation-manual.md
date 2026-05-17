# ExecPlan：V2 最新演示操作説明書

状态：Done
负责人：Codex
创建日期：2026-05-17
最后更新：2026-05-17

## 目标

本版本只处理最新演示用操作说明书。目标是基于当前 `apps/tcp-erp-admin` 的真实菜单、页面、按钮和主业务流程，更新 `docs/operations/user-manual.md`，形成一份可用于客户 demo 讲解、且可直接给日本客户阅读的最新版日语操作説明書。

## 非目标

- 不修改前端 UI 文案；前端全量日语化由 V1 处理。
- 不修改业务状态机。
- 不新增或修改数据库表、迁移、种子数据。
- 不修改 API 契约。
- 不新增客户门户或工厂门户。
- 不改变菜单 `key`、路由 `path`、权限判断逻辑。
- 不把文档写成需求 spec、技术设计、权限说明、系统设置说明或部署说明。

## 触发来源

用户在 2026-05-17 提出客户 demo 后目标：需要一份最新的演示用操作说明书。

用户随后要求把原合并 V1 拆开：第二个计划专门处理演示说明书。

用户在 2026-05-17 进一步确认：本次演示书也要使用日语撰写，语法必须合规。

## 调研记录

- `product.md`：确认一期核心业务主线和唯一前端边界。
- `plan.md`：确认 V2 只处理最新演示操作说明书，前端日语化拆到 V1。
- `PLANS.md`：确认如果操作说明书要直接给日本客户，应输出全文日语版。
- `docs/operations/user-manual.md`：确认旧版为中文叙述、日语 UI 标签，需要改成全文日语。
- `docs/architecture/frontend-menus.md`：确认当前菜单和角色入口。
- `docs/architecture/current-frontend.json`：确认当前路由、页面标题和主要 API 调用。
- `docs/flows/main-business-flow.md`：确认说明书按见积、校正、生产、纳品、売上计上的端到端主流程组织。
- `apps/tcp-erp-admin/src/layouts/MainLayout.tsx`：确认菜单显示文案。
- `apps/tcp-erp-admin/src/routes/index.tsx`：确认页面路径和 route-only 入口。
- `apps/tcp-erp-admin/src/pages/**`：确认说明书引用的关键按钮、字段和页面标题。

## 已确认决策

- 演示操作说明书全文使用自然、合规的商务日语。
- 文体采用客户可读的 `です・ます調`，避免中文直译、口语化表达和中日混写。
- 操作说明书中的菜单、页面、按钮、字段等 UI 标签以实际前端文案为准；当前 UI 中属于 V1 范围的中文残留不写入客户可读说明书。
- 最新演示操作说明书覆盖 `docs/operations/user-manual.md`，保持单一最新版本。
- 说明书只写操作流程，不混入 spec、计划、权限体系、系统设置或部署说明。
- 说明书按端到端业务流程组织，不写成菜单目录。

## 需要用户确认的关键取舍

- 无。

## 未决问题

- 无。

## 范围

### 范围内

- 更新 `docs/operations/user-manual.md`。
- 按演示顺序覆盖ログイン、見積案件作成、原価計算、概算見積書作成、顧客フィードバック登録、校正依頼書作成、制版資料登録、工場共有、工場生産・発送、校正品受入・仕分け、下版・生産連絡、ラベル・納品書出力、納品準備、売上計上・入金確認和案件完了。
- 用自然日语叙述步骤，并保留实际日语 UI 标签。
- 校对说明书中的页面名、按钮名和当前前端一致。
- 在本 ExecPlan 中记录验证结果和剩余风险。

### 范围外

- 不改 `apps/tcp-erp-admin/src`。
- 不改 `docs/architecture/current-frontend.json`。
- 不写安装、部署、权限配置、系统维护说明。
- 不新增单独的客户门户或工厂门户说明。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | 读取当前菜单、路由和关键页面按钮 | 对照 `MainLayout.tsx`、`routes/index.tsx`、关键 page 组件 | Done |
| M2 | 重写最新演示操作说明书 | 文档 diff review，确认按业务流程而非菜单目录组织 | Done |
| M3 | UI 标签一致性校对 | `rg` / Node 脚本检查说明书引用的菜单、按钮、页面标签是否存在于前端或 current-frontend 清单 | Done |
| M4 | 收尾和风险记录 | 更新本 ExecPlan 的验证记录和结果 | Done |

## 进度记录

- 2026-05-17：从原合并 V1 中拆出演示操作说明书计划，状态为 `Awaiting Confirmation`。
- 2026-05-17：用户确认执行 V2，并补充要求演示书全文使用合规日语。
- 2026-05-17：重写 `docs/operations/user-manual.md` 为全文日语版，保持端到端业务流程结构。
- 2026-05-17：完成 UI 标签一致性检查、中文残留检查和 diff review。
- 2026-05-17：根据 V1 补扫结果，同步更新说明书中的 `スタイル別生産結果`、`送付先種別`、`製造担当`、`納品先`、`営業責任者` 等实际 UI 标签，并移除旧的“一部画面項目の日本語表記”要確認事項。

## 验证记录

- 2026-05-17：扩展 `rg` 扫描 `职位|制造|送付先谁|交貨先|スタイル别|替换|包装示意|未命名|输入|标题|框|初始|姓名|原始資料|修订|営業主管|开始|收起|展开|选项|截图|凭证|公开`，检查 `docs/operations/user-manual.md` -> pass，未发现目标中文残留。
- 2026-05-17：`node` 标签校验脚本 -> pass；说明书中 163 个反引号 UI 引用拆分后共 167 个标签片段，均可在 `apps/tcp-erp-admin/src` 或 `docs/architecture/current-frontend.json` 中找到。
- 2026-05-17：`curl -I --max-time 2 http://localhost:5173` -> not available；本地 5173 当前未启动，因此未进行浏览器抽查。
- 2026-05-17：`git status --short` / `git diff --stat -- docs/operations/user-manual.md` -> pass；本次目标改动限定在 `docs/operations/user-manual.md` 和 `plan.v2-demo-operation-manual.md`。工作树中另有既存的 ProductPlanGate 文件、common service、api-client/shared 等改动，未纳入 V2 修改范围。

## Diff Review 清单

- 范围符合已确认里程碑。
- 没有把说明书写成 spec 或技术设计。
- 没有引入与实际前端入口不一致的菜单、按钮或页面标签。
- 没有修改业务代码。
- 没有修改 API、数据库、状态机、路由、权限或部署配置。
- 没有新增客户门户或工厂门户说明。
- 没有无关重构。

## 结果

V2 已完成。`docs/operations/user-manual.md` 已更新为全文日语版演示操作説明書，采用 `です・ます調`，按 SalesOne 主业务流程从ログイン到案件完了组织。本轮已根据 V1 补扫后的真实 UI 标签更新说明书，客户可读说明书中不再保留旧的中日混写 UI 表記。当前本地 `http://127.0.0.1:5173` 仅完成入口页 smoke；完整业务页面浏览器抽查需本地后端或远端重新部署后执行。
