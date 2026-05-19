# ExecPlan：V7 校正パタン化和校正依頼書实际交接流程

状态：Done
负责人：Codex
创建日期：2026-05-19
最后更新：2026-05-19

## 目标

把客户反馈中的校正业务重整为下版前的 `パタン` 管理：営業登记客户入稿邮件和网盘链接，制作校正依頼書并发送製版；製版确认资料后共享工厂；工厂按パタン制作校正サンプル；営業按パタン登记 `OK / NG / 部分OK`，非 OK 的パタン进入下一轮再校正，历史轮次锁定保留；校了パタン继续作为下版・生産連絡的默认来源。

## 非目标

- 不做客户门户或客户在线提交。
- 不做独立工厂门户。
- 不做 V8 的見積明细、支給資材、仕様書来源统一。
- 不做 V9 的下版后柄別生产资料上传、BOX / 価格标签贴纸确认和出力隐藏。
- 不做复杂 NG 原因分类；本版只保留文本和既有简易原因选择。
- 不把旧 `docs/compass/` 继续当成新的实现授权；只引用其中仍有效的校正闭环事实。

## 触发来源

- 用户要求接管执行到一半丢失的 V7 ExecPlan。
- `docs/requirements/salesone-customer-feedback-20260519.md` 的 CF-20260519-04 / 05。
- `plan.md` 中 V7 路线图：校正パタン化和校正依頼書实际交接流程。

## 调研记录

- `product.md`：确认 2026-05-19 后以客户反馈为新的产品输入，V7 应处理校正阶段パタン化和实际交接。
- `plan.md`：确认 V7 对应 production / platform，范围是校正パタン、OK / NG / 部分OK、再校正锁定、入稿邮件 / 网盘链接 / 製版 / 工厂交接。
- `PLANS.md`：确认业务流程、页面、API、迁移变更必须先写 version ExecPlan，再实现。
- `docs/requirements/salesone-customer-feedback-20260519.md`：确认校正阶段不应按最终柄別，而应按 `パタン`；补足版确认营业接收入稿邮件和链接后制作依頼書，再交给製版和工厂。
- `docs/db/core-entities.md`：确认 `ProofRequest` 已有 round、previous proof 和 reproof 字段。
- `docs/flows/quote-to-proof-spec.md`：确认校正请求、制版、工厂、营业反馈的现有状态闭环。
- `docs/flows/main-business-flow.md` / `docs/flows/state-machine.md`：确认校正 OK 后进入下版，重做回到校正依頼。
- `docs/api/contracts.md`：确认已有 `POST /api/production/v1/proofs/{proofNo}/reproof`。
- `docs/compass/proof-request-status-taxonomy/spec.md`：旧规格中的六个 proof 状态仍有效。
- `docs/compass/proof-sample-receiving-distribution/spec.md`：旧规格中的多轮只读、只复制重做对象、营业线下反馈仍有效，但 V7 要把“样式/スタイル”调整为 `パタン`。
- `docs/compass/proof-prepress-sales-return/spec.md`：送製版后可退回営業准备中仍有效。
- 当前代码：`ProductionWorkflowController` 已有 proof request、sample items、sample feedback、reproof、handoff、factory complete 的骨架；前端 `ProofDetailPage` / `ProofFactoryPage` / `ProofReceivingPage` 已有对应页面。

## 已确认决策

- 校正阶段 UI 文案统一使用 `パタン`，下版后再称为 `柄別`。
- 一期仍只有 `apps/tcp-erp-admin`，不引入客户门户或独立工厂门户。
- 客户资料由営業线下收到后登记在内部 ERP。
- 历史轮次只读，下一轮只复制非 OK パタン。
- `部分OK` 先用文本记录 OK 范围、NG 理由和变化点，不新增复杂明细表。
- “无 sample 再校正”先作为パタン级 `サンプル提出不要` 状态处理，避免强制工厂登记生产和発送。

## 需要用户确认的关键取舍

- `部分OK` 是否后续必须关联具体上传文件。
- 网盘链接是否后续必须拆成 URL、密码、有效期、文件清单和下载确认。
- 製版确认动作是否后续要形成独立状态迁移，而不是交接记录。

## 未决问题

- U-001：自社工場でのシール生产是否沿用同一パタン规则。非阻塞，默认沿用。
- U-002：品类差异模板是否从 V7 开始强制拆多模板。非阻塞，本版只补默认模板字段和主流程。

## 范围

### 范围内

- 更新 V7 ExecPlan 和 master plan 状态。
- 校正页面、工厂页面、受入页面把 `スタイル` 语义调整为 `パタン`。
- 客户反馈登记支持 `OK / NG / 部分OK`。
- 再校正创建复制 `NG / 部分OK` 的パタン，并锁定来源パタン名。
- 支持 `サンプル提出不要` パタン，工厂完成校验不再要求其生产和発送。
- 补充默认校正依頼書模板字段，记录入稿邮件 / 链接 / 制版确认 / sample 不要理由。
- 更新 API client 类型、后端测试和必要文档。

### 范围外

- V8-V11 功能。
- 客户在线反馈。
- 复杂品类模板引擎。
- 远端部署。

## 里程碑

| 里程碑 | 范围 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| M1 | 恢复 V7 ExecPlan 和规划状态 | 阅读 plan diff | Done |
| M2 | 后端校正 feedback / reproof / sample 不要逻辑 | `mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` | Done |
| M3 | 前端校正三页パタン化和 feedback 表单 | `PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace apps/tcp-erp-admin test -- --run App.test.tsx` | Done |
| M4 | DB seed / 模板字段更新 | migration 文件审查 + 后端测试启动 | Done |
| M5 | Diff Review 和验证记录回填 | `git diff --check` + 本计划记录 | Done |

## 进度记录

- 2026-05-19：接管时仓库没有 `plan.v7...` 文件，工作区已有 V6 未提交实现；按用户“继续接管”指令恢复本 ExecPlan 并进入 `In Progress`。
- 2026-05-19：新增 `V87__proof_pattern_feedback_handoff.sql`，整理 `proof.sample_feedback` 为 `OK / PARTIAL_OK / NG`，补充入稿邮件、顧客原稿リンク、制版確認、サンプル不要理由等校正依頼書模板字段。
- 2026-05-19：后端 `ProductionWorkflowController` 改为按非 OK パタン创建再校正，拒绝旧 `REMAKE` 判定，`SAMPLE_NOT_REQUIRED` パタン不再卡住工厂生産・発送完了。
- 2026-05-19：前端 `ProofDetailPage` / `ProofFactoryPage` / `ProofReceivingPage` / `ProofListPage` 改为パタン语义，支持サンプル提出不要、`OK / NG / 部分OK` 判定和非 OK パタン再校正。
- 2026-05-19：更新 `docs/flows/quote-to-proof-spec.md`、`docs/db/core-entities.md`、`docs/api/contracts.md`，使校正パタン、非 OK 再校正和 sample 不要规则与代码一致。

## 验证记录

- 2026-05-19：`mvn -pl services/tcp-production-api -Dtest=TcpProductionApiApplicationTests test` -> pass，14 tests。
- 2026-05-19：`npm --workspace apps/tcp-erp-admin test -- --run App.test.tsx` -> fail，当前本机 Node/localStorage 环境问题，`window.localStorage.setItem is not a function`；未进入业务断言。
- 2026-05-19：`PATH="/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" npm --workspace apps/tcp-erp-admin test -- --run App.test.tsx` -> pass，61 tests。
- 2026-05-19：`git diff --check` -> pass。
- 2026-05-19：`curl -I --max-time 2 http://localhost:5173` -> pass，本地固定前端入口正在响应 HTTP 200。

## Diff Review 清单

- 范围符合已确认里程碑。
- 没有无关重构。
- 没有未批准的产品假设。
- 没有在生产页面路径引入 mock/fallback 业务数据。
- 没有未批准的兼容路径。
- 没有绕过状态机。
- 测试、构建、迁移、API 或浏览器检查已记录。

## 结果

V7 本地实现和验证完成。校正阶段已按 `パタン` 表达，反馈判定改为 `OK / NG / 部分OK`，非 OK パタン进入下一轮再校正；`サンプル提出不要` パタン可跳过工厂生产和発送校验；默认校正依頼書补充了客户入稿邮件、链接、制版确认和 sample 不要理由字段。剩余风险：`部分OK` 目前是文本记录，尚未强制关联具体上传文件；网盘链接仍是普通表单字段，后续若需要密码/有效期/文件清单结构化，可进入后续版本。
