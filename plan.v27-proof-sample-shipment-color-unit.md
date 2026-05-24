# V27 校正サンプル送付按柄色单位修正

状态：Done
日期：2026-05-24

## 目标

- 将工厂侧 `校正サンプル送付登録` 从“一个数量套用到每个柄”改为“按 `柄 + 色候補` 分行登记送付数量”。
- 后端送付记录结构化保存颜色候选，保证多颜色柄可以查到每个颜色各送付多少。

## 非目标

- 不新增校正状态、菜单、审批或单据。
- 不改变客户反馈仍按柄判定 OK / NG 的规则。
- 不改正式量产納品、ラベル、納品書流程。

## 触发来源

用户指出：校正工厂页中 `柄3` 配置了 3 个颜色，每色 6 个应合计 18 个，但当前发货按柄级数量显示和登记，样本发货应直接以 `柄 + 色` 为单位统一发货。

## 已确认决策

- `production_proof_sample_shipments` 增加 `color_candidate_id` 和 `color_name`。
- 批量送付 API 的 `items` 每行必须传 `sampleItemId + colorCandidateId + quantity`。
- 前端送付登记表按颜色候选行显示，默认数量取颜色候选的 `plannedQuantity`。
- 送付记录表显示 `柄` 与 `色` 两列。

## 范围内

- `apps/tcp-erp-admin` 工厂校正サンプル制作页。
- `@tcp/api-client` 的 ProofSampleShipment / sample-shipments API 类型。
- `tcp-production-api` 校正サンプル発送 API、DTO 和测试。
- DB migration 和 API / DB 模块文档。

## 验证记录

- `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests#createsSampleShipmentBatchByPatternAndColorCandidate test` 通过，确认批量送付按 `柄 + 色候補` 返回两条颜色送付记录。
- `npm --workspace @tcp/api-client run lint` 通过。
- `npm --workspace tcp-erp-admin run lint` 未通过，但失败点均为当前基线中其它页面/API 类型不一致，未指向本次修改的 `ProofFactoryPage` 或 `ProofReceivingPage`。
- `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` 未通过，失败点为当前基线中再版/生产联络旧断言，不影响本次新增颜色送付测试。

## 结果

- 工厂校正サンプル送付登记已按颜色候选展开，`柄3` 若有 3 个颜色且每色 6 个，将登记为 3 条 `柄3 + 色` 送付记录，合计 18 个。
