# Case Product Master Selection Plan

## Plan Lifecycle

Status: DONE

```text
PLANNED -> IN_PROGRESS -> VERIFYING -> DONE
                       \-> BLOCKED
                       \-> SUPERSEDED
```

## Spec Link

`docs/compass/case-product-master-selection/spec.md`

## Scope In

- 调整 `apps/tcp-erp-admin` 案件创建页：商品从商品主数据下拉选择，自动带出商品类型与商品名。
- 调整 `apps/tcp-erp-admin` 案件编辑页：保持与创建页一致的商品选择行为。
- 使用既有 `platformClient.listProducts()`，不新增后端接口。
- 保留后端现有 `productName/productCategory` 提交字段。

## Scope Out

- 不删除商品类型主数据。
- 不迁移历史案件数据。
- 不新增 core case 的 `productId` 字段。
- 不重构报价、打样、生产页面中的商品信息读取链路。

## Prompt Intake

- 2026-05-05：用户明确商品类型保留，但案件创建应选择商品主数据。
- 2026-05-05：用户要求创建案件页面移除无实际用途的“保存草稿”按钮。

## Slices

| Slice | Status | Modules | Acceptance |
| --- | --- | --- | --- |
| 罗盘整理 | DONE | docs/compass | spec/plan 写明商品类型与商品主数据边界 |
| 创建页调整 | DONE | tcp-erp-admin estimates | 创建案件从商品主数据选择并提交快照字段 |
| 编辑页调整 | DONE | tcp-erp-admin estimates | 编辑案件可重新选择商品主数据 |
| 移除草稿按钮 | DONE | tcp-erp-admin estimates | 创建案件页只保留进入概算报价主按钮 |
| 验证 | DONE | tcp-erp-admin | lint 与浏览器确认通过 |

## Verification Log

- 2026-05-05：`npm --workspace tcp-erp-admin run lint` 通过。
- 2026-05-05：在 in-app browser 打开 `http://localhost:5173/estimates/new`，确认商品下拉来自商品主数据，选择 `PRD-BOOK-0001 / 中綴じ冊子 / 冊子` 后自动带出商品类型 `冊子` 与商品名 `中綴じ冊子`。
- 2026-05-05：`npm --workspace tcp-erp-admin run lint` 通过。
- 2026-05-05：刷新 `http://localhost:5173/estimates/new`，确认“保存草稿/下書き保存”不再出现，页面保留“进入概算报价”主按钮。

## Risks

- 历史案件只有商品名与商品类型快照，可能无法反向匹配商品主数据；本轮按快照显示，不做数据迁移。
