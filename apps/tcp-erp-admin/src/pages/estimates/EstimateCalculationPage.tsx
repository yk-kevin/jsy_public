import {
  CheckCircleOutlined,
  CopyOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  SaveOutlined,
  SendOutlined,
  UploadOutlined
} from '@ant-design/icons';
import type { CaseCostWorkbook, CostRow, CostSheet, CostTemplate, EstimateDetail, GridCell, GridRow, GridTemplate, GridWorkbook, QuoteDocumentDraft, QuoteVersion } from '@tcp/api-client';
import type { MenuProps, TableColumnsType, UploadProps } from 'antd';
import { Alert, Button, Card, Collapse, Descriptions, Dropdown, Empty, Input, Modal, Select, Space, Spin, Table, Tabs, Tag, Upload, message } from 'antd';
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
  | 'quote'
  | 'upload'
  | 'template'
  | 'export'
  | 'sheetSave'
  | 'sheetExport'
  | 'copy'
  | 'pdf'
  | 'send'
  | 'feedback'
  | 'proof'
  | 'grid'
  | 'gridSave'
  | 'gridTemplate'
  | 'gridQuote'
  | 'round';

type EditableCostRowField = keyof Pick<CostRow, 'orderQuantity' | 'unitCost' | 'part' | 'material' | 'size' | 'printColor' | 'process' | 'supplier' | 'note'>;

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
  return 'processing';
}

function rowText(value: string | undefined) {
  return value ?? '';
}

export function EstimateCalculationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState<number>();
  const [detail, setDetail] = useState<EstimateDetail>();
  const [templates, setTemplates] = useState<CostTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number>();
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
  const [parsedExcel, setParsedExcel] = useState(false);
  const [activeSheetKeys, setActiveSheetKeys] = useState<string[]>([]);
  const [invalidCells, setInvalidCells] = useState<Record<string, boolean>>({});
  const [feedbackResult, setFeedbackResult] = useState('承認待ち');
  const [loadingAction, setLoadingAction] = useState<LoadingAction>();
  const [error, setError] = useState('');
  const [workbookNotice, setWorkbookNotice] = useState('');

  const user = currentUser();
  const role = roleOf(user);
  const canOpenPage = role !== 'PREPRESS' && role !== 'FACTORY';
  const canViewCosts = can('viewSensitiveCosts', user);
  const hasInvalidCell = Object.values(invalidCells).some(Boolean);
  const sheets = workbook?.sheets ?? [];
  const recommendedSheet = sheets.find((sheet) => sheet.recommended) ?? sheets[0];
  const currentQuoteDocument = detail?.quoteDocuments[0];
  const selectedQuoteVersion = quoteVersions.find((version) => version.quoteVersionId === activeQuoteVersionId) ?? detail?.currentVersion;
  const selectedGridTemplate = gridTemplates.find((template) => template.templateVersionId === gridWorkbook?.templateVersionId);
  const latestVersionDocument = detail?.quoteDocuments.find((document) => document.quoteVersionId === activeQuoteVersionId);
  const quoteDraftOnSelectedRound = quoteDraft?.quoteVersionId === activeQuoteVersionId;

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
        const [loadedDetail, templateOptions, gridTemplateOptions, loadedQuoteVersions, loadedQuoteDraft] = await Promise.all([
          platformClient.getEstimateDetail(caseRecord.caseId),
          platformClient.listCostTemplates(),
          platformClient.listCostGridTemplates(),
          platformClient.listQuoteVersions(caseRecord.caseId),
          platformClient.getQuoteDocumentDraft(caseRecord.caseId)
        ]);
        if (!mounted) {
          return;
        }
        setCaseId(caseRecord.caseId);
        setDetail(loadedDetail);
        setTemplates(templateOptions);
        setGridTemplates(gridTemplateOptions);
        setQuoteVersions(loadedQuoteVersions);
        setQuoteDraft(loadedQuoteDraft);
        const defaultTemplate = templateOptions.find((template) => template.isDefault) ?? templateOptions[0];
        setSelectedTemplateId((current) => current ?? defaultTemplate?.id);
        const defaultGridTemplate = gridTemplateOptions.find((template) => template.status === 'PUBLISHED') ?? gridTemplateOptions[0];
        setSelectedGridTemplateId((current) => current ?? defaultGridTemplate?.templateVersionId);
        const currentQuoteVersion = loadedQuoteVersions.find((version) => version.status === '現行') ?? loadedQuoteVersions[0] ?? loadedDetail.currentVersion;
        setActiveQuoteVersionId(currentQuoteVersion?.quoteVersionId);
        if (currentQuoteVersion) {
          try {
            const loadedGridWorkbook = await platformClient.getGridWorkbookByVersion(caseRecord.caseId, currentQuoteVersion.quoteVersionId);
            if (mounted) {
              setGridWorkbook(loadedGridWorkbook);
              setSelectedGridSheetName(loadedGridWorkbook.sheets[0]?.sheetName);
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
          if (!mounted) {
            return;
          }
          setWorkbook(loadedWorkbook);
          setParsedExcel(loadedWorkbook.status === 'parsed' || loadedWorkbook.status === 'saved');
          const defaultSheet = loadedWorkbook.sheets.find((sheet) => sheet.recommended) ?? loadedWorkbook.sheets[0];
          setActiveSheetKeys(defaultSheet ? [String(defaultSheet.id)] : []);
        } catch (caught) {
          if (!mounted) {
            return;
          }
          setWorkbook(undefined);
          setParsedExcel(false);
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
        setTemplates([]);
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
      const next = await platformClient.getGridWorkbookByVersion(caseId, versionId);
      setGridWorkbook(next);
      setSelectedGridSheetName(next.sheets[0]?.sheetName);
    } catch {
      setGridWorkbook(undefined);
      setSelectedGridSheetName(undefined);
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
        setSelectedGridSheetName(created.sheets[0]?.sheetName);
        setSelectedGridCell(undefined);
        setGridCellDraft({});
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
        setQuoteDraft(await platformClient.getQuoteDocumentDraft(caseId));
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

  const generateGridQuoteDocument = async () => {
    await runAction(
      'gridQuote',
      async () => {
        if (!gridWorkbook || !selectedGridSheetName) {
          throw new Error('見積に使う数量シートが選択されていません。');
        }
        await platformClient.generateQuoteDocumentFromGridWorkbook(gridWorkbook.id, { sheetName: selectedGridSheetName });
        if (caseId) {
          setDetail(await platformClient.getEstimateDetail(caseId));
          setQuoteDraft(await platformClient.getQuoteDocumentDraft(caseId));
        }
      },
      'Gridから概算見積書を生成しました',
      'Grid概算見積書の生成に失敗しました'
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

  const generateEstimateQuote = async () => {
    await runAction(
      'quote',
      async () => {
        const current = requireWorkbook();
        if (!caseId) {
          throw new Error('案件IDが取得できません。');
        }
        await platformClient.generateEstimateQuoteFromWorkbook(current.id, { caseId, sheetId: recommendedSheet?.id });
      },
      '概算見積書を生成しました',
      '概算見積書の生成に失敗しました'
    );
  };

  const uploadProps: UploadProps = {
    accept: '.xlsx',
    showUploadList: false,
    beforeUpload: (file) => {
      void runAction(
        'upload',
        async () => {
          if (!caseId) {
            throw new Error('案件IDが取得できません。');
          }
          const uploaded = await platformClient.uploadCostExcel(caseId, file, selectedTemplateId);
          setWorkbook(uploaded);
          setParsedExcel(true);
          setWorkbookNotice('');
          const defaultSheet = uploaded.sheets.find((sheet) => sheet.recommended) ?? uploaded.sheets[0];
          setActiveSheetKeys(defaultSheet ? [String(defaultSheet.id)] : []);
        },
        'Excelを解析しました',
        'Excelアップロードに失敗しました'
      );
      return false;
    }
  };

  const saveTemplate = async () => {
    await runAction(
      'template',
      async () => {
        const saved = await platformClient.saveAsCostTemplate(requireWorkbook().id);
        setTemplates((current) => [...current.filter((item) => item.id !== saved.id), saved]);
      },
      'テンプレートとして保存しました',
      'テンプレート保存に失敗しました'
    );
  };

  const exportWorkbook = async (sheetId?: number) => {
    await runAction(
      sheetId ? 'sheetExport' : 'export',
      async () => {
        await platformClient.exportCaseCostExcel(requireWorkbook().id, sheetId);
      },
      'Excelを出力しました',
      'Excel出力に失敗しました'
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

  const registerFeedback = async () => {
    await runAction(
      'feedback',
      async () => {
        if (!caseId) {
          throw new Error('案件IDが取得できません。');
        }
        const next = await platformClient.registerQuoteFeedback({
          caseId,
          quoteDocumentId: currentQuoteDocument?.quoteDocumentId,
          decision: 'CONFIRMED'
        });
        setDetail(next);
        setFeedbackResult('承認');
      },
      'フィードバックを登録しました',
      'フィードバック登録に失敗しました'
    );
  };

  const goToProof = async () => {
    await runAction(
      'proof',
      async () => {
        if (feedbackResult !== '承認') {
          throw new Error('承認登録後に校正依頼へ進むことができます。');
        }
        navigate('/proofs');
      },
      '校正依頼一覧へ移動しました',
      '校正依頼へ移動できませんでした'
    );
  };

  const tableColumns = (sheet: CostSheet): TableColumnsType<CostRow> => [
    {
      title: '部材',
      dataIndex: 'part',
      width: 128,
      render: (value, row) => (
        <Input className="cost-sheet-input" value={rowText(value)} placeholder="—" onChange={(event) => void updateCell(sheet.id, row.id, 'part', event.target.value)} />
      )
    },
    {
      title: '材料',
      dataIndex: 'material',
      width: 220,
      render: (value, row) => (
        <Input className="cost-sheet-input" value={rowText(value)} placeholder="—" onChange={(event) => void updateCell(sheet.id, row.id, 'material', event.target.value)} />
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
      render: (value, row) => (
        <Input className="cost-sheet-input" value={rowText(value)} placeholder="—" onChange={(event) => void updateCell(sheet.id, row.id, 'process', event.target.value)} />
      )
    },
    {
      title: '加工先',
      dataIndex: 'supplier',
      width: 150,
      render: (value, row) => (
        <Input className="cost-sheet-input" value={rowText(value)} placeholder="—" onChange={(event) => void updateCell(sheet.id, row.id, 'supplier', event.target.value)} />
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
              loading={loadingAction === 'quote'}
              disabled={Boolean(loadingAction) || hasInvalidCell || !workbook}
              onClick={() => void generateEstimateQuote()}
            >
              概算見積書を生成
            </Button>
          </Space>
        }
      />

      {error ? <Alert showIcon type="error" title="概算見積データを取得できません" description={error} /> : null}

      <Spin spinning={loadingAction === 'load'}>
        {detail ? <CaseOverview detail={detail} /> : !error ? <Empty description="案件データがありません" /> : null}

        <Card className="qf-card grid-workbook-card" title="Excelテンプレート計算グリッド">
          <div className="cost-template-bar">
            <Space wrap>
              <Select
                className="cost-template-select"
                value={selectedGridTemplateId}
                placeholder="Gridテンプレートを選択"
                options={gridTemplates.map((template) => ({
                  value: template.templateVersionId,
                  label: `${template.templateName} / ${template.versionNo} / ${template.status}`
                }))}
                onChange={setSelectedGridTemplateId}
                notFoundContent="Gridテンプレートがありません"
              />
              <Button loading={loadingAction === 'grid'} disabled={!caseId || !activeQuoteVersionId || !selectedGridTemplateId || Boolean(gridWorkbook)} onClick={() => void createGridWorkbook()}>
                テンプレートから作成
              </Button>
              <Button loading={loadingAction === 'round'} disabled={!caseId || Boolean(loadingAction)} onClick={() => void createQuoteRound()}>
                新しい見積ラウンド
              </Button>
              <Button loading={loadingAction === 'gridTemplate'} disabled={!gridWorkbook || gridWorkbook.readonly || Boolean(loadingAction)} onClick={openSaveGridTemplateModal}>
                テンプレート草稿として保存
              </Button>
              <Button type="primary" loading={loadingAction === 'gridQuote'} disabled={!gridWorkbook || gridWorkbook.readonly || Boolean(loadingAction)} onClick={() => void generateGridQuoteDocument()}>
                Gridから概算見積書を生成
              </Button>
            </Space>
          </div>
          {quoteVersions.length ? (
            <Tabs
              className="quote-round-tabs"
              activeKey={activeQuoteVersionId ? String(activeQuoteVersionId) : undefined}
              items={quoteVersions.map((version) => ({
                key: String(version.quoteVersionId),
                label: (
                  <Space size={6}>
                    <span>{version.versionNo}</span>
                    <Tag color={version.status === '現行' ? 'blue' : 'default'}>{version.status}</Tag>
                  </Space>
                )
              }))}
              onChange={(key) => void loadGridWorkbookForVersion(Number(key))}
            />
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="見積ラウンドがありません" />
          )}
          <QuoteRoundBindingSummary
            version={selectedQuoteVersion}
            workbook={gridWorkbook}
            templateName={selectedGridTemplate?.templateName}
            quoteDraft={quoteDraft}
            quoteDraftOnSelectedRound={quoteDraftOnSelectedRound}
            latestDocument={latestVersionDocument}
            selectedSheetName={selectedGridSheetName}
          />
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
              <Alert showIcon type="info" title="この見積ラウンドには計算グリッドがありません。" description="テンプレートを選択して作成してください。" />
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

        <Card className="qf-card" title="原価計算テンプレート">
          <div className="cost-template-bar">
            <Select
              className="cost-template-select"
              value={selectedTemplateId}
              loading={loadingAction === 'load'}
              placeholder="テンプレートを選択"
              options={templates.map((template) => ({ value: template.id, label: template.name }))}
              onChange={setSelectedTemplateId}
              notFoundContent="テンプレートがありません"
            />
            <Space wrap>
              <Upload {...uploadProps}>
                <Button icon={<UploadOutlined />} loading={loadingAction === 'upload'} disabled={Boolean(loadingAction) || !caseId}>
                  Excelアップロード
                </Button>
              </Upload>
              <Button icon={<SaveOutlined />} loading={loadingAction === 'template'} disabled={Boolean(loadingAction) || !workbook} onClick={() => void saveTemplate()}>
                テンプレート保存
              </Button>
              <Button icon={<DownloadOutlined />} loading={loadingAction === 'export'} disabled={Boolean(loadingAction) || !workbook} onClick={() => void exportWorkbook()}>
                Excel出力
              </Button>
              <Tag color={parsedExcel ? 'success' : 'default'} icon={parsedExcel ? <CheckCircleOutlined /> : undefined}>
                {parsedExcel ? 'Excel解析済み' : '未解析'}
              </Tag>
            </Space>
          </div>
        </Card>

        <Card className="qf-card quantity-workbench-card" title="数量別原価計算">
          {workbookNotice && !workbook ? <Alert showIcon type="info" title="原価計算データがありません" description={workbookNotice} /> : null}
          {sheets.length > 0 ? (
            <Collapse activeKey={activeSheetKeys} onChange={(keys) => setActiveSheetKeys(Array.isArray(keys) ? keys.map(String) : [String(keys)])} items={quantityItems} />
          ) : (
            <Empty description="数量別原価計算データがありません" />
          )}
        </Card>

        {recommendedSheet ? (
          <div className="customer-area-grid">
            <Card className="qf-card" title="顧客提出用プレビュー">
              <p className="muted">ここには顧客に表示できる内容のみを表示します。</p>
              <Descriptions column={1} size="small">
                <Descriptions.Item label="商品名">{displayValue(detail?.caseBrief.productName)}</Descriptions.Item>
                <Descriptions.Item label="推奨数量">{numberFormatter.format(recommendedSheet.quantity)}</Descriptions.Item>
                <Descriptions.Item label="単価">{yenFormatter.format(recommendedSheet.summary.unitPrice)}</Descriptions.Item>
                <Descriptions.Item label="合計">{yenFormatter.format(recommendedSheet.summary.salesTotal)}</Descriptions.Item>
                <Descriptions.Item label="見積有効期限">—</Descriptions.Item>
              </Descriptions>
              <Space className="customer-card-actions">
                <Button icon={<FilePdfOutlined />} loading={loadingAction === 'pdf'} disabled={Boolean(loadingAction)} onClick={() => message.info('PDF出力は概算見積書生成画面で実行してください。')}>
                  PDF出力
                </Button>
                <Button type="primary" icon={<SendOutlined />} loading={loadingAction === 'send'} disabled={Boolean(loadingAction)} onClick={() => message.info('顧客送信は概算見積書生成画面で実行してください。')}>
                  顧客へ送信
                </Button>
              </Space>
            </Card>

            <Card className="qf-card" title="顧客フィードバック">
              <Descriptions column={1} size="small">
                <Descriptions.Item label="フィードバック結果">
                  <Tag color={feedbackResult === '承認' ? 'success' : 'default'}>{feedbackResult}</Tag>
                </Descriptions.Item>
              </Descriptions>
              <Alert showIcon type="info" title="承認登録後に「校正依頼へ進む」が有効になります。" />
              <Space className="customer-card-actions">
                <Button loading={loadingAction === 'feedback'} disabled={Boolean(loadingAction) || !caseId} onClick={() => void registerFeedback()}>
                  フィードバックを登録
                </Button>
                <Button type="primary" loading={loadingAction === 'proof'} disabled={feedbackResult !== '承認' || Boolean(loadingAction)} onClick={() => void goToProof()}>
                  校正依頼へ進む
                </Button>
              </Space>
            </Card>
          </div>
        ) : null}
      </Spin>
    </div>
  );
}

function QuoteRoundBindingSummary({
  version,
  workbook,
  templateName,
  quoteDraft,
  quoteDraftOnSelectedRound,
  latestDocument,
  selectedSheetName
}: {
  version?: QuoteVersion;
  workbook?: GridWorkbook;
  templateName?: string;
  quoteDraft?: QuoteDocumentDraft;
  quoteDraftOnSelectedRound: boolean;
  latestDocument?: EstimateDetail['quoteDocuments'][number];
  selectedSheetName?: string;
}) {
  return (
    <div className="grid-round-summary">
      <Descriptions column={4} size="small" bordered>
        <Descriptions.Item label="見積ラウンド">
          <Space size={6}>
            <span>{displayValue(version?.versionNo)}</span>
            {version?.status ? <Tag color={version.status === '鐝捐' ? 'blue' : 'default'}>{version.status}</Tag> : null}
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="変更理由">{displayValue(version?.changeSummary)}</Descriptions.Item>
        <Descriptions.Item label="grid workbook">{workbook ? `#${workbook.id}` : '未作成'}</Descriptions.Item>
        <Descriptions.Item label="template">{displayValue(templateName ?? (workbook ? `#${workbook.templateVersionId}` : undefined))}</Descriptions.Item>
        <Descriptions.Item label="quote draft">
          {quoteDraftOnSelectedRound && quoteDraft ? `#${quoteDraft.id ?? 'transient'} / version ${quoteDraft.quoteVersionId}` : '選択中ラウンドの草稿なし'}
        </Descriptions.Item>
        <Descriptions.Item label="quote document">
          {latestDocument ? `#${latestDocument.quoteDocumentId} / version ${latestDocument.quoteVersionId ?? '-'}` : '未生成'}
        </Descriptions.Item>
        <Descriptions.Item label="source sheet">{displayValue(selectedSheetName)}</Descriptions.Item>
        <Descriptions.Item label="readonly">{workbook?.readonly ? <Tag>history</Tag> : <Tag color="green">editable</Tag>}</Descriptions.Item>
      </Descriptions>
      {workbook?.readonly ? <Alert showIcon type="warning" title="履歴ラウンドは参照専用です。cell編集、テンプレート草稿保存、見積書生成はできません。" /> : null}
    </div>
  );
}

function CaseOverview({ detail }: { detail: EstimateDetail }) {
  const quantities = detail.quantityTiers.map((tier) => tier.quantity);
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
        <Descriptions.Item label="営業担当">—</Descriptions.Item>
        <Descriptions.Item label="回答期限">{displayValue(detail.caseBrief.expectedDeliveryDate)}</Descriptions.Item>
        <Descriptions.Item label="柄数">—</Descriptions.Item>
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
  const selectedSheet = workbook.sheets.find((sheet) => sheet.sheetName === selectedSheetName) ?? workbook.sheets[0];
  const cellMap = new Map(selectedSheet?.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]) ?? []);
  const columns: TableColumnsType<GridRow> = [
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
    ...(selectedSheet?.columns.map((column) => ({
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
    })) ?? [])
  ];

  if (!selectedSheet) {
    return <Empty description="Grid sheetがありません" />;
  }
  const selectedCellCanEdit =
    Boolean(selectedCell) && !workbook.readonly && selectedCell?.cellRole !== 'fixed';

  return (
    <div className="grid-workbook-panel">
      <Tabs
        activeKey={selectedSheet.sheetName}
        items={workbook.sheets.map((sheet) => ({
          key: sheet.sheetName,
          label: (
            <Space size={6}>
              <span>{sheet.sheetName}</span>
              <Tag>{sheet.sheetRole}</Tag>
            </Space>
          )
        }))}
        onChange={onSelectSheet}
      />
      {workbook.readonly ? <Alert showIcon type="warning" title="この見積ラウンドは履歴のため編集できません。" /> : null}
      <div className="grid-workbook-layout">
        <Table<GridRow> className="excel-like-table grid-workbook-table" rowKey="rowKey" columns={columns} dataSource={selectedSheet.rows} pagination={false} size="small" scroll={{ x: 1500 }} bordered />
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
      <div className="cost-sheet-toolbar">
        <div>
          <h3>原価計算シート（編集可能）</h3>
          <p className="muted">前の数量からコピーして調整することができます。</p>
        </div>
        <Space wrap>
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

      <Table<CostRow> className="excel-like-table" rowKey="id" columns={columns} dataSource={sheet.rows} pagination={false} size="small" scroll={{ x: 1520 }} bordered />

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
  );
}
