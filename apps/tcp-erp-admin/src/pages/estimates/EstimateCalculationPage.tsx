import {
  CheckCircleOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  InboxOutlined,
  PlusOutlined,
  SaveOutlined,
  SyncOutlined
} from '@ant-design/icons';
import type { BusinessFile, CaseCostWorkbook, CostRow, CostSheet, EstimateDetail, GridCell, GridColumn, GridRow, GridSheet, GridTemplate, GridWorkbook, PlatformFactory, PlatformMaterial, PlatformPart, PlatformPartSourceOption, PlatformProcess, QuoteDocumentDraft, QuoteVersion, QuoteVersionDetail } from '@tcp/api-client';
import type { MenuProps, SelectProps, TableColumnsType } from 'antd';
import { Alert, Button, Card, Checkbox, Collapse, Descriptions, Dropdown, Empty, Form, Input, InputNumber, Modal, Select, Space, Spin, Table, Tabs, Tag, Upload, message } from 'antd';
import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { can, currentUser, roleOf } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { useDropdownOptions } from '../../hooks/useDropdownOptions';
import { platformClient } from '../../services/platformClient';

const numberFormatter = new Intl.NumberFormat('ja-JP');
const yenFormatter = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0
});
const { Dragger } = Upload;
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
  | 'gridQuantity'
  | 'caseActual'
  | 'round';

type EditableCostRowField = keyof Pick<CostRow, 'orderQuantity' | 'unitCost' | 'partId' | 'part' | 'materialId' | 'material' | 'size' | 'printColor' | 'processId' | 'process' | 'supplierId' | 'supplier' | 'note'>;
type GridCellDraft = { cell: GridCell; rawValue?: string; formulaText?: string };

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

function isSummaryGridRow(row?: GridRow) {
  return row?.rowKey === 'summary';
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
  return `ID:${template.templateVersionId} ${template.templateName}（テンプレート版 ${templateVersionNo} / ${templateStatusLabel(template.status)}）`;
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
  if (sheet?.sheetRole === 'quote') {
    return '御見積書';
  }
  return displayValue(sheetName);
}

function gridWorkbookQuantityCandidates(workbook?: GridWorkbook) {
  return (workbook?.sheets ?? [])
    .filter((sheet) => isCostQuantitySheet(sheet))
    .map((sheet) => gridQuantityNumber(sheet) ?? normalizeNumber(sheet.sheetName))
    .filter((quantity): quantity is number => quantity !== undefined && quantity > 0)
    .sort((left, right) => left - right);
}

function gridWorkbookQuantitySource(detail?: EstimateDetail) {
  return detail?.quantityTiers.length
    ? detail.quantityTiers.map((tier) => tier.quantity).filter((quantity) => quantity > 0)
    : (detail?.caseBrief.expectedQuantityCandidates ?? []).filter((quantity) => quantity > 0);
}

function quoteRoundNo(versions: QuoteVersion[], quoteVersionId?: number) {
  const orderedVersions = [...versions].sort((left, right) => {
    const leftTime = left.createdAt ? Date.parse(left.createdAt) : left.quoteVersionId;
    const rightTime = right.createdAt ? Date.parse(right.createdAt) : right.quoteVersionId;
    return leftTime - rightTime;
  });
  const index = orderedVersions.findIndex((version) => version.quoteVersionId === quoteVersionId);
  return index >= 0 ? index + 1 : 1;
}

function canAutoCreateInheritedWorkbook(versions: QuoteVersion[], version?: QuoteVersion) {
  return Boolean(version && version.status !== '履歴' && quoteRoundNo(versions, version.quoteVersionId) > 1);
}

function gridRuleLabel(sheet?: GridSheet) {
  if (sheet?.sheetRole === 'cost_quantity') return '原価計算ルール';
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
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedQuoteVersionId = Number(searchParams.get('quoteVersionId') ?? '');
  const [caseId, setCaseId] = useState<number>();
  const [detail, setDetail] = useState<EstimateDetail>();
  const [workbook, setWorkbook] = useState<CaseCostWorkbook>();
  const [gridTemplates, setGridTemplates] = useState<GridTemplate[]>([]);
  const [quoteVersions, setQuoteVersions] = useState<QuoteVersion[]>([]);
  const [activeQuoteVersionId, setActiveQuoteVersionId] = useState<number>();
  const [caseBoundGridTemplateVersionId, setCaseBoundGridTemplateVersionId] = useState<number>();
  const [selectedGridTemplateId, setSelectedGridTemplateId] = useState<number>();
  const [gridWorkbook, setGridWorkbook] = useState<GridWorkbook>();
  const [quoteDraft, setQuoteDraft] = useState<QuoteDocumentDraft>();
  const [selectedGridSheetName, setSelectedGridSheetName] = useState<string>();
  const [selectedGridCell, setSelectedGridCell] = useState<GridCell>();
  const [formulaEditor, setFormulaEditor] = useState<{ sheetName: string; cell: GridCell }>();
  const [activeSheetKeys, setActiveSheetKeys] = useState<string[]>([]);
  const [invalidCells, setInvalidCells] = useState<Record<string, boolean>>({});
  const [loadingAction, setLoadingAction] = useState<LoadingAction>();
  const [error, setError] = useState('');
  const [workbookNotice, setWorkbookNotice] = useState('');
  const [parts, setParts] = useState<PlatformPart[]>([]);
  const [materials, setMaterials] = useState<PlatformMaterial[]>([]);
  const [processes, setProcesses] = useState<PlatformProcess[]>([]);
  const [suppliers, setSuppliers] = useState<PlatformFactory[]>([]);
  const [partMaterialOptions, setPartMaterialOptions] = useState<PlatformPartSourceOption[]>([]);
  const [quickMaster, setQuickMaster] = useState<{ kind: 'part' | 'material' | 'process'; sheetId: number; rowId: number }>();
  const [quickMasterForm] = Form.useForm();
  const [formulaForm] = Form.useForm<{ formulaText: string }>();

  const user = currentUser();
  const role = roleOf(user);
  const canOpenPage = role !== 'PREPRESS' && role !== 'FACTORY';
  const canViewCosts = can('viewSensitiveCosts', user);
  const hasInvalidCell = Object.values(invalidCells).some(Boolean);
  const sheets = workbook?.sheets ?? [];
  const selectedQuoteVersion = quoteVersions.find((version) => version.quoteVersionId === activeQuoteVersionId) ?? detail?.currentVersion;
  const selectedGridTemplate = gridTemplates.find((template) => template.templateVersionId === gridWorkbook?.templateVersionId);
  const selectedGridTemplateForCreation = gridTemplates.find((template) => template.templateVersionId === selectedGridTemplateId);
  const canUseInheritedGridTemplate = canAutoCreateInheritedWorkbook(quoteVersions, selectedQuoteVersion);
  const latestVersionDocument = detail?.quoteDocuments.find((document) => document.quoteVersionId === activeQuoteVersionId);
  const selectedGridSheet = gridWorkbook?.sheets.find((sheet) => sheet.sheetName === selectedGridSheetName);
  const currentQuantityCandidates = gridWorkbookQuantityCandidates(gridWorkbook).length
    ? gridWorkbookQuantityCandidates(gridWorkbook)
    : detail?.quantityTiers.length
      ? detail.quantityTiers.map((tier) => tier.quantity)
      : detail?.caseBrief.expectedQuantityCandidates ?? [];
  const formulaEditorSheet = formulaEditor ? gridWorkbook?.sheets.find((sheet) => sheet.sheetName === formulaEditor.sheetName) : undefined;
  const formulaEditorTarget = formulaEditor && formulaEditorSheet ? gridFormulaTargetLabel(formulaEditorSheet, formulaEditor.cell) : '—';
  const formulaEditorBusinessText = formulaEditor && formulaEditorSheet ? gridFormulaBusinessText(formulaEditorSheet, formulaEditor.cell) : '—';

  const applyCostWorkbookState = (next: CaseCostWorkbook, preferredOpenKeys = activeSheetKeys) => {
    setWorkbook(next);
    setWorkbookNotice('');
    const availableKeys = new Set(next.sheets.map((sheet) => String(sheet.id)));
    const stillOpen = preferredOpenKeys.filter((key) => availableKeys.has(key));
    const defaultSheet = next.sheets.find((sheet) => sheet.recommended) ?? next.sheets[0];
    setActiveSheetKeys(stillOpen.length ? stillOpen : defaultSheet ? [String(defaultSheet.id)] : []);
  };

  const applyGridWorkbookState = (next: GridWorkbook, preferredSheetName?: string) => {
    setGridWorkbook(next);
    const nextQuantities = gridWorkbookQuantityCandidates(next);
    if (detail) {
      setDetail({
        ...detail,
        caseBrief: {
          ...detail.caseBrief,
          expectedQuantity: nextQuantities[0] ?? detail.caseBrief.expectedQuantity,
          expectedQuantityCandidates: nextQuantities
        },
        quantityTiers: nextQuantities.map((quantity) => ({ quantityTierId: quantity, quantity, unitPrice: 0, amount: 0 }))
      });
    }
    const targetSheet =
      (preferredSheetName ? next.sheets.find((sheet) => sheet.sheetName === preferredSheetName) : undefined) ??
      next.sheets.find((sheet) => sheet.sheetName === selectedGridSheetName) ??
      next.sheets.find((sheet) => isCostQuantitySheet(sheet)) ??
      next.sheets[0];
    setSelectedGridSheetName(targetSheet?.sheetName);
    setSelectedGridCell(undefined);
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
        const matchedSpecTemplate = caseRecord.specTemplateId
          ? await platformClient.getSpecTemplate(caseRecord.specTemplateId).catch(() => undefined)
          : undefined;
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
        const boundGridTemplateVersionId = matchedSpecTemplate?.costGridTemplateVersionId;
        setCaseBoundGridTemplateVersionId(boundGridTemplateVersionId);
        const defaultGridTemplate =
          gridTemplateOptions.find((template) => template.templateVersionId === boundGridTemplateVersionId) ??
          gridTemplateOptions.find((template) => template.status === 'PUBLISHED') ??
          gridTemplateOptions[0];
        setSelectedGridTemplateId(defaultGridTemplate?.templateVersionId);
        const requestedQuoteVersion = Number.isFinite(requestedQuoteVersionId)
          ? loadedQuoteVersions.find((version) => version.quoteVersionId === requestedQuoteVersionId)
          : undefined;
        const currentQuoteVersion = requestedQuoteVersion ?? loadedQuoteVersions.find((version) => version.status === '現行') ?? loadedQuoteVersions[0] ?? loadedDetail.currentVersion;
        setActiveQuoteVersionId(currentQuoteVersion?.quoteVersionId);
        if (currentQuoteVersion) {
          try {
            const loadedGridWorkbook = await platformClient.getGridWorkbookByVersion(caseRecord.caseId, currentQuoteVersion.quoteVersionId);
            if (mounted) {
              setGridWorkbook(loadedGridWorkbook);
              setSelectedGridTemplateId(loadedGridWorkbook.templateVersionId);
              setSelectedGridSheetName(defaultGridSheetName(loadedGridWorkbook, loadedQuoteDraft.sourceGridSheetName));
              setSelectedGridCell(undefined);
            }
          } catch {
            if (mounted) {
              if (canAutoCreateInheritedWorkbook(loadedQuoteVersions, currentQuoteVersion)) {
                const created = await platformClient.createGridWorkbook(caseRecord.caseId, currentQuoteVersion.quoteVersionId, {});
                setGridWorkbook(created);
                setSelectedGridTemplateId(created.templateVersionId);
                setSelectedGridSheetName(defaultGridSheetName(created, loadedQuoteDraft.sourceGridSheetName));
                setSelectedGridCell(undefined);
                message.success('上一輪の原価計算テンプレートを沿用して計算シートを作成しました');
              } else if (boundGridTemplateVersionId && gridWorkbookQuantitySource(loadedDetail).length) {
                const created = await platformClient.createGridWorkbook(caseRecord.caseId, currentQuoteVersion.quoteVersionId, {
                  templateVersionId: boundGridTemplateVersionId
                });
                setGridWorkbook(created);
                setSelectedGridTemplateId(created.templateVersionId);
                setSelectedGridSheetName(defaultGridSheetName(created, loadedQuoteDraft.sourceGridSheetName));
                setSelectedGridCell(undefined);
                message.success('仕様テンプレートに紐づく原価計算テンプレートで計算シートを作成しました');
              } else {
                setGridWorkbook(undefined);
                setSelectedGridSheetName(undefined);
                setSelectedGridCell(undefined);
              }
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
  }, [id, requestedQuoteVersionId]);

  async function loadCostMasters() {
    const [partRows, materialRows, processRows, supplierRows, optionRows] = await Promise.all([
      platformClient.listParts(),
      platformClient.listMaterials(),
      platformClient.listProcesses(),
      platformClient.listFactories(),
      platformClient.listPartSourceOptions()
    ]);
    setParts(partRows.filter((item) => item.status === 'ACTIVE'));
    setMaterials(materialRows.filter((item) => item.status === 'ACTIVE'));
    setProcesses(processRows.filter((item) => item.status === 'ACTIVE'));
    setSuppliers(supplierRows.filter((item) => item.status === 'ACTIVE'));
    setPartMaterialOptions(optionRows.filter((item) => item.status === 'ACTIVE'));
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
      setSelectedGridTemplateId(next.templateVersionId);
      setQuoteDraft(nextDraft);
      setSelectedGridSheetName(defaultGridSheetName(next, nextDraft.sourceGridSheetName));
    } catch {
      try {
        const nextDraft = await platformClient.getQuoteDocumentDraftByVersion(caseId, versionId);
        const targetVersion = quoteVersions.find((version) => version.quoteVersionId === versionId);
        if (canAutoCreateInheritedWorkbook(quoteVersions, targetVersion)) {
          const created = await platformClient.createGridWorkbook(caseId, versionId, {});
          setGridWorkbook(created);
          setSelectedGridTemplateId(created.templateVersionId);
          setQuoteDraft(nextDraft);
          setSelectedGridSheetName(defaultGridSheetName(created, nextDraft.sourceGridSheetName));
          message.success('上一輪の原価計算テンプレートを沿用して計算シートを作成しました');
        } else if (caseBoundGridTemplateVersionId && detail && gridWorkbookQuantitySource(detail).length) {
          const created = await platformClient.createGridWorkbook(caseId, versionId, {
            templateVersionId: caseBoundGridTemplateVersionId
          });
          setGridWorkbook(created);
          setSelectedGridTemplateId(created.templateVersionId);
          setQuoteDraft(nextDraft);
          setSelectedGridSheetName(defaultGridSheetName(created, nextDraft.sourceGridSheetName));
          message.success('仕様テンプレートに紐づく原価計算テンプレートで計算シートを作成しました');
        } else {
          setGridWorkbook(undefined);
          setSelectedGridSheetName(undefined);
          setQuoteDraft(nextDraft);
        }
      } catch {
        setGridWorkbook(undefined);
        setSelectedGridSheetName(undefined);
        setQuoteDraft(undefined);
      }
    } finally {
      setLoadingAction(undefined);
    }
  };

  const changeQuoteVersion = (versionId: number) => {
    setSearchParams({ quoteVersionId: String(versionId) });
    void loadGridWorkbookForVersion(versionId);
  };

  const createGridWorkbook = async () => {
    await runAction(
      'grid',
      async () => {
        if (!caseId || !activeQuoteVersionId || (!selectedGridTemplateId && !canUseInheritedGridTemplate)) {
          throw new Error('テンプレートまたは見積ラウンドが選択されていません。');
        }
        const created = await platformClient.createGridWorkbook(
          caseId,
          activeQuoteVersionId,
          canUseInheritedGridTemplate ? {} : { templateVersionId: selectedGridTemplateId }
        );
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

  const reloadGridWorkbookTemplate = async () => {
    await runAction(
      'grid',
      async () => {
        if (!gridWorkbook || !selectedGridTemplateId) {
          throw new Error('テンプレートが選択されていません。');
        }
        const updated = await platformClient.reloadGridWorkbookTemplate(gridWorkbook.id, { templateVersionId: selectedGridTemplateId });
        setGridWorkbook(updated);
        setSelectedGridTemplateId(updated.templateVersionId);
        setSelectedGridSheetName(defaultGridSheetName(updated, quoteDraft?.sourceGridSheetName));
        setSelectedGridCell(undefined);
      },
      '選択したテンプレートで再読込しました',
      'テンプレート再読込に失敗しました'
    );
  };

  const updateActualQuantity = async (actualQuantity?: number) => {
    if (!caseId || !detail) {
      return;
    }
    setLoadingAction('caseActual');
    try {
      const updated = await platformClient.updateCaseActualQuantity(caseId, actualQuantity);
      setDetail({
        ...detail,
        caseBrief: {
          ...detail.caseBrief,
          actualQuantity: updated.actualQuantity
        }
      });
      message.success('実データ数量を保存しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '実データ数量の保存に失敗しました');
    } finally {
      setLoadingAction(undefined);
    }
  };

  const selectGridCell = (cell: GridCell) => {
    setSelectedGridCell(cell);
  };

  const openFormulaEditor = (sheetName: string, cell: GridCell) => {
    const sheet = gridWorkbook?.sheets.find((item) => item.sheetName === sheetName);
    setSelectedGridSheetName(sheetName);
    selectGridCell(cell);
    setFormulaEditor({ sheetName, cell });
    formulaForm.setFieldsValue({ formulaText: sheet ? gridFormulaBusinessText(sheet, cell) : cell.formulaText ?? '' });
  };

  const saveGridCellValue = async (
    sheetName: string,
    cell: GridCell,
    draft: { rawValue?: string; formulaText?: string }
  ): Promise<GridCell | undefined> => {
    if (!gridWorkbook) {
      return undefined;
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
      return nextCell;
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'セルの保存に失敗しました');
      return undefined;
    } finally {
      setLoadingAction(undefined);
    }
  };

  const saveGridCellValues = async (sheetName: string, drafts: GridCellDraft[]): Promise<GridWorkbook | undefined> => {
    if (!gridWorkbook || !drafts.length) {
      return undefined;
    }
    setLoadingAction('gridSave');
    try {
      const updated = await platformClient.updateGridWorkbookCells(
        gridWorkbook.id,
        drafts.map((draft) => ({
          sheetName,
          cellRef: draft.cell.cellRef,
          rawValue: draft.rawValue,
          formulaText: draft.formulaText
        }))
      );
      setGridWorkbook(updated);
      const sheet = updated.sheets.find((item) => item.sheetName === sheetName) ?? updated.sheets[0];
      if (sheet) {
        setSelectedGridSheetName(sheet.sheetName);
      }
      const selectedDraft = drafts.find((draft) => draft.cell.id === selectedGridCell?.id) ?? drafts[0];
      const nextCell = selectedDraft && sheet ? sheet.cells.find((item) => item.cellRef === selectedDraft.cell.cellRef) : undefined;
      if (nextCell) {
        selectGridCell(nextCell);
      }
      return updated;
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : 'セルの保存に失敗しました');
      return undefined;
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
      const row = sheet
        ? [...sheet.rows]
          .filter((item) => !isSummaryGridRow(item))
          .sort((left, right) => left.rowNo - right.rowNo)
          .at(-1)
        : undefined;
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

  const syncGridWorkbookQuantityRows = (sheetName: string) => {
    if (!gridWorkbook) {
      return;
    }
    const sourceSheet = gridWorkbook.sheets.find((sheet) => sheet.sheetName === sheetName);
    const targetSheets = gridWorkbook.sheets.filter((sheet) => isCostQuantitySheet(sheet) && sheet.sheetName !== sheetName);
    if (!sourceSheet || !targetSheets.length) {
      message.info('同期先の数量級がありません');
      return;
    }
    Modal.confirm({
      title: '他数量級へ同期しますか?',
      okText: '同期する',
      cancelText: 'キャンセル',
      content: (
        <Space direction="vertical" size={8}>
          <span>{gridSheetDisplayName(sourceSheet)} の明細行構成と入力済み明細を、他の数量級へ同期します。</span>
          <span>同期先：{targetSheets.map((sheet) => gridSheetDisplayName(sheet)).join('、')}</span>
          <span>同期後、数量別の発注数量と金額は各数量級で再計算されます。</span>
        </Space>
      ),
      onOk: async () => {
        setLoadingAction('gridSave');
        try {
          const updated = await platformClient.syncGridWorkbookQuantityRows(gridWorkbook.id, { sourceSheetName: sheetName });
          setGridWorkbook(updated);
          setSelectedGridSheetName(sheetName);
          setSelectedGridCell(undefined);
          message.success('他数量級へ同期しました');
        } catch (caught) {
          message.error(caught instanceof Error ? caught.message : '他数量級への同期に失敗しました');
        } finally {
          setLoadingAction(undefined);
        }
      }
    });
  };

  const updateQuantityCandidateState = (quantities: number[]) => {
    if (!detail) {
      return;
    }
    const normalized = Array.from(new Set(quantities.filter((quantity) => quantity > 0))).sort((left, right) => left - right);
    setDetail({
      ...detail,
      caseBrief: {
        ...detail.caseBrief,
        expectedQuantity: normalized[0] ?? detail.caseBrief.expectedQuantity,
        expectedQuantityCandidates: normalized
      },
      quantityTiers: normalized.map((quantity) => ({ quantityTierId: quantity, quantity, unitPrice: 0, amount: 0 }))
    });
  };

  const addQuantityCandidate = async (quantity: number) => {
    if (!caseId || !activeQuoteVersionId) {
      return;
    }
    setLoadingAction('gridQuantity');
    try {
      if (gridWorkbook) {
        const updated = await platformClient.addGridWorkbookQuantitySheet(gridWorkbook.id, quantity);
        applyGridWorkbookState(updated, String(quantity));
      } else {
        const quantities = Array.from(new Set([...currentQuantityCandidates, quantity])).sort((left, right) => left - right);
        await platformClient.setCaseQuantityTiers(caseId, quantities);
        updateQuantityCandidateState(quantities);
      }
      message.success('数量候補を追加しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '数量候補の追加に失敗しました');
    } finally {
      setLoadingAction(undefined);
    }
  };

  const deleteQuantityCandidate = async (quantity: number) => {
    if (!caseId || !activeQuoteVersionId) {
      return;
    }
    const remaining = currentQuantityCandidates.filter((item) => item !== quantity);
    if (!remaining.length) {
      message.warning('数量候補は最低1つ必要です');
      return;
    }
    setLoadingAction('gridQuantity');
    try {
      if (gridWorkbook) {
        const updated = await platformClient.deleteGridWorkbookQuantitySheet(gridWorkbook.id, quantity);
        applyGridWorkbookState(updated);
      } else {
        await platformClient.setCaseQuantityTiers(caseId, remaining);
        updateQuantityCandidateState(remaining);
      }
      message.success('数量候補を削除しました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '数量候補の削除に失敗しました');
    } finally {
      setLoadingAction(undefined);
    }
  };

  const useActualQuantityOnly = async () => {
    const actualQuantity = detail?.caseBrief.actualQuantity;
    if (!caseId || !activeQuoteVersionId || !actualQuantity) {
      message.warning('実データ数量を先に入力してください');
      return;
    }
    setLoadingAction('gridQuantity');
    try {
      if (gridWorkbook) {
        let updated = gridWorkbook;
        const quantities = gridWorkbookQuantityCandidates(updated);
        if (!quantities.includes(actualQuantity)) {
          updated = await platformClient.addGridWorkbookQuantitySheet(updated.id, actualQuantity);
        }
        for (const quantity of gridWorkbookQuantityCandidates(updated)) {
          if (quantity !== actualQuantity) {
            updated = await platformClient.deleteGridWorkbookQuantitySheet(updated.id, quantity);
          }
        }
        applyGridWorkbookState(updated, String(actualQuantity));
      } else {
        await platformClient.setCaseQuantityTiers(caseId, [actualQuantity]);
        updateQuantityCandidateState([actualQuantity]);
      }
      message.success('実データ数量だけで原価計算する設定にしました');
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '実データ数量への切替に失敗しました');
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
            value={row.supplierId}
            placeholder={row.supplier || '加工先'}
            options={suppliers.map((supplier) => ({ value: supplier.factoryId, label: supplier.factoryName }))}
            onChange={(value?: number) => {
              const supplier = suppliers.find((item) => item.factoryId === value);
              if (value && supplier) void updateMasterSelection(sheet.id, row.id, 'supplierId', value, 'supplier', supplier.factoryName);
            }}
          />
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
        <PageHeader breadcrumb={['見積案件管理', '概算見積詳細']} title="数量別原価計算・概算見積ワークベンチ" />
        <Alert showIcon type="warning" title="この情報を表示する権限がありません。" />
      </div>
    );
  }

  return (
    <div className="page cost-workbench-page">
      <PageHeader
        breadcrumb={['見積案件管理', '概算見積詳細']}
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
        {detail ? (
          <CaseOverview
            detail={detail}
            quantityCandidates={currentQuantityCandidates}
            savingActualQuantity={loadingAction === 'caseActual'}
            onActualQuantityChange={(value) => void updateActualQuantity(value)}
          />
        ) : !error ? <Empty description="案件データがありません" /> : null}

        {detail ? (
          <QuoteRoundSwitcher
            caseId={caseId}
            caseNo={id}
            versions={quoteVersions}
            selectedVersionId={activeQuoteVersionId}
            currentVersionId={detail.currentVersion.quoteVersionId}
            readonly={Boolean(gridWorkbook?.readonly)}
            onChange={changeQuoteVersion}
          />
        ) : null}

        <Card
          className="qf-card grid-workbook-card"
          title="原価計算"
        >
          <div className="cost-template-bar">
            <Space wrap>
              <span className="field-label">使用テンプレート</span>
              {gridWorkbook ? <Tag color="blue">現在: {selectedGridTemplate ? gridTemplateOptionLabel(selectedGridTemplate) : displayValue(undefined)}</Tag> : null}
              <Select
                className="cost-template-select"
                value={selectedGridTemplateId}
                placeholder={canUseInheritedGridTemplate ? '上一輪のテンプレートを自動沿用' : '使用テンプレートを選択'}
                options={gridTemplates.map((template) => ({
                  value: template.templateVersionId,
                  label: gridTemplateOptionLabel(template)
                }))}
                onChange={setSelectedGridTemplateId}
                notFoundContent="使用できるテンプレートがありません"
                disabled={gridWorkbook?.readonly || (!gridWorkbook && canUseInheritedGridTemplate)}
              />
              {gridWorkbook ? (
                <Button
                  icon={<SyncOutlined />}
                  loading={loadingAction === 'grid'}
                  disabled={gridWorkbook.readonly || !selectedGridTemplateId || selectedGridTemplateId === gridWorkbook.templateVersionId}
                  onClick={() => void reloadGridWorkbookTemplate()}
                >
                  選択テンプレートで再読込
                </Button>
              ) : (
                  <Button
                    type="primary"
                    loading={loadingAction === 'grid'}
                    disabled={!caseId || !activeQuoteVersionId || (!selectedGridTemplateId && !canUseInheritedGridTemplate)}
                    onClick={() => void createGridWorkbook()}
                  >
                    {canUseInheritedGridTemplate ? '上一輪テンプレートで計算シートを作成' : 'テンプレートを適用して計算'}
                  </Button>
              )}
            </Space>
          </div>
          <QuoteRoundBindingSummary
            workbook={gridWorkbook}
            templateName={
              selectedGridTemplate
                ? gridTemplateOptionLabel(selectedGridTemplate)
                : selectedGridTemplateForCreation
                  ? gridTemplateOptionLabel(selectedGridTemplateForCreation)
                  : undefined
            }
            latestDocument={latestVersionDocument}
            selectedSheet={selectedGridSheet}
          />
          <Spin spinning={loadingAction === 'grid' || loadingAction === 'gridSave' || loadingAction === 'gridQuantity'}>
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
                onCommitCells={(sheetName, drafts) => void saveGridCellValues(sheetName, drafts)}
                onAddRow={(sheetName) => void addGridWorkbookRow(sheetName)}
                onDeleteRow={(sheetName, rowKey) => void deleteGridWorkbookRow(sheetName, rowKey)}
                onSyncRows={(sheetName) => syncGridWorkbookQuantityRows(sheetName)}
                onEditFormula={openFormulaEditor}
                partMaterialOptions={partMaterialOptions}
              />
            ) : (
              <Alert showIcon type="info" title="この原価計算版には計算シートがありません。" description="使用テンプレートを選択して作成してください。" />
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
                  : 'マスタを追加'
          }
          open={Boolean(quickMaster)}
          okText="保存して反映"
          cancelText="キャンセル"
          onOk={() => void saveQuickMaster()}
          onCancel={() => {
            quickMasterForm.resetFields();
            setQuickMaster(undefined);
          }}
          destroyOnHidden
        >
          <Form form={quickMasterForm} layout="vertical" initialValues={{ unit: 'pcs', currency: 'JPY' }}>
            <Form.Item label="名称" name="name" rules={[{ required: true }]}><Input /></Form.Item>
            {quickMaster?.kind !== 'part' ? <Form.Item label="カテゴリ" name="category"><Input /></Form.Item> : null}
            {quickMaster?.kind !== 'part' ? <Form.Item label="単位" name="unit"><Input /></Form.Item> : null}
          </Form>
        </Modal>

        <GridQuantityWorkbookPanel
          workbook={gridWorkbook}
          selectedSheetName={selectedGridSheetName}
          selectedCell={selectedGridCell}
          loadingAction={loadingAction}
          canViewCosts={canViewCosts}
          actualQuantity={detail?.caseBrief.actualQuantity}
          onSelectSheet={setSelectedGridSheetName}
          onSelectCell={selectGridCell}
          onCommitCell={(sheetName, cell, draft) => void saveGridCellValue(sheetName, cell, draft)}
          onCommitCells={(sheetName, drafts) => void saveGridCellValues(sheetName, drafts)}
          onAddRow={(sheetName) => void addGridWorkbookRow(sheetName)}
          onDeleteRow={(sheetName, rowKey) => void deleteGridWorkbookRow(sheetName, rowKey)}
          onSyncRows={(sheetName) => syncGridWorkbookQuantityRows(sheetName)}
          onEditFormula={openFormulaEditor}
          onAddQuantity={(quantity) => void addQuantityCandidate(quantity)}
          onDeleteQuantity={(quantity) => void deleteQuantityCandidate(quantity)}
          onUseActualQuantity={() => void useActualQuantityOnly()}
          partMaterialOptions={partMaterialOptions}
        />

        <Modal
          title="公式編集"
          open={Boolean(formulaEditor)}
          okText="保存して検証"
          cancelText="キャンセル"
          confirmLoading={loadingAction === 'gridSave'}
          onCancel={() => setFormulaEditor(undefined)}
          onOk={() => void formulaForm.submit()}
          destroyOnHidden
        >
          {formulaEditor ? (
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label="シート">{formulaEditor.sheetName}</Descriptions.Item>
                <Descriptions.Item label="対象">{formulaEditorTarget}</Descriptions.Item>
                <Descriptions.Item label="現在値">{gridCellDisplay(formulaEditor.cell)}</Descriptions.Item>
                <Descriptions.Item label="計算内容">
                  <span className="formula-business-expression">{formulaEditorBusinessText}</span>
                </Descriptions.Item>
                <Descriptions.Item label="検証結果">
                  {formulaEditor.cell.errorMessage ? <Tag color="error">{formulaEditor.cell.errorMessage}</Tag> : <Tag color="success">OK</Tag>}
                </Descriptions.Item>
              </Descriptions>
              <Form
                form={formulaForm}
                layout="vertical"
                onFinish={async (values) => {
                  const formulaText = formulaEditorSheet
                    ? gridFormulaStorageText(formulaEditorSheet, formulaEditor.cell, values.formulaText ?? '')
                    : values.formulaText ?? '';
                  const updatedCell = await saveGridCellValue(formulaEditor.sheetName, formulaEditor.cell, {
                    rawValue: '',
                    formulaText
                  });
                  if (updatedCell?.errorMessage) {
                    setFormulaEditor({ sheetName: formulaEditor.sheetName, cell: updatedCell });
                    formulaForm.setFieldsValue({ formulaText: values.formulaText ?? '' });
                    return;
                  }
                  if (updatedCell) {
                    setFormulaEditor(undefined);
                  }
                }}
              >
                <details className="formula-internal-details">
                  <summary>計算式を確認・編集</summary>
                  <Form.Item label="計算式" name="formulaText">
                    <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} placeholder="例: 発注数量 × 単価" />
                  </Form.Item>
                </details>
              </Form>
            </Space>
          ) : null}
        </Modal>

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
        <Descriptions.Item label="計算シート">{workbook ? '作成済み' : '未作成'}</Descriptions.Item>
        <Descriptions.Item label="使用テンプレート">{displayValue(templateName)}</Descriptions.Item>
        <Descriptions.Item label="計算ルール">{gridRuleLabel(selectedSheet)}</Descriptions.Item>
        <Descriptions.Item label="御見積書">{latestDocument ? '生成済み' : '未生成'}</Descriptions.Item>
        <Descriptions.Item label="編集状態">{editable ? <Tag color="green">編集可</Tag> : <Tag>参照のみ</Tag>}</Descriptions.Item>
      </Descriptions>
      {workbook?.readonly ? <Alert showIcon type="warning" title="履歴版は参照専用です。編集と御見積書生成はできません。" /> : null}
    </div>
  );
}

function CaseOverview({
  detail,
  quantityCandidates,
  savingActualQuantity,
  onActualQuantityChange
}: {
  detail: EstimateDetail;
  quantityCandidates?: number[];
  savingActualQuantity: boolean;
  onActualQuantityChange: (value?: number) => void;
}) {
  const quantities = quantityCandidates?.length
    ? quantityCandidates
    : detail.quantityTiers.length
      ? detail.quantityTiers.map((tier) => tier.quantity)
      : detail.caseBrief.expectedQuantityCandidates ?? [];
  const [actualQuantityDraft, setActualQuantityDraft] = useState<number | null>(detail.caseBrief.actualQuantity ?? null);

  useEffect(() => {
    setActualQuantityDraft(detail.caseBrief.actualQuantity ?? null);
  }, [detail.caseBrief.actualQuantity]);

  const commitActualQuantity = () => {
    const next = actualQuantityDraft ?? undefined;
    if (next === detail.caseBrief.actualQuantity) {
      return;
    }
    onActualQuantityChange(next);
  };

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
        <Descriptions.Item label="実データ数量">
          <InputNumber
            min={1}
            value={actualQuantityDraft}
            placeholder="未定"
            disabled={savingActualQuantity}
            onChange={(value) => setActualQuantityDraft(typeof value === 'number' ? value : null)}
            onBlur={commitActualQuantity}
            onPressEnter={commitActualQuantity}
          />
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
}

function QuoteRoundSwitcher({
  caseId,
  caseNo,
  versions,
  selectedVersionId,
  currentVersionId,
  readonly,
  onChange
}: {
  caseId?: number;
  caseNo?: string;
  versions: QuoteVersion[];
  selectedVersionId?: number;
  currentVersionId?: number;
  readonly: boolean;
  onChange: (versionId: number) => void;
}) {
  const navigate = useNavigate();
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [versionDetail, setVersionDetail] = useState<QuoteVersionDetail>();
  const orderedVersions = [...versions].sort((left, right) => {
    const leftTime = left.createdAt ? Date.parse(left.createdAt) : left.quoteVersionId;
    const rightTime = right.createdAt ? Date.parse(right.createdAt) : right.quoteVersionId;
    return leftTime - rightTime;
  });
  const roundNoByVersionId = new Map(orderedVersions.map((version, index) => [version.quoteVersionId, index + 1]));
  const selectedRoundNo = selectedVersionId ? roundNoByVersionId.get(selectedVersionId) ?? 1 : 1;
  const selectedVersion = versions.find((version) => version.quoteVersionId === selectedVersionId);
  const openVersionDetail = async (versionId: number) => {
    if (!caseId) {
      message.error('案件ID が取得できません。');
      return;
    }
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const loaded = await platformClient.getQuoteVersionDetail(caseId, versionId);
      setVersionDetail(loaded);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '御見積履歴詳細の取得に失敗しました');
    } finally {
      setDetailLoading(false);
    }
  };

  const versionColumns: TableColumnsType<QuoteVersion> = [
    {
      title: '見積ラウンド',
      dataIndex: 'versionNo',
      render: (value, row) => (
        <Space>
          <strong>第{roundNoByVersionId.get(row.quoteVersionId) ?? 1}輪</strong>
          <span>{formatQuoteVersionNo(value)}</span>
        </Space>
      )
    },
    {
      title: '状態',
      dataIndex: 'status',
      render: (value, row) => (
        <Space>
          <Tag color={row.quoteVersionId === currentVersionId ? 'blue' : 'default'}>{value}</Tag>
          {row.quoteVersionId === selectedVersionId ? <Tag color="processing">閲覧中</Tag> : null}
        </Space>
      )
    },
    { title: '変更概要', dataIndex: 'changeSummary', render: displayValue },
    { title: '作成人', dataIndex: 'changedBy', render: displayValue },
    { title: '作成日時', dataIndex: 'createdAt', render: displayValue },
    {
      title: 'アクション',
      width: 160,
      render: (_, row) => (
        <Button size="small" onClick={(event) => {
          event.stopPropagation();
          void openVersionDetail(row.quoteVersionId);
        }}>
          閲覧履歴詳細
        </Button>
      )
    }
  ];

  const quantityColumns: TableColumnsType<QuoteVersionDetail['quantityTiers'][number]> = [
    { title: '数量候補', dataIndex: 'quantity', render: (value) => numberFormatter.format(Number(value ?? 0)) },
    { title: '単価', dataIndex: 'unitPrice', render: (value) => yenFormatter.format(Number(value ?? 0)) },
    { title: '金額', dataIndex: 'amount', render: (value) => yenFormatter.format(Number(value ?? 0)) },
    { title: '前回差異', dataIndex: 'previousDiffRate', render: displayValue }
  ];

  const documentColumns: TableColumnsType<QuoteVersionDetail['quoteDocuments'][number]> = [
    { title: '御見積書 ID', dataIndex: 'quoteDocumentId' },
    { title: '商品', dataIndex: 'productName', render: displayValue },
    { title: '数量', dataIndex: 'quantity', render: (value) => value ? numberFormatter.format(Number(value)) : '—' },
    { title: '単価', dataIndex: 'unitPrice', render: (value) => value ? yenFormatter.format(Number(value)) : '—' },
    { title: '合計額', dataIndex: 'totalAmount', render: (value) => yenFormatter.format(Number(value ?? 0)) },
    { title: '状態', dataIndex: 'status', render: (value) => <Tag>{displayValue(value)}</Tag> },
    {
      title: '顧客御見積書',
      width: 160,
      render: (_, row) => (
        <Button
          size="small"
          disabled={!caseNo || !row.quoteVersionId}
          onClick={() => caseNo && row.quoteVersionId && navigate(`/estimates/${encodeURIComponent(caseNo)}/quote-document?quoteVersionId=${row.quoteVersionId}`)}
        >
          閲覧御見積書
        </Button>
      )
    }
  ];

  return (
    <Card className="qf-card quote-version-switcher">
      <div className="quote-version-switcher-head">
        <div>
          <span className="field-label">原価計算ラウンド</span>
          <strong>第{selectedRoundNo}輪の原価計算</strong>
        </div>
        <Space wrap>
          {readonly ? <Tag color="default">前回結果・参照のみ</Tag> : <Tag color="green">現行回・編集可</Tag>}
          {selectedVersion?.quoteVersionId === currentVersionId ? <Tag color="blue">現行</Tag> : null}
        </Space>
      </div>
      <Select
        value={selectedVersionId}
        style={{ width: '100%' }}
        options={versions.map((version) => ({
          value: version.quoteVersionId,
          label: `第${roundNoByVersionId.get(version.quoteVersionId) ?? 1}輪 ${formatQuoteVersionNo(version.versionNo)} / ${version.status} / ${version.changeSummary ?? '—'}`
        }))}
        onChange={onChange}
      />
      <div className="quote-version-history-row">
        <Table
          size="small"
          rowKey="quoteVersionId"
          columns={versionColumns}
          dataSource={orderedVersions}
          pagination={false}
          onRow={(record) => ({
            onClick: () => void openVersionDetail(record.quoteVersionId)
          })}
        />
      </div>
      <Modal
        open={detailOpen}
        title="御見積履歴詳細"
        width={980}
        footer={null}
        onCancel={() => setDetailOpen(false)}
      >
        <Spin spinning={detailLoading}>
          {versionDetail ? (
            <Space direction="vertical" size={16} style={{ width: '100%' }}>
              <Descriptions bordered size="small" column={3}>
                <Descriptions.Item label="ラウンド">{formatQuoteVersionNo(versionDetail.version.versionNo)}</Descriptions.Item>
                <Descriptions.Item label="状態">{versionDetail.version.status}</Descriptions.Item>
                <Descriptions.Item label="作成日時">{displayValue(versionDetail.version.createdAt)}</Descriptions.Item>
                <Descriptions.Item label="作成人">{displayValue(versionDetail.version.changedBy)}</Descriptions.Item>
                <Descriptions.Item label="変更概要" span={2}>{displayValue(versionDetail.version.changeSummary)}</Descriptions.Item>
              </Descriptions>
              <Card size="small" title="当時の数量候補">
                <Table size="small" rowKey="quantityTierId" columns={quantityColumns} dataSource={versionDetail.quantityTiers} pagination={false} />
              </Card>
              <Card size="small" title="当時の顧客向け見積書">
                <Table
                  size="small"
                  rowKey="quoteDocumentId"
                  columns={documentColumns}
                  dataSource={versionDetail.quoteDocuments}
                  pagination={false}
                  locale={{ emptyText: 'この履歴にはまだ顧客御見積書がありません。' }}
                />
              </Card>
            </Space>
          ) : detailLoading ? null : <Empty description="御見積履歴詳細がありません" />}
        </Spin>
      </Modal>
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
            <KpiChip label="原価単価" value={sheet.summary.costUnit === undefined ? '—' : yenFormatter.format(sheet.summary.costUnit)} />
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
  const value =
    cell.calculatedValue !== undefined && cell.calculatedValue !== null && cell.calculatedValue !== ''
      ? cell.calculatedValue
      : cell.rawValue !== undefined && cell.rawValue !== null && cell.rawValue !== ''
        ? cell.rawValue
        : undefined;
  if (value !== undefined) {
    return cell.valueType === 'money' ? String(Math.round(normalizeNumber(value) ?? 0)) : value;
  }
  return cell.formulaText ? '計算式' : '—';
}

function regexEscape(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function gridFormulaTargetLabel(sheet: GridSheet, cell: GridCell) {
  const row = sheet.rows.find((item) => item.rowKey === cell.rowKey);
  const column = sheet.columns.find((item) => item.columnKey === cell.columnKey);
  const rowLabel = row?.label || cell.rowKey;
  const columnLabel = column?.label || column?.columnRef || cell.columnKey;
  return cell.rowKey === 'summary' ? `${columnLabel} 合計` : `${rowLabel} の ${columnLabel}`;
}

function gridFormulaReferenceLabel(sheet: GridSheet, cellRef: string) {
  const normalizedRef = cellRef.replaceAll('$', '');
  const referenceCell = sheet.cells.find((cell) => cell.cellRef === normalizedRef);
  if (!referenceCell) return cellRef;
  return gridFormulaTargetLabel(sheet, referenceCell);
}

function gridFormulaRangeLabel(sheet: GridSheet, startRef: string, endRef: string) {
  const normalizedStart = startRef.replaceAll('$', '');
  const normalizedEnd = endRef.replaceAll('$', '');
  const startCell = sheet.cells.find((cell) => cell.cellRef === normalizedStart);
  const endCell = sheet.cells.find((cell) => cell.cellRef === normalizedEnd);
  if (!startCell || !endCell) {
    return `${startRef}〜${endRef} の合計`;
  }
  const startColumn = sheet.columns.find((column) => column.columnKey === startCell.columnKey);
  const endColumn = sheet.columns.find((column) => column.columnKey === endCell.columnKey);
  const startRow = sheet.rows.find((row) => row.rowKey === startCell.rowKey);
  const endRow = sheet.rows.find((row) => row.rowKey === endCell.rowKey);
  if (startColumn?.columnKey === endColumn?.columnKey) {
    return `${startColumn?.label || startColumn?.columnRef || startCell.columnKey} の合計（${startRow?.label || startCell.rowKey}〜${endRow?.label || endCell.rowKey}）`;
  }
  return `${gridFormulaReferenceLabel(sheet, normalizedStart)}〜${gridFormulaReferenceLabel(sheet, normalizedEnd)} の合計`;
}

function gridFormulaBusinessText(sheet: GridSheet, cell: GridCell) {
  const formula = cell.formulaText?.trim();
  if (!formula) return '—';
  const targetRow = sheet.rows.find((row) => row.rowKey === cell.rowKey);
  let readable = formula.replace(/^=/, '');
  readable = readable.replace(/SUM\(\s*([$]?[A-Z]+[$]?\d+)\s*:\s*([$]?[A-Z]+[$]?\d+)\s*\)/gi, (_match, startRef: string, endRef: string) =>
    gridFormulaRangeLabel(sheet, startRef, endRef)
  );
  readable = readable.replace(/\b([$]?[A-Z]+[$]?\d+)\b/g, (_match, cellRef: string) => gridFormulaReferenceLabel(sheet, cellRef));
  const hasCellReference = /\b[$]?[A-Z]+[$]?\d+\b/.test(formula);
  if (!hasCellReference) {
    const sumByColumn = readable.match(/^SUM\((.+)\)$/i);
    if (sumByColumn) {
      readable = `${sumByColumn[1].trim()} の合計`;
    } else if (targetRow && cell.rowKey !== 'summary') {
      const sortedColumns = [...sheet.columns]
        .map((column) => column.label)
        .filter((label): label is string => Boolean(label))
        .sort((left, right) => right.length - left.length);
      sortedColumns.forEach((label) => {
        readable = readable.replace(new RegExp(regexEscape(label), 'g'), `${targetRow.label || cell.rowKey} の ${label}`);
      });
    }
  }
  return readable
    .replaceAll('*', ' × ')
    .replaceAll('/', ' ÷ ')
    .replace(/\s*\+\s*/g, ' + ')
    .replace(/\s+-\s+/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim() || '—';
}

function gridFormulaStorageText(sheet: GridSheet, targetCell: GridCell, draft: string) {
  const trimmed = draft.trim();
  if (!trimmed) return '';
  let normalized = trimmed.replaceAll('×', '*').replaceAll('÷', '/');
  const hasCellReference = /\b[$]?[A-Z]+[$]?\d+\b/.test(normalized);
  if (hasCellReference) {
    return normalized.startsWith('=') ? normalized : `=${normalized}`;
  }
  const sumByColumn = normalized.match(/^(.+?)\s*の合計(?:（.+）)?$/);
  if (sumByColumn) {
    const column = sheet.columns.find((item) => item.label === sumByColumn[1].trim());
    if (column) {
      const rangeCells = sheet.cells
        .filter((cell) => cell.columnKey === column.columnKey && cell.rowKey !== 'summary')
        .sort((left, right) => {
          const leftRow = sheet.rows.find((row) => row.rowKey === left.rowKey)?.rowNo ?? 0;
          const rightRow = sheet.rows.find((row) => row.rowKey === right.rowKey)?.rowNo ?? 0;
          return leftRow - rightRow;
        });
      if (rangeCells.length) {
        return rangeCells.length === 1
          ? `=${rangeCells[0].cellRef}`
          : `=SUM(${rangeCells[0].cellRef}:${rangeCells[rangeCells.length - 1].cellRef})`;
      }
    }
  }
  const replacements: Array<{ label: string; cellRef: string }> = [];
  sheet.cells.forEach((cell) => {
    const row = sheet.rows.find((item) => item.rowKey === cell.rowKey);
    const column = sheet.columns.find((item) => item.columnKey === cell.columnKey);
    if (!row?.label || !column?.label) return;
    replacements.push({ label: `${row.label} の ${column.label}`, cellRef: cell.cellRef });
    replacements.push({ label: `${row.label}の${column.label}`, cellRef: cell.cellRef });
    if (cell.rowKey === targetCell.rowKey) {
      replacements.push({ label: column.label, cellRef: cell.cellRef });
    }
  });
  let replaced = normalized;
  let replacedAny = false;
  replacements
    .sort((left, right) => right.label.length - left.label.length)
    .forEach(({ label, cellRef }) => {
      const next = replaced.replace(new RegExp(regexEscape(label), 'g'), cellRef);
      if (next !== replaced) {
        replacedAny = true;
        replaced = next;
      }
    });
  return replacedAny ? `=${replaced.replace(/\s+/g, '')}` : normalized;
}

function gridCellManualInputValue(cell: GridCell) {
  const value =
    cell.rawValue !== undefined && cell.rawValue !== null && cell.rawValue !== ''
      ? cell.rawValue
      : cell.calculatedValue !== undefined && cell.calculatedValue !== null && cell.calculatedValue !== ''
        ? cell.calculatedValue
        : '';
  return cell.valueType === 'money' ? String(Math.round(normalizeNumber(value) ?? 0)) : String(value);
}

function isBooleanGridCell(cell: GridCell, column: GridColumn) {
  return cell.valueType === 'boolean' || column.sourceField === 'suppliedMaterialFlag' || column.columnKey === 'suppliedMaterialFlag';
}

function gridCellBooleanChecked(cell: GridCell) {
  const value =
    cell.rawValue !== undefined && cell.rawValue !== null && cell.rawValue !== ''
      ? cell.rawValue
      : cell.calculatedValue !== undefined && cell.calculatedValue !== null && cell.calculatedValue !== ''
        ? cell.calculatedValue
        : '';
  return ['true', '1', 'yes', 'y', 'on', 'checked', '支給', '対象'].includes(String(value).trim().toLowerCase());
}

function isOrderQuantityColumn(column: GridColumn) {
  return (
    column.sourceField === 'orderQtyFormula' ||
    column.label === '発注数量' ||
    column.label === '発注数量' ||
    column.columnRef === 'AC'
  );
}

function BusinessGridTable({
  workbook,
  sheet,
  selectedCell,
  loadingAction,
  partMaterialOptions,
  onSelectCell,
  onCommitCell,
  onCommitCells,
  onAddRow,
  onDeleteRow,
  onSyncRows,
  onEditFormula
}: {
  workbook: GridWorkbook;
  sheet?: GridSheet;
  selectedCell?: GridCell;
  loadingAction?: LoadingAction;
  partMaterialOptions?: PlatformPartSourceOption[];
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onCommitCells?: (sheetName: string, drafts: GridCellDraft[]) => void;
  onAddRow?: (sheetName: string) => void;
  onDeleteRow?: (sheetName: string, rowKey: string) => void;
  onSyncRows?: (sheetName: string) => void;
  onEditFormula?: (sheetName: string, cell: GridCell) => void;
}) {
  if (!sheet) {
    return <Empty description="テンプレート明細がありません" />;
  }
  const visibleRows = isCostQuantitySheet(sheet) ? sheet.rows.filter((row) => !isSummaryGridRow(row)) : sheet.rows;
  const cellMap = new Map(sheet.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]));
  const commitCell = (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => {
    const column = sheet.columns.find((item) => item.columnKey === cell.columnKey);
    const row = sheet.rows.find((item) => item.rowKey === cell.rowKey);
    const prefilled = row && column ? partSourcePrefillDrafts(sheet, row, column, cell, draft, partMaterialOptions ?? []) : [];
    if (prefilled.length > 1 && onCommitCells) {
      onCommitCells(sheetName, prefilled);
      return;
    }
    onCommitCell(sheetName, cell, draft);
  };
  const columns: TableColumnsType<GridRow> = sheet.columns.map((column) => {
    const columnWidth = column.sourceField === 'suppliedMaterialFlag' || column.columnKey === 'suppliedMaterialFlag' ? 108 : 160;
    return {
      title: column.label,
      dataIndex: column.columnKey,
      width: columnWidth,
      render: (_: unknown, row: GridRow) => {
        const cell = cellMap.get(`${row.rowKey}:${column.columnKey}`);
        if (!cell) {
          return <span className="grid-empty-cell">—</span>;
        }
        if (isBooleanGridCell(cell, column)) {
          return (
            <Checkbox
              aria-label={`支給資材 ${row.label}`}
              checked={gridCellBooleanChecked(cell)}
              disabled={workbook.readonly || loadingAction === 'gridSave'}
              onChange={(event) => {
                onSelectCell(cell);
                onCommitCell(sheet.sheetName, cell, { rawValue: event.target.checked ? 'true' : 'false', formulaText: '' });
              }}
            />
          );
        }
        return (
          <WorkbookGridCell
            sheetName={sheet.sheetName}
            cell={cell}
            active={selectedCell?.id === cell.id}
            displayValue={gridCellDisplay(cell)}
            readonly={workbook.readonly}
            saving={loadingAction === 'gridSave'}
            selectOptions={gridWorkbookCellOptions(sheet, row, column, partMaterialOptions ?? [])}
            manualFormulaOverride={isOrderQuantityColumn(column)}
            onSelect={onSelectCell}
            onCommit={commitCell}
            onEditFormula={onEditFormula}
          />
        );
      }
    };
  });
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
          aria-label={`削除${row.label}`}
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
          <Space wrap>
            <Button size="small" icon={<PlusOutlined />} disabled={workbook.readonly || Boolean(loadingAction)} onClick={() => onAddRow(sheet.sheetName)}>
              明細行を追加
            </Button>
            {onSyncRows && workbook.sheets.filter((item) => isCostQuantitySheet(item)).length > 1 ? (
              <Button size="small" icon={<SyncOutlined />} disabled={workbook.readonly || Boolean(loadingAction)} onClick={() => onSyncRows(sheet.sheetName)}>
                他数量へ同期
              </Button>
            ) : null}
          </Space>
        </div>
      ) : null}
      <Table<GridRow>
        className="template-cost-sheet-table grid-business-table"
        rowKey="rowKey"
        columns={columns}
        dataSource={visibleRows}
        pagination={false}
        size="small"
        scroll={{ x: Math.max(920, sheet.columns.length * 160 + (onDeleteRow ? 64 : 0)) }}
        bordered
      />
    </Space>
  );
  return table;
}

function gridWorkbookCellOptions(sheet: GridSheet, row: GridRow, column: GridColumn, options: PlatformPartSourceOption[]): SelectProps['options'] | undefined {
  if (sheet.sheetRole !== 'cost_quantity' || column.sourceType !== 'part_material' || !column.sourceField || !options.length) {
    return undefined;
  }
  if (!['partName', 'materialName', 'size', 'print', 'process', 'processor'].includes(column.sourceField)) {
    return undefined;
  }
  const rowValue = (sourceField: string) => {
    const sourceColumn = sheet.columns.find((item) => item.sourceField === sourceField);
    const cell = sourceColumn ? sheet.cells.find((item) => item.rowKey === row.rowKey && item.columnKey === sourceColumn.columnKey) : undefined;
    return gridCellDisplay(cell);
  };
  const currentPart = rowValue('partName');
  const currentMaterial = rowValue('materialName');
  const scopedOptions = options.filter((option) => {
    const partMatched = !currentPart || currentPart === '—' || option.partName === currentPart;
    const materialMatched =
      !currentMaterial ||
      currentMaterial === '—' ||
      option.defaultMaterialName === currentMaterial ||
      option.materialOptions.some((material) => material.materialName === currentMaterial);
    return partMatched && materialMatched;
  });
  if (column.sourceField === 'partName') {
    return uniqueSelectOptions(options.map((option) => option.partName));
  }
  if (column.sourceField === 'materialName') {
    return uniqueSelectOptions((currentPart && currentPart !== '—' ? scopedOptions : options).flatMap((option) => option.materialOptions.map((material) => material.materialName)));
  }
  if (column.sourceField === 'size') {
    return uniqueSelectOptions(scopedOptions.flatMap((option) => [option.defaultSizeText, ...option.sizeOptions.map((size) => size.sizeText)]));
  }
  if (column.sourceField === 'print') {
    return uniqueSelectOptions(scopedOptions.flatMap((option) => [option.defaultPrintSpecText, ...option.printOptions.map((print) => print.printSpecText)]));
  }
  if (column.sourceField === 'process') {
    return uniqueSelectOptions(scopedOptions.flatMap((option) => option.processOptions.map((process) => process.processName)));
  }
  if (column.sourceField === 'processor') {
    return uniqueSelectOptions(scopedOptions.flatMap((option) => [option.defaultProcessorName, ...option.processorOptions.map((processor) => processor.processorName)]));
  }
  return undefined;
}

function partSourcePrefillDrafts(
  sheet: GridSheet,
  row: GridRow,
  column: GridColumn,
  cell: GridCell,
  draft: { rawValue?: string; formulaText?: string },
  options: PlatformPartSourceOption[]
): GridCellDraft[] {
  if (!isCostQuantitySheet(sheet) || column.sourceField !== 'partName' || !draft.rawValue || !options.length) {
    return [{ cell, ...draft }];
  }
  const option = options.find((candidate) => candidate.partName === draft.rawValue);
  if (!option) {
    return [{ cell, ...draft }];
  }
  const cellBySourceField = (sourceField: string) => {
    const sourceColumn = sheet.columns.find((item) => item.sourceField === sourceField);
    return sourceColumn ? sheet.cells.find((candidate) => candidate.rowKey === row.rowKey && candidate.columnKey === sourceColumn.columnKey) : undefined;
  };
  const drafts = new Map<number, GridCellDraft>();
  const addRaw = (sourceField: string, value?: string | number) => {
    const target = cellBySourceField(sourceField);
    if (!target || value === undefined || value === null || value === '') {
      return;
    }
    drafts.set(target.id, { cell: target, rawValue: String(value), formulaText: '' });
  };
  const addFormula = (sourceField: string, formulaText?: string) => {
    const target = cellBySourceField(sourceField);
    if (!target || !formulaText) {
      return;
    }
    drafts.set(target.id, { cell: target, rawValue: '', formulaText });
  };
  drafts.set(cell.id, { cell, ...draft });
  addRaw('materialName', option.defaultMaterialName);
  addRaw('size', option.defaultSizeText);
  addRaw('print', option.defaultPrintSpecText);
  addRaw('process', option.processOptions[0]?.processName);
  addRaw('processor', option.defaultProcessorName ?? option.processorOptions[0]?.processorName);
  addRaw('unitPrice', option.defaultUnitPrice);
  addFormula('orderQtyFormula', option.defaultOrderQtyFormula);
  return Array.from(drafts.values());
}

function uniqueSelectOptions(values: Array<string | undefined>) {
  const unique = Array.from(new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value))));
  return unique.map((value) => ({ value, label: value }));
}

function StyleDetailModule({
  workbook,
  sheet,
  loadingAction,
  onSelectCell,
  onCommitCell,
  onCommitCells,
  onAddRow,
  onDeleteRow,
  onEditFormula
}: {
  workbook: GridWorkbook;
  sheet?: GridSheet;
  loadingAction?: LoadingAction;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onCommitCells?: (sheetName: string, drafts: GridCellDraft[]) => void;
  onAddRow?: (sheetName: string) => void;
  onDeleteRow?: (sheetName: string, rowKey: string) => void;
  onEditFormula?: (sheetName: string, cell: GridCell) => void;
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
                  aria-label={`削除${row.label}`}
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
  const { options: deliveryDocumentOptions } = useDropdownOptions('delivery.document_type');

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
          options={deliveryDocumentOptions}
          loadingAction={loadingAction}
          onSelectCell={onSelectCell}
          onCommitCell={onCommitCell}
        />
      </div>
      <div className="packaging-attachment-panel">
        <div className="module-section-title">
          <span>{labelForRow('packaging_attachments', '添付資料')}</span>
          <strong>{attachments.length ? `${attachments.length}件` : '未アップロード'}</strong>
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
    <label className="packaging-spec-field packaging-spec-field-compact">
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
  options,
  loadingAction,
  onSelectCell,
  onCommitCell
}: {
  label: string;
  cell?: GridCell;
  sheetName: string;
  disabled: boolean;
  options: SelectProps['options'];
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
    <label className="packaging-spec-field packaging-spec-field-select">
      <span>{label}</span>
      <Select
        value={draft || undefined}
        options={options}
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
  partMaterialOptions,
  onSelectSheet,
  onSelectCell,
  onCommitCell,
  onCommitCells,
  onAddRow,
  onDeleteRow,
  onSyncRows,
  onEditFormula
}: {
  workbook: GridWorkbook;
  selectedSheetName?: string;
  selectedCell?: GridCell;
  loadingAction?: LoadingAction;
  partMaterialOptions: PlatformPartSourceOption[];
  onSelectSheet: (sheetName: string) => void;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onCommitCells?: (sheetName: string, drafts: GridCellDraft[]) => void;
  onAddRow?: (sheetName: string) => void;
  onDeleteRow?: (sheetName: string, rowKey: string) => void;
  onSyncRows?: (sheetName: string) => void;
  onEditFormula?: (sheetName: string, cell: GridCell) => void;
}) {
  const quantitySheets = workbook.sheets.filter((sheet) => sheet.sheetRole === 'cost_quantity');
  return quantitySheets.length ? null : <Empty description="計算ルールがありません" />;
}

function GridQuantityWorkbookPanel({
  workbook,
  selectedSheetName,
  selectedCell,
  loadingAction,
  canViewCosts,
  actualQuantity,
  partMaterialOptions,
  onSelectSheet,
  onSelectCell,
  onCommitCell,
  onCommitCells,
  onAddRow,
  onDeleteRow,
  onSyncRows,
  onEditFormula,
  onAddQuantity,
  onDeleteQuantity,
  onUseActualQuantity
}: {
  workbook?: GridWorkbook;
  selectedSheetName?: string;
  selectedCell?: GridCell;
  loadingAction?: LoadingAction;
  canViewCosts: boolean;
  actualQuantity?: number;
  partMaterialOptions: PlatformPartSourceOption[];
  onSelectSheet: (sheetName: string) => void;
  onSelectCell: (cell: GridCell) => void;
  onCommitCell: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onCommitCells: (sheetName: string, drafts: GridCellDraft[]) => void;
  onAddRow: (sheetName: string) => void;
  onDeleteRow: (sheetName: string, rowKey: string) => void;
  onSyncRows: (sheetName: string) => void;
  onEditFormula: (sheetName: string, cell: GridCell) => void;
  onAddQuantity: (quantity: number) => void;
  onDeleteQuantity: (quantity: number) => void;
  onUseActualQuantity: () => void;
}) {
  const [quantityDraft, setQuantityDraft] = useState<number | null>(null);
  const quantitySheets = workbook?.sheets.filter((sheet) => isCostQuantitySheet(sheet)) ?? [];
  const selectedQuantityCell = quantitySheets.some((sheet) => sheet.sheetName === selectedSheetName) ? selectedCell : undefined;
  const disabled = Boolean(workbook?.readonly || loadingAction === 'gridQuantity' || loadingAction === 'gridSave' || loadingAction === 'grid');
  const items = quantitySheets.map((sheet) => ({
    key: sheet.sheetName,
    label: (
      <GridQuantityHeader
        sheet={sheet}
        canDelete={quantitySheets.length > 1}
        disabled={disabled}
        onDelete={(quantity) => onDeleteQuantity(quantity)}
      />
    ),
    children: workbook ? (
      <BusinessGridTable
        workbook={workbook}
        sheet={sheet}
        selectedCell={selectedQuantityCell}
        loadingAction={loadingAction}
        partMaterialOptions={partMaterialOptions}
        onSelectCell={(cell) => {
          onSelectSheet(sheet.sheetName);
          onSelectCell(cell);
        }}
        onCommitCell={onCommitCell}
        onCommitCells={onCommitCells}
        onAddRow={onAddRow}
        onDeleteRow={onDeleteRow}
        onSyncRows={onSyncRows}
        onEditFormula={onEditFormula}
      />
    ) : null
  }));
  return (
    <Card
      className="qf-card quantity-workbench-card"
      title="数量別原価計算"
      extra={
        <Space wrap>
          <InputNumber
            min={1}
            value={quantityDraft}
            placeholder="新しい数量"
            disabled={disabled || !canViewCosts}
            onChange={(value) => setQuantityDraft(typeof value === 'number' ? value : null)}
          />
          <Button
            icon={<PlusOutlined />}
            disabled={disabled || !canViewCosts || !quantityDraft}
            loading={loadingAction === 'gridQuantity'}
            onClick={() => {
              if (quantityDraft) {
                onAddQuantity(quantityDraft);
                setQuantityDraft(null);
              }
            }}
          >
            数量級を追加
          </Button>
          <Button disabled={disabled || !canViewCosts || !actualQuantity} loading={loadingAction === 'gridQuantity'} onClick={onUseActualQuantity}>
            実データ数量だけで計算
          </Button>
        </Space>
      }
    >
      {actualQuantity ? (
        <Alert
          showIcon
          type="info"
          className="quantity-actual-alert"
          message={`実データ数量 ${numberFormatter.format(actualQuantity)} が入力済みです`}
          description="実データ数量が確定している場合は、候補数量を残さずこの数量だけで原価計算できます。"
        />
      ) : null}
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

function GridQuantityHeader({
  sheet,
  canDelete,
  disabled,
  onDelete
}: {
  sheet: GridSheet;
  canDelete: boolean;
  disabled: boolean;
  onDelete: (quantity: number) => void;
}) {
  const errorCount = sheet.cells.filter((cell) => cell.errorMessage).length;
  const summary = gridQuantityAmountSummary(sheet);
  const quantity = gridQuantityNumber(sheet) ?? normalizeNumber(sheet.sheetName);
  return (
    <div className="quantity-header">
      <div className="quantity-title">
        <strong>数量：{quantitySheetLabel(sheet.sheetName)}</strong>
        <Tag color={errorCount ? 'error' : 'success'}>{errorCount ? `計算エラー ${errorCount}件` : '計算済み'}</Tag>
      </div>
      <div className="kpi-chip-row">
        <KpiChip label="合計金額" value={yenFormatter.format(summary.totalAmount)} />
        <KpiChip label="数量単価" value={summary.unitPrice === undefined ? '—' : yenFormatter.format(summary.unitPrice)} />
      </div>
      <Button
        danger
        size="small"
        type="text"
        icon={<DeleteOutlined />}
        disabled={disabled || !canDelete || !quantity}
        onClick={(event) => {
          event.stopPropagation();
          if (quantity) {
            onDelete(quantity);
          }
        }}
      >
        数量候補を削除
      </Button>
    </div>
  );
}

function gridQuantityAmountSummary(sheet: GridSheet) {
  const amountColumn = gridAmountColumnKey(sheet);
  const quantity = gridQuantityNumber(sheet);
  if (!amountColumn) {
    return { totalAmount: 0, unitPrice: undefined };
  }
  const totalAmount = sheet.cells
    .filter((cell) => cell.columnKey === amountColumn && cell.rowKey !== 'summary')
    .reduce((sum, cell) => sum + (gridCellNumber(cell) ?? 0), 0);
  return {
    totalAmount,
    unitPrice: quantity && quantity > 0 ? Math.round(totalAmount / quantity) : undefined
  };
}

function gridAmountColumnKey(sheet: GridSheet) {
  return (
    sheet.columns.find((column) => column.label === '金額' || column.label === '金額')?.columnKey ??
    sheet.columns.find((column) => column.label.includes('金額') || column.label.includes('金額'))?.columnKey ??
    sheet.columns.find((column) => column.columnRef === 'AH')?.columnKey
  );
}

function gridQuantityNumber(sheet: GridSheet) {
  return normalizeNumber(sheet.sheetName);
}

function gridCellNumber(cell?: GridCell) {
  return normalizeNumber(cell?.calculatedValue ?? cell?.rawValue);
}

function WorkbookGridCell({
  sheetName,
  cell,
  active,
  displayValue: display,
  readonly,
  saving,
  selectOptions,
  manualFormulaOverride = false,
  onSelect,
  onCommit,
  onEditFormula
}: {
  sheetName: string;
  cell: GridCell;
  active: boolean;
  displayValue: string;
  readonly: boolean;
  saving: boolean;
  selectOptions?: SelectProps['options'];
  manualFormulaOverride?: boolean;
  onSelect: (cell: GridCell) => void;
  onCommit: (sheetName: string, cell: GridCell, draft: { rawValue?: string; formulaText?: string }) => void;
  onEditFormula?: (sheetName: string, cell: GridCell) => void;
}) {
  const formulaCell = Boolean(cell.formulaText) || cell.cellRole === 'formula';
  const manualOverrideCell = formulaCell && manualFormulaOverride;
  const editable = !readonly && cell.cellRole !== 'fixed' && (cell.editable || manualOverrideCell);
  const initialValue = manualOverrideCell ? gridCellManualInputValue(cell) : formulaCell ? cell.formulaText ?? '' : cell.rawValue ?? '';
  const [draft, setDraft] = useState(initialValue);

  useEffect(() => {
    setDraft(initialValue);
  }, [cell.id, initialValue]);

  const commit = () => {
    if (!editable || saving || draft === initialValue) {
      return;
    }
    const normalizedDraft = !formulaCell && cell.valueType === 'money' && draft !== ''
      ? String(Math.round(normalizeNumber(draft) ?? 0))
      : draft;
    if (manualOverrideCell) {
      onCommit(sheetName, cell, { rawValue: normalizedDraft, formulaText: '' });
      return;
    }
    onCommit(sheetName, cell, formulaCell ? { rawValue: '', formulaText: draft } : { rawValue: normalizedDraft, formulaText: '' });
  };

  if (!editable || (formulaCell && !manualOverrideCell)) {
    const canOpenFormulaEditor = Boolean(cell.formulaText && !readonly && !saving && onEditFormula);
    return (
      <div className="grid-cell-readonly">
        <button
          type="button"
          className={active ? 'grid-cell grid-cell-active' : 'grid-cell'}
          onClick={() => {
            onSelect(cell);
            if (canOpenFormulaEditor) {
              onEditFormula?.(sheetName, cell);
            }
          }}
        >
          <span>{display}</span>
          {cell.formulaText ? <small>fx</small> : null}
          {cell.errorMessage ? <Tag color="error">ERR</Tag> : null}
        </button>
        {canOpenFormulaEditor ? (
          <Button
            size="small"
            type="text"
            icon={<EditOutlined />}
            aria-label={`${cell.cellRef} 公式編集`}
            disabled={saving}
            onClick={() => onEditFormula?.(sheetName, cell)}
          />
        ) : null}
      </div>
    );
  }

  if (selectOptions?.length) {
    return (
      <Select
        className={active ? 'grid-cell-select grid-cell-input-active' : 'grid-cell-select'}
        value={draft || undefined}
        allowClear
        showSearch
        optionFilterProp="label"
        disabled={saving}
        options={selectOptions}
        placeholder="—"
        onFocus={() => onSelect(cell)}
        onChange={(value) => {
          const nextValue = value === undefined ? '' : String(value);
          setDraft(nextValue);
          if (nextValue !== initialValue) {
            onCommit(sheetName, cell, { rawValue: nextValue, formulaText: '' });
          }
        }}
      />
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
      inputMode={cell.valueType === 'money' ? 'numeric' : cell.valueType === 'number' || cell.valueType === 'percent' ? 'decimal' : undefined}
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
