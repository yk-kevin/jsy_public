# TCP ERP 系统架构设计

## 1. 架构策略

一期采用单仓库、多应用、模块化单体后端：

```text
frontend:
  apps/tcp-erp-admin
  apps/tcp-external-portal
  apps/tcp-factory-portal 后续扩展

backend:
  services/tcp-erp-api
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
        G[tcp-erp-api<br/>一期模块化单体]
    end

    subgraph MOD[领域模块]
        CORE[core<br/>案件与流程]
        QUOTE[quote<br/>原価计算与报价]
        PROD[production<br/>仕様/校正/生产]
        DFIN[delivery_finance<br/>納品/仕入/アラジン]
        PLAT[platform<br/>权限/主数据/文件/通知]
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

    A --> G
    B --> G
    C --> G

    G --> CORE
    G --> QUOTE
    G --> PROD
    G --> DFIN
    G --> PLAT

    CORE --> QUOTE
    CORE --> PROD
    PROD --> DFIN
    QUOTE --> PLAT
    PROD --> PLAT
    DFIN --> PLAT

    G --> DB
    PLAT --> OSS
    PLAT --> MSG
    DFIN --> EXT
```

## 3. 一期实施方式

- 1 个后端服务：`tcp-erp-api`
- 1 个主数据库
- 1 个对象存储桶或文件服务
- 2 个前端主应用：内部 ERP + 客户轻门户
- 工厂门户保留目录，二期扩展

## 4. 后续拆分策略

当业务量上升或团队规模扩大时，可按以下服务拆分：

```text
tcp-erp-core-service
tcp-quote-service
tcp-production-service
tcp-delivery-finance-service
tcp-platform-service
```
