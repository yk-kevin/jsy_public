import {
  CheckCircleOutlined,
  CopyOutlined,
  DeleteOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  InboxOutlined,
  PlusOutlined,
  SaveOutlined,
  SyncOutlined
} from '@ant-design/icons';
import type { BusinessFile, CaseCostWorkbook, CostRow, CostSheet, EstimateDetail, GridCell, GridRow, GridSheet, GridTemplate, GridWorkbook, PlatformFactory, PlatformMaterial, PlatformPart, PlatformProcess, PlatformSupplierPrice, QuoteDocumentDraft, QuoteVersion } from '@tcp/api-client';
import type { MenuProps, TableColumnsType } from 'antd';
import { Alert, Button, Card, Collapse, Descriptions, Dropdown, Empty, Form, Input, InputNumber, Modal, Select, Space, Spin, Table, Tabs, Tag, Upload, message } from 'antd';
import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { can, currentUser, roleOf } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

const numberFormatter = new Intl.NumberFormat('ja-JP');
const yenFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0
});
const decimalYenFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const { Dragger } = Upload;
const deliveryDocumentOptions = ['仮納品書', '指定仮納品書', '指定納品書'].map((value) => ({ value, label: value }));
const packagingAttachmentFileType = 'packaging_spec_attachment';
const contentAttachmentFileType = 'set_content_pattern_attachment';

type LoadingAction =
  | 'load'
  | 'draft'
  | 'syncRules'
  | 'sheetSave'
  | 'sheetExport'
  | 'copy'
  | 'grid'
  | 'gridSave'
  | 'round';

type EditableCostRowField = keyof Pick<CostRow, 'orderQuantity' | 'unitCost' | 'partId' | 'part' | 'materialId' | 'material' | 'size' | 'printColor' | 'processId' | 'process' | 'supplierId' | 'supplier' | 'supplierPriceId' | 'note'>;

function displayValue(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  return String(value);
}

function normalizeNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const numeric = Number(String(value).replaceAll(',', ''));
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : undefined;
}

function statusColor(status?: string) {
  if (status === '計算完了' || status === 'saved') {
    return 'success';
  }
  if (status === '確認待ち') {
    return 'warning';
  }
  if (status === '編集中') {
    return 'warning';
  }
  if (status === '未計算') {
    return 'default';
  }
  return 'processing';
}

function rowText(value: string | undefined) {
  return value ?? '';
}

function defaultGridSheetName(workbook: GridWorkbook, sourceSheetName?: string) {
  if (sourceSheetName && workbook.sheets.some((sheet) => sheet.sheetName === sourceSheetName)) {
    return sourceSheetName;
  }
  return workbook.sheets.find((sheet) => sheet.sheetRole === 'cost_quantity')?.sheetName ?? workbook.sheets[0]?.sheetName;
}

function isCostQuantitySheet(sheet?: GridSheet) {
  return sheet?.sheetRole === 'cost_quantity';
}

const caseTemplateSheetRoles = new Set(['spec_template', 'style_detail_template', 'content_template']);

function isCaseTemplateSheet(sheet?: GridSheet) {
  return Boolean(sheet && caseTemplateSheetRoles.has(sheet.sheetRole));
}

function isStyleDetailTemplateSheet(sheet?: GridSheet) {
  return sheet?.sheetRole === 'style_detail_template';
}

function isDocumentCaseTemplateSheet(sheet?: GridSheet) {
  return sheet?.sheetRole === 'spec_template' || sheet?.sheetRole === 'content_template';
}

function caseTemplateSheetLabel(sheet?: GridSheet) {
  if (sheet?.sheetRole === 'spec_template') return '仕様書';
  if (sheet?.sheetRole === 'style_detail_template') return '按款式明細 / 数量';
  if (sheet?.sheetRole === 'content_template') return 'セット内容 / 図柄';
  return displayValue(sheet?.sheetName);
}

function formatQuoteVersionNo(versionNo?: string) {
  return versionNo ? versionNo.toUpperCase() : '—';
}

function templateStatusLabel(status?: string) {
  if (status === 'PUBLISHED') return '公開中';
  if (status === 'DRAFT') return '草稿';
  return displayValue(status);
}

function gridTemplateOptionLabel(template: GridTemplate) {
  const templateVersionNo = template.versionNo ? template.versionNo.replace(/^v/i, '') : '—';
  return `${template.templateName}（テンプレート版 ${templateVersionNo} / ${templateStatusLabel(template.status)}）`;
}

function quantitySheetLabel(sheetName?: string) {
  if (!sheetName) return '—';
  const quantity = Number(sheetName);
  return Number.isFinite(quantity) ? numberFormatter.format(quantity) : sheetName;
}

function gridSheetDisplayName(sheet?: GridSheet, fallbackSheetName?: string) {
  const sheetName = sheet?.sheetName ?? fallbackSheetName;
  if (sheet?.sheetRole === 'cost_quantity') {
    return `数量 ${quantitySheetLabel(sheetName)}`;
  }
  if (sheet?.sheetRole === 'helper_calculator') {
    return sheetName ? `補助計算（${sheetName}）` : '補助計算';
  }
  if (isCaseTemplateSheet(sheet)) {
    return caseTemplateSheetLabel(sheet);
  }
  if (sheet?.sheetRole === 'quote') {
    return '御見積書';
  }
  return displayValue(sheetName);
}

function gridRuleLabel(sheet?: GridSheet) {
  if (sheet?.sheetRole === 'cost_quantity') return '原価計算ルール';
  if (sheet?.sheetRole === 'helper_calculator') return '補助計算ルール';
  if (isCaseTemplateSheet(sheet)) return '案件テンプレート';
  if (sheet?.sheetRole === 'quote') return '御見積書出力';
  return '—';
}

function quotePreviewRoute(caseNo: string | undefined, quoteVersionId?: number) {
  const query = quoteVersionId ? `?quoteVersionId=${quoteVersionId}` : '';
  return `/estimates/${caseNo ?? ''}/quote-preview${query}`;
}

export function EstimateCalculationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState<number>();
  const [detail, setDetail] = useState<EstimateDetail>();
  const [workbook, setWorkbook] = useState<CaseCostWorkbook>();
  const [gridTemplates, setGridTemplates] = useState<GridTemplate[]>([]);
  const [quoteVersions, setQuoteVersions] = useState<QuoteVersion[]>([]);
  const [activeQuoteVersionId, setActiveQuoteVersionId] = useState<number>();
  const [selectedGridTemplateId, setSelectedGridTemplateId] = useState<number>();
  const [gridWorkbook, setGridWorkbook] = useState<GridWorkbook>();
  const [quoteDraft, setQuoteDraft] = useState<QuoteDocumentDraft>();
  const [selectedGridSheetName, setSelectedGridSheetName] = useState<string>();
  const [selectedGridCell, setSelectedGridCell] = useState<GridCell>();
  const [activeSheetKeys, setActiveSheetKeys] = useState<string[]>([]);
  const [invalidCells, setInvalidCells] = useState<Record<string, boolean>>({});
  const [loadingAction, setLoadingAction] = useState<LoadingAction>();
  const [error, setError] = useState('');
  const [workbookNotice, setWorkbookNotice] = useState('');
  const [parts, setParts] = useState<PlatformPart[]>([]);
  const [materials, setMaterials] = useState<PlatformMaterial[]>([]);
  const [processes, setProcesses] = useState<PlatformProcess[]>([]);
  const [suppliers, setSuppliers] = useState<PlatformFactory[]>([]);
  const [supplierPrices, setSupplierPrices] = useState<PlatformSupplierPrice[]>([]);
  const [quickMaster, setQuickMaster] = useState<{ kind: 'part' | 'material' | 'process' | 'supplierPrice'; sheetId: number; rowId: number }>();
  const [quickMasterForm] = Form.useForm();

  const user = currentUser();
  const role = roleOf(user);
  const canOpenPage = role !== 'PREPRESS' && role !== 'FACTORY';
  const canViewCosts = can('viewSensitiveCosts', user);
  const hasInvalidCell = Object.values(invalidCells).some(Boolean);
  const sheets = workbook?.sheets ?? [];
  const selectedQuoteVersion = quoteVersions.find((version) => version.quoteVersionId === activeQuoteVersionId) ?? detail?.currentVersion;
  const selectedGridTemplate = gridTemplates.find((template) => template.templateVersionId === gridWorkbook?.templateVersionId);
  const selectedGridTemplateForCreation = gridTemplates.find((template) => template.templateVersionId === selectedGridTemplateId);
  const latestVersionDocument = detail?.quoteDocuments.find((document) => document.quoteVersionId === activeQuoteVersionId);
  const selectedGridSheet = gridWorkbook?.sheets.find((sheet) => sheet.sheetName === selectedGridSheetName);

  const applyCostWorkbookState = (next: CaseCostWorkbook, preferredOpenKeys = activeSheetKeys) => {
    setWorkbook(next);
    setWorkbookNotice('');
    const availableKeys = new Set(next.sheets.map((sheet) => String(sheet.id)));
    const stillOpen = preferredOpenKeys.filter((key) => availableKeys.has(key));
    const defaultSheet = next.sheets.find((sheet) => sheet.recommended) ?? next.sheets[0];
    setActiveSheetKeys(stillOpen.length ? stillOpen : defaultSheet ? [String(defaultSheet.id)] : []);
  };

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!id) {
        setError('案件番号が指定されていません。');
        return;
      }
      setLoadingAction('load');
      setError('');
      setWorkbookNotice('');
      try {
        const caseRecord = await platformClient.getCaseByNo(id);
        const [loadedDetail, gridTemplateOptions, loadedQuoteVersions, loadedQuoteDraft] = await Promise.all([
          platformClient.getEstimateDetail(caseRecord.caseId),
          platformClient.listCostGridTemplates(),
          platformClient.listQuoteVersions(caseRecord.caseId),
          platformClient.getQuoteDocumentDraft(caseRecord.caseId)
        ]);
        if (!mounted) {
          return;
        }
        setCaseId(caseRecord.caseId);
        setDetail(loadedDetail);
        setGridTemplates(gridTemplateOptions);
        setQuoteVersions(loadedQuoteVersions);
        setQuoteDraft(loadedQuoteDraft);
        const defaultGridTemplate = gridTemplateOptions.find((template) => template.status === 'PUBLISHED') ?? gridTemplateOptions[0];
        setSelectedGridTemplateId((current) => current ?? defaultGridTemplate?.templateVersionId);
        const currentQuoteVersion = loadedQuoteVersions.find((version) => version.status === '現行') ?? loadedQuoteVersions[0] ?? loadedDetail.currentVersion;
        setActiveQuoteVersionId(currentQuoteVersion?.quoteVersionId);
        if (currentQuoteVersion) {
          try {
            const loadedGridWorkbook = await platformClient.getGridWorkbookByVersion(caseRecord.caseId, currentQuoteVersion.quoteVersionId);
            if (mounted) {
              setGridWorkbook(loadedGridWorkbook);
              setSelectedGridSheetName(defaultGridSheetName(loadedGridWorkbook, loadedQuoteDraft.sourceGridSheetName));
              setSelectedGridCell(undefined);
            }
          } catch {
            if (mounted) {
              setGridWorkbook(undefined);
              setSelectedGridSheetName(undefined);
              setSelectedGridCell(undefined);
            }
          }
        }

        setWorkbook(undefined);
        setWorkbookNotice('');
        setActiveSheetKeys([]);
      } catch (caught) {
        if (!mounted) {
          return;
        }
        setError(caught instanceof Error ? caught.message : '概算見積データの取得に失敗しました。');
        setCaseId(undefined);
        setDetail(undefined);
        setWorkbook(undefined);
        setQuoteDraft(undefined);
        setActiveSheetKeys([]);
      } finally {
        if (mounted) {
          setLoadingAction(undefined);
        }
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [id]);

  async function loadCostMasters() {
    const [partRows, materialRows, processRows, supplierRows, priceRows] = await Promise.all([
      platformClient.listParts(),
      platformClient.listMaterials(),
      platformClient.listProcesses(),
      platformClient.listFactories(),
      platformClient.listSupplierPrices()
    ]);
    setParts(partRows.filter((item) => item.status === 'ACTIVE'));
    setMaterials(materialRows.filter((item) => item.status === 'ACTIVE'));
    setProcesses(processRows.filter((item) => item.status === 'ACTIVE'));
    setSuppliers(supplierRows.filter((item) => item.status === 'ACTIVE'));
    setSupplierPrices(priceRows.filter((item) => item.status === 'ACTIVE'));
  }

  useEffect(() => {
    void loadCostMasters().catch(() => undefined);
  }, []);

  const runAction = async (action: LoadingAction, task: () => Promise<void>, success: string, failure: string) => {
    setLoadingAction(action);
    try {
      await task();
      message.success(success);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : failure);
    } finally {
      setLoadingAction(undefined);
    }
  };

  const loadGridWorkbookForVersion = async (versionId: number) => {
    if (!caseId) {
      return;
    }
    setActiveQuoteVersionId(versionId);
    setSelectedGridCell(undefined);
    setLoadingAction('grid');
    try {
      const [next, nextDraft] = await Promise.all([
        platformClient.getGridWorkbookByVersion(caseId, versionId),
        platformClient.getQuoteDocumentDraftByVersion(caseId, versionId)
      ]);
      setGridWorkbook(next);
      setQuoteDraft(nextDraft);
      setSelectedGridSheetName(defaultGridSheetName(next, nextDraft.sourceGridSheetName));
    } catch {
      setGridWorkbook(undefined);
      setSelectedGridSheetName(undefined);
      try {
        setQuoteDraft(await platformClient.getQuoteDocumentDraftByVersion(caseId, versionId));
      } catch {
        setQuoteDraft(undefined);
      }
    } finally {
      setLoadingAction(undefined);
    }
  };

  const createGridWorkbook = async () => {
    await runAction(
      'grid',
      async () => {
        if (!caseId || !activeQuoteVersionId || !selectedGridTemplateId) {
          throw new Error('テンプレートまたは見積ラウンドが選択されていません。');
        }
        const created = await platformClient.createGridWorkbook(caseId, activeQuoteVersionId, { templateVersionId: selectedGridTemplateId });
        setGridWorkbook(created);
        setSelectedGridSheetName(defaultGridSheetName(created, quoteDraft?.sourceGridSheetName));
        setSelectedGridCell(undefined);
        if (workbook && canViewCosts) {
          const nextWorkbook = await platformClient.recalculateCaseCostWorkbook(workbook.id, { templateId: workbook.templateId });
          applyCostWorkbookState(nextWorkbook);
        }
      },
      '計算グリッドを作成しました',
      '計算グリッドの作成に失敗しました'
    );
  };

  const selectGridCell = (cell: GridCell) => {
    setSelectedGridCell(cell);
  };

  const saveGridCellValue = async (
    sheetName: string,
    cell: GridCell,
    draft: { rawValue?: string; formulaText?: string }
  ) => {
    if (!gridWorkbook) {
      return;
    }
    setLoadingAction('gridSave');
    try {
      const updated = await platformClient.updateGridWorkbookCells(gridWorkbook.id, [
        {
          sheetName,
          cellRef: cell.cellRef,
          rawValue: draft.rawValue,
          formulaText: draft.formulaText
        }
      ]);
      setGridWorkbook(updated);
      const sheet = updated.sheets.find((item) => item.sheetName === sheetName) ?? updated.sheets[0];
      const nextCell = sheet?.cells.find((item) => item.cellRef === cell.cellRef);
      if (sheet) {
        setSelectedGridSheetName(sheet.sheetName);
      }
      if (selectedGridCell?.id === cell.id && nextCell) {
        selectGridCell(nextCell);
      }
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'セルの保存に失敗しました');
    } finally {
      setLoadingAction(undefined);
    }
  };

  const addGridWorkbookRow = async (sheetName: string) => {
    if (!gridWorkbook) {
      return;
    }
    setLoadingAction('gridSave');
    try {
      const updated = await platformClient.addGridWorkbookRow(gridWorkbook.id, { sheetName });
      setGridWorkbook(updated);
      const sheet = updated.sheets.find((item) => item.sheetName === sheetName) ?? updated.sheets[0];
      const row = sheet?.rows[sheet.rows.length - 1];
      const nextCell = row ? sheet?.cells.find((cell) => cell.rowKey === row.rowKey && cell.editable) : undefined;
      if (sheet) {
        setSelectedGridSheetName(sheet.sheetName);
      }
      if (nextCell) {
        selectGridCell(nextCell);
      }
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '明細行の追加に失敗しました');
    } finally {
      setLoadingAction(undefined);
    }
  };

  const deleteGridWorkbookRow = async (sheetName: string, rowKey: string) => {
    if (!gridWorkbook) {
      return;
    }
    setLoadingAction('gridSave');
    try {
      const updated = await platformClient.deleteGridWorkbookRow(gridWorkbook.id, { sheetName, rowKey });
      setGridWorkbook(updated);
      const sheet = updated.sheets.find((item) => item.sheetName === sheetName) ?? updated.sheets[0];
      if (sheet) {
        setSelectedGridSheetName(sheet.sheetName);
      }
      if (selectedGridCell?.rowKey === rowKey) {
        setSelectedGridCell(undefined);
      }
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '明細行の削除に失敗しました');
    } finally {
      setLoadingAction(undefined);
    }
  };

  const requireWorkbook = () => {
    if (!workbook) {
      throw new Error('原価計算データがありません。');
    }
    return workbook;
  };

  const saveWorkbook = async () => {
    await runAction(
      'draft',
      async () => {
        const saved = await platformClient.saveCaseCostWorkbook(requireWorkbook());
        setWorkbook(saved);
      },
      '下書きを保存しました',
      '下書き保存に失敗しました'
    );
  };

  const exportWorkbook = async (sheetId: number) => {
    await runAction(
      'sheetExport',
      async () => {
        await platformClient.exportCaseCostExcel(requireWorkbook().id, sheetId);
      },
      'Excelを出力しました',
      'Excel出力に失敗しました'
    );
  };

  const syncCostRules = async () => {
    await runAction(
      'syncRules',
      async () => {
        const current = requireWorkbook();
        const next = await platformClient.recalculateCaseCostWorkbook(current.id, { templateId: current.templateId });
        applyCostWorkbookState(next);
      },
      '計算ルールを同期しました',
      '計算ルールの同期に失敗しました'
    );
  };

  const updateCell = async (sheetId: number, rowId: number, field: EditableCostRowField, rawValue: string | number) => {
    const cellKey = `${sheetId}:${rowId}:${field}`;
    if (field === 'orderQuantity' || field === 'unitCost') {
      const numeric = normalizeNumber(rawValue);
      if (numeric === undefined) {
        setInvalidCells((current) => ({ ...current, [cellKey]: true }));
        message.error('0以上の数値を入力してください。');
        return;
      }
      setInvalidCells((current) => ({ ...current, [cellKey]: false }));
      const next = await platformClient.updateCostSheetCell(sheetId, rowId, { field, value: numeric });
      setWorkbook(next);
      return;
    }
    const next = await platformClient.updateCostSheetCell(sheetId, rowId, { field, value: String(rawValue) });
    setWorkbook(next);
  };

  const updateMasterSelection = async (
    sheetId: number,
    rowId: number,
    idField: EditableCostRowField,
    idValue: number,
    textField: EditableCostRowField,
    textValue: string
  ) => {
    const withId = await platformClient.updateCostSheetCell(sheetId, rowId, { field: idField, value: idValue });
    setWorkbook(withId);
    const withText = await platformClient.updateCostSheetCell(sheetId, rowId, { field: textField, value: textValue });
    setWorkbook(withText);
  };

  const saveQuickMaster = async () => {
    if (!quickMaster) return;
    const values = quickMasterForm.getFieldsValue();
    try {
      if (quickMaster.kind === 'part') {
        const created = await platformClient.createPart({ partName: values.name, status: 'ACTIVE' });
        await loadCostMasters();
        await updateMasterSelection(quickMaster.sheetId, quickMaster.rowId, 'partId', created.partId, 'part', created.partName);
      }
      if (quickMaster.kind === 'material') {
        const created = await platformClient.createMaterial({ materialName: values.name, materialCategory: values.category, defaultUnit: values.unit, status: 'ACTIVE' });
        await loadCostMasters();
        await updateMasterSelection(quickMaster.sheetId, quickMaster.rowId, 'materialId', created.materialId, 'material', created.materialName);
      }
      if (quickMaster.kind === 'process') {
        const created = await platformClient.createProcess({ processName: values.name, processCategory: values.category, defaultUnit: values.unit, status: 'ACTIVE' });
        await loadCostMasters();
        await updateMasterSelection(quickMaster.sheetId, quickMaster.rowId, 'processId', created.processId, 'process', created.processName);
      }
      if (quickMaster.kind === 'supplierPrice') {
        const created = await platformClient.createSupplierPrice({
          supplierId: values.supplierId,
          partId: values.partId,
          materialId: values.materialId,
          processId: values.processId,
          unit: values.unit,
          unitPrice: values.unitPrice,
          currency: values.currency,
          validFrom: values.validFrom,
          status: 'ACTIVE'
        });
        await loadCostMasters();
        const next = await platformClient.updateCostSheetCell(quickMaster.sheetId, quickMaster.rowId, { field: 'supplierPriceId', value: created.supplierPriceId });
        setWorkbook(next);
      }
      quickMasterForm.resetFields();
      setQuickMaster(undefined);
      message.success('マスタを保存して行へ反映しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'マスタ保存に失敗しました');
    }
  };

  const saveSheet = async (sheet: CostSheet) => {
    await runAction(
      'sheetSave',
      async () => {
        const saved = await platformClient.saveCaseCostWorkbook(requireWorkbook());
        setWorkbook(saved);
      },
      `${numberFormatter.format(sheet.quantity)} の原価計算を保存しました`,
      '数量シートの保存に失敗しました'
    );
  };

  const copySheet = async (target: CostSheet, sourceId: number) => {
    await runAction(
      'copy',
      async () => {
        const next = await platformClient.copyCostSheet(target.id, sourceId);
        setWorkbook(next);
      },
      '他の数量からコピーしました',
      '数量シートのコピーに失敗しました'
    );
  };

  const tableColumns = (sheet: CostSheet): TableColumnsType<CostRow> => [
    {
      title: '部材',
      dataIndex: 'part',
      width: 128,
      render: (_value, row) => (
        <Space.Compact className="cost-master-cell">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            value={row.partId}
            placeholder={row.part || '部材'}
            options={parts.map((part) => ({ value: part.partId, label: part.partName }))}
            onChange={(value?: number) => {
              const part = parts.find((item) => item.partId === value);
              if (value && part) void updateMasterSelection(sheet.id, row.id, 'partId', value, 'part', part.partName);
            }}
          />
          <Button onClick={() => setQuickMaster({ kind: 'part', sheetId: sheet.id, rowId: row.id })}>＋</Button>
        </Space.Compact>
      )
    },
    {
      title: '材料',
      dataIndex: 'material',
      width: 220,
      render: (_value, row) => (
        <Space.Compact className="cost-master-cell">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            value={row.materialId}
            placeholder={row.material || '材料'}
            options={materials.map((material) => ({ value: material.materialId, label: material.materialName }))}
            onChange={(value?: number) => {
              const material = materials.find((item) => item.materialId === value);
              if (value && material) void updateMasterSelection(sheet.id, row.id, 'materialId', value, 'material', material.materialName);
            }}
          />
          <Button onClick={() => setQuickMaster({ kind: 'material', sheetId: sheet.id, rowId: row.id })}>＋</Button>
        </Space.Compact>
      )
    },
    {
      title: 'サイズ',
      dataIndex: 'size',
      width: 130,
      render: (value, row) => (
        <Input className="cost-sheet-input" value={rowText(value)} placeholder="—" onChange={(event) => void updateCell(sheet.id, row.id, 'size', event.target.value)} />
      )
    },
    {
      title: '印刷色',
      dataIndex: 'printColor',
      width: 190,
      render: (value, row) => (
        <Input className="cost-sheet-input" value={rowText(value)} placeholder="—" onChange={(event) => void updateCell(sheet.id, row.id, 'printColor', event.target.value)} />
      )
    },
    {
      title: '加工',
      dataIndex: 'process',
      width: 150,
      render: (_value, row) => (
        <Space.Compact className="cost-master-cell">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            value={row.processId}
            placeholder={row.process || '加工'}
            options={processes.map((process) => ({ value: process.processId, label: process.processName }))}
            onChange={(value?: number) => {
              const process = processes.find((item) => item.processId === value);
              if (value && process) void updateMasterSelection(sheet.id, row.id, 'processId', value, 'process', process.processName);
            }}
          />
          <Button onClick={() => setQuickMaster({ kind: 'process', sheetId: sheet.id, rowId: row.id })}>＋</Button>
        </Space.Compact>
      )
    },
    {
      title: '加工先',
      dataIndex: 'supplier',
      width: 230,
      render: (_value, row) => (
        <Space.Compact className="cost-master-cell">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            value={row.supplierPriceId}
            placeholder={row.supplier || '供应商単価'}
            options={supplierPrices.map((price) => ({
              value: price.supplierPriceId,
              label: `${price.supplierName} / ${price.partName ?? price.materialName ?? price.processName ?? '単価'} / ${Number(price.unitPrice).toLocaleString()}`
            }))}
            onChange={(value?: number) => {
              if (value) void updateCell(sheet.id, row.id, 'supplierPriceId', value);
            }}
          />
          <Button onClick={() => setQuickMaster({ kind: 'supplierPrice', sheetId: sheet.id, rowId: row.id })}>＋</Button>
        </Space.Compact>
      )
    },
    {
      title: '発注数量',
      dataIndex: 'orderQuantity',
      align: 'right',
      width: 130,
      render: (value, row) => {
        const cellKey = `${sheet.id}:${row.id}:orderQuantity`;
        return (
          <Input
            className={invalidCells[cellKey] ? 'cost-sheet-input cost-sheet-input-error' : 'cost-sheet-input'}
            value={String(value ?? '')}
            inputMode="decimal"
            onChange={(event) => void updateCell(sheet.id, row.id, 'orderQuantity', event.target.value)}
          />
        );
      }
    },
    {
      title: '単価',
      dataIndex: 'unitCost',
      align: 'right',
      width: 120,
      render: (value, row) => {
        const cellKey = `${sheet.id}:${row.id}:unitCost`;
        return (
          <Input
            className={invalidCells[cellKey] ? 'cost-sheet-input cost-sheet-input-error' : 'cost-sheet-input'}
            value={String(value ?? '')}
            inputMode="decimal"
            onChange={(event) => void updateCell(sheet.id, row.id, 'unitCost', event.target.value)}
          />
        );
      }
    },
    {
      title: '金額',
      dataIndex: 'amount',
      align: 'right',
      width: 140,
      render: (value) => <strong>{yenFormatter.format(Number(value ?? 0))}</strong>
    },
    {
      title: '備考',
      dataIndex: 'note',
      width: 160,
      render: (value, row) => (
        <Input className="cost-sheet-input" value={rowText(value)} placeholder="—" onChange={(event) => void updateCell(sheet.id, row.id, 'note', event.target.value)} />
      )
    }
  ];

  const quantityItems = useMemo(
    () =>
      sheets.map((sheet) => ({
        key: String(sheet.id),
        label: <QuantityHeader sheet={sheet} canViewCosts={canViewCosts} />,
        children: canViewCosts ? (
          <CostSheetPanel
            sheet={sheet}
            sheets={sheets}
            columns={tableColumns(sheet)}
            loadingAction={loadingAction}
            hasInvalidCell={hasInvalidCell}
            onSave={saveSheet}
            onCopy={copySheet}
            onExport={(target) => exportWorkbook(target.id)}
          />
        ) : (
          <Alert showIcon type="warning" title="この情報を表示する権限がありません。" />
        )
      })),
    [sheets, canViewCosts, loadingAction, hasInvalidCell, invalidCells]
  );

  if (!canOpenPage) {
    return (
      <div className="page cost-workbench-page">
        <PageHeader breadcrumb={['見積案件', '概算見積詳細']} title="数量別原価計算・概算見積ワークベンチ" />
        <Alert showIcon type="warning" title="この情報を表示する権限がありません。" />
      </div>
    );
  }

  return (
    <div className="page cost-workbench-page">
      <PageHeader
        breadcrumb={['見積案件', '概算見積詳細']}
        title="数量別原価計算・概算見積ワークベンチ"
        actions={
          <Space>
            <Button icon={<SaveOutlined />} loading={loadingAction === 'draft'} disabled={Boolean(loadingAction) || hasInvalidCell || !workbook} onClick={() => void saveWorkbook()}>
              下書き保存
            </Button>
            <Button
              type="primary"
              icon={<FilePdfOutlined />}
              disabled={Boolean(loadingAction) || hasInvalidCell || !activeQuoteVersionId}
              onClick={() => navigate(quotePreviewRoute(id, activeQuoteVersionId))}
            >
              概算見積書生成設定へ
            </Button>
          </Space>
        }
      />

      {error ? <Alert showIcon type="error" title="概算見積データを取得できません" description={error} /> : null}

      <Spin spinning={loadingAction === 'load'}>
        {detail ? <CaseOverview detail={detail} /> : !error ? <Empty description="案件データがありません" /> : null}

        <Card
          className="qf-card grid-workbook-card"
          title="原価計算"
        >
          <div className="cost-template-bar">
            <Space wrap>
              {gridWorkbook ? (
                <>
                  <span className="field-label">使用テンプレート</span>
                  <Tag color="blue">{displayValue(selectedGridTemplate?.templateName)}</Tag>
                </>
              ) : (
                <>
                  <span className="field-label">使用テンプレート</span>
                  <Select
                    className="cost-template-select"
                    value={selectedGridTemplateId}
                    placeholder="使用テンプレートを選択"
                    options={gridTemplates.map((template) => ({
                      value: template.templateVersionId,
                      label: gridTemplateOptionLabel(template)
                    }))}
                    onChange={setSelectedGridTemplateId}
                    notFoundContent="使用できるテンプレートがありません"
                  />
                  <Button type="primary" loading={loadingAction === 'grid'} disabled={!caseId || !activeQuoteVersionId || !selectedGridTemplateId} onClick={() => void createGridWorkbook()}>
                    テンプレートを適用して計算
                  </Button>
                </>
              )}
            </Space>
          </div>
          <QuoteRoundBindingSummary
            workbook={gridWorkbook}
            templateName={selectedGridTemplate?.templateName ?? selectedGridTemplateForCreation?.templateName}
            latestDocument={latestVersionDocument}
            selectedSheet={selectedGridSheet}
          />
          {gridWorkbook && selectedGridSheet?.sheetRole === 'helper_calculator' ? (
            <Alert showIcon type="info" title="補助計算ルールは計算補助用です。御見積書を生成するときは原価計算ルールを選択してください。" />
          ) : null}
          <Spin spinning={loadingAction === 'grid' || loadingAction === 'gridSave'}>
            {gridWorkbook ? (
              <GridWorkbookPanel
                workbook={gridWorkbook}
                selectedSheetName={selectedGridSheetName}
                selectedCell={selectedGridCell}
                loadingAction={loadingAction}
                onSelectSheet={(sheetName) => {
                  setSelectedGridSheetName(sheetName);
                  setSelectedGridCell(undefined);
                }}
                onSelectCell={selectGridCell}
                onCommitCell={(sheetName, cell, draft) => void saveGridCellValue(sheetName, cell, draft)}
                onAddRow={(sheetName) => void addGridWorkbookRow(sheetName)}
                onDeleteRow={(sheetName, rowKey) => void deleteGridWorkbookRow(sheetName, rowKey)}
              />
            ) : (
              <Alert showIcon type="info" title="この原価計算版には計算表がありません。" description="使用テンプレートを選択して作成してください。" />
            )}
          </Spin>
        </Card>

        <Modal
          title={
            quickMaster?.kind === 'part'
              ? '部材を追加'
              : quickMaster?.kind === 'material'
                ? '材料を追加'
                : quickMaster?.kind === 'process'
                  ? '加工を追加'
                  : '供应商単価を追加'
          }
          open={Boolean(quickMaster)}
          okText="保存して反映"
          cancelText="キャンセル"
          onOk={() => void saveQuickMaster()}
          onCancel={() => {
            quickMasterForm.resetFields();
            setQuickMaster(undefined);
          }}
          destroyOnClose
        >
          <Form form={quickMasterForm} layout="vertical" initialValues={{ unit: 'pcs', currency: 'JPY' }}>
            {quickMaster?.kind === 'supplierPrice' ? (
              <>
                <Form.Item label="供应商" name="supplierId" rules={[{ required: true }]}>
                  <Select showSearch optionFilterProp="label" options={suppliers.map((item) => ({ value: item.factoryId, label: item.factoryName }))} />
                </Form.Item>
                <Form.Item label="部材" name="partId"><Select allowClear options={parts.map((item) => ({ value: item.partId, label: item.partName }))} /></Form.Item>
                <Form.Item label="材料" name="materialId"><Select allowClear options={materials.map((item) => ({ value: item.materialId, label: item.materialName }))} /></Form.Item>
                <Form.Item label="加工" name="processId"><Select allowClear options={processes.map((item) => ({ value: item.processId, label: item.processName }))} /></Form.Item>
                <Form.Item label="単価" name="unitPrice" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
                <Form.Item label="単位" name="unit"><Input /></Form.Item>
                <Form.Item label="通貨" name="currency"><Input /></Form.Item>
                <Form.Item label="有効開始" name="validFrom"><Input placeholder="YYYY-MM-DD" /></Form.Item>
              </>
            ) : (
              <>
                <Form.Item label="名称" name="name" rules={[{ required: true }]}><Input /></Form.Item>
                {quickMaster?.kind !== 'part' ? <Form.Item label="カテゴリ" name="category"><Input /></Form.Item> : null}
                {quickMaster?.kind !== 'part' ? <Form.Item label="単位" name="unit"><Input /></Form.Item> : null}
              </>
            )}
          </Form>
        </Modal>

        <GridQuantityWorkbookPanel
          workbook={gridWorkbook}
          selectedSheetName={selectedGridSheetName}
          selectedCell={selectedGridCell}
          loadingAction={loadingAction}
          canViewCosts={canViewCosts}
          onSelectSheet={setSelectedGridSheetName}
          onSelectCell={selectGridCell}
          onCommitCell={(sheetName, cell, draft) => void saveGridCellValue(sheetName, cell, draft)}
        />

      </Spin>
    </div>
  );
}

function QuoteRoundBindingSummary({
  workbook,
  templateName,
  latestDocument,
  selectedSheet
}: {
  workbook?: GridWorkbook;
  templateName?: string;
  latestDocument?: EstimateDetail['quoteDocuments'][number];
  selectedSheet?: GridSheet;
}) {
  const editable = Boolean(workbook && !workbook.readonly);
  return (
    <div className="grid-round-summary">
      <Descriptions column={3} size="small" bordered>
        <Descriptions.Item label="計算表">{workbook ? '作成済み' : '未作成'}</Descriptions.Item>
        <Descriptions.Item label="使用テンプレート">{displayValue(templateName)}</Descriptions.Item>
        <Descriptions.Item label="計算ルール">{gridRuleLabel(selectedSheet)}</Descriptions.Item>
        <Descriptions.Item label="御見積書">{latestDocument ? '生成済み' : '未生成'}</Descriptions.Item>
        <Descriptions.Item label="編集状態">{editable ? <Tag color="green">編集可</Tag> : <Tag>参照のみ</Tag>}</Descriptions.Item>
      </Descriptions>
      {workbook?.readonly ? <Alert showIcon type="warning" title="履歴版は参照専用です。編集と御見積書生成はできません。" /> : null}
    </div>
  );
}

function CaseOverview({ detail }: { detail: EstimateDetail }) {
  const quantities = detail.caseBrief.expectedQuantityCandidates?.length
    ? detail.caseBrief.expectedQuantityCandidates
    : detail.quantityTiers.map((tier) => tier.quantity);
  return (
    <Card className="qf-card case-overview-card">
      <div className="case-overview-top">
        <div>
          <span className="muted">ケース番号</span>
          <strong>{displayValue(detail.caseBrief.caseNo)}</strong>
        </div>
        <Tag color="processing">{displayValue(detail.caseBrief.status)}</Tag>
      </div>
      <Descriptions column={4} size="small">
        <Descriptions.Item label="顧客">{displayValue(detail.caseBrief.customerName)}</Descriptions.Item>
        <Descriptions.Item label="商品" span={2}>
          {displayValue(detail.caseBrief.productName)}
        </Descriptions.Item>
        <Descriptions.Item label="営業担当">{displayValue(detail.caseBrief.salesUserName)}</Descriptions.Item>
        <Descriptions.Item label="回答期限">{displayValue(detail.caseBrief.expectedDeliveryDate)}</Descriptions.Item>
        <Descriptions.Item label="柄数">{displayValue(detail.caseBrief.styleCount)}</Descriptions.Item>
        <Descriptions.Item label="数量候補" span={2}>
          {quantities.length ? quantities.map((quantity) => numberFormatter.format(quantity)).join(' / ') : '—'}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
}

function QuantityHeader({ sheet, canViewCosts }: { sheet: CostSheet; canViewCosts: boolean }) {
  return (
    <div className="quantity-header">
      <div className="quantity-title">
        <strong>数量：{numberFormatter.format(sheet.quantity)}</strong>
        <Tag color={statusColor(sheet.status)}>{displayValue(sheet.status)}</Tag>
        {sheet.recommended ? <Tag color="blue">推奨</Tag> : null}
      </div>
      <div className="kpi-chip-row">
        <KpiChip label="売価" value={yenFormatter.format(sheet.summary.unitPrice)} />
        <KpiChip label="売上合計" value={yenFormatter.format(sheet.summary.salesTotal)} />
        {canViewCosts ? (
          <>
            <KpiChip label="原価合計" value={sheet.summary.costTotal === undefined ? '—' : yenFormatter.format(sheet.summary.costTotal)} />
            <KpiChip label="原価単価" value={sheet.summary.costUnit === undefined ? '—' : decimalYenFormatter.format(sheet.summary.costUnit)} />
            <KpiChip label="利益率" value={sheet.summary.marginRate === undefined ? '—' : `${sheet.summary.marginRate.toFixed(2)}%`} />
          </>
        ) : (
          <span className="permission-note">この情報を表示する権限がありません。</span>
        )}
      </div>
    </div>
  );
}

function KpiChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="kpi-chip">
      <span>{label}</span>
      <strong>{value}</strong>
    </span>
  );
}

function gridCellDisplay(cell?: GridCell) {
  if (!cell) return '—';
  if (cell.calculatedValue !== undefined && cell.calculatedValue !== null && cell.calculatedValue !== '') return cell.calculatedValue;
  if (cell.rawValue !== undefined && cell.rawValue !== null && cell.rawValue !== '') return cell.rawValue;
  return cell.formulaText ? '計算式' : '—';
}

function BusinessGridTable({
  workbook,
  sheet,
  selectedCell,
  loadingAction,
  onSelectCell,
  onCommitCell,
  onAddRow,
  onDeleteRow
}: {
  workbook: GridWorkbook;
  sheet?: GridSheet;
  selectedCell?: GridCell;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onAddRow?: (sheetName: string) => void;
  onDeleteRow?: (sheetName: string, rowKey: string) => void;
}) {
  if (!sheet) {
    return <Empty description="テンプレート明細がありません" />;
  }
  const cellMap = new Map(sheet.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]));
  const columns: TableColumnsType<GridRow> = sheet.columns.map((column) => ({
    title: column.label,
    dataIndex: column.columnKey,
    width: 160,
    render: (_: unknown, row: GridRow) => {
      const cell = cellMap.get(`${row.rowKey}:${column.columnKey}`);
      if (!cell) {
        return <span className="grid-empty-cell">—</span>;
      }
      return (
        <WorkbookGridCell
          sheetName={sheet.sheetName}
          cell={cell}
          active={selectedCell?.id === cell.id}
          displayValue={gridCellDisplay(cell)}
          readonly={workbook.readonly}
          saving={loadingAction === 'gridSave'}
          onSelect={onSelectCell}
          onCommit={onCommitCell}
        />
      );
    }
  }));
  if (onDeleteRow) {
    columns.push({
      title: '',
      key: 'rowActions',
      width: 64,
      fixed: 'right',
      render: (_: unknown, row: GridRow) => (
        <Button
          danger
          type="text"
          size="small"
          icon={<DeleteOutlined />}
          aria-label={`删除${row.label}`}
          disabled={workbook.readonly || Boolean(loadingAction)}
          onClick={() => onDeleteRow(sheet.sheetName, row.rowKey)}
        />
      )
    });
  }
  const table = (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      {onAddRow ? (
        <div className="grid-table-actions">
          <Button size="small" icon={<PlusOutlined />} disabled={workbook.readonly || Boolean(loadingAction)} onClick={() => onAddRow(sheet.sheetName)}>
            明細行を追加
          </Button>
        </div>
      ) : null}
      <Table<GridRow>
        className="template-cost-sheet-table grid-business-table"
        rowKey="rowKey"
        columns={columns}
        dataSource={sheet.rows}
        pagination={false}
        size="small"
        scroll={{ x: Math.max(920, sheet.columns.length * 160 + (onDeleteRow ? 64 : 0)) }}
        bordered
      />
    </Space>
  );
  return table;
}

function StyleDetailModule({
  workbook,
  sheet,
  loadingAction,
  onSelectCell,
  onCommitCell,
  onAddRow,
  onDeleteRow
}: {
  workbook: GridWorkbook;
  sheet?: GridSheet;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onAddRow?: (sheetName: string) => void;
  onDeleteRow?: (sheetName: string, rowKey: string) => void;
}) {
  if (!sheet) {
    return <Empty description="柄別内訳がありません" />;
  }
  const cellMap = new Map(sheet.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]));
  const columnLabels = new Map(sheet.columns.map((column) => [column.columnKey, column.label]));
  const label = (columnKey: string, fallback: string) => columnLabels.get(columnKey) ?? fallback;
  const cellFor = (row: GridRow, columnKey: string) => cellMap.get(`${row.rowKey}:${columnKey}`);
  const disabled = workbook.readonly || loadingAction === 'gridSave';
  return (
    <section className="style-detail-module">
      <div className="style-detail-toolbar">
        <h3>柄別内訳 / 数量</h3>
        {onAddRow ? (
          <Button size="small" icon={<PlusOutlined />} disabled={workbook.readonly || Boolean(loadingAction)} onClick={() => onAddRow(sheet.sheetName)}>
            明細行を追加
          </Button>
        ) : null}
      </div>
      <div className="style-detail-list">
        {sheet.rows.map((row, index) => {
          const totalCell = cellFor(row, 'production_total_quantity');
          return (
            <article key={row.rowKey} className="style-detail-row">
              <div className="style-detail-row-index">
                <span>明細</span>
                <strong>{index + 1}</strong>
              </div>
              <StyleDetailTextField
                label={label('product_code', '商品コード')}
                cell={cellFor(row, 'product_code')}
                sheetName={sheet.sheetName}
                disabled={disabled}
                loadingAction={loadingAction}
                onSelectCell={onSelectCell}
                onCommitCell={onCommitCell}
              />
              <StyleDetailTextField
                label={label('product_name', '商品名')}
                cell={cellFor(row, 'product_name')}
                sheetName={sheet.sheetName}
                disabled={disabled}
                loadingAction={loadingAction}
                onSelectCell={onSelectCell}
                onCommitCell={onCommitCell}
              />
              <StyleDetailNumberField
                label={label('sample_submit_quantity', 'サンプル提出分')}
                cell={cellFor(row, 'sample_submit_quantity')}
                sheetName={sheet.sheetName}
                disabled={disabled}
                loadingAction={loadingAction}
                onSelectCell={onSelectCell}
                onCommitCell={onCommitCell}
              />
              <StyleDetailNumberField
                label={label('sample_spare_quantity', 'サンプル予備分')}
                cell={cellFor(row, 'sample_spare_quantity')}
                sheetName={sheet.sheetName}
                disabled={disabled}
                loadingAction={loadingAction}
                onSelectCell={onSelectCell}
                onCommitCell={onCommitCell}
              />
              <StyleDetailNumberField
                label={label('delivery_quantity', '納品数量')}
                cell={cellFor(row, 'delivery_quantity')}
                sheetName={sheet.sheetName}
                disabled={disabled}
                loadingAction={loadingAction}
                onSelectCell={onSelectCell}
                onCommitCell={onCommitCell}
              />
              <StyleDetailNumberField
                label={label('delivery_spare_quantity', '急変予備')}
                cell={cellFor(row, 'delivery_spare_quantity')}
                sheetName={sheet.sheetName}
                disabled={disabled}
                loadingAction={loadingAction}
                onSelectCell={onSelectCell}
                onCommitCell={onCommitCell}
              />
              <div className="style-detail-total">
                <span>{label('production_total_quantity', '製造合計数量')}</span>
                <strong>{gridCellDisplay(totalCell)}</strong>
              </div>
              {onDeleteRow ? (
                <Button
                  danger
                  type="text"
                  size="small"
                  icon={<DeleteOutlined />}
                  aria-label={`删除${row.label}`}
                  disabled={workbook.readonly || Boolean(loadingAction)}
                  onClick={() => onDeleteRow(sheet.sheetName, row.rowKey)}
                />
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function StyleDetailTextField({
  label,
  cell,
  sheetName,
  disabled,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  label: string;
  cell?: GridCell;
  sheetName: string;
  disabled: boolean;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const initialValue = cell?.rawValue ?? cell?.calculatedValue ?? '';
  const [draft, setDraft] = useState(initialValue);
  useEffect(() => {
    setDraft(initialValue);
  }, [cell?.id, initialValue]);
  const editable = Boolean(cell) && !disabled && cell?.editable && cell?.cellRole !== 'fixed';
  const commit = () => {
    if (!cell || !editable || loadingAction || draft === initialValue) {
      return;
    }
    onCommitCell(sheetName, cell, { rawValue: draft, formulaText: '' });
  };
  return (
    <label className="style-detail-field">
      <span>{label}</span>
      <Input
        value={draft}
        disabled={!editable || loadingAction === 'gridSave'}
        onFocus={() => cell && onSelectCell(cell)}
        onBlur={commit}
        onChange={(event) => setDraft(event.target.value)}
      />
    </label>
  );
}

function StyleDetailNumberField({
  label,
  cell,
  sheetName,
  disabled,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  label: string;
  cell?: GridCell;
  sheetName: string;
  disabled: boolean;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const initialValue = cell?.rawValue ?? cell?.calculatedValue ?? '';
  const [draft, setDraft] = useState<number | null>(normalizeNumber(initialValue) ?? null);
  useEffect(() => {
    setDraft(normalizeNumber(initialValue) ?? null);
  }, [cell?.id, initialValue]);
  const editable = Boolean(cell) && !disabled && cell?.editable && cell?.cellRole !== 'fixed';
  const commit = () => {
    if (!cell || !editable || loadingAction || String(draft ?? '') === initialValue) {
      return;
    }
    onCommitCell(sheetName, cell, { rawValue: draft === null ? '' : String(draft), formulaText: '' });
  };
  return (
    <label className="style-detail-field style-detail-number-field">
      <span>{label}</span>
      <InputNumber
        min={0}
        value={draft}
        disabled={!editable || loadingAction === 'gridSave'}
        placeholder="0"
        onFocus={() => cell && onSelectCell(cell)}
        onBlur={commit}
        onChange={(value) => setDraft(typeof value === 'number' ? value : null)}
      />
    </label>
  );
}

function PackagingSpecModule({
  workbook,
  sheet,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  workbook: GridWorkbook;
  sheet?: GridSheet;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [attachments, setAttachments] = useState<BusinessFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingFiles(true);
    platformClient
      .listBusinessFiles('cost_grid_workbook', String(workbook.id))
      .then((files) => {
        if (active) {
          setAttachments(files.filter((file) => file.fileType === packagingAttachmentFileType));
        }
      })
      .catch(() => {
        if (active) {
          setAttachments([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingFiles(false);
        }
      });
    return () => {
      active = false;
    };
  }, [workbook.id]);

  if (!sheet) {
    return <Empty description="包装仕様がありません" />;
  }

  const cellsByRow = new Map<string, GridCell[]>();
  for (const cell of sheet.cells) {
    cellsByRow.set(cell.rowKey, [...(cellsByRow.get(cell.rowKey) ?? []), cell]);
  }
  const valueCell = (rowKey: string) => {
    const rowCells = cellsByRow.get(rowKey) ?? [];
    return (
      rowCells.find((cell) => cell.columnKey === 'E') ??
      rowCells.find((cell) => cell.columnKey === 'value') ??
      rowCells.filter((cell) => cell.editable && cell.cellRole !== 'fixed').at(-1) ??
      rowCells.at(-1)
    );
  };
  const labelForRow = (rowKey: string, fallback: string) => sheet.rows.find((row) => row.rowKey === rowKey)?.label ?? fallback;
  const attachmentCell = valueCell('packaging_attachments');
  const disabled = workbook.readonly || loadingAction === 'gridSave';
  const uploadPackagingFile = async (file: File) => {
    if (workbook.readonly) {
      message.warning('この原価計算版は編集できません');
      return false;
    }
    setUploading(true);
    try {
      const uploaded = await platformClient.uploadBusinessFile(file, {
        bizType: 'cost_grid_workbook',
        bizId: String(workbook.id),
        caseId: workbook.caseId,
        fileType: packagingAttachmentFileType,
        remark: '包装仕様添付資料'
      });
      setAttachments((current) => [uploaded, ...current]);
      if (attachmentCell?.editable) {
        onCommitCell(sheet.sheetName, attachmentCell, { rawValue: uploaded.fileName, formulaText: '' });
      }
      message.success('包装仕様の添付資料をアップロードしました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '添付資料のアップロードに失敗しました');
    } finally {
      setUploading(false);
    }
    return false;
  };

  return (
    <div className="packaging-spec-module">
      <div className="packaging-spec-form">
        <PackagingNumberField
          label={labelForRow('master_carton_quantity', '主箱入数')}
          cell={valueCell('master_carton_quantity')}
          sheetName={sheet.sheetName}
          disabled={disabled}
          loadingAction={loadingAction}
          onSelectCell={onSelectCell}
          onCommitCell={onCommitCell}
        />
        <PackagingNumberField
          label={labelForRow('outer_carton_quantity', '外箱入数')}
          cell={valueCell('outer_carton_quantity')}
          sheetName={sheet.sheetName}
          disabled={disabled}
          loadingAction={loadingAction}
          onSelectCell={onSelectCell}
          onCommitCell={onCommitCell}
        />
        <PackagingSelectField
          label={labelForRow('delivery_document_type', '納品書')}
          cell={valueCell('delivery_document_type')}
          sheetName={sheet.sheetName}
          disabled={disabled}
          loadingAction={loadingAction}
          onSelectCell={onSelectCell}
          onCommitCell={onCommitCell}
        />
      </div>
      <div className="packaging-attachment-panel">
        <div className="module-section-title">
          <span>{labelForRow('packaging_attachments', '添付資料')}</span>
          <strong>{attachments.length ? `${attachments.length}件` : '未上传'}</strong>
        </div>
        <Dragger
          multiple
          showUploadList={false}
          disabled={workbook.readonly || uploading}
          beforeUpload={(file) => {
            void uploadPackagingFile(file);
            return false;
          }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">包装図・画像・PDF・PNG をアップロード</p>
          <p className="ant-upload-hint">この案件の原価計算に紐づく添付資料として保存します。</p>
        </Dragger>
        <div className="packaging-attachment-list">
          {loadingFiles ? (
            <Spin size="small" />
          ) : attachments.length ? (
            attachments.map((file) => (
              <a key={file.id} href={file.fileUrl} target="_blank" rel="noreferrer">
                {file.fileName}
              </a>
            ))
          ) : (
            <span>添付資料はまだありません</span>
          )}
        </div>
      </div>
    </div>
  );
}

function PackagingNumberField({
  label,
  cell,
  sheetName,
  disabled,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  label: string;
  cell?: GridCell;
  sheetName: string;
  disabled: boolean;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const initialValue = cell?.rawValue ?? cell?.calculatedValue ?? '';
  const [draft, setDraft] = useState<number | null>(normalizeNumber(initialValue) ?? null);
  useEffect(() => {
    setDraft(normalizeNumber(initialValue) ?? null);
  }, [cell?.id, initialValue]);
  const commit = () => {
    if (!cell || disabled || loadingAction || String(draft ?? '') === initialValue) {
      return;
    }
    onCommitCell(sheetName, cell, { rawValue: draft === null ? '' : String(draft), formulaText: '' });
  };
  return (
    <label className="packaging-spec-field">
      <span>{label}</span>
      <InputNumber
        min={0}
        value={draft}
        disabled={disabled}
        placeholder="0"
        onFocus={() => cell && onSelectCell(cell)}
        onBlur={commit}
        onChange={(value) => setDraft(typeof value === 'number' ? value : null)}
      />
    </label>
  );
}

function PackagingSelectField({
  label,
  cell,
  sheetName,
  disabled,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  label: string;
  cell?: GridCell;
  sheetName: string;
  disabled: boolean;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const initialValue = cell?.rawValue ?? cell?.calculatedValue ?? '';
  const [draft, setDraft] = useState(initialValue);
  useEffect(() => {
    setDraft(initialValue);
  }, [cell?.id, initialValue]);
  return (
    <label className="packaging-spec-field">
      <span>{label}</span>
      <Select
        value={draft || undefined}
        options={deliveryDocumentOptions}
        disabled={!cell || disabled || Boolean(loadingAction)}
        placeholder="選択してください"
        onFocus={() => cell && onSelectCell(cell)}
        onChange={(value) => {
          setDraft(value);
          if (cell) {
            onCommitCell(sheetName, cell, { rawValue: value, formulaText: '' });
          }
        }}
      />
    </label>
  );
}

function SetContentPatternModule({ workbook }: { workbook: GridWorkbook }) {
  const [uploading, setUploading] = useState(false);
  const [attachments, setAttachments] = useState<BusinessFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingFiles(true);
    platformClient
      .listBusinessFiles('cost_grid_workbook', String(workbook.id))
      .then((files) => {
        if (active) {
          setAttachments(files.filter((file) => file.fileType === contentAttachmentFileType));
        }
      })
      .catch(() => {
        if (active) {
          setAttachments([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingFiles(false);
        }
      });
    return () => {
      active = false;
    };
  }, [workbook.id]);

  const uploadContentFile = async (file: File) => {
    if (workbook.readonly) {
      message.warning('この原価計算版は編集できません');
      return false;
    }
    setUploading(true);
    try {
      const uploaded = await platformClient.uploadBusinessFile(file, {
        bizType: 'cost_grid_workbook',
        bizId: String(workbook.id),
        caseId: workbook.caseId,
        fileType: contentAttachmentFileType,
        remark: 'セット内容 / 図柄'
      });
      setAttachments((current) => [uploaded, ...current]);
      message.success('セット内容 / 図柄のファイルをアップロードしました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'ファイルのアップロードに失敗しました');
    } finally {
      setUploading(false);
    }
    return false;
  };

  return (
    <section className="set-content-module">
      <h3>セット内容 / 図柄</h3>
      <div className="set-content-upload-box">
        <Dragger
          multiple
          showUploadList={false}
          disabled={workbook.readonly || uploading}
          beforeUpload={(file) => {
            void uploadContentFile(file);
            return false;
          }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">ファイルをアップロード</p>
          <p className="ant-upload-hint">セット内容、図柄、画像、PDF、PNG などをここに保存します。</p>
        </Dragger>
        <div className="set-content-file-list">
          {loadingFiles ? (
            <Spin size="small" />
          ) : attachments.length ? (
            attachments.map((file) => (
              <a key={file.id} href={file.fileUrl} target="_blank" rel="noreferrer">
                {file.fileName}
              </a>
            ))
          ) : (
            <span>アップロード済みファイルはまだありません</span>
          )}
        </div>
      </div>
    </section>
  );
}

function CaseDocumentModule({
  workbook,
  sheet,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  workbook: GridWorkbook;
  sheet?: GridSheet;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  if (!sheet) {
    return <Empty description="案件資料がありません" />;
  }
  const cellsByRow = new Map<string, GridCell[]>();
  for (const cell of sheet.cells) {
    cellsByRow.set(cell.rowKey, [...(cellsByRow.get(cell.rowKey) ?? []), cell]);
  }
  const valueCellForRow = (row: GridRow) => {
    const rowCells = cellsByRow.get(row.rowKey) ?? [];
    return (
      rowCells.find((cell) => cell.columnKey === 'E') ??
      rowCells.find((cell) => cell.columnKey === 'value') ??
      rowCells.filter((cell) => cell.editable && cell.cellRole !== 'fixed').at(-1) ??
      rowCells.at(-1)
    );
  };
  return (
    <div className="case-document-module">
      {sheet.rows.map((row) => {
        const cell = valueCellForRow(row);
        const inputType = cellsByRow.get(row.rowKey)?.find((item) => item.columnKey === 'B')?.rawValue ?? cellsByRow.get(row.rowKey)?.find((item) => item.columnKey === 'B')?.calculatedValue;
        return (
          <CaseDocumentField
            key={row.rowKey}
            workbook={workbook}
            sheet={sheet}
            row={row}
            cell={cell}
            inputType={inputType}
            loadingAction={loadingAction}
            onSelectCell={onSelectCell}
            onCommitCell={onCommitCell}
          />
        );
      })}
    </div>
  );
}

function CaseDocumentField({
  workbook,
  sheet,
  row,
  cell,
  inputType,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  workbook: GridWorkbook;
  sheet: GridSheet;
  row: GridRow;
  cell?: GridCell;
  inputType?: string;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const initialValue = cell?.rawValue ?? cell?.calculatedValue ?? '';
  const [draft, setDraft] = useState(initialValue);
  useEffect(() => {
    setDraft(initialValue);
  }, [cell?.id, initialValue]);
  const editable = Boolean(cell) && !workbook.readonly && cell?.editable && cell?.cellRole !== 'fixed';
  const commit = () => {
    if (!cell || !editable || draft === initialValue || loadingAction) {
      return;
    }
    onCommitCell(sheet.sheetName, cell, { rawValue: draft, formulaText: '' });
  };
  const imageLike = row.rowKey.includes('image') || inputType === 'image';
  return (
    <Card className="case-document-field" size="small">
      <label>
        <span>{row.label}</span>
        {imageLike ? (
          <Input.TextArea
            value={draft}
            disabled={!editable || loadingAction === 'gridSave'}
            placeholder="画像URL、ファイル参照、または補足を入力"
            autoSize={{ minRows: 3, maxRows: 8 }}
            onFocus={() => cell && onSelectCell(cell)}
            onBlur={commit}
            onChange={(event) => setDraft(event.target.value)}
          />
        ) : (
          <Input.TextArea
            value={draft}
            disabled={!editable || loadingAction === 'gridSave'}
            placeholder="入力してください"
            autoSize={{ minRows: 2, maxRows: 6 }}
            onFocus={() => cell && onSelectCell(cell)}
            onBlur={commit}
            onChange={(event) => setDraft(event.target.value)}
          />
        )}
      </label>
    </Card>
  );
}

function GridWorkbookPanel({
  workbook,
  selectedSheetName,
  selectedCell,
  loadingAction,
  onSelectSheet,
  onSelectCell,
  onCommitCell,
  onAddRow,
  onDeleteRow
}: {
  workbook: GridWorkbook;
  selectedSheetName?: string;
  selectedCell?: GridCell;
  loadingAction?: LoadingAction;
  onSelectSheet: (sheetName: string) => void;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onAddRow?: (sheetName: string) => void;
  onDeleteRow?: (sheetName: string, rowKey: string) => void;
}) {
  const quantitySheets = workbook.sheets.filter((sheet) => sheet.sheetRole === 'cost_quantity');
  const helperSheets = workbook.sheets.filter((sheet) => sheet.sheetRole === 'helper_calculator');
  const caseTemplateSheets = workbook.sheets.filter((sheet) => isCaseTemplateSheet(sheet));
  const selectedWorkbookSheet = workbook.sheets.find((sheet) => sheet.sheetName === selectedSheetName);
  const selectedHelperSheet = helperSheets.find((sheet) => sheet.sheetName === selectedSheetName) ?? helperSheets[0];
  const selectedCaseTemplateSheet = caseTemplateSheets.find((sheet) => sheet.sheetName === selectedSheetName) ?? caseTemplateSheets[0];
  const defaultRuleKey = helperSheets.length ? 'helper' : caseTemplateSheets.length ? 'case-template' : undefined;
  const activeRuleKey = selectedWorkbookSheet?.sheetRole === 'helper_calculator' && helperSheets.length ? 'helper' : isCaseTemplateSheet(selectedWorkbookSheet) && caseTemplateSheets.length ? 'case-template' : defaultRuleKey;

  const renderGridSheet = (sheet?: GridSheet) => {
    if (sheet?.sheetRole === 'style_detail_template') {
      return (
        <StyleDetailModule
          workbook={workbook}
          sheet={sheet}
          loadingAction={loadingAction}
          onSelectCell={onSelectCell}
          onCommitCell={onCommitCell}
          onAddRow={onAddRow}
          onDeleteRow={onDeleteRow}
        />
      );
    }
    if (sheet?.sheetRole === 'spec_template') {
      return (
        <PackagingSpecModule
          workbook={workbook}
          sheet={sheet}
          loadingAction={loadingAction}
          onSelectCell={onSelectCell}
          onCommitCell={onCommitCell}
        />
      );
    }
    if (sheet?.sheetRole === 'content_template') {
      return <SetContentPatternModule workbook={workbook} />;
    }
    if (isDocumentCaseTemplateSheet(sheet)) {
      return (
        <CaseDocumentModule
          workbook={workbook}
          sheet={sheet}
          loadingAction={loadingAction}
          onSelectCell={onSelectCell}
          onCommitCell={onCommitCell}
        />
      );
    }
    return (
      <BusinessGridTable
        workbook={workbook}
        sheet={sheet}
        selectedCell={selectedCell}
        loadingAction={loadingAction}
        onSelectCell={onSelectCell}
        onCommitCell={onCommitCell}
        onAddRow={isStyleDetailTemplateSheet(sheet) ? onAddRow : undefined}
        onDeleteRow={isStyleDetailTemplateSheet(sheet) ? onDeleteRow : undefined}
      />
    );
  };

  const ruleItems = [
    helperSheets.length
      ? {
          key: 'helper',
          label: (
            <Space size={6}>
              <span>補助計算ルール</span>
              {helperSheets.length > 1 ? <Tag>{helperSheets.length}シート</Tag> : null}
            </Space>
          ),
          children: (
            <div className="grid-rule-section">
              {helperSheets.length > 1 ? (
                <div className="grid-sheet-switcher">
                  <span className="field-label">補助シート</span>
                  <Tabs
                    size="small"
                    activeKey={selectedHelperSheet?.sheetName}
                    items={helperSheets.map((sheet) => ({
                      key: sheet.sheetName,
                      label: gridSheetDisplayName(sheet)
                    }))}
                    onChange={onSelectSheet}
                  />
                </div>
              ) : null}
              {renderGridSheet(selectedHelperSheet)}
            </div>
          )
        }
      : undefined,
    caseTemplateSheets.length
      ? {
          key: 'case-template',
          label: (
            <Space size={6}>
              <span>案件テンプレート</span>
              {caseTemplateSheets.length > 1 ? <Tag>{caseTemplateSheets.length}シート</Tag> : null}
            </Space>
          ),
          children: (
            <div className="grid-rule-section">
              <Alert
                showIcon
                type="info"
                message="このテンプレートで有効化された案件別資料です"
                description="仕様書、柄別内訳、セット内容/図柄などは案件単位の資料として編集します。柄別内訳は明細行を追加・削除できます。"
              />
              {caseTemplateSheets.length > 1 ? (
                <div className="grid-sheet-switcher">
                  <span className="field-label">案件シート</span>
                  <Tabs
                    size="small"
                    activeKey={selectedCaseTemplateSheet?.sheetName}
                    items={caseTemplateSheets.map((sheet) => ({
                      key: sheet.sheetName,
                      label: caseTemplateSheetLabel(sheet)
                    }))}
                    onChange={onSelectSheet}
                  />
                </div>
              ) : null}
              {renderGridSheet(selectedCaseTemplateSheet)}
            </div>
          )
        }
      : undefined
  ].filter((item): item is NonNullable<(typeof item)> => Boolean(item));

  if (!ruleItems.length || !activeRuleKey) {
    return quantitySheets.length ? null : <Empty description="計算ルールがありません" />;
  }

  return (
    <div className="grid-workbook-panel">
      <Tabs
        className="grid-rule-tabs"
        activeKey={activeRuleKey}
        items={ruleItems}
        onChange={(key) => {
          const target = key === 'helper' ? selectedHelperSheet : selectedCaseTemplateSheet;
          if (target) {
            onSelectSheet(target.sheetName);
          }
        }}
      />
      {workbook.readonly ? <Alert showIcon type="warning" title="この原価計算版は履歴のため編集できません。" /> : null}
    </div>
  );
}

function GridQuantityWorkbookPanel({
  workbook,
  selectedSheetName,
  selectedCell,
  loadingAction,
  canViewCosts,
  onSelectSheet,
  onSelectCell,
  onCommitCell
}: {
  workbook?: GridWorkbook;
  selectedSheetName?: string;
  selectedCell?: GridCell;
  loadingAction?: LoadingAction;
  canViewCosts: boolean;
  onSelectSheet: (sheetName: string) => void;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const quantitySheets = workbook?.sheets.filter((sheet) => isCostQuantitySheet(sheet)) ?? [];
  const selectedQuantityCell = quantitySheets.some((sheet) => sheet.sheetName === selectedSheetName) ? selectedCell : undefined;
  const items = quantitySheets.map((sheet) => ({
    key: sheet.sheetName,
    label: <GridQuantityHeader sheet={sheet} />,
    children: workbook ? (
      <BusinessGridTable
        workbook={workbook}
        sheet={sheet}
        selectedCell={selectedQuantityCell}
        loadingAction={loadingAction}
        onSelectCell={(cell) => {
          onSelectSheet(sheet.sheetName);
          onSelectCell(cell);
        }}
        onCommitCell={onCommitCell}
      />
    ) : null
  }));
  return (
    <Card className="qf-card quantity-workbench-card" title="数量別原価計算">
      {!canViewCosts ? (
        <Alert showIcon type="warning" title="この情報を表示する権限がありません。" />
      ) : !workbook ? (
        <Empty description="原価計算テンプレートを適用すると、数量候補ごとの計算結果がここに表示されます" />
      ) : quantitySheets.length ? (
        <Collapse
          defaultActiveKey={quantitySheets[0] ? [quantitySheets[0].sheetName] : []}
          onChange={(keys) => {
            const key = Array.isArray(keys) ? keys[0] : keys;
            if (key) {
              onSelectSheet(String(key));
            }
          }}
          items={items}
        />
      ) : (
        <Empty description="このテンプレートには数量別原価計算シートがありません" />
      )}
    </Card>
  );
}

function GridQuantityHeader({ sheet }: { sheet: GridSheet }) {
  const errorCount = sheet.cells.filter((cell) => cell.errorMessage).length;
  return (
    <div className="quantity-header">
      <div className="quantity-title">
        <strong>数量：{quantitySheetLabel(sheet.sheetName)}</strong>
        <Tag color={errorCount ? 'error' : 'success'}>{errorCount ? '要確認' : '計算済み'}</Tag>
      </div>
    </div>
  );
}

function WorkbookGridCell({
  sheetName,
  cell,
  active,
  displayValue: display,
  readonly,
  saving,
  onSelect,
  onCommit
}: {
  sheetName: string;
  cell: GridCell;
  active: boolean;
  displayValue: string;
  readonly: boolean;
  saving: boolean;
  onSelect: (cell: GridCell) => void;
  onCommit: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
}) {
  const editable = !readonly && cell.editable && cell.cellRole !== 'fixed';
  const formulaCell = Boolean(cell.formulaText) || cell.cellRole === 'formula';
  const initialValue = formulaCell ? cell.formulaText ?? '' : cell.rawValue ?? '';
  const [draft, setDraft] = useState(initialValue);

  useEffect(() => {
    setDraft(initialValue);
  }, [cell.id, initialValue]);

  const commit = () => {
    if (!editable || saving || draft === initialValue) {
      return;
    }
    onCommit(sheetName, cell, formulaCell ? { rawValue: '', formulaText: draft } : { rawValue: draft, formulaText: '' });
  };

  if (!editable || formulaCell) {
    return (
      <button type="button" className={active ? 'grid-cell grid-cell-active' : 'grid-cell'} onClick={() => onSelect(cell)}>
        <span>{display}</span>
        {cell.formulaText ? <small>fx</small> : null}
        {cell.errorMessage ? <Tag color="error">ERR</Tag> : null}
      </button>
    );
  }

  const multiline = cell.valueType === 'text' && (draft.length > 24 || cell.rowKey.includes('image') || cell.rowKey.includes('content'));
  const commonProps = {
    className: active ? 'grid-cell-input grid-cell-input-active' : 'grid-cell-input',
    value: draft,
    disabled: saving,
    onFocus: () => onSelect(cell),
    onBlur: commit,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(event.target.value)
  };

  return multiline ? (
    <Input.TextArea {...commonProps} autoSize={{ minRows: 1, maxRows: 4 }} />
  ) : (
    <Input
      {...commonProps}
      inputMode={cell.valueType === 'number' || cell.valueType === 'money' || cell.valueType === 'percent' ? 'decimal' : undefined}
      onPressEnter={commit}
    />
  );
}

function CostSheetPanel({
  sheet,
  sheets,
  columns,
  loadingAction,
  hasInvalidCell,
  onSave,
  onCopy,
  onExport
}: {
  sheet: CostSheet;
  sheets: CostSheet[];
  columns: TableColumnsType<CostRow>;
  loadingAction?: LoadingAction;
  hasInvalidCell: boolean;
  onSave: (sheet: CostSheet) => Promise<void>;
  onCopy: (target: CostSheet, sourceId: number) => Promise<void>;
  onExport: (sheet: CostSheet) => void;
}) {
  const copyItems: MenuProps['items'] = sheets
    .filter((source) => source.id !== sheet.id)
    .map((source) => ({
      key: String(source.id),
      label: `${numberFormatter.format(source.quantity)} からコピー`
    }));

  return (
    <div className="cost-sheet-panel">
      <div className="cost-sheet-scroll">
        <div className="cost-sheet-inner">
          <div className="cost-sheet-toolbar">
            <div>
              <h3>原価計算シート（編集可能）</h3>
              <p className="muted">前の数量からコピーして調整することができます。</p>
            </div>
            <Space className="cost-sheet-actions" wrap>
              <Button type="primary" icon={<SaveOutlined />} loading={loadingAction === 'sheetSave'} disabled={Boolean(loadingAction) || hasInvalidCell} onClick={() => void onSave(sheet)}>
                この数量を保存
              </Button>
              <Dropdown
                menu={{
                  items: copyItems,
                  onClick: ({ key }) => void onCopy(sheet, Number(key))
                }}
              >
                <Button icon={<CopyOutlined />} loading={loadingAction === 'copy'} disabled={Boolean(loadingAction) || !copyItems.length}>
                  他の数量からコピー
                </Button>
              </Dropdown>
              <Button icon={<FileExcelOutlined />} loading={loadingAction === 'sheetExport'} disabled={Boolean(loadingAction)} onClick={() => onExport(sheet)}>
                この数量をExcel出力
              </Button>
            </Space>
          </div>

          <Table<CostRow> className="excel-like-table" rowKey="id" columns={columns} dataSource={sheet.rows} pagination={false} size="small" scroll={{ x: 1520 }} sticky bordered />

          <div className="sheet-info-grid">
            <Card size="small" title="包装仕様">
              {sheet.packaging.length ? (
                <ul className="compact-list">
                  {sheet.packaging.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="—" />
              )}
            </Card>
            <Card size="small" title="柄別内訳">
              {sheet.patternBreakdown.length ? (
                <ul className="compact-list">
                  {sheet.patternBreakdown.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="—" />
              )}
            </Card>
            <Card size="small" title="計算チェック">
              <Space align="start">
                <CheckCircleOutlined className="check-ok" />
                <span>{displayValue(sheet.calculationCheck?.message)}</span>
              </Space>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
