# TCP ERP Monorepo

TCP ERP 系统初始化仓库。采用单仓库多应用结构，前端、后端、共享包、文档和部署脚本统一管理。

## 一期架构原则

- 一期采用 **5 个领域后端服务**，服务按业务边界拆分，保持 REST + OpenAPI 契约。
- 前端一期只做 **QuoteFlow 内部业务前端**（`apps/tcp-erp-admin`）。客户沟通由营业通过邮件/FAX/线下方式进行，系统内登记确认与反馈结果。
- 工厂用户也进入同一个前端，根据角色看到工厂相关菜单；客户门户、工厂门户目录保留但不作为一期主交付。
- 后端领域边界按 5 个服务组织：`core`、`quote`、`production`、`delivery_finance`、`platform`。
- 技术栈：Java 21、Spring Boot 4、Maven、MyBatis、React、TypeScript、Vite、MySQL 8。

## 仓库结构

```text
apps/
  tcp-erp-admin/          # 内部 ERP 管理端
  tcp-external-portal/    # 客户门户目录保留，非一期主交付
  tcp-factory-portal/     # 工厂门户目录保留，非一期主交付
services/
  tcp-core-api/           # 案件、状态机、流程
  tcp-quote-api/          # 見積、原価、报价确认
  tcp-production-api/     # 仕様、校正、下版、生产
  tcp-delivery-finance-api/ # 納品、仕入、アラジン
  tcp-platform-api/       # 权限、主数据、文件、通知
  tcp-common-spring/      # 后端共享 Spring 基础能力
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
| `tcp-erp-admin` | QuoteFlow 单一前端，面向营业、制版、工厂、仓库、财务、主管、管理员 |
| `tcp-external-portal` | 目录保留，不作为一期主交付 |
| `tcp-factory-portal` | 目录保留，不作为一期主交付；工厂角色使用 `tcp-erp-admin` |

## 本地开发

完整启动、停止、健康检查和 SQL 操作说明见
[docs/operations/local-start-and-sql.md](docs/operations/local-start-and-sql.md)。

```bash
npm install
npm run build
npm run test
docker compose -f docker/docker-compose.local.yml up
```

默认端口：

| 服务 | 端口 |
|---|---:|
| tcp-core-api | 8081 |
| tcp-quote-api | 8082 |
| tcp-production-api | 8083 |
| tcp-delivery-finance-api | 8084 |
| tcp-platform-api | 8085 |
| tcp-erp-admin | 5173 |
| MySQL | 3306 |

## 远端部署拓扑

远端应用服务器只运行 TCP ERP 应用容器，不在应用服务器上启动 MySQL。应用容器默认连接中间件服务器上的 MySQL：

```text
MySQL: 160.16.56.58:3306
```

远端部署配置位于 `docker/docker-compose.remote.yml`，可通过以下环境变量覆盖数据库连接：

```bash
TCP_ERP_MYSQL_HOST=160.16.56.58
TCP_ERP_MYSQL_PORT=3306
TCP_ERP_DB_NAME=tcp_erp
TCP_ERP_DB_USERNAME=tcp
TCP_ERP_DB_PASSWORD=...
```

## 一期后端领域服务

| 模块 | 职责 |
|---|---|
| `core` | 案件、流程、状态机、待办、受注、审批、履历 |
| `quote` | 見積指示表、原価計算書、数量别试算、御見積書、低毛利审批 |
| `production` | 仕様書、入稿、校正依頼、校正 PDF、下版、BOM、生产指示、検品 |
| `delivery_finance` | 納品计划、CT 标签、仮納品書、出荷、入荷、仕入、アラジン计上 |
| `platform` | 用户、角色、权限、主数据、文件、通知、导出、系统配置 |

## API 契约

各服务统一暴露：

- `/actuator/health`
- `/v3/api-docs`
- `/swagger-ui`

API 前缀：

- `/api/core/v1`
- `/api/quote/v1`
- `/api/production/v1`
- `/api/delivery-finance/v1`
- `/api/platform/v1`

## Development Verification Baseline

Production baseline verification is documented in `docs/operations/development-verification.md`.

Required commands from the repository root:

```powershell
mvn test
npm --workspace apps/tcp-erp-admin run build
npm --workspace apps/tcp-erp-admin test -- --run
```
