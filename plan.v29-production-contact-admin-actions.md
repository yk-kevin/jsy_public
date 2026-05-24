# V29 下版・生産連絡 admin 状态动作修正

状态：Done
最后更新：2026-05-24

## 目标

修正下版・生産連絡页面在案件状态为 `PRODUCTION_IN_PROGRESS` / 生産中时，管理员无法点击 `発送済み` 和 `工場取消` 的问题。管理员应能代表内部 ERP 操作生产状态推进；自社工厂路线下可推进 `発送済み`，未完成状态下可执行 `工場取消`。

## 非目标

- 不新增生产状态。
- 不新增菜单、页面、单据或审批。
- 不改变他社/外包工厂不能通过本页 `発送済み` 生成系统納品書的规则。
- 不改变已 `SHIPPED`、`RECEIVED`、`POSTED`、`COMPLETED` 或 `LOST_OR_CANCELLED` 的锁定规则。

## 触发来源

用户指出截图中的案件状态为 `生産中`，当前登录用户为 admin，但 `発送済み` 和 `工場取消` 按钮不可点击。

## 开发前判断

1. 业务环节：下版・生産連絡后的工場生産、発送済み、工場取消。
2. 领域模块：`production` 后端状态 API，`apps/tcp-erp-admin` 前端按钮门槛。
3. 是否新增状态：否。
4. 是否新增菜单或页面：否。
5. 是否新增单据：否，`発送済み` 仍按既有规则推进納品書确认记录。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：否。
8. 是否会影响一期范围：不扩大一期范围，属于内部 ERP 既有页面的权限修正。

## 已确认决策

- `発送済み` 的前端按钮门槛与后端一致：`ADMIN` / `FACTORY`，且必须是自社工厂路线、案件处于 `PRODUCTION_IN_PROGRESS`。
- `工場取消` 允许 `ADMIN` / `FACTORY` 执行，且仅在未完成、未取消的状态可点。
- 后端 `LOST_OR_CANCELLED` 状态 API 同步允许 `ADMIN`，避免前端放开后被服务端拒绝。
- 既存资料包若 `production_route_type` 为空，但绑定的工厂主数据是 `自社` / `自社工場`，后端返回和校验时按 `IN_HOUSE_FACTORY` 处理。

## 范围内

- `ProductionInstructionPage` 状态动作可点击条件。
- `ProductionDeliveryPackageController` 状态角色校验。
- 前端和后端回归测试。
- 同步 `docs/flows/state-machine.md`、`docs/api/contracts.md`。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace apps/tcp-erp-admin test -- --run src/App.test.tsx -t "admin shipment and cancel"` 通过，确认 admin 在自社工厂 `PRODUCTION_IN_PROGRESS` 时 `発送済み` / `工場取消` 均可点击。
- `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests#productionPackageStatusWritesCaseHistoryAndRejectsNonSelfFactoryShipment test` 通过，确认 admin 可执行 `LOST_OR_CANCELLED`，自社工厂历史路线空值可执行 `SHIPPED`，他社路线仍拒绝 `SHIPPED`。
- `mvn -pl services/tcp-production-api -am -DskipTests package` 通过，并已重建本地 `tcp-production-api` 容器。
- 本地 `http://localhost:5173/production/DEMO-20260524-110119/instruction` 浏览器验证通过：状态 `生産中`，admin 登录，`発送済み` enabled=true，`工場取消` enabled=true，`工場生産` enabled=false。
- 本地验证期间发现 V106 checksum 与当前 jar 不一致，已在本地开发库 `tcp_erp` 对齐 `flyway_schema_history` 后重启 `tcp-production-api`；生产/远端不涉及本次操作。

## Diff Review

- 前端：生产状态动作不再只判断 `FACTORY`，改为 `ADMIN` / `FACTORY` 统一门槛。
- 后端：`LOST_OR_CANCELLED` 允许 admin；路线读取和状态校验补齐工厂主数据到标准路线类型的归一化。
- 测试：新增 admin 取消、自社工厂历史路线空值発送済み的覆盖。
- 文档：同步状态机和 API 契约。

## 结果

已修复截图场景：管理员在 `生産中` 的自社工厂案件上可以点击 `発送済み` 和 `工場取消`。
