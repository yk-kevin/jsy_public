# Product Master Maintenance Spec

## Spec Lifecycle

Status: IMPLEMENTED

Start Trigger: 2026-05-05 用户指出商品主数据现在只有新增，没有编辑和删除。

End Condition: 商品主数据列表支持新增、编辑、删除；删除已被业务引用的商品时后端拒绝，避免破坏既有案件和报价/生产数据。

## Owner Prompt Log

- 2026-05-05: 用户要求商品主数据补齐编辑和删除能力。

## Business Goal

商品主数据应是可维护主数据，不只是一次性新增入口。营业或管理员能在列表中修改商品代码、商品名、商品类型、売上取込映射字段、荷姿、入数和状态，也能删除未被业务使用的误建商品。

## Scope In

- 商品主数据列表新增“编辑”和“删除”操作。
- 商品编辑复用现有商品信息抽屉。
- Platform API 新增 `PATCH /products/{productId}`。
- Platform API 新增 `DELETE /products/{productId}`。
- 删除前检查核心业务引用，已被案件、报价指示或打样请求使用的商品不允许删除。

## Scope Out

- 不新增商品详情页。
- 不新增批量导入。
- 不改变商品类型主数据。

## Acceptance Criteria

- 点击列表“编辑”后，抽屉带出该商品现有字段，保存后刷新列表。
- 点击“删除”需要二次确认。
- 未被引用的商品可删除并从列表消失。
- 已被业务引用的商品删除时返回冲突错误，前端展示错误消息。
- 前端 TypeScript 校验通过。
