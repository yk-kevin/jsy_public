import { ArrowLeftOutlined, CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import type {
  GridTemplate,
  GridTemplateCell,
  GridTemplateColumn,
  GridTemplateDetail,
  GridTemplateRow,
  GridTemplateSheet,
  PlatformPart,
  PlatformPartSourceOption,
  UpdateGridTemplateInput
} from '@tcp/api-client';
import type { TableColumnsType } from 'antd';
import { Alert, Button, Card, Descriptions, Empty, Input, Modal, Select, Space, Spin, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { can, currentUser } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

const blank = '-';

function isSummaryTemplateRow(row: GridTemplateRow) {
  return row.rowKey === 'summary';
}

function statusColor(status: string) {
  if (status === 'PUBLISHED') {
    return 'green';
  }
  if (status === 'DRAFT') {
    return 'gold';
  }
  return 'default';
}

function visibilityColor(visibility: string) {
  return visibility === 'PUBLIC' ? 'blue' : 'default';
}

function text(value?: string | number | null) {
  if (value === undefined || value === null || value === '') {
    return blank;
  }
  return String(value);
}

function cloneDetail(detail: GridTemplateDetail): GridTemplateDetail {
  return JSON.parse(JSON.stringify(detail)) as GridTemplateDetail;
}

function primaryCostGridSheet(sheets: GridTemplateSheet[]) {
  return sheets.find((sheet) => sheet.sheetRole === 'cost_quantity') ?? sheets[0];
}

function buildUpdateInput(detail: GridTemplateDetail): UpdateGridTemplateInput {
  return {
    templateName: detail.template.templateName,
    productType: detail.template.productType,
    versionNo: detail.template.versionNo,
    visibility: detail.template.visibility,
    sheets: detail.sheets.map((sheet) => ({
      id: sheet.id,
      sheetName: sheet.sheetName,
      sheetRole: sheet.sheetRole,
      rows: sheet.rows.map((row) => ({
        id: row.id,
        rowKey: row.rowKey,
        rowNo: row.rowNo,
        label: row.label
      })),
      columns: sheet.columns.map((column) => ({
        id: column.id,
        columnKey: column.columnKey,
        columnRef: column.columnRef,
        label: column.label,
        valueType: column.valueType,
        sourceType: column.sourceType ?? 'manual',
        sourceField: column.sourceField ?? ''
      })),
      cells: sheet.cells.map((cell) => ({
        id: cell.id,
        rowKey: cell.rowKey,
        columnKey: cell.columnKey,
        cellRef: cell.cellRef,
        cellRole: cell.cellRole,
        valueType: cell.valueType,
        defaultValue: cell.defaultValue ?? '',
        formulaText: cell.formulaText ?? '',
        editable: cell.editable,
        sensitive: cell.sensitive
      }))
    })),
    mappings: (detail.mappings ?? []).map((mapping) => ({
      mappingId: mapping.mappingId,
      targetScope: mapping.targetScope,
      targetField: mapping.targetField,
      sourceSheetName: mapping.sourceSheetName ?? '',
      sourceCellRef: mapping.sourceCellRef,
      valueType: mapping.valueType,
      sensitive: mapping.sensitive
    }))
  };
}

function cellFor(sheet: GridTemplateSheet, rowKey: string, columnKey: string) {
  return sheet.cells.find((cell) => cell.rowKey === rowKey && cell.columnKey === columnKey);
}

function cellValue(sheet: GridTemplateSheet, rowKey: string, columnKey: string) {
  const cell = cellFor(sheet, rowKey, columnKey);
  return cell?.defaultValue || cell?.formulaText || '';
}

function columnSourceType(column: GridTemplateColumn) {
  return column.sourceType ?? 'manual';
}

function columnSourceField(column: GridTemplateColumn) {
  return column.sourceField ?? '';
}

function sourceColumn(sheet: GridTemplateSheet, sourceField: string) {
  return sheet.columns.find((column) => columnSourceType(column) === 'part_material' && columnSourceField(column) === sourceField);
}

function processRoute(option: PlatformPartSourceOption) {
  return option.processOptions.map((process) => process.processName).join(' / ');
}

function defaultSizeText(option: PlatformPartSourceOption) {
  return option.defaultSizeText ?? option.sizeOptions[0]?.sizeText ?? '';
}

function defaultPrintText(option: PlatformPartSourceOption) {
  return option.defaultPrintSpecText ?? option.printOptions[0]?.printSpecText ?? '';
}

function defaultProcessorOption(option: PlatformPartSourceOption) {
  return option.processorOptions[0];
}

function partMaterialValue(option: PlatformPartSourceOption, sourceField?: string) {
  if (sourceField === 'partName') return option.partName;
  if (sourceField === 'materialName') return option.defaultMaterialName ?? option.materialOptions[0]?.materialName ?? '';
  if (sourceField === 'size') return defaultSizeText(option);
  if (sourceField === 'print') return defaultPrintText(option);
  if (sourceField === 'process') return processRoute(option);
  if (sourceField === 'processor') return defaultProcessorOption(option)?.processorName ?? '';
  if (sourceField === 'orderQtyFormula') return option.defaultOrderQtyFormula ?? '';
  if (sourceField === 'unitPrice') {
    return option.defaultUnitPrice === undefined ? '' : String(option.defaultUnitPrice);
  }
  return '';
}

function cellRoleForColumn(column: GridTemplateColumn) {
  if (columnSourceType(column) === 'formula' || columnSourceField(column) === 'orderQtyFormula') {
    return 'formula';
  }
  return 'input';
}

function optionForRow(sheet: GridTemplateSheet, rowKey: string, options: PlatformPartSourceOption[]) {
  const partColumn = sourceColumn(sheet, 'partName');
  const materialColumn = sourceColumn(sheet, 'materialName');
  const part = partColumn ? cellValue(sheet, rowKey, partColumn.columnKey) : '';
  const material = materialColumn ? cellValue(sheet, rowKey, materialColumn.columnKey) : '';
  return (
    options.find((option) => option.partName === part) ??
    options.find((option) => option.defaultMaterialName === material || option.materialOptions.some((item) => item.materialName === material)) ??
    undefined
  );
}

function partOptions(parts: PlatformPart[]) {
  return parts.map((part) => ({ value: part.partName, label: part.partName }));
}

function processorPriceForRow(_sheet: GridTemplateSheet, _rowKey: string, option: PlatformPartSourceOption, processorName: string) {
  const processor = option.processorOptions.find((item) => item.processorName === processorName);
  if (!processor) {
    return undefined;
  }
  return option.defaultUnitPrice === undefined ? undefined : { unit: option.defaultUnit ?? 'pcs', currency: 'JPY', unitPrice: option.defaultUnitPrice };
}

function excelColumnToNumber(columnRef: string) {
  return columnRef
    .toUpperCase()
    .split('')
    .reduce((total, char) => total * 26 + char.charCodeAt(0) - 64, 0);
}

function numberToExcelColumn(index: number) {
  let value = index;
  let column = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    column = String.fromCharCode(65 + remainder) + column;
    value = Math.floor((value - 1) / 26);
  }
  return column || 'A';
}

function nextColumnRef(sheet: GridTemplateSheet) {
  const maxColumn = sheet.columns.reduce((max, column) => Math.max(max, excelColumnToNumber(column.columnRef || column.columnKey)), 0);
  return numberToExcelColumn(maxColumn + 1);
}

export function CostGridTemplateMasterPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<GridTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [publishingId, setPublishingId] = useState<number>();
  const [copyingId, setCopyingId] = useState<number>();
  const [error, setError] = useState('');
  const user = currentUser();
  const canPublish = can('publishCostGridTemplates', user);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setTemplates(await platformClient.listCostGridTemplates());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '原価計算テンプレートを取得できませんでした。');
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const openDetail = (templateVersionId: number) => {
    navigate(`/masters/cost-grid-templates/${templateVersionId}`);
  };

  const publishTemplate = async (template: GridTemplate) => {
    Modal.confirm({
      title: 'テンプレートを公開しますか',
      content: `${template.templateName} / ${template.versionNo}`,
      okText: '公開',
      cancelText: 'キャンセル',
      onOk: async () => {
        setPublishingId(template.templateVersionId);
        try {
          await platformClient.publishCostGridTemplate(template.templateVersionId);
          message.success('テンプレートを公開しました。');
          await load();
        } catch (caught) {
          message.error(caught instanceof Error ? caught.message : 'テンプレート公開に失敗しました。');
        } finally {
          setPublishingId(undefined);
        }
      }
    });
  };

  const copyTemplate = async (template: GridTemplate) => {
    setCopyingId(template.templateVersionId);
    try {
      const copied = await platformClient.copyCostGridTemplate(template.templateVersionId, {
        templateName: `${template.templateName} コピー`,
        productType: template.productType,
        versionNo: 'draft'
      });
      message.success('自分の草稿テンプレートを作成しました。');
      navigate(`/masters/cost-grid-templates/${copied.template.templateVersionId}`);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'テンプレート複製に失敗しました。');
    } finally {
      setCopyingId(undefined);
    }
  };

  const columns: TableColumnsType<GridTemplate> = [
    {
      title: 'テンプレート名',
      dataIndex: 'templateName',
      width: 240,
      render: (value, record) => (
        <Space orientation="vertical" size={0}>
          <strong>{text(value)}</strong>
          <span className="muted">ID: {record.templateVersionId}</span>
        </Space>
      )
    },
    { title: '商品タイプ', dataIndex: 'productType', width: 160, render: text },
    { title: '版', dataIndex: 'versionNo', width: 90, render: text },
    { title: '状態', dataIndex: 'status', width: 120, render: (value: string) => <Tag color={statusColor(value)}>{value}</Tag> },
    { title: '公開範囲', dataIndex: 'visibility', width: 120, render: (value: string) => <Tag color={visibilityColor(value)}>{value}</Tag> },
    { title: 'owner', dataIndex: 'ownerUserId', width: 100, render: text },
    { title: 'parent', dataIndex: 'parentTemplateVersionId', width: 100, render: text },
    { title: '更新日時', dataIndex: 'updatedAt', width: 190, render: text },
    {
      title: 'アクション',
      key: 'actions',
      fixed: 'right',
      width: 270,
      render: (_, record) => (
        <Space>
          <Button
            icon={<CopyOutlined />}
            size="small"
            loading={copyingId === record.templateVersionId}
            disabled={Boolean(copyingId)}
            onClick={(event) => {
              event.stopPropagation();
              void copyTemplate(record);
            }}
          >
            複製
          </Button>
          <Button
            icon={<EditOutlined />}
            size="small"
            onClick={(event) => {
              event.stopPropagation();
              openDetail(record.templateVersionId);
            }}
          >
            編集
          </Button>
          <Button
            type="primary"
            icon={<UploadOutlined />}
            size="small"
            loading={publishingId === record.templateVersionId}
            disabled={!canPublish || record.status !== 'DRAFT' || Boolean(publishingId)}
            onClick={(event) => {
              event.stopPropagation();
              void publishTemplate(record);
            }}
          >
            公開
          </Button>
        </Space>
      )
    }
  ];

  const groups = useMemo(() => {
    const publicPublished = templates.filter((template) => template.status === 'PUBLISHED' && template.visibility === 'PUBLIC');
    const myDrafts = templates.filter((template) => template.status === 'DRAFT' && template.ownerUserId === user?.userId);
    const pendingDrafts = templates.filter((template) => template.status === 'DRAFT');
    return [
      { key: 'public', label: `公共テンプレート (${publicPublished.length})`, data: publicPublished },
      { key: 'mine', label: `自分の草稿 (${myDrafts.length})`, data: myDrafts },
      ...(canPublish ? [{ key: 'pending', label: `公開待ち (${pendingDrafts.length})`, data: pendingDrafts }] : []),
      { key: 'all', label: `すべて (${templates.length})`, data: templates }
    ];
  }, [canPublish, templates, user?.userId]);

  const tableFor = (data: GridTemplate[]) =>
    data.length ? (
      <Table
        rowKey="templateVersionId"
        className="qf-card"
        size="small"
        columns={columns}
        dataSource={data}
        scroll={{ x: 1300 }}
        onRow={(record) => ({
          onClick: () => openDetail(record.templateVersionId),
          style: { cursor: 'pointer' }
        })}
      />
    ) : (
      <Empty description="テンプレートがありません" />
    );

  return (
    <div className="page">
      <PageHeader title="原価計算テンプレート" breadcrumb={['QuoteFlow', 'マスタ管理', '原価計算テンプレート']} />
      {error ? <Alert showIcon type="error" title="テンプレート一覧を取得できません" description={error} /> : null}
      <Spin spinning={loading}>
        <Tabs items={groups.map((group) => ({ key: group.key, label: group.label, children: tableFor(group.data) }))} />
      </Spin>
    </div>
  );
}

export function CostGridTemplateDetailPage() {
  const navigate = useNavigate();
  const params = useParams();
  const templateVersionId = Number(params.templateVersionId);
  const [detail, setDetail] = useState<GridTemplateDetail>();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const canPublish = can('publishCostGridTemplates');

  useEffect(() => {
    if (!Number.isFinite(templateVersionId)) {
      setError('テンプレートIDが正しくありません。');
      return;
    }
    setLoading(true);
    setError('');
    void platformClient
      .getCostGridTemplate(templateVersionId)
      .then(setDetail)
      .catch((caught) => {
        setDetail(undefined);
        setError(caught instanceof Error ? caught.message : 'テンプレート構造を取得できませんでした。');
      })
      .finally(() => setLoading(false));
  }, [templateVersionId]);

  const saveTemplate = async (draft: GridTemplateDetail) => {
    setSaving(true);
    try {
      const saved = await platformClient.updateCostGridTemplate(draft.template.templateVersionId, buildUpdateInput(draft));
      setDetail(saved);
      if (saved.template.templateVersionId !== draft.template.templateVersionId) {
        navigate(`/masters/cost-grid-templates/${saved.template.templateVersionId}`, { replace: true });
      }
      message.success(draft.template.status === 'PUBLISHED' ? '草稿として保存しました。' : 'テンプレートを保存しました。');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'テンプレート保存に失敗しました。');
    } finally {
      setSaving(false);
    }
  };

  const publishTemplate = async () => {
    if (!detail) {
      return;
    }
    Modal.confirm({
      title: 'テンプレートを公開しますか',
      content: `${detail.template.templateName} / ${detail.template.versionNo}`,
      okText: '公開',
      cancelText: 'キャンセル',
      onOk: async () => {
        setPublishing(true);
        try {
          const published = await platformClient.publishCostGridTemplate(detail.template.templateVersionId);
          setDetail(await platformClient.getCostGridTemplate(published.templateVersionId));
          message.success('テンプレートを公開しました。');
        } catch (caught) {
          message.error(caught instanceof Error ? caught.message : 'テンプレート公開に失敗しました。');
        } finally {
          setPublishing(false);
        }
      }
    });
  };

  return (
    <div className="page">
      <PageHeader
        title="原価計算テンプレート詳細"
        breadcrumb={['QuoteFlow', 'マスタ管理', '原価計算テンプレート', Number.isFinite(templateVersionId) ? String(templateVersionId) : '-']}
        actions={
          <>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/masters/cost-grid-templates')}>
              一覧へ戻る
            </Button>
            <Button
              icon={<CopyOutlined />}
              disabled={!detail || saving}
              onClick={() => {
                if (!detail) return;
                void platformClient
                  .copyCostGridTemplate(detail.template.templateVersionId, {
                    templateName: `${detail.template.templateName} コピー`,
                    productType: detail.template.productType,
                    versionNo: 'draft'
                  })
                  .then((copied) => {
                    message.success('自分の草稿テンプレートを作成しました。');
                    navigate(`/masters/cost-grid-templates/${copied.template.templateVersionId}`);
                  })
                  .catch((caught) => message.error(caught instanceof Error ? caught.message : 'テンプレート複製に失敗しました。'));
              }}
            >
              複製して編集
            </Button>
            <Button
              type="primary"
              icon={<UploadOutlined />}
              loading={publishing}
              disabled={!detail || !canPublish || detail.template.status !== 'DRAFT'}
              onClick={() => void publishTemplate()}
            >
              公開
            </Button>
          </>
        }
      />
      {error ? <Alert showIcon type="error" title="テンプレートを取得できません" description={error} /> : null}
      <Spin spinning={loading}>
        {detail ? <TemplateEditor detail={detail} saving={saving} onSave={saveTemplate} /> : <Empty description="テンプレートを選択してください" />}
      </Spin>
    </div>
  );
}

function TemplateEditor({ detail, saving, onSave }: { detail: GridTemplateDetail; saving: boolean; onSave: (draft: GridTemplateDetail) => Promise<void> }) {
  const [draft, setDraft] = useState<GridTemplateDetail>(() => cloneDetail(detail));
  const [activeSheetId, setActiveSheetId] = useState<number | undefined>(() => primaryCostGridSheet(detail.sheets)?.id);
  const [selectedCellId, setSelectedCellId] = useState<number | undefined>(() => primaryCostGridSheet(detail.sheets)?.cells[0]?.id);
  const [parts, setParts] = useState<PlatformPart[]>([]);
  const [partMaterialOptions, setPartMaterialOptions] = useState<PlatformPartSourceOption[]>([]);
  const { options: sheetRoleOptions } = useDropdownOptions('template.sheet_role');
  const { options: valueTypeOptions } = useDropdownOptions('template.value_type');
  const { options: visibilityOptions } = useDropdownOptions('template.visibility');
  const { options: columnSourceOptions } = useDropdownOptions('template.column_source');
  const { options: partMaterialSourceOptions } = useDropdownOptions('template.part_material_source');
  const costSheetRoleOptions = useMemo(() => (sheetRoleOptions ?? []).filter((option) => option.value === 'cost_quantity'), [sheetRoleOptions]);

  useEffect(() => {
    const next = cloneDetail(detail);
    const nextSheet = primaryCostGridSheet(next.sheets);
    setDraft(next);
    setActiveSheetId(nextSheet?.id);
    setSelectedCellId(nextSheet?.cells[0]?.id);
  }, [detail]);

  useEffect(() => {
    void Promise.all([platformClient.listParts(), platformClient.listPartSourceOptions()])
      .then(([partRows, optionRows]) => {
        setParts(partRows.filter((row) => row.status === 'ACTIVE'));
        setPartMaterialOptions(optionRows.filter((row) => row.status === 'ACTIVE'));
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '部材・材料マスタを取得できませんでした。'));
  }, []);

  const updateTemplate = (patch: Partial<GridTemplate>) => {
    setDraft((current) => ({ ...current, template: { ...current.template, ...patch } }));
  };

  const updateSheet = (sheetId: number, patch: Partial<GridTemplateSheet>) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) => (sheet.id === sheetId ? { ...sheet, ...patch } : sheet))
    }));
  };

  const updateRow = (sheetId: number, rowKey: string, patch: Partial<GridTemplateRow>) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) =>
        sheet.id === sheetId ? { ...sheet, rows: sheet.rows.map((row) => (row.rowKey === rowKey ? { ...row, ...patch } : row)) } : sheet
      )
    }));
  };

  const updateCell = (sheetId: number, cellId: number, patch: Partial<GridTemplateCell>) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) =>
        sheet.id === sheetId ? { ...sheet, cells: sheet.cells.map((cell) => (cell.id === cellId ? { ...cell, ...patch } : cell)) } : sheet
      )
    }));
  };

  const updateCostTemplateCellByKey = (sheetId: number, rowKey: string, columnKey: string, patch: Partial<GridTemplateCell>) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) =>
        sheet.id === sheetId
          ? {
              ...sheet,
              cells: sheet.cells.map((cell) => (cell.rowKey === rowKey && cell.columnKey === columnKey ? { ...cell, ...patch } : cell))
            }
          : sheet
      )
    }));
  };

  const updateLinkedPartMaterialCell = (sheetId: number, rowKey: string, columnKey: string, value: string) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) => {
        if (sheet.id !== sheetId) {
          return sheet;
        }
        const nextSheet = {
          ...sheet,
          cells: sheet.cells.map((cell) => (cell.rowKey === rowKey && cell.columnKey === columnKey ? { ...cell, defaultValue: value } : cell))
        };
        const selectedOption = optionForRow(nextSheet, rowKey, partMaterialOptions);
        const processorColumn = sourceColumn(nextSheet, 'processor');
        const unitPriceColumn = sourceColumn(nextSheet, 'unitPrice');
        if (!selectedOption || !processorColumn || !unitPriceColumn) {
          return nextSheet;
        }
        const processorName = cellValue(nextSheet, rowKey, processorColumn.columnKey);
        const selectedPrice = processorPriceForRow(nextSheet, rowKey, selectedOption, processorName);
        return {
          ...nextSheet,
          cells: nextSheet.cells.map((cell) =>
            cell.rowKey === rowKey && cell.columnKey === unitPriceColumn.columnKey
              ? {
                  ...cell,
                  defaultValue: selectedPrice?.unitPrice === undefined ? '' : String(Math.round(Number(selectedPrice.unitPrice))),
                  formulaText: '',
                  cellRole: 'input'
                }
              : cell
          )
        };
      })
    }));
  };

  const updateColumn = (sheetId: number, columnKey: string, patch: Partial<GridTemplateColumn>) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) => {
        if (sheet.id !== sheetId) {
          return sheet;
        }
        const nextColumns = sheet.columns.map((column) => {
          if (column.columnKey !== columnKey) {
            return column;
          }
          const nextColumn = { ...column, ...patch };
          if (patch.sourceType === 'manual') {
            nextColumn.sourceField = '';
          }
          return nextColumn;
        });
        return {
          ...sheet,
          columns: nextColumns,
          cells: sheet.cells.map((cell) => {
            if (cell.columnKey !== columnKey) {
              return cell;
            }
            const column = nextColumns.find((item) => item.columnKey === columnKey);
            if (!column) {
              return cell;
            }
            const nextRole = cellRoleForColumn(column);
            const selectedOption = optionForRow({ ...sheet, columns: nextColumns }, cell.rowKey, partMaterialOptions);
            const masterValue = columnSourceType(column) === 'part_material' && selectedOption ? partMaterialValue(selectedOption, columnSourceField(column)) : undefined;
            return {
              ...cell,
              cellRole: nextRole,
              valueType: column.valueType,
              defaultValue: nextRole === 'formula' ? '' : masterValue ?? cell.defaultValue,
              formulaText: nextRole === 'formula' ? masterValue ?? cell.formulaText : ''
            };
          })
        };
      })
    }));
  };

  const addColumn = (sheetId: number) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) => {
        if (sheet.id !== sheetId) {
          return sheet;
        }
        const columnRef = nextColumnRef(sheet);
        const column: GridTemplateColumn = {
          id: -Date.now(),
          columnKey: columnRef,
          columnRef,
          label: '新規列',
          valueType: 'text',
          sourceType: 'manual',
          sourceField: ''
        };
        const cells = sheet.rows.map((row, index) => ({
          id: -(Date.now() + index + 1),
          rowKey: row.rowKey,
          columnKey: column.columnKey,
          cellRef: `${column.columnRef}${row.rowNo}`,
          cellRole: 'input',
          valueType: column.valueType,
          defaultValue: '',
          formulaText: '',
          editable: true,
          sensitive: true
        }));
        return { ...sheet, columns: [...sheet.columns, column], cells: [...sheet.cells, ...cells] };
      })
    }));
  };

  const deleteColumn = (sheetId: number, columnKey: string) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) =>
        sheet.id === sheetId
          ? {
              ...sheet,
              columns: sheet.columns.filter((column) => column.columnKey !== columnKey),
              cells: sheet.cells.filter((cell) => cell.columnKey !== columnKey)
            }
          : sheet
      )
    }));
  };

  const applyPartMaterialOption = (sheetId: number, rowKey: string, option: PlatformPartSourceOption) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) =>
        sheet.id === sheetId
          ? {
              ...sheet,
              cells: sheet.cells.map((cell) => {
                if (cell.rowKey !== rowKey) {
                  return cell;
                }
                const column = sheet.columns.find((item) => item.columnKey === cell.columnKey);
                if (!column || columnSourceType(column) !== 'part_material') {
                  return cell;
                }
                const value = partMaterialValue(option, columnSourceField(column));
                const role = cellRoleForColumn(column);
                return {
                  ...cell,
                  defaultValue: role === 'formula' ? '' : value,
                  formulaText: role === 'formula' ? value : '',
                  cellRole: role,
                  valueType: column.valueType,
                  editable: true
                };
              })
            }
          : sheet
      )
    }));
  };

  const applyPartOnly = (sheetId: number, rowKey: string, partName: string) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) =>
        sheet.id === sheetId
          ? {
              ...sheet,
              cells: sheet.cells.map((cell) => {
                if (cell.rowKey !== rowKey) {
                  return cell;
                }
                const column = sheet.columns.find((item) => item.columnKey === cell.columnKey);
                if (!column || columnSourceType(column) !== 'part_material') {
                  return cell;
                }
                const isPartColumn = columnSourceField(column) === 'partName';
                return {
                  ...cell,
                  defaultValue: isPartColumn ? partName : '',
                  formulaText: '',
                  cellRole: 'input',
                  valueType: column.valueType,
                  editable: true
                };
              })
            }
          : sheet
      )
    }));
  };

  const applyProcessorOption = (sheetId: number, rowKey: string, processorName: string) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) => {
        if (sheet.id !== sheetId) {
          return sheet;
        }
        const processorColumn = sourceColumn(sheet, 'processor');
        const unitPriceColumn = sourceColumn(sheet, 'unitPrice');
        const selectedPartMaterial = optionForRow(sheet, rowKey, partMaterialOptions);
        const selectedPrice = selectedPartMaterial ? processorPriceForRow(sheet, rowKey, selectedPartMaterial, processorName) : undefined;
        return {
          ...sheet,
          cells: sheet.cells.map((cell) => {
            if (cell.rowKey !== rowKey) {
              return cell;
            }
            if (processorColumn && cell.columnKey === processorColumn.columnKey) {
              return { ...cell, defaultValue: processorName, formulaText: '', cellRole: 'input' };
            }
            if (unitPriceColumn && cell.columnKey === unitPriceColumn.columnKey) {
              const unitPrice = selectedPrice?.unitPrice;
              return { ...cell, defaultValue: unitPrice === undefined ? '' : String(Math.round(Number(unitPrice))), formulaText: '', cellRole: 'input' };
            }
            return cell;
          })
        };
      })
    }));
  };

  const buildColumnDesignColumns = (sheet: GridTemplateSheet): TableColumnsType<GridTemplateColumn> => [
    {
      title: '列名',
      dataIndex: 'label',
      width: 180,
      render: (_, column) => (
        <Input value={column.label} onChange={(event) => updateColumn(sheet.id, column.columnKey, { label: event.target.value })} />
      )
    },
    {
      title: 'データ参照元',
      dataIndex: 'sourceType',
      width: 170,
      render: (_, column) => (
        <Select
          value={columnSourceType(column)}
          options={columnSourceOptions}
          onChange={(value) =>
            updateColumn(sheet.id, column.columnKey, {
              sourceType: value,
              sourceField: value === 'part_material' ? column.sourceField || 'partName' : ''
            })
          }
        />
      )
    },
    {
      title: 'システム項目',
      dataIndex: 'sourceField',
      width: 200,
      render: (_, column) => (
        <Select
          disabled={columnSourceType(column) !== 'part_material'}
          value={columnSourceType(column) === 'part_material' ? columnSourceField(column) || 'partName' : undefined}
          options={partMaterialSourceOptions}
          onChange={(value) => updateColumn(sheet.id, column.columnKey, { sourceField: value })}
        />
      )
    },
    {
      title: '値タイプ',
      dataIndex: 'valueType',
      width: 140,
      render: (_, column) => <Select value={column.valueType} options={valueTypeOptions} onChange={(value) => updateColumn(sheet.id, column.columnKey, { valueType: value })} />
    },
    {
      title: 'アクション',
      key: 'actions',
      width: 90,
      render: (_, column) => (
        <Button danger size="small" icon={<DeleteOutlined />} onClick={() => deleteColumn(sheet.id, column.columnKey)} aria-label={`削除${column.label}`} />
      )
    }
  ];

  const buildExcelColumns = (sheet: GridTemplateSheet): TableColumnsType<GridTemplateRow> => {
    const cellMap = new Map(sheet.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]));
    const renderCostTemplateCell = (cell: GridTemplateCell, row: GridTemplateRow, column: GridTemplateColumn) => {
      const selectedOption = optionForRow(sheet, row.rowKey, partMaterialOptions);
      const partColumn = sourceColumn(sheet, 'partName');
      const unitPriceColumn = sourceColumn(sheet, 'unitPrice');
      const hasPartValue = Boolean(partColumn && cellValue(sheet, row.rowKey, partColumn.columnKey));
      const partValue = partColumn ? cellValue(sheet, row.rowKey, partColumn.columnKey) : '';
      const partScopedOptions = partValue ? partMaterialOptions.filter((option) => option.partName === partValue) : [];
      const materialChoices = selectedOption ? selectedOption.materialOptions : partScopedOptions.flatMap((option) => option.materialOptions);
      const sourceType = columnSourceType(column);
      const sourceField = columnSourceField(column);
      const renderDirectInput = () => {
        const directValue = cell.formulaText || cell.defaultValue || '';
        const formulaColumn = columnSourceType(column) === 'formula';
        return (
          <Input.TextArea
            className={selectedCellId === cell.id ? 'template-sheet-input template-sheet-input-active' : 'template-sheet-input'}
            value={directValue}
            placeholder={formulaColumn ? '例: 発注数量*単価' : cell.valueType === 'money' || cell.valueType === 'number' ? '0' : '-'}
            autoSize={{ minRows: 1, maxRows: 3 }}
            onFocus={() => setSelectedCellId(cell.id)}
            onChange={(event) => {
              const value = event.target.value;
              const formulaValue = formulaColumn || value.startsWith('=');
              updateCell(sheet.id, cell.id, {
                defaultValue: formulaValue ? '' : value,
                formulaText: formulaValue ? value : '',
                cellRole: formulaValue ? 'formula' : 'input'
              });
            }}
          />
        );
      };
      if (row.rowKey !== 'summary' && sourceType === 'part_material' && sourceField === 'partName') {
        return (
          <Select
            className="template-sheet-select"
            showSearch
            optionFilterProp="label"
            placeholder="部材を選択"
            value={cell.defaultValue || undefined}
            options={partOptions(parts)}
            onClick={() => setSelectedCellId(cell.id)}
            onChange={(partName) => {
              const option = partMaterialOptions.find((item) => item.partName === partName);
              if (option) {
                applyPartMaterialOption(sheet.id, row.rowKey, option);
              } else {
                applyPartOnly(sheet.id, row.rowKey, partName);
              }
            }}
          />
        );
      }
      if (row.rowKey !== 'summary' && sourceType === 'part_material' && sourceField === 'materialName') {
        if (!selectedOption) {
          return renderDirectInput();
        }
        return (
          <Select
            className="template-sheet-select"
            showSearch
            optionFilterProp="label"
            placeholder="材料を選択"
            disabled={!hasPartValue}
            value={cell.defaultValue || undefined}
            options={materialChoices.map((option) => ({
              value: option.materialName,
              label: option.materialName
            }))}
            onClick={() => setSelectedCellId(cell.id)}
            onChange={(value) => updateLinkedPartMaterialCell(sheet.id, row.rowKey, column.columnKey, value ?? '')}
          />
        );
      }
      if (row.rowKey !== 'summary' && sourceType === 'part_material' && sourceField === 'size') {
        if (!selectedOption || selectedOption.sizeOptions.length === 0) {
          return renderDirectInput();
        }
        return (
          <Select
            className="template-sheet-select"
            allowClear
            showSearch
            optionFilterProp="label"
            disabled={!selectedOption}
            placeholder="サイズを選択"
            value={cell.defaultValue || undefined}
            options={(selectedOption?.sizeOptions ?? []).map((option) => ({
              value: option.sizeText,
              label: option.sizeText
            }))}
            onClick={() => setSelectedCellId(cell.id)}
            onChange={(value) => updateLinkedPartMaterialCell(sheet.id, row.rowKey, column.columnKey, value ?? '')}
          />
        );
      }
      if (row.rowKey !== 'summary' && sourceType === 'part_material' && sourceField === 'print') {
        if (!selectedOption || selectedOption.printOptions.length === 0) {
          return renderDirectInput();
        }
        return (
          <Select
            className="template-sheet-select"
            allowClear
            showSearch
            optionFilterProp="label"
            disabled={!selectedOption}
            placeholder="印刷色を選択"
            value={cell.defaultValue || undefined}
            options={(selectedOption?.printOptions ?? []).map((option) => ({
              value: option.printSpecText,
              label: option.printSpecText
            }))}
            onClick={() => setSelectedCellId(cell.id)}
            onChange={(value) => updateLinkedPartMaterialCell(sheet.id, row.rowKey, column.columnKey, value ?? '')}
          />
        );
      }
      if (row.rowKey !== 'summary' && sourceType === 'part_material' && sourceField === 'process') {
        if (!selectedOption || selectedOption.processOptions.length === 0) {
          return renderDirectInput();
        }
        const route = selectedOption ? processRoute(selectedOption) : '';
        const options = Array.from(new Set([route, ...(selectedOption?.processOptions ?? []).map((option) => option.processName)].filter(Boolean)));
        return (
          <Select
            className="template-sheet-select"
            allowClear
            showSearch
            optionFilterProp="label"
            disabled={!selectedOption}
            placeholder="加工を選択"
            value={cell.defaultValue || undefined}
            options={options.map((option) => ({ value: option, label: option }))}
            onClick={() => setSelectedCellId(cell.id)}
            onChange={(value) => updateLinkedPartMaterialCell(sheet.id, row.rowKey, column.columnKey, value ?? '')}
          />
        );
      }
      if (row.rowKey !== 'summary' && sourceType === 'part_material' && sourceField === 'processor') {
        if (!selectedOption || selectedOption.processorOptions.length === 0) {
          return renderDirectInput();
        }
        return (
          <Select
            className="template-sheet-select"
            showSearch
            optionFilterProp="label"
            placeholder="加工先を選択"
            value={cell.defaultValue || undefined}
            options={selectedOption.processorOptions.map((processor) => {
              const price = processorPriceForRow(sheet, row.rowKey, selectedOption, processor.processorName);
              const priceLabel =
                unitPriceColumn && price?.unitPrice !== undefined
                  ? `${processor.processorName} / ${Math.round(Number(price.unitPrice)).toLocaleString()} ${price.currency ?? 'JPY'}`
                  : processor.processorName;
              return {
                value: processor.processorName,
                label: priceLabel
              };
            })}
            onClick={() => setSelectedCellId(cell.id)}
            onChange={(value) => applyProcessorOption(sheet.id, row.rowKey, value)}
          />
        );
      }
      return renderDirectInput();
    };
    return [
      ...sheet.columns.map((column) => ({
        title: column.label,
        dataIndex: column.columnKey,
        width: 160,
        render: (_: unknown, row: GridTemplateRow) => {
          const cell = cellMap.get(`${row.rowKey}:${column.columnKey}`);
          if (!cell) {
            return <span className="grid-empty-cell">—</span>;
          }
          return renderCostTemplateCell(cell, row, column);
        }
      }))
    ];
  };

  const renderSheet = (sheet: GridTemplateSheet) => {
    const scrollX = Math.max(920, sheet.columns.length * 160);
    const visibleCostRows = sheet.sheetRole === 'cost_quantity' ? sheet.rows.filter((row) => !isSummaryTemplateRow(row)) : sheet.rows;
    return (
      <div className="template-sheet-view">
        <div className="template-intent-panel">
          <div>
            <span>テンプレートの役割</span>
            <strong>部材・材料・加工条件とセル値を保存</strong>
          </div>
          <div>
            <span>案件反映後</span>
            <strong>数量を入れて金額ルールを再計算</strong>
          </div>
          <div>
            <span>テンプレート外</span>
            <strong>売価・利益率・顧客条件・日付・確認印</strong>
          </div>
        </div>
        <Card className="qf-card template-sheet-meta" size="small">
          <div className="template-sheet-meta-grid">
            <label>
              <span>シート名</span>
              <Input value={sheet.sheetName} onChange={(event) => updateSheet(sheet.id, { sheetName: event.target.value })} />
            </label>
            <label>
              <span>用途</span>
              <Select value={sheet.sheetRole} options={costSheetRoleOptions} onChange={(value) => updateSheet(sheet.id, { sheetRole: value })} />
            </label>
            <div>
              <span>行数</span>
              <strong>{sheet.rows.length}</strong>
            </div>
            <div>
              <span>セル数</span>
              <strong>{sheet.cells.length}</strong>
            </div>
          </div>
        </Card>
        <Card
          className="qf-card template-column-card"
          size="small"
          title="列設計"
          extra={
            <Button size="small" icon={<PlusOutlined />} onClick={() => addColumn(sheet.id)}>
              列を追加
            </Button>
          }
        >
          <Table<GridTemplateColumn>
            rowKey="columnKey"
            size="small"
            columns={buildColumnDesignColumns(sheet)}
            dataSource={sheet.columns}
            pagination={false}
            scroll={{ x: 780 }}
          />
        </Card>
        <Table<GridTemplateRow>
          className="template-cost-sheet-table"
          rowKey="rowKey"
          columns={buildExcelColumns(sheet)}
          dataSource={visibleCostRows}
          pagination={false}
          size="small"
          scroll={{ x: scrollX }}
          bordered
        />
      </div>
    );
  };

  const costTemplateSheet = primaryCostGridSheet(draft.sheets);
  const templateTabs = costTemplateSheet
    ? [
        {
          key: String(costTemplateSheet.id),
          label: `${costTemplateSheet.sheetName} (${costTemplateSheet.sheetRole})`,
          children: renderSheet(costTemplateSheet)
        }
      ]
    : [];
  const activeTemplateKey = activeSheetId && activeSheetId === costTemplateSheet?.id ? String(activeSheetId) : templateTabs[0]?.key;

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <div className="qf-card">
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button type="primary" loading={saving} onClick={() => void onSave(draft)}>
              {draft.template.status === 'PUBLISHED' ? '草稿として保存' : '保存'}
            </Button>
          </Space>
          <Descriptions column={3} size="small" bordered>
            <Descriptions.Item label="テンプレート">
              <Input aria-label="テンプレート名" value={draft.template.templateName} onChange={(event) => updateTemplate({ templateName: event.target.value })} />
            </Descriptions.Item>
            <Descriptions.Item label="商品タイプ">
              <Input aria-label="商品タイプ" value={draft.template.productType ?? ''} onChange={(event) => updateTemplate({ productType: event.target.value })} />
            </Descriptions.Item>
            <Descriptions.Item label="版">
              <Input aria-label="版" value={draft.template.versionNo} onChange={(event) => updateTemplate({ versionNo: event.target.value })} />
            </Descriptions.Item>
            <Descriptions.Item label="状態">
              <Tag color={statusColor(draft.template.status)}>{draft.template.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="公開範囲">
              <Select aria-label="公開範囲" value={draft.template.visibility} options={visibilityOptions} onChange={(value) => updateTemplate({ visibility: value })} />
            </Descriptions.Item>
            <Descriptions.Item label="owner">{text(draft.template.ownerUserId)}</Descriptions.Item>
          </Descriptions>
        </Space>
      </div>
      <Tabs
        activeKey={activeTemplateKey}
        items={templateTabs}
        onChange={(key) => {
          const sheet = costTemplateSheet?.id === Number(key) ? costTemplateSheet : undefined;
          setActiveSheetId(sheet?.id);
          setSelectedCellId(sheet?.cells[0]?.id);
        }}
      />
    </Space>
  );
}
