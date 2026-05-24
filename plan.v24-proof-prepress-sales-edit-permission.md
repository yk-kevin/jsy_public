# ExecPlan：V24 送制版后制版与营业资料维护同权

状态：Done
负责人：Codex
创建日期：2026-05-24
最后更新：2026-05-24

## 目标

校正依頼送制版后，在最新且未关闭的校正轮次中，制版担当与营业对 `校正依頼書`、営業侧资料、今回の校正柄・色候補拥有相同的新增、修改、删除权限。

## 非目标

- 不新增状态。
- 不新增菜单或页面。
- 不新增单据。
- 不改变制版资料确认、工厂共享、営業差戻し等状态推进按钮的审批或角色门槛。
- 不允许下版后修改 BOM、仕様書、校正确认数据或生产资料包。

## 触发来源

用户反馈：校正送制版后，制版权限要和营业权限一样；不管校正书，还是柄里面资料的修改、删除、新增等都要有权限。

## 开发前判断

1. 业务环节：校正依頼送制版后的制版处理与资料维护。
2. 影响领域模块：`production` 校正前端页面与后端校正接口；`platform` 业务文件删除接口。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否。
5. 是否新增单据：否。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：否；但涉及业务文件上传/删除。
8. 是否影响一期范围：不扩大一期范围，只调整内部 ERP 中营业与制版的协作权限。

## 已确认决策

- 送制版后状态以 `PLATEMAKING_IN_PROGRESS` / `制版処理中` 为准。
- 该状态下 `ADMIN`、`SALES`、`SALES_MANAGER`、`PREPRESS` 都可以维护校正依頼书、営業侧资料和今回の校正柄・色候補。
- 制版处理页本页必须同样可维护上述内容，不依赖跳回营业侧校正依頼书页。
- 制版担当在送制版前不获得编辑权限。
- 校了、再校正关闭轮次、已完成或已有正式生产资料包时仍只读。
- 制版资料确认和工厂共享仍按既有规则由 `ADMIN`、`PREPRESS`、`SALES_MANAGER` 执行。

## 范围内

- `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`
- `apps/tcp-erp-admin/src/pages/proofs/ProofPrepressPage.tsx`
- `apps/tcp-erp-admin/src/components/FilePreviewGallery.tsx`
- `apps/tcp-erp-admin/src/App.test.tsx`
- `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionWorkflowController.java`
- `services/tcp-platform-api/src/main/java/com/drcoffee/tcperp/platform/api/BusinessFileController.java`
- `product.md`
- `plan.md`

## 范围外

- 独立工厂门户。
- 下版后 BOM / 仕様書 / 生产资料包变更流程。
- 权限管理页的可视化配置系统。

## 里程碑

- [x] M1：前端在送制版后允许营业与制版维护校正依頼书、営業侧资料和柄/色候補。
- [x] M2：后端保存校正依頼书、保存柄/色候補、删除校正业务文件使用相同权限规则。
- [x] M3：测试覆盖 `SALES` 与 `PREPRESS` 在送制版后的同权编辑。
- [x] M4：lint/test 通过并同步当前产品事实和计划。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin run lint` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- --run src/App.test.tsx` 通过：79 tests，覆盖制版角色直接在制版处理页编辑保存。
- `mvn -pl services/tcp-production-api,services/tcp-platform-api -am test` 通过：production 27 tests，platform 5 tests。
- 本地固定入口 `http://localhost:5173/proofs/PR-2025-00128/prepress` 返回 200；制版角色细分权限和本页保存由前端测试覆盖。

## Diff Review

- `ProofDetailPage` 将送制版后最新未关闭轮次的资料维护权限开放给 `ADMIN`、`SALES`、`SALES_MANAGER`、`PREPRESS`，覆盖校正依頼书保存、営業侧文件上传/删除、柄和色候補新增/修改/删除。
- `ProofPrepressPage` 将校正依頼书、営業侧文件、制版侧文件、今回の校正柄・色候補都改为制版处理中同页可编辑；制版资料确认、工厂共享、営業差戻し按钮门槛保持原规则。
- `FilePreviewGallery` 增加可选删除动作，不影响未传入删除回调的其它文件展示。
- `ProductionWorkflowController` 让校正依頼书保存和柄/色候補保存共用送制版后同权规则。
- `BusinessFileController` 删除 `biz_type = proof` 的业务文件时校验校正轮次、正式生产锁定和角色权限。
- `App.test.tsx` 增加 `SALES` 与 `PREPRESS` 在 `PLATEMAKING_IN_PROGRESS` 下可编辑保存的断言，并覆盖 `/proofs/:id/prepress` 本页编辑。
- `product.md` 与 `plan.md` 同步 V24 完成事实。

## 结果

- V24 完成。校正送制版后，营业和制版可在同一最新未关闭校正轮次中维护校正依頼书、営業侧资料和今回の校正柄・色候補；制版处理页本页也开放同等编辑。下版/正式生产资料包锁定后的资料仍不可修改。
