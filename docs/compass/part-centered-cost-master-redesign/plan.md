# Part-Centered Cost Master Redesign Plan

## Plan Lifecycle

Status: DONE

```text
PLANNED -> IN_PROGRESS -> VERIFYING -> DONE
                       \-> BLOCKED
                       \-> SUPERSEDED
```

## Spec Link

`docs/compass/part-centered-cost-master-redesign/spec.md`

## Prompt Intake

- 2026-05-05：用户提出部件/材料表结构重设，以部件为中心，拆掉组合表。

## Scope In

- spec 已升级为 ACTIVE，实施迁移、API、前端、成本模板联动。

## Scope Out

- 不保留组合中心运行路径。

## Slices

| Slice | Status | Modules | Acceptance |
| --- | --- | --- | --- |
| 1. 业务模型草案 | DONE | docs/compass | 记录部件中心模型 |
| 2. 影响范围盘点 | DONE | db/api/admin/quote | 找出组合表与成本模板引用 |
| 3. 迁移设计 | DONE | db/migration | 旧组合数据迁移到部件从属配置 |
| 4. Platform API 改造 | DONE | tcp-platform-api/api-client | 部件详情返回从属配置 |
| 5. 前端改造 | DONE | tcp-erp-admin | 部件详情/编辑维护从属配置 |
| 6. 成本模板联动 | DONE | tcp-quote-api/tcp-erp-admin | 选部件带出默认值 |
| 7. 验证 | DONE | touched modules | 编译、lint、Docker 迁移启动验证 |

## Verification Log

- PASS：`mvn -pl services/tcp-platform-api -am compile`
- PASS：`PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace tcp-erp-admin run lint`
- PASS：`docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-platform-api mvn -pl services/tcp-platform-api -am -DskipTests package`
- PASS：修正 V79 后重启 `tcp-platform-api`，`/actuator/health` 返回 `{"groups":["liveness","readiness"],"status":"UP"}`。
- PASS：MySQL 校验 `flyway_schema_history.version = 79` 且 `success = 1`，`platform_part_materials` 已有迁移数据。
- PASS：浏览器检查 `http://localhost:5173/masters/parts-materials`，不再显示“部件/材料组合”Tab，部件添加抽屉显示可选材料、可加工工厂、默认单价等字段。

## Risks

- 现有成本模板和 workbook 已引用 `part_material_option_id`，拆除组合表会影响报价模板带值逻辑。
- 旧组合数据可能承载默认材料、尺寸、印刷色、加工、工厂、单价，需要决定迁移策略。
