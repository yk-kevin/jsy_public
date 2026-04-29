import {
  CheckCircleOutlined,
  CopyOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  FileSearchOutlined,
  SaveOutlined,
  SyncOutlined
} from '@ant-design/icons';
import type { CaseCostWorkbook, CostRow, CostSheet, EstimateDetail, GridCell, GridRow, GridSheet, GridTemplate, GridWorkbook, PlatformFactory, PlatformMaterial, PlatformPart, PlatformProcess, PlatformSupplierPrice, QuoteDocumentDraft, QuoteVersion } from '@tcp/api-client';
import type { MenuProps, TableColumnsType } from 'antd';
import { Alert, Button, Card, Collapse, Descriptions, Dropdown, Empty, Form, Input, InputNumber, Modal, Select, Space, Spin, Table, Tabs, Tag, message } from 'antd';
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

type LoadingAction =
  | 'load'
  | 'draft'
  | 'syncRules'
  | 'sheetSave'
  | 'sheetExport'
  | 'copy'
  | 'grid'
  | 'gridSave'
  | 'gridTemplate'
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
  if (sheet?.sheetRole === 'quote') {
    return '御見積書';
  }
  return displayValue(sheetName);
}

function gridRuleLabel(sheet?: GridSheet) {
  if (sheet?.sheetRole === 'cost_quantity') return '原価計算ルール';
  if (sheet?.sheetRole === 'helper_calculator') return '補助計算ルール';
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
  const [gridCellDraft, setGridCellDraft] = useState<{ rawValue?: string; formulaText?: string }>({});
  const [saveGridTemplateOpen, setSaveGridTemplateOpen] = useState(false);
  const [gridTemplateNameDraft, setGridTemplateNameDraft] = useState('');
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
              setGridCellDraft({});
            }
          } catch {
            if (mounted) {
              setGridWorkbook(undefined);
              setSelectedGridSheetName(undefined);
              setSelectedGridCell(undefined);
              setGridCellDraft({});
            }
          }
        }

        try {
          const loadedWorkbook = await platformClient.getCaseCostWorkbook(caseRecord.caseId);
          let nextWorkbook = loadedWorkbook;
          if (canViewCosts && loadedWorkbook.sheets.some((sheet) => sheet.status === '未計算')) {
            try {
              nextWorkbook = await platformClient.recalculateCaseCostWorkbook(loadedWorkbook.id, { templateId: loadedWorkbook.templateId });
            } catch {
              nextWorkbook = loadedWorkbook;
            }
          }
          if (!mounted) {
            return;
          }
          applyCostWorkbookState(nextWorkbook, []);
        } catch (caught) {
          if (!mounted) {
            return;
          }
          setWorkbook(undefined);
          setActiveSheetKeys([]);
          setWorkbookNotice(caught instanceof Error ? caught.message : '原価計算データがまだ作成されていません。');
        }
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
    setGridCellDraft({});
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
        setGridCellDraft({});
        if (workbook && canViewCosts) {
          const nextWorkbook = await platformClient.recalculateCaseCostWorkbook(workbook.id, { templateId: workbook.templateId });
          applyCostWorkbookState(nextWorkbook);
        }
      },
      '計算グリッドを作成しました',
      '計算グリッドの作成に失敗しました'
    );
  };

  const createQuoteRound = async () => {
    await runAction(
      'round',
      async () => {
        if (!caseId) {
          throw new Error('案件IDが取得できません。');
        }
        const created = await platformClient.createQuoteVersion(caseId, {
          sourceVersionId: activeQuoteVersionId,
          changeSummary: '営業による新しい見積ラウンド'
        });
        const versions = await platformClient.listQuoteVersions(caseId);
        setQuoteVersions(versions);
        await loadGridWorkbookForVersion(created.quoteVersionId);
        setDetail(await platformClient.getEstimateDetail(caseId));
        setQuoteDraft(await platformClient.getQuoteDocumentDraftByVersion(caseId, created.quoteVersionId));
      },
      '新しい見積ラウンドを作成しました',
      '見積ラウンドの作成に失敗しました'
    );
  };

  const selectGridCell = (cell: GridCell) => {
    setSelectedGridCell(cell);
    setGridCellDraft({ rawValue: cell.rawValue ?? '', formulaText: cell.formulaText ?? '' });
  };

  const saveGridCell = async () => {
    await runAction(
      'gridSave',
      async () => {
        if (!gridWorkbook || !selectedGridCell || !selectedGridSheetName) {
          throw new Error('編集するセルが選択されていません。');
        }
        const updated = await platformClient.updateGridWorkbookCells(gridWorkbook.id, [
          {
            sheetName: selectedGridSheetName,
            cellRef: selectedGridCell.cellRef,
            rawValue: gridCellDraft.rawValue,
            formulaText: gridCellDraft.formulaText
          }
        ]);
        setGridWorkbook(updated);
        const sheet = updated.sheets.find((item) => item.sheetName === selectedGridSheetName) ?? updated.sheets[0];
        const nextCell = sheet?.cells.find((cell) => cell.cellRef === selectedGridCell.cellRef);
        if (sheet) {
          setSelectedGridSheetName(sheet.sheetName);
        }
        if (nextCell) {
          selectGridCell(nextCell);
        }
      },
      'セルを再計算しました',
      'セルの保存に失敗しました'
    );
  };

  const openSaveGridTemplateModal = () => {
    setGridTemplateNameDraft(`${detail?.caseBrief.productName ?? '原価計算'} テンプレート`);
    setSaveGridTemplateOpen(true);
  };

  const saveGridAsTemplate = async () => {
    const templateName = gridTemplateNameDraft.trim();
    if (!templateName) {
      message.warning('テンプレート名を入力してください');
      return;
    }
    await runAction(
      'gridTemplate',
      async () => {
        if (!gridWorkbook) {
          throw new Error('計算グリッドがありません。');
        }
        const saved = await platformClient.saveGridWorkbookAsTemplate(gridWorkbook.id, {
          templateName,
          productType: detail?.caseBrief.productCategory
        });
        setGridTemplates((current) => [saved, ...current.filter((item) => item.templateVersionId !== saved.templateVersionId)]);
        setSaveGridTemplateOpen(false);
      },
      'テンプレート草稿として保存しました',
      'テンプレート保存に失敗しました'
    );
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
          title={
            <Space size={8} className="grid-workbook-title" wrap>
              <span>原価計算</span>
              {selectedQuoteVersion?.versionNo ? <Tag color="blue">{formatQuoteVersionNo(selectedQuoteVersion.versionNo)}</Tag> : null}
            </Space>
          }
        >
          <div className="cost-template-bar">
            <Space wrap>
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
              <Button loading={loadingAction === 'grid'} disabled={!caseId || !activeQuoteVersionId || !selectedGridTemplateId || Boolean(gridWorkbook)} onClick={() => void createGridWorkbook()}>
                この版の計算表を作成
              </Button>
              <Button loading={loadingAction === 'round'} disabled={!caseId || Boolean(loadingAction)} onClick={() => void createQuoteRound()}>
                顧客修正版を作成
              </Button>
              <Button loading={loadingAction === 'gridTemplate'} disabled={!gridWorkbook || gridWorkbook.readonly || Boolean(loadingAction)} onClick={openSaveGridTemplateModal}>
                計算表をテンプレート化
              </Button>
              <Button
                type="primary"
                icon={<FileSearchOutlined />}
                disabled={!activeQuoteVersionId}
                onClick={() => navigate(quotePreviewRoute(id, activeQuoteVersionId))}
              >
                見積書生成設定へ
              </Button>
            </Space>
          </div>
          {quoteVersions.length ? (
            <div className="quote-version-switcher">
              <span className="field-label">原価計算版</span>
              <Tabs
                className="quote-round-tabs"
                activeKey={activeQuoteVersionId ? String(activeQuoteVersionId) : undefined}
                items={quoteVersions.map((version) => ({
                  key: String(version.quoteVersionId),
                  label: (
                    <Space size={6}>
                      <span>{formatQuoteVersionNo(version.versionNo)}</span>
                      <Tag color={version.status === '現行' ? 'blue' : 'default'}>{version.status}</Tag>
                    </Space>
                  )
                }))}
                onChange={(key) => void loadGridWorkbookForVersion(Number(key))}
              />
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="原価計算版がありません" />
          )}
          <QuoteRoundBindingSummary
            version={selectedQuoteVersion}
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
                cellDraft={gridCellDraft}
                loadingAction={loadingAction}
                onSelectSheet={(sheetName) => {
                  setSelectedGridSheetName(sheetName);
                  setSelectedGridCell(undefined);
                  setGridCellDraft({});
                }}
                onSelectCell={selectGridCell}
                onChangeDraft={setGridCellDraft}
                onSaveCell={() => void saveGridCell()}
              />
            ) : (
              <Alert showIcon type="info" title="この原価計算版には計算表がありません。" description="使用テンプレートを選択して作成してください。" />
            )}
          </Spin>
        </Card>

        <Modal
          title="テンプレート草稿として保存"
          open={saveGridTemplateOpen}
          okText="保存"
          cancelText="キャンセル"
          confirmLoading={loadingAction === 'gridTemplate'}
          okButtonProps={{ disabled: !gridTemplateNameDraft.trim() }}
          cancelButtonProps={{ disabled: loadingAction === 'gridTemplate' }}
          onOk={() => void saveGridAsTemplate()}
          onCancel={() => {
            if (loadingAction !== 'gridTemplate') {
              setSaveGridTemplateOpen(false);
            }
          }}
        >
          <Input value={gridTemplateNameDraft} placeholder="テンプレート名" onChange={(event) => setGridTemplateNameDraft(event.target.value)} />
        </Modal>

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

        <Card
          className="qf-card quantity-workbench-card"
          title="数量別原価計算"
          extra={
            canViewCosts ? (
              <Button icon={<SyncOutlined />} loading={loadingAction === 'syncRules'} disabled={Boolean(loadingAction) || hasInvalidCell || !workbook} onClick={() => void syncCostRules()}>
                計算ルールを同期
              </Button>
            ) : undefined
          }
        >
          {workbookNotice && !workbook ? <Alert showIcon type="info" title="原価計算データがありません" description={workbookNotice} /> : null}
          {sheets.length > 0 ? (
            <Collapse activeKey={activeSheetKeys} onChange={(keys) => setActiveSheetKeys(Array.isArray(keys) ? keys.map(String) : [String(keys)])} items={quantityItems} />
          ) : (
            <Empty description="数量別原価計算データがありません" />
          )}
        </Card>

      </Spin>
    </div>
  );
}

function QuoteRoundBindingSummary({
  version,
  workbook,
  templateName,
  latestDocument,
  selectedSheet
}: {
  version?: QuoteVersion;
  workbook?: GridWorkbook;
  templateName?: string;
  latestDocument?: EstimateDetail['quoteDocuments'][number];
  selectedSheet?: GridSheet;
}) {
  const editable = Boolean(workbook && !workbook.readonly);
  return (
    <div className="grid-round-summary">
      <Descriptions column={3} size="small" bordered>
        <Descriptions.Item label="原価計算版">
          <Space size={6}>
            <span>{formatQuoteVersionNo(version?.versionNo)}</span>
            {version?.status ? <Tag color={version.status === '現行' ? 'blue' : 'default'}>{version.status}</Tag> : null}
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="計算表">{workbook ? '作成済み' : '未作成'}</Descriptions.Item>
        <Descriptions.Item label="使用テンプレート">{displayValue(templateName)}</Descriptions.Item>
        <Descriptions.Item label="計算ルール">{gridRuleLabel(selectedSheet)}</Descriptions.Item>
        <Descriptions.Item label="御見積書">{latestDocument ? '生成済み' : '未生成'}</Descriptions.Item>
        <Descriptions.Item label="編集状態">{editable ? <Tag color="green">編集可</Tag> : <Tag>参照のみ</Tag>}</Descriptions.Item>
        <Descriptions.Item label="変更理由" span={3}>
          {displayValue(version?.changeSummary)}
        </Descriptions.Item>
      </Descriptions>
      {workbook?.readonly ? <Alert showIcon type="warning" title="履歴版は参照専用です。セル編集、テンプレート化、御見積書生成はできません。" /> : null}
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

function GridWorkbookPanel({
  workbook,
  selectedSheetName,
  selectedCell,
  cellDraft,
  loadingAction,
  onSelectSheet,
  onSelectCell,
  onChangeDraft,
  onSaveCell
}: {
  workbook: GridWorkbook;
  selectedSheetName?: string;
  selectedCell?: GridCell;
  cellDraft: { rawValue?: string; formulaText?: string };
  loadingAction?: LoadingAction;
  onSelectSheet: (sheetName: string) => void;
  onSelectCell: (cell: GridCell) => void;
  onChangeDraft: (draft: { rawValue?: string; formulaText?: string }) => void;
  onSaveCell: () => void;
}) {
  const quantitySheets = workbook.sheets.filter((sheet) => sheet.sheetRole === 'cost_quantity');
  const helperSheets = workbook.sheets.filter((sheet) => sheet.sheetRole === 'helper_calculator');
  const selectedWorkbookSheet = workbook.sheets.find((sheet) => sheet.sheetName === selectedSheetName);
  const selectedQuantitySheet = quantitySheets.find((sheet) => sheet.sheetName === selectedSheetName) ?? quantitySheets[0];
  const selectedHelperSheet = helperSheets.find((sheet) => sheet.sheetName === selectedSheetName) ?? helperSheets[0];
  const defaultRuleKey = quantitySheets.length ? 'quantity' : helperSheets.length ? 'helper' : undefined;
  const activeRuleKey = selectedWorkbookSheet?.sheetRole === 'helper_calculator' && helperSheets.length ? 'helper' : defaultRuleKey;

  const buildColumns = (sheet: GridSheet): TableColumnsType<GridRow> => {
    const cellMap = new Map(sheet.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]));
    return [
      {
        title: '行',
        dataIndex: 'label',
        fixed: 'left',
        width: 150,
        render: (_, row) => (
          <div>
            <strong>{row.label}</strong>
            <div className="muted">R{row.rowNo}</div>
          </div>
        )
      },
      ...sheet.columns.map((column) => ({
        title: (
          <div>
            <strong>{column.columnRef}</strong>
            <div className="muted">{column.label}</div>
          </div>
        ),
        dataIndex: column.columnKey,
        width: 148,
        render: (_: unknown, row: GridRow) => {
          const cell = cellMap.get(`${row.rowKey}:${column.columnKey}`);
          if (!cell) {
            return <span className="grid-empty-cell">—</span>;
          }
          const active = selectedCell?.id === cell.id;
          const display = cell.calculatedValue ?? cell.rawValue ?? '—';
          return (
            <button type="button" className={active ? 'grid-cell grid-cell-active' : 'grid-cell'} onClick={() => onSelectCell(cell)}>
              <span>{display}</span>
              {cell.formulaText ? <small>fx</small> : null}
              {cell.errorMessage ? <Tag color="error">ERR</Tag> : null}
            </button>
          );
        }
      }))
    ];
  };

  const renderGridSheet = (sheet?: GridSheet) => {
    if (!sheet) {
      return <Empty description="Grid sheetがありません" />;
    }
    const selectedCellCanEdit = Boolean(selectedCell) && !workbook.readonly && selectedCell?.cellRole !== 'fixed';
    const scrollX = Math.max(900, sheet.columns.length * 148 + 150);
    return (
      <div className="grid-workbook-layout">
        <Table<GridRow> className="excel-like-table grid-workbook-table" rowKey="rowKey" columns={buildColumns(sheet)} dataSource={sheet.rows} pagination={false} size="small" scroll={{ x: scrollX }} bordered />
        <Card className="grid-cell-editor" size="small" title="セル設定">
          {selectedCell ? (
            <Space direction="vertical" size={12} className="full-width">
              <Descriptions column={1} size="small">
                <Descriptions.Item label="セル">{selectedCell.cellRef}</Descriptions.Item>
                <Descriptions.Item label="行/列">
                  {selectedCell.rowKey} / {selectedCell.columnKey}
                </Descriptions.Item>
                <Descriptions.Item label="種別">{selectedCell.cellRole}</Descriptions.Item>
                <Descriptions.Item label="計算値">{displayValue(selectedCell.calculatedValue)}</Descriptions.Item>
              </Descriptions>
              {selectedCell.errorMessage ? <Alert showIcon type="error" title="計算エラー" description={selectedCell.errorMessage} /> : null}
              <Input
                value={cellDraft.rawValue}
                disabled={!selectedCellCanEdit}
                placeholder="値"
                onChange={(event) => onChangeDraft({ ...cellDraft, rawValue: event.target.value })}
              />
              <Input.TextArea
                value={cellDraft.formulaText}
                disabled={!selectedCellCanEdit}
                placeholder="=AC13*AF13"
                autoSize={{ minRows: 2, maxRows: 4 }}
                onChange={(event) => onChangeDraft({ ...cellDraft, formulaText: event.target.value })}
              />
              <Button type="primary" loading={loadingAction === 'gridSave'} disabled={!selectedCellCanEdit || Boolean(loadingAction)} onClick={onSaveCell}>
                セルを保存して再計算
              </Button>
            </Space>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="編集するセルを選択してください" />
          )}
        </Card>
      </div>
    );
  };

  const ruleItems = [
    quantitySheets.length
      ? {
          key: 'quantity',
          label: '原価計算ルール',
          children: (
            <div className="grid-rule-section">
              <Collapse
                className="grid-rule-detail-collapse"
                bordered={false}
                destroyOnHidden
                items={[
                  {
                    key: 'cost-rule-grid',
                    label: 'Excel行列を表示',
                    children: renderGridSheet(selectedQuantitySheet)
                  }
                ]}
              />
            </div>
          )
        }
      : undefined,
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
              <Collapse
                className="grid-rule-detail-collapse"
                bordered={false}
                destroyOnHidden
                items={[
                  {
                    key: 'helper-rule-grid',
                    label: '補助計算の行列を表示',
                    children: renderGridSheet(selectedHelperSheet)
                  }
                ]}
              />
            </div>
          )
        }
      : undefined
  ].filter((item): item is NonNullable<(typeof item)> => Boolean(item));

  if (!ruleItems.length || !activeRuleKey) {
    return <Empty description="計算ルールがありません" />;
  }

  return (
    <div className="grid-workbook-panel">
      <Tabs
        className="grid-rule-tabs"
        activeKey={activeRuleKey}
        items={ruleItems}
        onChange={(key) => {
          const target = key === 'helper' ? selectedHelperSheet : selectedQuantitySheet;
          if (target) {
            onSelectSheet(target.sheetName);
          }
        }}
      />
      {workbook.readonly ? <Alert showIcon type="warning" title="この原価計算版は履歴のため編集できません。" /> : null}
    </div>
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
