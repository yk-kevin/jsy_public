# TCP ERP Monorepo

TCP ERP 系统初始化仓库。采用单仓库多应用结构，前端、后端、共享包、文档和部署脚本统一管理。

## 一期架构原则

- 一期采用 **1 个模块化后端服务 `tcp-erp-api`**，代码内部按领域模块拆分。
- 前端一期包含 **内部 ERP 管理端** 和 **客户确认/上传轻门户**。
- 工厂门户先保留目录，作为二期/后续扩展。
- 后端领域边界按 5 个模块组织：`core`、`quote`、`production`、`delivery_finance`、`platform`。

## 仓库结构

```text
apps/
  tcp-erp-admin/          # 内部 ERP 管理端
  tcp-external-portal/    # 客户确认 / 上传门户
  tcp-factory-portal/     # 工厂门户，后续扩展
services/
  tcp-erp-api/            # 一期模块化后端
packages/
  ui/                     # 前端共享 UI 组件
  shared/                 # 前后端共享类型/常量
  api-client/             # 前端 API Client
docs/
  architecture/           # 架构设计
  requirements/           # 需求说明
  flows/                  # 业务流程与状态机
  api/                    # API 设计
  db/                     # 数据库设计
  operations/             # 运维部署说明
scripts/                  # 本地开发/构建/部署脚本
deploy/                   # 部署资源
docker/                   # Docker 相关文件
```

## 一期前端应用

| 应用 | 说明 |
|---|---|
| `tcp-erp-admin` | 内部 ERP 管理端，面向销售、制版、生产、财务、主管、管理员 |
| `tcp-external-portal` | 客户轻门户，用于报价确认、入稿上传、校正确认、变更确认 |
| `tcp-factory-portal` | 工厂/外协门户，后续扩展，暂不作为一期主交付 |

## 一期后端领域模块

| 模块 | 职责 |
|---|---|
| `core` | 案件、流程、状态机、待办、受注、审批、履历 |
| `quote` | 見積指示表、原価計算書、数量别试算、御見積書、低毛利审批 |
| `production` | 仕様書、入稿、校正依頼、校正 PDF、下版、BOM、生产指示、検品 |
| `delivery_finance` | 納品计划、CT 标签、仮納品書、出荷、入荷、仕入、アラジン计上 |
| `platform` | 用户、角色、权限、主数据、文件、通知、导出、系统配置 |

## 建议技术栈占位

具体技术栈后续再定。本初始化仓库不强绑定框架，只固定目录边界和协作规范。

推荐方向：

- 前端：React / Vue3 均可
- 后端：Go / Java / Node 均可
- 数据库：MySQL 或 PostgreSQL
- 文件：对象存储
- 部署：Docker / Kubernetes
