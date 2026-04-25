# tcp-erp-api

一期后端服务。采用模块化单体，内部按领域模块划分。

## 内部模块

```text
internal/core
internal/quote
internal/production
internal/delivery_finance
internal/platform
```

## 启动入口

```text
cmd/api
```

## 设计原则

- controller/router 只做入参解析、认证、调用 usecase。
- 业务规则放入领域模块。
- 状态变更必须经过状态机。
- 文件/PDF/Excel 输出由 platform 统一承载能力。
