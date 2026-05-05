# ERP 管理端菜单日文化命名 Plan

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-05 用户要求统一系统菜单日文名称。 |
| End Condition | 菜单实现与菜单架构文档完成日文化命名，验证通过。 |
| Last Updated | 2026-05-05 |

## Summary

本轮继续调整 `apps/tcp-erp-admin` 侧边栏、菜单子页面和本地显示层，使运行时 UI 按一期业务场景使用自然日文名称。

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 处理状态 |
| --- | --- | --- | --- |
| 2026-05-05 | 将整个系统所有菜单按实际业务场景翻译成最恰当的日本名字，包含一级菜单和子菜单。 | `spec.md` Background / Goal / Page Skeleton | 已纳入 |
| 2026-05-05 | 去掉 localhost 中文翻译层；各菜单子页面的 key、标题等全部翻译成最合适日文。 | `spec.md` Goal / Data 落点，`plan.md` Scope / Slices | 已纳入 |

## Scope

### In

- 侧边栏一级菜单名称。
- 侧边栏子菜单名称。
- 与侧边栏对应的菜单架构文档。
- 明显与菜单入口一致的页面标题传参和面包屑。
- localhost 中文翻译层。
- 菜单子页面的标题、表格列、表单 label、按钮、placeholder、提示、空状态和确认文案。

### Out

- 路由 path。
- 权限矩阵。
- 状态机、接口、数据库。
- 真实业务数据值、客户上传资料内容、历史记录中的自由输入备注。

## Implementation Slices

| Slice | 内容 | 主要文件/模块 | 验收 |
| --- | --- | --- | --- |
| 1 | 确定菜单日文命名表 | `spec.md` | 命名覆盖所有侧边栏入口 |
| 2 | 更新侧边栏菜单实现 | `apps/tcp-erp-admin/src/layouts/MainLayout.tsx` | 运行时菜单无中文标签 |
| 3 | 同步菜单文档和相关入口标题 | `docs/architecture/frontend-menus.md`, 相关页面 | 文档与实现一致 |
| 4 | 移除 localhost 中文翻译层 | `main.tsx`, `App.tsx`, `src/dev/temporaryChineseUi.ts` | 本地 UI 不再被翻译成中文 |
| 5 | 子页面 UI 文案日文化 | `apps/tcp-erp-admin/src/pages/**`, `components/**` | 菜单子页面无中文 UI 标签 |
| 6 | 验证 | `apps/tcp-erp-admin` | TypeScript / test 通过或记录风险 |

## Data / Migration

- 不需要迁移。

## Frontend

- 更新 Ant Design Menu items 的 `label`。
- 不改变 `key`，确保导航和权限不受影响。

## Backend

- 不涉及。

## Regression

- 菜单过滤仍基于 path key，不受 label 修改影响。
- 菜单搜索应可用新日文关键字匹配。

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run lint` | 通过 | `tsc --noEmit` 通过 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" node -e "JSON.parse(...)"` | 通过 | `docs/architecture/current-frontend.json` JSON 格式有效 |
| 2026-05-05 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm test` | 通过 | Vitest 61 tests passed；仍有既有 Ant Design deprecation/context warnings |
| 2026-05-05 | `curl http://localhost:5173` | 通过 | 5173 已有 Vite 前端服务响应，保持固定本地入口 |
| 2026-05-05 | 子页面日文化后 `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run lint` | 通过 | `tsc --noEmit` 通过 |
| 2026-05-05 | 最终状态 `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm run lint` | 通过 | 移除残留中文兼容判断后再次通过 |
| 2026-05-05 | 最终状态 `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm test` | 通过 | Vitest 61 tests passed；仍有既有 Ant Design deprecation/context warnings |
| 2026-05-05 | 最终状态 `curl -I --max-time 5 http://localhost:5173` | 通过 | 5173 固定入口返回 200 OK |

## Risks

| 风险 | 处理 |
| --- | --- |
| `下版` 在内部流程中仍是关键术语，但侧边栏过长会影响扫描 | 一级菜单用 `生産・仕入管理` 表示管理域，在页面内部继续承载下版操作 |
| 文档和运行时菜单不一致 | 本轮同步更新 `frontend-menus.md` |

## Done Definition

- 菜单标签均为自然日文。
- 文档菜单表与运行时菜单一致。
- 验证结果写回本 plan。
