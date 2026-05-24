# ExecPlan：V26 再校正轮次取消前回柄锁定设计

状态：Done
负责人：Codex
创建日期：2026-05-24
最后更新：2026-05-24

## 目标

第二轮及之后的再校正依頼不再生成或展示 `前回柄（ロック済み）` / `CARRIED_OVER_LOCKED` 参照区块。新轮次只保留本轮要处理的校正柄，页面结构和第一轮保持一致；需要查看上一轮设计时，通过既有轮次切换/上一轮页面查看。

## 非目标

- 不新增状态。
- 不新增菜单或页面。
- 不新增单据。
- 不改变客户门户或独立工厂门户。
- 不清空历史上一轮数据；历史轮次仍通过既有详情页可查看。

## 触发来源

用户反馈：第二轮校正放弃“前回までの校正柄（ロック済み）”设计；上一轮当前设计已有地方可看，第二轮校正内容做得和第一轮差不多即可。

## 开发前判断

1. 业务环节：校正反馈后的再校正依頼创建与制版/工厂处理。
2. 影响领域模块：`production` 校正后端、前端校正详情页、制版页、工厂页、测试和产品事实。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否。
5. 是否新增单据：否。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：否。
8. 是否影响一期范围：不扩大一期范围，只删除一期内部 ERP 中已确认不需要的再校正参照 UI 和锁定逻辑。

## 已确认决策

- 再校正创建时，只把上一轮 NG 柄复制为新轮次的普通可编辑柄。
- 不再创建 `CARRIED_OVER_LOCKED` 柄。
- 不再显示 `前回までの校正柄（ロック済み）` 卡片、`前回柄参照` 选择器或 `前回柄を参照して追加` 按钮。
- 既有历史 `CARRIED_OVER_LOCKED` 行在前端按普通本轮柄显示并可保存，保存后状态归一为 `PLANNED`。
- 工厂页只区分本轮サンプル提出あり与サンプル提出不要，不再把前回柄作为参考柄展示。

## 范围内

- `services/tcp-production-api/src/main/java/com/drcoffee/tcperp/production/api/ProductionWorkflowController.java`
- `services/tcp-production-api/src/test/java/com/drcoffee/tcperp/production/TcpProductionApiApplicationTests.java`
- `apps/tcp-erp-admin/src/pages/proofs/ProofDetailPage.tsx`
- `apps/tcp-erp-admin/src/pages/proofs/ProofPrepressPage.tsx`
- `apps/tcp-erp-admin/src/pages/proofs/ProofFactoryPage.tsx`
- `apps/tcp-erp-admin/src/pages/proofs/ProofReceivingPage.tsx`
- `apps/tcp-erp-admin/src/App.test.tsx`
- `packages/api-client/src/index.ts`
- `services/tcp-common-spring/src/main/resources/db/migration/V104__remove_proof_revision_source_reference.sql`
- `docs/db/core-entities.md`
- `product.md`
- `plan.md`

## 范围外

- 历史轮次数据删除。
- 再版路径。

## 里程碑

- [x] M1：后端再校正创建改为普通可编辑 NG 柄，不再写入锁定参照柄。
- [x] M2：前端详情/制版/工厂/反馈页删除锁定前回柄 UI 和参照新增入口。
- [x] M3：更新测试覆盖新再校正轮次像第一轮一样显示/编辑。
- [x] M4：lint/test 和本地 5173 验证通过。
- [x] M5：同步当前产品事实和计划。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin run lint` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- --run src/App.test.tsx` 通过，80 tests。
- `mvn -pl services/tcp-production-api -am test` 通过，27 tests。
- 本地 `http://127.0.0.1:5173/proofs/PR-2025-00128-R3` 验证：営業详情页不再出现 `前回柄（ロック済み）`、`前回までの校正柄`、`前回柄参照`、`前回柄を参照して追加`、`CARRIED_OVER_LOCKED`，并显示 `今回の校正柄・色候補`。
- 本地 `http://127.0.0.1:5173/proofs/PR-2025-00128-R3/prepress` 验证：制版页同样不再出现前回柄锁定或参照入口，并显示当前轮校正柄维护区。
- 本地栈验证时补启动 `mysql`，并在 Docker 挂载视角重新打包、重启 `tcp-production-api`；Flyway 成功迁移到 v104。

## Diff Review

- 后端 `createReproof` 只复制上一轮非 OK 柄，复制结果为 `PLANNED` 当前轮柄，并用 `source_sample_item_id` 保留谱系；删除 `CARRIED_OVER_LOCKED` 状态门槛、反馈/库存拒绝逻辑和 revision source API 字段。
- 前端校正详情、制版、工厂、反馈页删除前回柄锁定展示、前回柄参照选择和参照新增入口；历史锁定状态若从旧数据读出，会在保存路径归一为 `PLANNED`。
- 新增 V104 迁移删除 `revision_source_sample_item_id` 及其索引，API client 删除对应字段。
- 前后端测试改为覆盖“再校正 NG 柄作为本轮普通可编辑柄”的行为。

## 结果

- V26 完成。第二轮及之后的再校正页面不再展示或生成前回柄锁定区块，当前轮内容与第一轮校正柄维护方式保持一致；上一轮设计继续通过既有轮次页面查看。
