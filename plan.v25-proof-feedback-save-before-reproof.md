# ExecPlan：V25 顧客フィードバック保存后再校正

状态：Done
负责人：Codex
创建日期：2026-05-24
最后更新：2026-05-24

## 目标

校正品受入・仕分け页的 `顧客フィードバック` 必须先保存柄ごとの OK / NG 判定；只有已保存的反馈中存在 NG 柄时，才允许创建下一轮再校正依頼。

## 非目标

- 不新增状态。
- 不新增菜单或页面。
- 不新增单据。
- 不改变再校正后端接口和数据库结构。
- 不改变下版、仕様書、BOM 或生产资料包锁定规则。

## 触发来源

用户反馈：营业去和客户确认的这一页，不管要不要再校正，都必须先点击保存，然后才允许再点击再校正。

## 开发前判断

1. 业务环节：校正品受入后，营业线下确认客户反馈并登记结果。
2. 影响领域模块：`production` 校正前端页面；后端状态门槛沿用既有 `sample-feedback` 与 `reproof` 接口。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否。
5. 是否新增单据：否。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：否。
8. 是否影响一期范围：不扩大一期范围，只收紧内部 ERP 的校正反馈操作顺序。

## 已确认决策

- `結果を保存` 只保存客户反馈判定和最终采用色，不再自动创建再校正。
- 保存反馈后，如果存在 NG 柄，后端把当前轮次推进到 `REPROOF_REQUIRED`。
- `再校正依頼を作成` 只在当前轮次已有已保存 NG 反馈、且没有未保存表单变更时可点击。
- 全 OK 保存后继续进入下版・生産連絡。

## 范围内

- `apps/tcp-erp-admin/src/pages/proofs/ProofReceivingPage.tsx`
- `apps/tcp-erp-admin/src/App.test.tsx`
- `product.md`
- `plan.md`

## 范围外

- 后端 `POST /api/production/v1/proofs/{proofNo}/reproof` 契约。
- 客户门户或在线客户确认。
- 再版独立业务路径。

## 里程碑

- [x] M1：顧客フィードバック保存与再校正创建在前端拆成两步。
- [x] M2：测试覆盖 NG 反馈保存前无法创建再校正、保存后才可创建。
- [x] M3：lint/test 与本地 5173 验证通过。
- [x] M4：同步当前产品事实和计划。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin run lint` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- --run src/App.test.tsx` 通过：80 tests。
- 本地固定入口 `http://localhost:5173/proofs/PR-DEMO-20260524-110119-01/receiving` 浏览器验证通过：编辑 NG 后 `再校正依頼を作成` 保持禁用；点击 `結果を保存` 成功后按钮解锁；再点击后生成 `PR-DEMO-20260524-110119-01-R2`。
- 追加验证：已保存 NG 反馈且状态为历史日文 `再校正必要` 时，前端同样解锁 `再校正依頼を作成`；已有下一轮时仍保持禁用，避免重复创建。

## Diff Review

- `ProofReceivingPage` 将 `結果を登録` 调整为 `結果を保存`，保存动作只持久化柄反馈和最终采用色；NG 不再自动创建再校正。
- `ProofReceivingPage` 新增基于已保存反馈的再校正按钮门槛：当前轮次必须是 `REPROOF_REQUIRED`、存在已保存 NG 原因、表单没有未保存变更、且未创建过下一轮。
- `ProofReceivingPage` 的再校正待处理状态兼容 `REPROOF_REQUIRED` / `再校正必要` / `再校正`，防止历史或本地数据状态值导致已保存后仍误禁用。
- `App.test.tsx` 的校正反馈测试改为两步操作，并断言保存前 `再校正依頼を作成` 禁用、保存后才解锁。
- `product.md` 与 `plan.md` 同步 V25 完成事实。

## 结果

- V25 完成。营业在客户反馈页必须先保存 OK / NG 结果；保存后的 NG 反馈才允许创建下一轮再校正依頼，全 OK 保存后仍按既有流程进入下版・生産連絡。
