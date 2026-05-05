# 下版生产资料包缺项引导 Plan

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-03 用户同意实现缺项和必填引导设计 |
| End Condition | 前端实现、回归测试、5173 浏览器验收完成 |
| Last Updated | 2026-05-03 |

## Summary

本轮只改 `apps/tcp-erp-admin` 的下版/生产联络页面展示层，让正式生产资料包缺项从“隐藏在数量和一条提示里”变成“顶部、阶段、概要、文件上传区和发送按钮附近都可见”。

## Prompt Intake

| 日期 | Prompt 摘要 | 写入位置 | 处理状态 |
| --- | --- | --- | --- |
| 2026-05-03 | 用户指出页面看不出缺哪两项、哪里必填 | spec 背景、目标、验收 | 已写入 |
| 2026-05-03 | 用户同意实现缺项清单、步骤状态、必填上传提示和禁用原因 | spec 页面骨架、验收 | 已写入 |

## Scope

### In

- 缺项详情展示。
- 阶段导航状态标记。
- 概要页缺项补齐入口。
- 工厂发送按钮禁用原因。
- 文件上传区必填状态。
- 前端测试覆盖。

### Out

- 后端校验改造。
- 文件上传接口改造。
- 自动上传本地文件。
- 生产状态机变更。

## Implementation Slices

| Slice | 内容 | 主要文件/模块 | 验收 |
| --- | --- | --- | --- |
| 1 | 缺项 metadata 和阶段状态计算 | `ProductionInstructionPage.tsx` | 缺项能映射到步骤和补齐动作 |
| 2 | 页面展示改造 | `ProductionInstructionPage.tsx`, `theme.css` | 顶部、阶段、概要、文件区可见 |
| 3 | 回归测试 | `App.test.tsx` | 缺项引导有测试覆盖 |
| 4 | 验证 | tsc/test/browser | 5173 页面验收通过 |

## Data / Migration

- 不涉及数据库迁移。

## Frontend

- 复用 `missingRequirements`、`completeForFactoryNotification`、`files`。
- 文件类型判断沿用已有 `fileType`：`specification`、`factory_order`、`purchase_order`。

## Backend

- 不改后端。

## Regression

- `node ../../node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json`
- `node ../../node_modules/vitest/vitest.mjs run apps/tcp-erp-admin/src/App.test.tsx`
- 浏览器验收 `http://localhost:5173/production/QF-TEST-20260501-75245/instruction`

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-03 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node node_modules/typescript/bin/tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 系统 `/usr/local/bin/node` 缺 ICU 动态库，改用工作区 bundled Node |
| 2026-05-03 | `/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node ../../node_modules/vitest/vitest.mjs run src/App.test.tsx` | 通过 | 64 tests passed；仅保留既有 AntD warnings |
| 2026-05-03 | 浏览器验收 `http://localhost:5173/production/QF-TEST-20260501-75245/instruction` | 通过 | 当前数据已缺项 0，完成态和文件区必填状态显示正常；修复了窄列下発注書卡片文字竖排问题 |

## Risks

| 风险 | 处理 |
| --- | --- |
| 当前工作区已有大量未提交改动 | 只编辑本轮相关文件，不回退其他改动 |
| 文案中日混合 | 沿用当前页面既有中日混合风格，优先清晰 |

## Done Definition

- 缺项名称、所属阶段、补齐入口、必填上传项和发送禁用原因都能直接看到。
- 测试和浏览器验收通过。
