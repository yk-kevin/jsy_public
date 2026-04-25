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
  GET /customer-confirmations/{token}
  POST /customer-confirmations/{token}/responses
```

OpenAPI JSON 是前端 API client 的来源。前端不得手写重复 DTO。
