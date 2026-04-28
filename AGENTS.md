# AGENTS.md — TCP ERP Monorepo 协作规范

本仓库是 TCP ERP 的单仓库多服务结构。所有前端、后端、共享包、文档和部署脚本都在一个仓库内维护。

## 1. 总体工作原则

1. 不要直接跳过需求分析写代码。
2. 每次开发前先阅读相关文档：
   - `docs/requirements/`
   - `docs/architecture/`
   - `docs/flows/`
   - `docs/api/`
   - `docs/db/`
3. 所有实现必须围绕一期边界：
   - 5 个领域后端服务：`tcp-core-api`、`tcp-quote-api`、`tcp-production-api`、`tcp-delivery-finance-api`、`tcp-platform-api`
   - 内部 ERP 管理端 `apps/tcp-erp-admin`
   - 一期只做一个前端。客户沟通继续由营业通过邮件/FAX/线下方式进行，系统内只记录发送、受领、确认和反馈结果
   - 工厂用户也进入同一个前端，根据角色看到工厂相关菜单；不要新做独立工厂门户
4. 新增功能时，先判断属于哪个领域模块：
   - `core`
   - `quote`
   - `production`
   - `delivery_finance`
   - `platform`
5. 不要把所有业务逻辑堆到 controller/router 里。业务逻辑必须进入对应领域模块。
6. 不要把 Excel 模板只当附件处理。以下单据必须按结构化业务对象设计：
   - 原価計算書
   - 御見積書
   - 仕様書
   - 校正依頼書
   - CT ラベル
   - 仮納品書
7. 前端页面禁止写死生产业务数据。接口、后端或数据库不可用时，应显示 loading、empty、error、permission denied 等真实状态；不要用 mock/fallback 伪造业务数据来填充页面。确需演示数据时必须隔离在明确的开发/测试 fixture 中，不能进入生产页面路径。

## 1.1 部署拓扑记忆

1. 应用服务器只部署 TCP ERP 应用容器，不在应用服务器上启动 MySQL。
2. 远端部署时，应用服务器通过网络连接中间件服务器 `160.16.56.58` 上的 MySQL。
3. `docker/docker-compose.remote.yml` 不应包含 MySQL service，也不应创建 MySQL volume。
4. 远端默认数据库地址为 `160.16.56.58:3306`，可通过 `TCP_ERP_MYSQL_HOST` 和 `TCP_ERP_MYSQL_PORT` 覆盖。
5. 本地开发环境可以继续使用 `docker/docker-compose.local.yml` 启动本机 MySQL。

## 2. 业务核心认知

TCP ERP 的核心主线是：

```text
客户询价
  → 案件创建
  → 見積指示表
  → 原価計算・数量别试算
  → 御見積書（概算）生成
  → 营业发送客户确认并登记客户反馈
  → 入稿/样品条件登记
  → 校正依頼書作成
  → 制版补充文件并共享工厂
  → 工厂制作校正品
  → 营业受入・仕分け
  → 营业登记客户样品反馈
  → 校了
  → 下版
  → 仕様書/BOM/生产资料包锁定
  → 生产指示・発注
  → 生产・検品
  → 出荷・入荷
  → 最終見積・客户発注書受领
  → アラジン仕入/売上数据取込
  → 案件完结
```

核心对象：

```text
案件 Case
原価計算 CostCalculation
御見積書 QuoteDocument
仕様書 Spec
款式/SKU Variant
入稿データ ArtworkData
校正依頼 ProofRequest
BOM
下版指示 PlateRelease
生产指示 ProductionOrder
納品计划 DeliveryPlan
CTラベル CartonLabel
仮納品書 DeliveryNote
検品计划 InspectionPlan
仕入数据 PurchaseData
アラジン计上 AladdinPosting
```

## 3. 后端模块边界

后端一期在 `services/tcp-erp-api` 内实现，按内部包划分领域。

### core

负责：

- 案件管理
- 案件状态机
- 受注确认
- 审批触发
- 工作台待办
- 流程履历
- 失注/取消

不要在 core 中实现报价计算细节、校正字段细节、纳品账务细节。

### quote

负责：

- 見積指示表
- 原価計算書
- 成本明细
- 数量别見積シミュレーション
- 御見積書
- 見積版本
- 毛利率计算
- 低毛利审批数据

### production

负责：

- 仕様書
- 款式/SKU/柄別内訳
- 入稿データ
- 校正依頼書
- 校正 PDF
- 校正品制作与确认
- 下版
- BOM 锁定
- 生产指示
- 発注書
- 検品计划
- 不良处理

### delivery_finance

负责：

- 納品先
- 納品计划
- 分納管理
- サンプル納品
- 量産納品
- CT ラベル
- 仮納品書
- 出荷登记
- 入荷确认
- 仕入数据
- アラジン导出/计上
- 财务对账基础数据

### platform

负责：

- 用户、角色、权限
- 客户、供应商、工厂主数据
- 材料、工艺、成本模板、规格模板
- 文件存储
- PDF/Excel 导出
- 通知
- 系统配置
- 操作日志

## 4. 前端边界

### apps/tcp-erp-admin

内部 ERP 管理端，一期唯一前端。面向营业、营业主管、制版、工厂、仓库、财务、管理员等角色，使用角色权限控制菜单和操作按钮。建议一级菜单：

```text
1. ダッシュボード
2. 見積案件
3. 校正依頼
4. 最終見積
5. 受注・売上
6. マスタ管理
7. 設定
```

### apps/tcp-external-portal

客户轻门户不再作为一期主交付。不要在一期新功能中依赖客户门户路由、token 页面或客户登录流程。客户报价确认、样品反馈、最终报价确认由营业通过邮件等方式联系客户后，在内部 ERP 中登记结果。目录可以保留，但不作为当前实现目标。

### apps/tcp-factory-portal

工厂门户不作为一期主交付。自社工厂、外包工厂、海外工厂相关用户统一使用 `apps/tcp-erp-admin`，通过工場担当等角色进入校正品制作、生产、出荷等页面。

## 5. 状态机原则

ERP 的难点是状态推进，不是页面堆叠。实现任何操作前必须明确：

- 当前状态
- 操作人角色
- 操作按钮
- 操作后状态
- 是否生成单据
- 是否触发审批
- 是否通知或登记客户/制版/工厂/生产/财务动作
- 是否允许回退
- 是否锁定数据

建议主状态：

```text
询价草稿
待规格录入
待概算核价
概算报价待审批
概算报价待営業确认客户反馈
待入稿
入稿已登记
待创建校正依頼
校正依頼已提交
制版处理中
校正PDF完成
校正品制作中
校正品受入・客户反馈待登记
再校正
规格变更待重算
校了
待下版
已下版/BOM已锁定
待生产下达
生产中
已出荷
已入荷
待仕入计上
已计上
已完结
失注/取消
```

## 6. 文件和单据原则

Excel/PDF 不是唯一真实数据源。系统应以结构化数据为准，Excel/PDF 是输出结果。

- 上传的客户资料、入稿数据、历史 Excel 可以作为附件。
- 新系统内的核心单据应结构化保存。
- 导出的 Excel/PDF 应可从结构化数据重新生成。

## 7. 开发前检查清单

开始任何开发任务前，回答以下问题：

```text
1. 这个需求属于哪个业务环节？
2. 影响哪个领域模块？
3. 是否新增状态？
4. 是否新增菜单或页面？
5. 是否新增单据？
6. 是否需要审批？
7. 是否需要文件/PDF/Excel 输出？
8. 是否会影响一期范围？
```

## 8. 代码组织建议

后端建议：

```text
services/tcp-erp-api/
  cmd/api/
  internal/
    api/
    config/
    db/
    core/
    quote/
    production/
    delivery_finance/
    platform/
  migrations/
```

前端建议每个应用内部保留：

```text
src/
  pages/
  components/
  features/
  services/
  routes/
  stores/
  types/
```

## 9. 禁止事项

- 禁止绕过状态机直接改最终状态。
- 禁止把内部成本字段暴露给客户门户。
- 禁止把低毛利报价直接导出为正式报价单。
- 禁止下版后直接修改 BOM/仕様書/校正确认数据。
- 禁止把核心单据只做成文件上传，不做结构化数据。
