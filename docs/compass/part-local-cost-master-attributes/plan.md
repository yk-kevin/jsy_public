# Part-Local Cost Master Attributes Plan

## Plan Lifecycle

Status: DONE

```text
PLANNED -> IN_PROGRESS -> VERIFYING -> DONE
                       \-> BLOCKED
                       \-> SUPERSEDED
```

## Spec Link

`docs/compass/part-local-cost-master-attributes/spec.md`

## Prompt Intake

- 2026-05-05：用户纠正部件/材料模型，要求材料、尺寸等作为部件自己的属性明细录入，不是下拉配置外部主数据。
- 2026-05-05：用户要求开始执行这一轮改动，spec 升级为 ACTIVE。

## Scope In

- 重新设计部件详情页的信息架构。
- 重新设计后端表结构和 API，使材料/尺寸/印刷/加工成为部件本地明细。
- 明确成本模板只读取部件属性，本轮不处理复杂组合策略。

## Scope Out

- 不在本轮定义成本模板组合算法。
- 不继续推进“部件关联外部材料/尺寸/加工主数据”的旧方案。

## Slices

| Slice | Status | Modules | Acceptance |
| --- | --- | --- | --- |
| 1. 业务纠偏入档 | DONE | docs/compass | 新 spec 记录正确模型 |
| 2. 表结构方案 | DONE | db/migration | 部件本地属性表设计 |
| 3. Platform API 方案 | DONE | tcp-platform-api/api-client | 部件属性 CRUD |
| 4. 前端详情页方案 | DONE | tcp-erp-admin | 列表进入详情、子 Tab 增量添加 |
| 5. 验证计划 | DONE | touched modules | 编译、lint、浏览器检查 |

## Verification Log

- PASS：`mvn -pl services/tcp-platform-api -am compile`
- PASS：`PATH=/Users/wulitao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm --workspace tcp-erp-admin run lint`
- PASS：`docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-platform-api mvn -pl services/tcp-platform-api -am -DskipTests package`
- PASS：`docker compose -f docker/docker-compose.local.yml up -d mysql tcp-platform-api` 后 `/actuator/health` 返回 `UP`
- PASS：MySQL `flyway_schema_history` 确认 V79、V80 均成功，`platform_part_materials.material_name`、`platform_part_size_options.size_text`、`platform_part_processes.process_name` 为本地属性字段。
- PASS：浏览器检查 `http://localhost:5173/masters/parts-materials` 显示部件列表和详情编辑入口；`/masters/parts-materials/1` 显示基础信息、材料、尺寸、印刷色、加工、可加工工厂 Tab，并能看到“添加材料”入口。

## Risks

- 现有 V79 已实现外部主数据关联，需要后续迁移或替换。
- 现有成本模板已经接入 `part-source-options`，后续要改为读取部件本地属性。
