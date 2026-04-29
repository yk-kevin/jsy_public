import { ArrowLeftOutlined, EditOutlined, UploadOutlined } from '@ant-design/icons';
import type { GridTemplate, GridTemplateCell, GridTemplateDetail, GridTemplateOutputMapping, GridTemplateRow, GridTemplateSheet, UpdateGridTemplateInput } from '@tcp/api-client';
import type { TableColumnsType } from 'antd';
import { Alert, Button, Card, Descriptions, Empty, Input, Modal, Select, Space, Spin, Switch, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { can, currentUser } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

const blank = '-';
const cellRoleOptions = ['input', 'formula', 'fixed'].map((value) => ({ value, label: value }));
const sheetRoleOptions = ['cost_quantity', 'helper_calculator', 'quote'].map((value) => ({ value, label: value }));
const valueTypeOptions = ['text', 'number', 'money', 'percent', 'date'].map((value) => ({ value, label: value }));
const visibilityOptions = ['PRIVATE', 'PUBLIC'].map((value) => ({ value, label: value }));
const manualRuleValue = '__MANUAL__';
const customRuleValue = '__CUSTOM__';
const calculationRuleOptions = [
  { value: manualRuleValue, label: '手入力 / 固定値' },
  { value: '=L8*L9', label: '数量 = 柄数 × 各数量' },
  { value: '=AC13*AF13', label: '金額 = 発注数量 × 単価' },
  { value: '=L10+(L8*20)', label: '発注数量 = 数量 + 予備数' },
  { value: '=SUM(AH13:AI42)', label: '合計 = 明細金額合算' },
  { value: '=(Y1-AJ43)/Y1', label: '利益率 = (売上 - 原価) ÷ 売上' }
];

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

function cellDisplayValue(cell?: GridTemplateCell) {
  if (!cell) {
    return blank;
  }
  if (cell.defaultValue) {
    return cell.defaultValue;
  }
  if (cell.formulaText) {
    return '自動計算';
  }
  return blank;
}

function summaryValue(sheet: GridTemplateSheet, cellRef: string) {
  return cellDisplayValue(sheet.cells.find((cell) => cell.cellRef === cellRef));
}

function selectedCalculationRule(formulaText?: string) {
  if (!formulaText) {
    return manualRuleValue;
  }
  return calculationRuleOptions.some((option) => option.value === formulaText) ? formulaText : customRuleValue;
}

function cloneDetail(detail: GridTemplateDetail): GridTemplateDetail {
  return JSON.parse(JSON.stringify(detail)) as GridTemplateDetail;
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
        rowNo: row.rowNo,
        label: row.label
      })),
      columns: sheet.columns.map((column) => ({
        id: column.id,
        label: column.label,
        valueType: column.valueType
      })),
      cells: sheet.cells.map((cell) => ({
        id: cell.id,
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

export function CostGridTemplateMasterPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<GridTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [publishingId, setPublishingId] = useState<number>();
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
      title: '操作',
      key: 'actions',
      fixed: 'right',
      width: 180,
      render: (_, record) => (
        <Space>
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
  const [activeSheetId, setActiveSheetId] = useState<number | undefined>(() => detail.sheets[0]?.id);
  const [selectedCellId, setSelectedCellId] = useState<number | undefined>(() => detail.sheets[0]?.cells[0]?.id);

  useEffect(() => {
    const next = cloneDetail(detail);
    setDraft(next);
    setActiveSheetId(next.sheets[0]?.id);
    setSelectedCellId(next.sheets[0]?.cells[0]?.id);
  }, [detail]);

  const updateTemplate = (patch: Partial<GridTemplate>) => {
    setDraft((current) => ({ ...current, template: { ...current.template, ...patch } }));
  };

  const updateSheet = (sheetId: number, patch: Partial<GridTemplateSheet>) => {
    setDraft((current) => ({
      ...current,
      sheets: current.sheets.map((sheet) => (sheet.id === sheetId ? { ...sheet, ...patch } : sheet))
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

  const updateMapping = (mappingId: number, patch: Partial<GridTemplateOutputMapping>) => {
    setDraft((current) => ({
      ...current,
      mappings: (current.mappings ?? []).map((mapping) => (mapping.mappingId === mappingId ? { ...mapping, ...patch } : mapping))
    }));
  };

  const mappingColumns: TableColumnsType<GridTemplateOutputMapping> = [
    {
      title: 'target scope',
      dataIndex: 'targetScope',
      width: 190,
      render: (_, mapping) => <Input value={mapping.targetScope} onChange={(event) => updateMapping(mapping.mappingId, { targetScope: event.target.value })} />
    },
    {
      title: 'target field',
      dataIndex: 'targetField',
      width: 170,
      render: (_, mapping) => <Input value={mapping.targetField} onChange={(event) => updateMapping(mapping.mappingId, { targetField: event.target.value })} />
    },
    {
      title: 'source sheet',
      dataIndex: 'sourceSheetName',
      width: 180,
      render: (_, mapping) => <Input value={mapping.sourceSheetName ?? ''} onChange={(event) => updateMapping(mapping.mappingId, { sourceSheetName: event.target.value })} />
    },
    {
      title: 'source cell',
      dataIndex: 'sourceCellRef',
      width: 150,
      render: (_, mapping) => <Input value={mapping.sourceCellRef} onChange={(event) => updateMapping(mapping.mappingId, { sourceCellRef: event.target.value })} />
    },
    {
      title: 'value type',
      dataIndex: 'valueType',
      width: 150,
      render: (_, mapping) => <Select value={mapping.valueType} options={valueTypeOptions} onChange={(value) => updateMapping(mapping.mappingId, { valueType: value })} />
    },
    {
      title: 'sensitive',
      dataIndex: 'sensitive',
      width: 110,
      render: (_, mapping) => <Switch checked={mapping.sensitive} onChange={(checked) => updateMapping(mapping.mappingId, { sensitive: checked })} />
    }
  ];

  const buildExcelColumns = (sheet: GridTemplateSheet): TableColumnsType<GridTemplateRow> => {
    const cellMap = new Map(sheet.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]));
    return [
      {
        title: '項目',
        dataIndex: 'label',
        fixed: 'left',
        width: 170,
        render: (_, row) => <strong>{row.label}</strong>
      },
      ...sheet.columns.map((column) => ({
        title: column.label,
        dataIndex: column.columnKey,
        width: 160,
        render: (_: unknown, row: GridTemplateRow) => {
          const cell = cellMap.get(`${row.rowKey}:${column.columnKey}`);
          if (!cell) {
            return <span className="grid-empty-cell">—</span>;
          }
          const active = selectedCellId === cell.id;
          const display = cellDisplayValue(cell);
          return (
            <button type="button" className={active ? 'template-sheet-cell template-sheet-cell-active' : 'template-sheet-cell'} onClick={() => setSelectedCellId(cell.id)}>
              <span>{display}</span>
              {cell.formulaText ? <small>計算</small> : null}
            </button>
          );
        }
      }))
    ];
  };

  const renderSheet = (sheet: GridTemplateSheet) => {
    const selectedCell = sheet.cells.find((cell) => cell.id === selectedCellId);
    const selectedRow = sheet.rows.find((row) => row.rowKey === selectedCell?.rowKey);
    const selectedColumn = sheet.columns.find((column) => column.columnKey === selectedCell?.columnKey);
    const selectedRule = selectedCalculationRule(selectedCell?.formulaText);
    const selectedRuleOptions =
      selectedRule === customRuleValue ? [{ value: customRuleValue, label: '既存ルール（移行中）' }, ...calculationRuleOptions] : calculationRuleOptions;
    const scrollX = Math.max(920, sheet.columns.length * 160 + 170);
    return (
      <div className="template-sheet-view">
        <div className="template-sheet-summary">
          <div>
            <span>売価</span>
            <strong>{summaryValue(sheet, 'L1')}</strong>
          </div>
          <div>
            <span>別途費用</span>
            <strong>{summaryValue(sheet, 'R1')}</strong>
          </div>
          <div>
            <span>売上合計金額</span>
            <strong>{summaryValue(sheet, 'Y1')}</strong>
          </div>
          <div>
            <span>利益率</span>
            <strong>{summaryValue(sheet, 'AH1')}</strong>
          </div>
          <div>
            <span>通貨レート</span>
            <strong>{summaryValue(sheet, 'AR1')}</strong>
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
              <Select value={sheet.sheetRole} options={sheetRoleOptions} onChange={(value) => updateSheet(sheet.id, { sheetRole: value })} />
            </label>
            <div>
              <span>行数</span>
              <strong>{sheet.rows.length}</strong>
            </div>
            <div>
              <span>項目数</span>
              <strong>{sheet.cells.length}</strong>
            </div>
          </div>
        </Card>
        <Card className="qf-card template-rule-card" size="small" title="計算ルール">
          {selectedCell ? (
            <div className="template-rule-grid">
              <div className="template-rule-target">
                <span>対象項目</span>
                <strong>
                  {text(selectedRow?.label)} / {text(selectedColumn?.label)}
                </strong>
              </div>
              <Select value={selectedCell.cellRole} options={cellRoleOptions} onChange={(value) => updateCell(sheet.id, selectedCell.id, { cellRole: value })} />
              <Select value={selectedCell.valueType} options={valueTypeOptions} onChange={(value) => updateCell(sheet.id, selectedCell.id, { valueType: value })} />
              <Input aria-label="初期値" value={selectedCell.defaultValue ?? ''} placeholder="初期値" onChange={(event) => updateCell(sheet.id, selectedCell.id, { defaultValue: event.target.value })} />
              <Select
                aria-label="計算ルール"
                value={selectedRule}
                options={selectedRuleOptions}
                onChange={(value) => {
                  if (value === customRuleValue) {
                    return;
                  }
                  updateCell(sheet.id, selectedCell.id, { formulaText: value === manualRuleValue ? '' : value });
                }}
              />
              <Space>
                <span>editable</span>
                <Switch checked={selectedCell.editable} onChange={(checked) => updateCell(sheet.id, selectedCell.id, { editable: checked })} />
                <span>sensitive</span>
                <Switch checked={selectedCell.sensitive} onChange={(checked) => updateCell(sheet.id, selectedCell.id, { sensitive: checked })} />
              </Space>
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="編集するセルを選択してください" />
          )}
        </Card>
        <Table<GridTemplateRow>
          className="template-cost-sheet-table"
          rowKey="rowKey"
          columns={buildExcelColumns(sheet)}
          dataSource={sheet.rows}
          pagination={false}
          size="small"
          scroll={{ x: scrollX }}
          bordered
        />
      </div>
    );
  };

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
        activeKey={activeSheetId ? String(activeSheetId) : 'output-mappings'}
        items={[
          ...draft.sheets.map((sheet) => ({
            key: String(sheet.id),
            label: `${sheet.sheetName} (${sheet.sheetRole})`,
            children: renderSheet(sheet)
          })),
          {
            key: 'output-mappings',
            label: '输出映射',
            children: (draft.mappings ?? []).length ? (
              <Table rowKey="mappingId" size="small" columns={mappingColumns} dataSource={draft.mappings ?? []} pagination={false} scroll={{ x: 950 }} />
            ) : (
              <Empty description="输出映射がありません" />
            )
          }
        ]}
        onChange={(key) => {
          if (key === 'output-mappings') {
            setActiveSheetId(undefined);
            return;
          }
          const sheet = draft.sheets.find((item) => item.id === Number(key));
          setActiveSheetId(sheet?.id);
          setSelectedCellId(sheet?.cells[0]?.id);
        }}
      />
    </Space>
  );
}
