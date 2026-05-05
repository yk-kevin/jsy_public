# Part Material Master Maintenance Plan

## Plan Lifecycle

Status: DONE

```text
PLANNED -> IN_PROGRESS -> VERIFYING -> DONE
                       \-> BLOCKED
                       \-> SUPERSEDED
```

## Spec Link

`docs/compass/part-material-master-maintenance/spec.md`

## Prompt Intake

- 2026-05-05：用户要求给成本主数据里的部件/材料补充编辑和删除按钮。

## Scope In

- Platform API part/material update/delete。
- API client part/material update/delete。
- `PartMaterialMasterPage` 部件、材料列表操作列与抽屉复用。
- 编译/类型验证。

## Scope Out

- 不改尺寸、印刷色、加工、组合的维护能力。
- 不新增迁移。

## Slices

| Slice | Status | Modules | Acceptance |
| --- | --- | --- | --- |
| 1. 罗盘整理 | DONE | docs/compass | spec/plan 明确部件/材料维护边界 |
| 2. Platform API | DONE | tcp-platform-api | PATCH/DELETE parts/materials 可用 |
| 3. API Client | DONE | packages/api-client | update/delete 方法可用 |
| 4. Frontend UI | DONE | tcp-erp-admin | 部件/材料列表有编辑/删除 |
| 5. Verification | DONE | touched modules | 编译/tsc 通过 |

## Verification Log

- 2026-05-05：`mvn -pl services/tcp-platform-api -am compile` 通过。
- 2026-05-05：`npm --workspace tcp-erp-admin run lint` 通过。
- 2026-05-05：Docker 侧打包 `docker compose -f docker/docker-compose.local.yml run --rm --entrypoint "" tcp-platform-api mvn -pl services/tcp-platform-api -am -DskipTests package` 通过。
- 2026-05-05：重启本地 `tcp-platform-api`，`GET http://localhost:8085/actuator/health` 返回 `UP`。
- 2026-05-05：在 in-app browser 打开 `http://localhost:5173/masters/parts-materials`，确认部件与材料 tab 均出现操作列、编辑按钮和删除按钮。

## Risks

- 部件/材料可能已被多个成本相关表引用；本轮删除采用保守策略，被任何已知结构化引用命中即拒绝。
