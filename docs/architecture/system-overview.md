# TCP ERP 系统架构设计

## 1. 架构策略

一期采用单仓库、多应用、多领域后端服务：

```text
frontend:
  apps/tcp-erp-admin
  apps/tcp-external-portal
  apps/tcp-factory-portal 后续扩展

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
        U1[内部用户<br/>销售 / 制版 / 生产 / 财务 / 主管 / 管理员]
        U2[客户<br/>报价确认 / 入稿上传 / 校正确认]
        U3[工厂/外协<br/>后续扩展]
    end

    subgraph FE[前端应用]
        A[内部 ERP 管理端<br/>tcp-erp-admin]
        B[客户确认/上传门户<br/>tcp-external-portal]
        C[工厂门户<br/>tcp-factory-portal]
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
    U2 --> B
    U3 --> C

    A --> COREAPI
    A --> QUOTEAPI
    A --> PRODAPI
    A --> DFINAPI
    A --> PLATAPI
    B --> COREAPI
    B --> QUOTEAPI
    C --> PRODAPI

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
- 2 个前端主应用：内部 ERP + 客户轻门户
- 工厂门户保留目录，二期扩展

## 4. 服务边界策略

一期已经按领域服务拆分，但数据库和部署仍保持简单。服务间默认通过 REST 调用，不引入消息队列。后续业务量上升后再考虑独立数据库、异步事件和专门的集成服务。

```text
tcp-core-api                 状态机权威入口
tcp-quote-api                报价与原価计算
tcp-production-api           仕様、校正、下版、生产
tcp-delivery-finance-api     納品、仕入、アラジン导出
tcp-platform-api             权限、主数据、文件、通知、导出
```
