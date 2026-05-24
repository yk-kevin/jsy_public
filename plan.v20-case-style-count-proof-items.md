# ExecPlan：V20 新規案件柄数与校正柄初始化

状态：Done
负责人：Codex
创建日期：2026-05-24
最后更新：2026-05-24

## 目标

新規案件创建时必须输入本案件的 `柄数`。案件进入校正依頼时，系统按该 `柄数` 自动生成本轮校正 `柄` 明细，默认命名为 `柄1`、`柄2`、`柄3`。

## 非目标

- 不新增案件状态。
- 不新增菜单、页面或单据类型。
- 不改变再版路径的全柄复制规则。
- 不把每个柄改回独立文件处理器。

## 触发来源

用户反馈：新建案件时缺少必填的 `柄数`，并且校正阶段应该根据新建案件输入的 `柄数` 自动建出对应数量的 `柄`。

## 已确认决策

- `柄数` 使用现有 `core_cases.style_count` 作为结构化源字段。
- 新規案件前端必须填写 `柄数`，提交给 Core `POST /api/core/v1/cases`。
- Core 创建接口强制校验 `styleCount >= 1` 且非空。
- 报价反馈选择样品并自动创建第一轮校正依頼时，按案件 `style_count` 生成 `production_proof_sample_items`。
- 自动生成的校正柄命名为 `柄1...柄N`，`sort_order` 为 `10, 20, ...`，状态为 `PLANNED`。
- 只在第一轮校正依頼且该轮还没有明细时自动生成，避免覆盖营业已经维护的柄明细；若既存首轮校正单头已有 `design_count` 但明细为空，打开详情时按案件 `style_count` 补齐。
- 校正详情中每个 `柄` 不再保留单独的 `柄別メモ` 面板；営業側ファイル统一放在上方共通文件栏，每个 `柄` 使用紧凑分组编辑卡，只保留小型删除操作。
- 校正详情 `今回の校正柄・色候補` 标题区提供 `一括数量` 输入；输入例如 `5` 并反映后，会把当前表单内所有 `柄` 的所有 `色候補` 的 `サンプル数量` 统一写为 `5`。

## 未决问题

- 无。

## 范围内

- `apps/tcp-erp-admin` 新規案件表单。
- `packages/api-client` 案件创建类型。
- `services/tcp-core-api` 创建案件请求校验和测试。
- `services/tcp-quote-api` 样品确认自动创建校正依頼后的柄明细初始化。
- 当前 API / DB / 产品文档中对该规则的长期事实同步。

## 范围外

- 历史案件空 `style_count` 的业务回填。
- 再校正轮次复制规则。
- 下版后 `ProductionSkuItem` 的人工维护。

## 里程碑

| Milestone | Scope | Acceptance |
| --- | --- | --- |
| M1 | 新規案件必填柄数 | UI 显示 `柄数` 必填；请求体包含 `styleCount` |
| M2 | Core 校验 | 不传 `styleCount` 的创建请求返回 400；传入后保存并返回 |
| M3 | 校正柄初始化 | 样品确认创建第一轮校正依頼后，按 `style_count` 自动生成对应数量的 `柄` |
| M4 | 文档与验证 | 产品事实、API/DB 文档和测试记录同步 |

## 验证记录

- `mvn -pl services/tcp-core-api,services/tcp-quote-api -am test` 通过：Core 5 tests、Quote 11 tests。
- `mvn -pl services/tcp-production-api,services/tcp-quote-api -am test` 通过：Quote 11 tests、Production 27 tests。
- `mvn -pl services/tcp-production-api -am test -Dtest=TcpProductionApiApplicationTests#proofDetailInitializesMissingFirstRoundSampleItemsFromCaseStyleCount -Dsurefire.failIfNoSpecifiedTests=false` 通过：Production 1 test。
- `mvn -pl services/tcp-production-api,services/tcp-quote-api -am package -DskipTests` 通过，并已重启本地 `tcp-quote-api` / `tcp-production-api`。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace @tcp/api-client run lint` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin run lint` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-mobile run lint` 通过。
- `NODE_OPTIONS=--no-experimental-webstorage npm --workspace tcp-erp-admin test -- --run src/App.test.tsx` 通过：75 tests。
- Browser 冒烟：`http://localhost:5173/estimates/new` 可见 `柄数`，空提交显示 `柄数を入力してください`。
- Browser 冒烟：`http://localhost:5173/proofs/PR-DEMO-20260524-110119-01` 的 3 个可编辑柄卡片均无 `柄別メモ` / 共通文件说明面板，且各自保留 1 个小型 `削除` 操作；色候補区按 `色候補・サンプル数量` 分组，响应式下删除图标固定在右侧。
- Browser 冒烟：`http://localhost:5173/proofs/PR-DEMO-20260524-110119-01` 在标题区输入 `一括数量=5` 并点击 `全色候補に反映` 后，3 个当前柄的色候補 `サンプル数量` 均变为 `5`，合计显示 `15 件`；随后点击 `今回の柄を保存` 成功保存。
- 本地数据实测：`PR-DEMO-20260524-110119-01` 的案件 `style_count=3`、校正单头 `design_count=3`，原 `sample_item_count=0`；调用详情接口后返回并落库 `柄1`、`柄2`、`柄3`。

## Diff Review

- 新規案件表单新增必填 `柄数`，提交给 `createCase.styleCount`。
- Core 创建案件请求将 `styleCount` 收紧为 `@NotNull @Min(1)`，测试覆盖缺失时 400 和保存后返回。
- Quote 在自动创建第一轮校正依頼时按案件 `style_count` 初始化 `production_proof_sample_items`；若首轮校正依頼已存在但明细为空，重复进入样品确认链路也会补齐。
- Production 在读取首轮校正详情时，对 `production_proof_sample_items` 为空且案件 `style_count >= 1` 的既存数据补齐 `柄1...柄N`，测试覆盖该详情修复路径。
- Admin 校正详情删除每柄右侧 `柄別メモ` 面板，改为带序号标题、分组色候補区和顶部小型 `削除` 操作的紧凑编辑卡。
- Admin 校正详情标题区新增 `一括数量` 小工具条，用于批量填充所有当前柄的所有色候補数量，保存动作仍由原 `今回の柄を保存` 完成。
- 产品、API、DB 和 quote-to-proof 流程文档同步该源头规则。

## 结果

- V20 完成。新規案件必须输入 `柄数`，第一轮校正依頼按该数量自动生成校正 `柄` 明细；既存首轮校正单头已带柄数但明细为空时，打开详情会补齐明细。
