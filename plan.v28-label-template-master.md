# V28 ラベルテンプレートマスタ

状态：Done
最后更新：2026-05-24

## 目标

把下版・生産連絡的ラベル行模板从页面固定的 `4/5/6 行テンプレート` 改为平台主数据。管理者可在 `マスタ管理 / ラベルテンプレート` 配置模板代码、用途和行定义的 `fieldKey / fieldLabel`，业务用户在ラベル区块选择 ACTIVE 模板后，页面按模板行生成输入、预览、印刷和 HTML 下载。

## 非目标

- 不持久化每个案件当前选择的ラベルテンプレート。
- 不新增生产状态、审批或客户门户能力。
- 不改不良品ラベル版式。

## 触发来源

用户指出ラベル页面的テンプレート选择不应写死，最好有模板マスタ，让用户自己配置 key，再在ラベル区块选择模板。

## 开发前判断

1. 业务环节：下版・生産連絡后的ラベル出力。
2. 领域模块：`production` 使用模板出力，`platform` 维护模板主数据。
3. 是否新增状态：否。
4. 是否新增菜单或页面：是，新增 `ラベルテンプレート` マスタ。
5. 是否新增单据：否，仍是ラベル HTML/PDF 打印输出。
6. 是否需要审批：否。
7. 是否需要文件/PDF/Excel/Grid 输出：是，影响ラベル HTML/印刷输出。
8. 是否会影响一期范围：不扩大一期范围，属于既有 CT/ラベル输出模板化。

## 已确认决策

- 模板主数据属于 `platform`，只管理模板定义；下版页面按选中模板渲染，不把选择写入生产状态。
- 初始种子保留现有 4/5/6 行模板，迁移后业务路径不再依赖前端常量。
- 模板行使用 `fieldKey` 绑定当前ラベル draft 字段；已知 key 会自动带入默认值，自定义 key 可作为空白可编辑行。

## 范围内

- 新增 `platform_label_templates` / `platform_label_template_fields`。
- 新增平台 API 和前端 API client 类型/方法。
- 新增 `ラベルテンプレート` マスタ页面和菜单路由。
- 下版・生産連絡 `ラベル` 区块加载模板并按模板行生成输入、预览、打印和下载。
- 同步当前 API / DB / 前端菜单文档和产品事实。

## 范围外

- 不新增客户在线选择模板。
- 不把ラベル输出转为后端 PDF 服务。
- 不迁移或回填案件级模板选择。

## 里程碑

- [x] 计划边界确认。
- [x] DB 迁移和平台 API。
- [x] API client 和マスタ页面。
- [x] ラベル区块改为选择模板。
- [x] 文档同步和本地验证。

## 验证记录

- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin run lint`：通过。
- `mvn -pl services/tcp-platform-api -am test -DskipTests`：通过，Java 编译通过，测试按命令跳过。
- `mvn -pl services/tcp-platform-api -am package -DskipTests`：通过，生成平台服务新 jar。
- 本地 `docker/docker-compose.local.yml` 启动 `tcp-platform-api`，`http://localhost:8085/actuator/health` 返回 UP。
- `GET /api/platform/v1/masters/label-templates` 使用 admin token 返回 `STANDARD_4`、`STANDARD_5`、`STANDARD_6` 及对应 `fieldKey`。
- Browser 验证 `http://localhost:5173/masters/label-templates`：菜单入口和 `ラベルテンプレート` 页面可打开，新建 drawer 展示 `fieldKey / fieldLabel / 行を追加`。
- Browser 验证 `http://localhost:5173/production/DEMO-20260505-002-R2/instruction` 的 `ラベル` tab：默认显示 `4行テンプレート`，切换到 `6行テンプレート` 后出现 `管理番号` 和 `納品希望日` 行。

## Diff Review

- 新增 `platform_label_templates` / `platform_label_template_fields` 和 V106 初始 4/5/6 行模板。
- 平台 API 新增 `label-templates` CRUD，停止操作归档模板。
- `packages/api-client` 新增 `PlatformLabelTemplate` 类型和调用方法。
- `apps/tcp-erp-admin` 新增 `ラベルテンプレート` マスタ菜单/路由/页面。
- 下版・生産連絡 `ラベル` tab 改为按选中模板的 `fieldKey / fieldLabel` 生成输入、预览、印刷和下载。
- `product.md`、`docs/api/contracts.md`、`docs/db/core-entities.md`、`docs/architecture/frontend-menus.md`、`docs/architecture/current-frontend.json` 已同步。

## 结果

V28 完成。ラベル模板不再是页面固定常量，而由平台マスタ维护；生产ラベル页面按选中模板输出，不新增生产状态或审批。
