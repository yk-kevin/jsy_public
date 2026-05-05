# 下版生产资料包后续阶段只读查看 Plan

## Plan Lifecycle

| 项目 | 内容 |
| --- | --- |
| Status | DONE |
| Spec Link | ./spec.md |
| Start Trigger | 2026-05-03 用户要求采购/入荷阶段仍能查看下版/生产联络资料且只读 |
| End Condition | 列表、详情只读、测试和浏览器验收完成 |
| Last Updated | 2026-05-03 |

## Summary

把下版/生产联络从“只看当前待处理生产阶段”调整为“生产资料包查看入口”。案件推进到采购/入荷后仍保留入口，但详情页锁定为只读。

## Scope

### In

- Core 状态组扩展。
- Admin 生产资料包详情只读控制。
- 前端测试覆盖。
- 本地 5173 验收。

### Out

- 不新增工厂门户。
- 不改 delivery-finance 页面。
- 不改后端保存接口权限。

## Implementation Slices

| Slice | 内容 | 文件/模块 | 验收 |
| --- | --- | --- | --- |
| 1 | 扩展 `plateReleasePending` 状态组 | `JdbcCaseRepository.java` | SHIPPED 可出现在下版列表 |
| 2 | 详情页只读锁定 | `ProductionInstructionPage.tsx` | SHIPPED 后禁用编辑 |
| 3 | 测试 | `App.test.tsx` | 列表和详情只读有覆盖 |
| 4 | 验证 | tsc/test/browser | 5173 通过 |

## Verification Log

| 日期 | 验证内容 | 结果 | 备注 |
| --- | --- | --- | --- |
| 2026-05-03 | `tsc --noEmit -p apps/tcp-erp-admin/tsconfig.json` | 通过 | 前端类型检查通过 |
| 2026-05-03 | `vitest run src/App.test.tsx -t "shipped production packages"` | 通过 | 覆盖 SHIPPED 案件列表可见和详情只读 |
| 2026-05-03 | `vitest run src/App.test.tsx` | 通过 | Admin 全量 65 个页面/流程测试通过 |
| 2026-05-03 | `mvn -q -pl services/tcp-core-api -am test` | 通过 | Core 状态组相关模块测试通过 |
| 2026-05-03 | 接口验证 `/api/core/v1/cases?statusGroup=plateReleasePending` | 通过 | `QF-TEST-20260501-75245` 以 `SHIPPED/已出荷` 返回 |
| 2026-05-03 | 5173 浏览器验证 `/production/instructions` 与 `/production/QF-TEST-20260501-75245/instruction` | 通过 | 列表显示已出荷案件；详情显示参照専用；发送/生产推进禁用，入荷确认入口可用 |

## Done Definition

- 采购/入荷阶段仍能从下版/生产联络查看生产资料包。
- 后续阶段只读，不能误修改历史下版数据。
