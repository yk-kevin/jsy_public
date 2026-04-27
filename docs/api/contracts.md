# API 契约初始化

一期 API 采用 REST + OpenAPI。每个后端服务必须暴露：

```text
/actuator/health
/v3/api-docs
/swagger-ui
```

## 服务前缀

```text
/api/core/v1
/api/quote/v1
/api/production/v1
/api/delivery-finance/v1
/api/platform/v1
```

## 初始业务闭环

```text
core:
  POST /cases
  GET /cases
  GET /cases/{caseId}
  POST /cases/{caseId}/transitions

quote:
  POST /instructions
  POST /cost-calculations
  POST /quote-documents
  GET /quote-documents/{quoteDocumentId}
  POST /quote-documents/{quoteDocumentId}/pdf
  POST /final-quotes/{caseId}/pdf
  GET /customer-confirmations/{token}
  POST /customer-confirmations/{token}/responses

production:
  POST /proofs/{proofNo}/reproof

platform:
  POST /auth/login
  GET /auth/me
  GET /roles
  GET /users
  POST /users
  POST /users/batch
  POST /api/files/upload
  GET /api/files?bizType={bizType}&bizId={bizId}
  DELETE /api/files/{fileId}

delivery_finance:
  POST /api/sales-imports/{caseId}/exports
  GET /api/sales-imports/{caseId}/exports
  GET /api/sales-imports/{caseId}/preview
```

## 再校正

`POST /api/production/v1/proofs/{proofNo}/reproof`

客户样品反馈为再校正时，后端创建新的 `production_proof_requests` 轮次，并返回新的 `proofNo` / `roundNo`。请求包含：

- `reasonTypes`: 色 / 材質 / 印刷 / 工艺 / サイズ / その他
- `comment`
- `copyFiles`: 是否复制上一轮 `business_files`，默认 true
- `desiredDueDate`
- `sampleCount`
- `colorCount`

## PDF 出力

`POST /api/quote/v1/quote-documents/{quoteDocumentId}/pdf`

- 生成 `御見積書（概算）` PDF。
- `business_files.biz_type = estimate_quote`
- `business_files.file_type = quote_pdf`
- 顧客向け PDF には内部原価、利益率、材料費、加工費などの内部成本项を含めない。

`POST /api/quote/v1/final-quotes/{caseId}/pdf`

- 生成 `最終御見積書` PDF。
- `business_files.biz_type = final_quote`
- `business_files.file_type = final_quote_pdf`

## 売上データ取込 preview

`GET /api/sales-imports/{caseId}/preview?salesDate=YYYY-MM-DD`

后端从客户主数据、商品主数据、系统配置、最终见积、发注书、生产出荷履历生成売上 Excel 明细预览。返回：

- `headers`: Excel 列顺序。
- `checks`: 生成前检查项。
- `missingFields`: 未满足检查项。
- `detail`: 按 `headers` 顺序组织的売上データ明細。
- `amountValid`: 金额是否满足 `売上数量 × 売上単価`。

OpenAPI JSON 是前端 API client 的来源。前端不得手写重复 DTO。

## 平台登录与用户管理

第一阶段先打通真实保存链路，不做细粒度权限拦截：

- `POST /api/platform/v1/auth/login` 使用 `loginId` + `password` 返回临时 token 和当前用户。
- `GET /api/platform/v1/auth/me` 返回当前登录用户；前端暂用 `x-login-id` 标识会话用户。
- `GET /api/platform/v1/roles` 返回角色定义。`ADMIN`、`SALES`、`SALES_MANAGER`、`PREPRESS`、`FACTORY`、`WAREHOUSE`、`FINANCE` 的 `effectiveRoleCode` 第一阶段均为 `ADMIN`。
- `GET /api/platform/v1/users` 从数据库读取用户列表。
- `POST /api/platform/v1/users` 新增单个用户。
- `POST /api/platform/v1/users/batch` 支持 Excel 解析后的批量用户新增，前端负责解析 `.xlsx/.xls/.csv` 并提交结构化 JSON。

注意：当前密码字段只用于 demo 链路打通，后续进入生产化前必须替换为安全哈希和正式会话/JWT。
