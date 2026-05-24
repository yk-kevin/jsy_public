# ExecPlan：V23 校正依頼書修正履歴只显示摘要

状态：Done
负责人：Codex
创建日期：2026-05-24
最后更新：2026-05-24

## 目标

营业侧 `校正依頼書` 页面里的 `修正履歴` 只显示每条履历摘要，不再提供展开，不再显示保存后的字段快照 JSON。

## 非目标

- 不改变修正履歴的后端保存逻辑。
- 不改变校正依頼書字段、状态或送制版流程。
- 不新增菜单、页面、单据或权限。

## 触发来源

用户反馈：修正履歴展开后的内容已经看过，不重要；页面只显示列表摘要即可。

## 开发前判断

1. 业务环节：校正依頼書编辑履历展示。
2. 影响领域模块：`production` 校正前端页面。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否。
5. 是否新增单据：否。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：否。
8. 是否影响一期范围：不扩大范围，仅简化一期内部 ERP 的页面展示。

## 已确认决策

- `修正履歴` 只保留摘要行：时间 / 编辑者 / 保存动作。
- 删除可展开区域和 `保存後の項目スナップショット` 展示。
- 不保留隐藏展开入口或兼容分支。

## 范围内

- `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`
- `apps/tcp-erp-admin/src/App.test.tsx`
- `apps/tcp-erp-admin/src/styles/theme.css`
- `plan.md`

## 范围外

- 后端 revision 数据结构。
- 制版页、工厂页、受入页。

## 里程碑

- [x] M1：修正履歴改为只读摘要列表。
- [x] M2：测试覆盖不可展开且不显示快照内容。
- [x] M3：lint/test 通过。
- [x] M4：同步计划状态。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin run lint` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- --run src/App.test.tsx` 通过：76 tests。
- Browser 本地验收：固定入口 `http://localhost:5173/proofs/PR-DEMO-20260524-110119-01` 中 `修正履歴` 只显示两条摘要；未出现 `保存後の項目スナップショット`，履历行也不是可展开按钮。

## Diff Review

- `ProofDetailPage` 删除 `Collapse` 依赖和修正履歴展开内容，改为普通只读摘要列表。
- `theme.css` 删除旧快照 JSON 样式，新增摘要列表行样式。
- `App.test.tsx` 增加修正履歴摘要测试，断言摘要可见、快照标题和隐藏快照内容不可见。
- `plan.md` 同步 V23 完成状态。

## 结果

- V23 完成。校正依頼書的 `修正履歴` 不再可展开，只显示用户截图中需要的摘要行。
