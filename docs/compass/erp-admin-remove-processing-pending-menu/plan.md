# ERP 管理端删除処理待ち菜单 Plan

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-04 用户要求“将処理待ち一整个菜单全部删掉” |
| End Condition | 代码完成并通过前端静态验证，Verification Log 已记录结果 |
| Last Updated | 2026-05-04 |

## Summary

本轮只删除 `apps/tcp-erp-admin` 左侧导航中的 `処理待ち` 快捷菜单，并清理由该快捷菜单引入的 `quick:` key 与选中状态逻辑。业务路由、权限和后端状态组不变。

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 处理状态 |
| --- | --- | --- | --- |
| 2026-05-04 | 删除 `処理待ち` 整个菜单 | `spec.md` 目标与验收标准 | 已完成 |

## Scope

### In

- 删除 `MainLayout.tsx` 中 `処理待ち` 菜单分组。
- 清理快捷菜单 icon、prefix、路径转换和默认展开配置。
- 调整相关路径的 `selectedKey`，指向正式业务菜单项。
- 调整 `ProductionInstructionPage.tsx` 面包屑中的菜单分组文案。

### Out

- 不删除业务页面和路由。
- 不改权限矩阵。
- 不改 API、数据库、状态机或迁移脚本。

## Implementation Slices

| Slice | 内容 | 主要文件/模块 | 验收 |
| --- | --- | --- | --- |
| 1 | 删除快捷菜单与 quick key | `apps/tcp-erp-admin/src/layouts/MainLayout.tsx` | `処理待ち` 不再出现在主菜单 |
| 2 | 修正下版页面面包屑 | `apps/tcp-erp-admin/src/pages/finalEstimates/ProductionInstructionPage.tsx` | 页面不再显示 `処理待ち` 面包屑 |
| 3 | 验证 | 前端 lint/test | TypeScript 或测试通过 |

## Data / Migration

- 不涉及。

## Frontend

- `apps/tcp-erp-admin` 左侧菜单展示调整。

## Backend

- 不涉及。

## Regression

- 验证菜单代码类型正确。
- 如测试环境允许，运行前端相关测试。

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-04 | `rg -n "処理待ち\|quick:\|QUICK_PREFIX\|ThunderboltOutlined\|menuPathFromKey" apps/tcp-erp-admin/src` | 通过 | ERP 管理端源码无残留 |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 默认 `npm` 受本机 `/usr/local` Node 缺失 `libicui18n.73.dylib` 影响，改用 bundled Node |
| 2026-05-04 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/vitest/vitest.mjs run --config apps/tcp-erp-admin/vite.config.ts apps/tcp-erp-admin/src/App.test.tsx` | 通过 | 67 tests passed |
| 2026-05-04 | `curl -I --max-time 3 http://localhost:5173` | 通过 | 5173 本地入口已在响应 |

## Risks

| 风险 | 处理 |
| --- | --- |
| 删除快捷菜单后详情页选中不可见菜单 key | `selectedKey` 改回正式菜单路径 |

## Done Definition

- `処理待ち` 菜单及 quick key 代码删除。
- 页面面包屑不再出现 `処理待ち`。
- 验证结果写回本计划。
