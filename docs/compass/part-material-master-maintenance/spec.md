# Part Material Master Maintenance Spec

## Spec Lifecycle

Status: IMPLEMENTED

```text
DRAFT -> REVIEWED -> ACTIVE -> IMPLEMENTED -> ACCEPTED
                         \-> SUPERSEDED
```

## Start Trigger

2026-05-05 用户指出成本主数据里的部件/材料没有编辑和删除按钮。

## End Condition

成本主数据的部件和材料列表支持新增、编辑、删除；已被业务或组合引用的数据不能被删除，避免破坏成本模板、报价明细和部材・材料组合。

## Owner Prompt Log

- 2026-05-05：用户要求给成本主数据里的部件/材料补充编辑和删除按钮。

## Business Goal

部件和材料是成本模板、报价明细和部材・材料组合的基础主数据。管理员需要能修正误录的代码、名称、分类、层级、排序、状态和备注，也需要能删除尚未被使用的误建数据。

## Scope In

- 部件列表新增“编辑”和“删除”操作。
- 材料列表新增“编辑”和“删除”操作。
- 编辑复用现有新增抽屉。
- Platform API 新增 `PATCH /parts/{partId}` 与 `DELETE /parts/{partId}`。
- Platform API 新增 `PATCH /materials/{materialId}` 与 `DELETE /materials/{materialId}`。
- 删除前检查子级、部材・材料组合、报价成本明细、成本 workbook 单元格引用。

## Scope Out

- 不调整部材・材料组合、尺寸、印刷色、加工的编辑删除能力。
- 不迁移历史数据。
- 不新增批量导入。

## Acceptance Criteria

- 点击部件“编辑”后，抽屉带出当前部件字段，保存后刷新列表。
- 点击材料“编辑”后，抽屉带出当前材料字段，保存后刷新列表。
- 点击删除需要二次确认。
- 未被引用的部件/材料可删除并从列表消失。
- 已被引用或存在子级的部件/材料删除时，后端返回冲突错误，前端展示错误消息。
- DONE：Platform API 编译通过。
- DONE：前端 TypeScript 校验通过。

## Open Questions

- 尺寸、印刷色、加工、部材・材料组合是否也需要统一补齐编辑删除，留到后续用户确认后再扩展。
