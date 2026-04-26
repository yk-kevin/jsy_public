# TCP ERP 老板会议业务资料整理

整理日期：2026-04-26

## 1. 会议目标

本次会议建议聚焦三件事：

1. 确认一期业务主线是否正确：从客户询价到报价确认，再到入稿、校正、下版、生产、纳品、仕入、アラジン计上。
2. 确认一期优先交付边界：先跑通「案件创建 → 見積指示 → 原価計算 → 御見積書 → 客户报价确认」，再逐步补齐校正、生产、纳品、仕入。
3. 确认老板侧业务规则：状态、审批、单据字段、客户门户开放范围、アラジン/财务对接方式。

## 2. 一期范围摘要

一期主交付包括：

- 内部 ERP 管理端：`apps/tcp-erp-admin`
- 客户轻门户：`apps/tcp-external-portal`
- 后端 5 个领域服务：
  - `tcp-core-api`：案件、状态机、流程履历
  - `tcp-quote-api`：見積指示、原価計算、御見積書、客户报价确认
  - `tcp-production-api`：入稿、校正依頼、校正 PDF、客户校正确认、后续生产入口
  - `tcp-delivery-finance-api`：納品、仕入、アラジン导出，当前主要是服务骨架
  - `tcp-platform-api`：用户、权限、主数据、文件、通知，当前主要是服务骨架

一期明确简化：

- 客户门户先用 token 链接，不做完整客户账号体系。
- 工厂门户目录保留，暂不作为一期主交付。
- 自动核价先做模板化/半自动，不先做复杂引擎。
- アラジン先做导出数据，不强制 API 自动同步。
- 检品/不良先做基础计划和状态，不做复杂质量统计。

## 3. 主业务流程图

```mermaid
flowchart TD
    A[客户询价] --> B[销售创建案件]
    B --> C[规格/商品信息录入]
    C --> D[見積指示表]
    D --> E[原価計算・数量别试算]
    E --> F{"毛利低于阈值?"}
    F -- 是 --> G[主管审批]
    F -- 否 --> H[生成御見積書]
    G --> H
    H --> I[发送客户报价确认链接]
    I --> J{客户报价结果}
    J -- 确认 --> K[待入稿]
    J -- 修改 --> E
    J -- 拒绝/超时 --> X[失注/取消]
    K --> L[入稿数据登记]
    L --> M[校正依頼書作成]
    M --> N[制版处理中]
    N --> O[校正 PDF 完成]
    O --> P[客户校正确认]
    P --> Q{校正结果}
    Q -- 校了 --> R[待下版]
    Q -- 再校正 --> M
    Q -- 规格变更 --> E
    R --> S[下版]
    S --> T[锁定仕様書/BOM/生产资料包]
    T --> U[生产指示・発注]
    U --> V[CT 标签/仮納品書]
    V --> W[生产・検品]
    W --> Y[出荷・納品]
    Y --> Z[仕入数据・アラジン计上]
    Z --> Done[案件完结]
```

## 4. 当前已落地闭环

当前代码已经落地的可演示闭环：

```mermaid
flowchart LR
    A[内部 ERP<br/>新建案件] --> B[状态推进<br/>待规格录入/待概算核价]
    B --> C[创建見積指示]
    C --> D[录入原価計算]
    D --> E{"毛利率低于 15%?"}
    E -- 是 --> F[进入低毛利审批状态]
    E -- 否 --> G[生成御見積書]
    F --> G
    G --> H[生成客户确认 token]
    H --> I[客户轻门户报价确认]
    I --> J{客户选择}
    J -- 确认 --> K[案件进入待入稿]
    J -- 修改 --> L[规格变更待重算]
    J -- 拒绝 --> M[失注/取消]
    K --> N[内部 ERP 登记入稿数据]
    N --> O[创建校正依頼]
    O --> P[登记校正 PDF 链接]
    P --> Q[客户轻门户校正确认]
    Q --> R{客户校正结果}
    R -- 校了 --> S[校了]
    R -- 再校正 --> T[再校正]
    R -- 规格变更 --> L
```

注意：当前闭环覆盖到「校了」为止；下版、BOM 锁定、生产指示、納品、仕入、アラジン计上还属于待补齐阶段。

## 5. 系统逻辑架构图

```mermaid
flowchart TB
    subgraph Users[用户角色]
        U1[内部用户<br/>销售/制版/生产/财务/主管/管理员]
        U2[客户<br/>报价确认/入稿上传/校正确认]
        U3[工厂/外协<br/>二期扩展]
    end

    subgraph Frontend[前端应用]
        Admin[内部 ERP 管理端<br/>tcp-erp-admin]
        Portal[客户轻门户<br/>tcp-external-portal]
        Factory[工厂门户目录<br/>tcp-factory-portal]
    end

    subgraph Backend[后端领域服务]
        Core[tcp-core-api<br/>案件/状态机/流程履历]
        Quote[tcp-quote-api<br/>見積/原価/报价确认]
        Production[tcp-production-api<br/>入稿/校正/生产入口]
        Delivery[tcp-delivery-finance-api<br/>納品/仕入/アラジン]
        Platform[tcp-platform-api<br/>权限/主数据/文件/通知]
    end

    subgraph Infra[基础设施]
        DB[(MySQL 业务数据库)]
        FileStore[(文件/对象存储<br/>待明确)]
        Notify[通知<br/>邮件/FAX/消息 待明确]
        Aladdin[アラジン<br/>先导出/后续集成]
    end

    U1 --> Admin
    U2 --> Portal
    U3 -. "二期" .-> Factory

    Admin --> Core
    Admin --> Quote
    Admin --> Production
    Admin --> Delivery
    Admin --> Platform
    Portal --> Quote
    Portal --> Production
    Portal --> Core

    Core --> DB
    Quote --> DB
    Production --> DB
    Delivery --> DB
    Platform --> DB
    Platform --> FileStore
    Platform --> Notify
    Delivery --> Aladdin
```

## 6. 部署架构图

```mermaid
flowchart TB
    Dev[本地开发环境] --> LocalCompose[docker-compose.local.yml]
    LocalCompose --> LocalMySQL[(本地 MySQL)]
    LocalCompose --> LocalApps[5 个 API + 2 个前端]

    subgraph Remote[远端应用服务器]
        Core3003[tcp-core-api :3003]
        Quote3004[tcp-quote-api :3004]
        Prod3005[tcp-production-api :3005]
        Delivery3006[tcp-delivery-finance-api :3006]
        Platform3007[tcp-platform-api :3007]
        Admin3008[tcp-erp-admin :3008]
        Portal3009[tcp-external-portal :3009]
    end

    subgraph Middleware[中间件服务器 160.16.56.58]
        RemoteMySQL[(MySQL :3306)]
    end

    Core3003 --> RemoteMySQL
    Quote3004 --> RemoteMySQL
    Prod3005 --> RemoteMySQL
    Delivery3006 --> RemoteMySQL
    Platform3007 --> RemoteMySQL
```

部署原则：

- 应用服务器只部署 ERP 应用容器，不启动 MySQL。
- 远端数据库默认连接 `160.16.56.58:3306`。
- 本地开发可以继续用 `docker/docker-compose.local.yml` 启动本机 MySQL。

## 7. 当前数据对象整理

已经有结构化数据对象雏形：

- 案件：`core_cases`
- 案件状态履历：`core_case_status_history`
- 見積指示：`quote_instructions`
- 原価計算：`quote_cost_calculations`
- 御見積書：`quote_documents`
- 报价客户确认：`quote_confirmations`
- 入稿数据：`production_artwork_data`
- 校正依頼：`production_proof_requests`
- 校正 PDF/数据资产：`production_proof_assets`
- 校正确认：`production_proof_confirmations`

还未完整结构化的核心对象：

- 仕様書
- 款式/SKU/柄別内訳
- BOM
- 下版指示
- 生产指示
- 発注書
- 納品计划
- CT ラベル
- 仮納品書
- 検品计划
- 仕入数据
- アラジン计上记录

## 8. 当前状态机摘要

当前代码已实现状态：

```text
询价草稿
待规格录入
待概算核价
概算报价待审批
概算报价待客户确认
待入稿
入稿已登记
校正依頼已提交
制版处理中
校正PDF完成
客户校正确认中
再校正
校了
规格变更待重算
失注/取消
```

文档规划中但代码还未完整实现的后续状态：

```text
待下版
已下版/BOM已锁定
待生产下达
生产中
已出荷
已入荷
待仕入计上
已计上
已完结
```

## 9. 建议向老板确认的问题

### 9.1 一期范围和优先级

1. 一期是否先以「报价确认闭环 + 入稿/校正确认闭环」作为第一版演示目标？
2. 下版、BOM 锁定、生产指示、納品、仕入、アラジン导出，哪些必须进入一期正式验收？
3. 工厂门户是否确定放到二期？自社工场用户一期是否全部通过内部 ERP 登录处理？

### 9.2 状态机和业务规则

1. 「受注确认」应该发生在客户报价确认后，还是客户校了后？
2. 「校了」之后到「下版」之间是否需要主管/生产确认？
3. 哪些状态允许回退？例如客户报价修改、再校正、规格变更、下版前撤回。
4. 下版后是否完全禁止修改 仕様書/BOM/校正确认数据？如果要改，是否必须走变更申请？
5. 案件完结的判定条件是什么：出荷完成、入荷确认、仕入计上完成，还是アラジン计上完成？

### 9.3 报价和审批

1. 低毛利阈值当前按 15% 处理，是否符合公司规则？
2. 低毛利审批人是谁：部门主管、老板、还是按客户/金额/品类配置？
3. 低毛利审批未通过时，是否允许保存草稿但禁止生成正式御見積書？
4. 数量别报价需要同时保存几档？是否有标准档位，例如 100/300/500/1000？
5. 原価計算書中哪些字段必须结构化，哪些可以先作为备注？

### 9.4 单据和 Excel/PDF

1. 原価計算書、御見積書、仕様書、校正依頼書、CT ラベル、仮納品書的最终模板，以现有 Excel 样本为准，还是需要老板重新确认新版？
2. 御見積書是否必须导出 PDF，还是 Excel/PDF 都要？
3. CT ラベル是否每箱一张？标签字段、箱规、JAN、数量、納品先是否有固定规则？
4. 仮納品書是否要支持分納、多納品先、多出荷批次？
5. 单据编号规则是否已有公司标准，例如案件号、見積番号、管理番号、発注番号、納品番号。

### 9.5 客户门户

1. token 链接有效期多久？是否允许重复提交？
2. 客户确认报价/校正后，是否需要邮件通知销售或制版？
3. 客户门户是否允许上传入稿文件，还是一期只登记外部文件链接？
4. 客户能看到哪些信息？需明确禁止暴露内部成本、毛利、供应商价格。
5. 客户拒绝或要求修改时，是否需要强制填写原因？

### 9.6 生产、纳品、财务

1. 下版时需要锁定哪些资料：仕様書、BOM、校正确认记录、PDF、生产资料包？
2. 生产指示和発注書是一张单据还是两张单据？
3. 納品计划是否必须支持样品納品、量产納品、分納？
4. 出荷和入荷分别由谁确认？销售、仓库、生产、客户、还是财务？
5. アラジン计上一期是导出 CSV/Excel，还是需要直接对接 API？
6. 仕入数据由谁录入，是否与発注/入荷自动关联？

### 9.7 平台和权限

1. 内部角色需要哪些：销售、制版、生产、财务、主管、管理员，是否还有采购/仓库？
2. 各角色能看哪些菜单、能操作哪些状态按钮？
3. 操作日志保留多久？是否需要导出审计记录？
4. 文件存储用本机磁盘、对象存储，还是现有 NAS/共享盘？
5. 通知方式优先级：邮件、Slack/Teams、LINE、系统内通知、FAX。

## 10. 建议会议讲法

建议按这个顺序讲：

1. 先用主业务流程图确认「业务理解是否正确」。
2. 再用系统架构图说明「不是单页面系统，而是按案件/报价/生产/納品/平台拆领域」。
3. 然后说明当前已落地闭环：案件、报价、客户确认、入稿、校正确认。
4. 最后集中问老板确认问题：一期验收边界、低毛利审批、下版锁定、单据模板、客户门户规则、アラジン方式。

## 11. 资料来源

- `docs/requirements/module-scope.md`
- `docs/flows/main-business-flow.md`
- `docs/flows/state-machine.md`
- `docs/architecture/system-overview.md`
- `docs/architecture/frontend-menus.md`
- `docs/api/contracts.md`
- `docs/db/core-entities.md`
- 当前代码：`apps/`、`services/`、`packages/`、`docker/`
