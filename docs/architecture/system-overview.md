# TCP ERP 系统架构设计

## 1. 架构策略

一期采用单仓库、多应用、多领域后端服务：

```text
frontend:
  apps/tcp-erp-admin
  apps/tcp-external-portal 目录保留，非一期主交付
  apps/tcp-factory-portal 目录保留，非一期主交付

backend:
  services/tcp-core-api
  services/tcp-quote-api
  services/tcp-production-api
  services/tcp-delivery-finance-api
  services/tcp-platform-api
```

后端 `tcp-erp-api` 内部按 5 个领域模块划分，后续业务增长后可平滑拆成独立服务。

## 2. 逻辑架构图

```mermaid
flowchart TB
    subgraph U[用户与角色]
        U1[内部用户<br/>营业 / 制版 / 工厂 / 仓库 / 财务 / 主管 / 管理员]
        U2[客户<br/>邮件/FAX/线下确认]
        U3[工厂/外协<br/>同一前端按角色登录]
    end

    subgraph FE[前端应用]
        A[QuoteFlow 业务前端<br/>tcp-erp-admin]
        B[客户门户目录保留<br/>非一期主交付]
        C[工厂门户目录保留<br/>非一期主交付]
    end

    subgraph API[后端应用]
        COREAPI[tcp-core-api<br/>案件与流程]
        QUOTEAPI[tcp-quote-api<br/>見積与原価]
        PRODAPI[tcp-production-api<br/>仕様/校正/生产]
        DFINAPI[tcp-delivery-finance-api<br/>納品/仕入/财务]
        PLATAPI[tcp-platform-api<br/>平台能力]
    end

    subgraph MOD[领域模块]
        CORE[core domain<br/>案件与流程]
        QUOTE[quote domain<br/>原価计算与报价]
        PROD[production domain<br/>仕様/校正/生产]
        DFIN[delivery_finance domain<br/>納品/仕入/アラジン]
        PLAT[platform domain<br/>权限/主数据/文件/通知]
    end

    subgraph INFRA[数据与基础设施]
        DB[(业务数据库)]
        OSS[(对象存储)]
        MSG[消息与通知]
        EXT[外部集成<br/>アラジン / 邮件 / FAX]
    end

    U1 --> A
    U2 -.营业登记客户反馈.-> A
    U3 --> A

    A --> COREAPI
    A --> QUOTEAPI
    A --> PRODAPI
    A --> DFINAPI
    A --> PLATAPI
    COREAPI --> CORE
    QUOTEAPI --> QUOTE
    PRODAPI --> PROD
    DFINAPI --> DFIN
    PLATAPI --> PLAT

    CORE --> QUOTE
    CORE --> PROD
    PROD --> DFIN
    QUOTE --> PLAT
    PROD --> PLAT
    DFIN --> PLAT

    COREAPI --> DB
    QUOTEAPI --> DB
    PRODAPI --> DB
    DFINAPI --> DB
    PLATAPI --> DB
    PLAT --> OSS
    PLAT --> MSG
    DFIN --> EXT
```

## 3. 一期实施方式

- 5 个后端服务：`tcp-core-api`、`tcp-quote-api`、`tcp-production-api`、`tcp-delivery-finance-api`、`tcp-platform-api`
- 1 个主数据库
- 1 个对象存储桶或文件服务
- 1 个前端主应用：`apps/tcp-erp-admin`，系统名 QuoteFlow，使用角色权限覆盖营业、制版、工厂、仓库、财务等用户
- 客户门户和工厂门户目录可以保留，但不作为一期主交付；客户沟通由营业在线下完成后回填系统

## 4. 服务边界策略

一期已经按领域服务拆分，但数据库和部署仍保持简单。服务间默认通过 REST 调用，不引入消息队列。后续业务量上升后再考虑独立数据库、异步事件和专门的集成服务。

```text
tcp-core-api                 状态机权威入口
tcp-quote-api                报价与原価计算
tcp-production-api           仕様、校正、下版、生产
tcp-delivery-finance-api     納品、仕入、アラジン导出
tcp-platform-api             权限、主数据、文件、通知、导出
```
