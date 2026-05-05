# Part-Centered Cost Master Redesign Spec

## Spec Lifecycle

Status: SUPERSEDED

```text
DRAFT -> REVIEWED -> ACTIVE -> IMPLEMENTED -> ACCEPTED
                         \-> SUPERSEDED
```

## Start Trigger

2026-05-05 用户指出现有“部件/材料组合”模型设计有问题，要求拆掉组合中心模型，改为以部件主表为中心，通过部件带出材料、尺寸、印刷色、加工、加工工厂和单价。

## End Condition

成本主数据不再以“部件+材料组合”作为核心选择对象；成本模板和成本录入先选择部件，再由部件的从属配置按排序带出默认材料、尺寸、印刷色、加工、加工工厂和单价。

## Owner Prompt Log

- 2026-05-05：用户明确材料应该关联到部件，一个部件有多个材料也可能没有；尺寸、印刷色、加工同理。
- 2026-05-05：用户明确工厂表保留，但需要录入“哪个工厂能生产/加工什么部件”的对应关系。
- 2026-05-05：用户明确一个具体部件可能固定一个加工工厂，但不是所有部件都有加工工厂。
- 2026-05-05：用户明确部件单价简单设计为直接存在部件表，不是每个部件都有单价。
- 2026-05-05：用户要求拆掉部件材料组合，通过部件主表拿其他数据；成本模板选中部件时，后续默认值取排序最小的配置项。
- 2026-05-05：用户确认可以直接开始改代码。
- 2026-05-05：本轮已实现部件中心迁移、Platform API、成本主数据 UI、成本模板和概算录入下拉来源切换。

## Supersedes

- `docs/compass/part-material-master-maintenance/spec.md` 中以“部材・材料组合”为删除保护和 UI 核心对象的后续设计假设。

## Superseded By

- `docs/compass/part-local-cost-master-attributes/spec.md`

## Business Goal

成本主数据的核心应是“部件”。材料、尺寸、印刷色、加工、加工工厂都是部件在成本计算中的可选配置。成本模板配置或成本录入时，只要选中部件，就能带出该部件下按排序定义的默认配置，减少组合表爆炸和维护成本。

## New Data Ownership

### `platform_parts`

部件主表是成本主数据的核心入口。

```text
part_id
part_code
part_name
parent_part_id
default_unit
default_unit_price nullable
sort_order
status
remark
```

- `default_unit_price` 直接存部件默认单价。
- 不是每个部件都有单价，空值代表不能自动带出单价。
- `default_unit` 可用于成本行单位默认值。

### `platform_materials`

材料仍可作为材料主数据保留，但不再通过“部件+材料组合”成为核心对象。

```text
material_id
material_code
material_name
material_category
default_unit
sort_order
status
remark
```

### `platform_part_materials`

部件与材料的一对多关联。

```text
part_material_id
part_id
material_id
sort_order
status
remark
```

- 一个部件可以有多个材料，也可以没有材料。
- 选中部件后，默认材料取该部件下 `status = ACTIVE` 且 `sort_order` 最小的材料。

### `platform_part_size_options`

部件与尺寸的一对多关联。

```text
part_size_option_id
part_id
size_option_id
sort_order
status
remark
```

- 一个部件可以有多个尺寸，也可以没有尺寸。
- 默认尺寸取排序最小的 active 记录。

### `platform_part_print_specs`

部件与印刷色的一对多关联。

```text
part_print_spec_id
part_id
print_spec_id
sort_order
status
remark
```

- 一个部件可以有多个印刷色，也可以没有印刷色。
- 默认印刷色取排序最小的 active 记录。

### `platform_part_processes`

部件与加工的一对多关联。

```text
part_process_id
part_id
process_id
sort_order
status
remark
```

- 一个部件可以有多个加工，也可以没有加工。
- 默认加工取排序最小的 active 记录。

### `platform_part_factory_capabilities`

工厂与部件加工能力的对应关系。

```text
part_factory_capability_id
part_id
factory_id
process_id nullable
sort_order
status
remark
```

- 用于表达哪个工厂能生产/加工哪个部件。
- `process_id` 可为空，表示该工厂对该部件具有通用加工/生产能力。
- 如果一个部件固定加工工厂，则在该表中只配置或排序优先该工厂。
- 不是所有部件都必须配置加工工厂。
- 默认加工工厂取该部件下 active 且 `sort_order` 最小的记录；如果当前已选加工且存在匹配 `process_id` 的记录，优先在匹配加工范围内取排序最小。

## Removed / Deprecated Model

以下模型不再作为成本主数据的主对象：

```text
platform_part_material_options
platform_part_material_size_options
platform_part_material_print_options
platform_part_material_process_options
platform_part_material_processors
```

这些表当前表达的是“组合拥有一切配置”。新规则改为“部件拥有各类配置”。

## Cost Template Behavior

成本模板里选中部件后，系统自动带出：

```text
materialId     = min(sort_order) from platform_part_materials
sizeOptionId   = min(sort_order) from platform_part_size_options
printSpecId    = min(sort_order) from platform_part_print_specs
processId      = min(sort_order) from platform_part_processes
processorId    = min(sort_order) from platform_part_factory_capabilities
unitPrice      = platform_parts.default_unit_price
unit           = platform_parts.default_unit
```

- 若某类配置不存在，后续字段保持空，不强制伪造默认值。
- 默认值只是初始带出，用户后续是否允许改动由成本模板/报价工作台规则决定。
- 排序是默认值来源，不再额外引入 `is_default` 字段。

## UI Behavior

- “部件/材料组合” tab 应移除。
- 部件详情或部件编辑入口中维护：
  - 可用材料
  - 可用尺寸
  - 可用印刷色
  - 可用加工
  - 可用加工工厂/生产工厂
  - 部件默认单价
- 材料、尺寸、印刷色、加工、工厂仍可以保留各自基础主数据页或 tab。

## Migration Boundary

- 本 spec 已进入 ACTIVE，本轮可以开始业务代码实现。
- 旧 `platform_part_material_options` 数据会迁移到新部件从属表作为初始数据。
- 新实现不保留“组合中心”的生产路径。

## Acceptance Criteria

- 成本主数据页面不再显示“部件/材料组合”作为核心 tab。
- 部件可维护默认单价。
- 部件可维护材料、尺寸、印刷色、加工、加工工厂的从属列表。
- 成本模板或成本录入选中部件后，按排序最小规则自动带出默认值。
- 没有配置的从属项保持空值。
- Platform API 不再把 `platform_part_material_options` 作为部件/材料选择来源。

## Open Questions

- RESOLVED：旧组合表数据迁移到新部件从属表作为初始数据，运行代码不再以组合表为来源。
- 加工工厂对应关系是否需要区分“生产工厂”和“加工工厂”，还是先统一用 `platform_part_factory_capabilities`。
- 部件默认单价是否需要币种字段；当前按一期本地日元场景可先不加。
