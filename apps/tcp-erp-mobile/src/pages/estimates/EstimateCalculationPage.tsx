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
import type {
  CaseCostWorkbook,
  CostRow,
  CostSheet,
  CostTemplate,
  EstimateDetail,
  GridCell,
  GridRow,
  GridTemplate,
  GridWorkbook,
  QuoteVersion
} from '@tcp/api-client';
import type { TableColumnsType, UploadProps } from 'antd';
import { Alert, Button, Card, Collapse, Descriptions, Drawer, Empty, Input, Select, Space, Table, Tabs, Tag, Upload, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { can, currentUser, roleOf } from '../../auth/permissions';
import { DataRows } from '../../components/DataRows';
import { MobilePage } from '../../components/MobilePage';
import { ResponsiveTable } from '../../components/ResponsiveTable';
import { StatusTag } from '../../components/StatusTag';
import { display, numberFormatter, yenFormatter } from '../../components/format';
import { platformClient } from '../../services/platformClient';

type LoadingAction =
  | 'load'
  | 'quote'
  | 'upload'
  | 'template'
  | 'export'
  | 'save'
  | 'sheetSave'
  | 'sheetExport'
  | 'copy'
  | 'feedback'
  | 'proof'
  | 'grid'
  | 'gridSave'
  | 'gridTemplate'
  | 'gridQuote'
  | 'round';

type EditableCostRowField = keyof Pick<CostRow, 'orderQuantity' | 'unitCost' | 'part' | 'material' | 'size' | 'printColor' | 'process' | 'supplier' | 'note'>;

type PendingCostCell = {
  sheetId: number;
  rowId: number;
  field: EditableCostRowField;
  value: string;
};

function normalizeNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const numeric = Number(String(value).replaceAll(',', ''));
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : undefined;
}

export function EstimateCalculationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState<number>();
  const [detail, setDetail] = useState<EstimateDetail>();
  const [templates, setTemplates] = useState<CostTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number>();
  const [workbook, setWorkbook] = useState<CaseCostWorkbook>();
  const [workbookNotice, setWorkbookNotice] = useState('');
  const [gridTemplates, setGridTemplates] = useState<GridTemplate[]>([]);
  const [selectedGridTemplateId, setSelectedGridTemplateId] = useState<number>();
  const [quoteVersions, setQuoteVersions] = useState<QuoteVersion[]>([]);
  const [activeQuoteVersionId, setActiveQuoteVersionId] = useState<number>();
  const [gridWorkbook, setGridWorkbook] = useState<GridWorkbook>();
  const [selectedGridSheetName, setSelectedGridSheetName] = useState<string>();
  const [selectedGridCell, setSelectedGridCell] = useState<GridCell>();
  const [gridCellDraft, setGridCellDraft] = useState<{ rawValue?: string; formulaText?: string }>({});
  const [feedbackResult, setFeedbackResult] = useState('承認待ち');
  const [loadingAction, setLoadingAction] = useState<LoadingAction | undefined>('load');
  const [error, setError] = useState('');
  const [activeSheetKeys, setActiveSheetKeys] = useState<string[]>([]);
  const [pendingCostCells, setPendingCostCells] = useState<Record<string, PendingCostCell>>({});

  const user = currentUser();
  const canOpenPage = roleOf(user) !== 'PREPRESS' && roleOf(user) !== 'FACTORY';
  const canViewCosts = can('viewSensitiveCosts', user);
  const sheets = workbook?.sheets ?? [];
  const recommendedSheet = sheets.find((sheet) => sheet.recommended) ?? sheets[0];
  const currentQuoteDocument = detail?.quoteDocuments[0];
  const selectedQuoteVersion = quoteVersions.find((version) => version.quoteVersionId === activeQuoteVersionId) ?? detail?.currentVersion;
  const pendingCostCellCount = Object.keys(pendingCostCells).length;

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
      const [loadedDetail, templateOptions, gridTemplateOptions, loadedQuoteVersions] = await Promise.all([
        platformClient.getEstimateDetail(caseRecord.caseId),
        platformClient.listCostTemplates(),
        platformClient.listCostGridTemplates(),
        platformClient.listQuoteVersions(caseRecord.caseId)
      ]);
      setCaseId(caseRecord.caseId);
      setDetail(loadedDetail);
      setTemplates(templateOptions);
      setGridTemplates(gridTemplateOptions);
      setQuoteVersions(loadedQuoteVersions);
      setSelectedTemplateId((current) => current ?? templateOptions.find((template) => template.isDefault)?.id ?? templateOptions[0]?.id);
      setSelectedGridTemplateId((current) => current ?? gridTemplateOptions.find((template) => template.status === 'PUBLISHED')?.templateVersionId ?? gridTemplateOptions[0]?.templateVersionId);
      const currentQuoteVersion = loadedQuoteVersions.find((version) => version.status === '現行') ?? loadedQuoteVersions[0] ?? loadedDetail.currentVersion;
      setActiveQuoteVersionId(currentQuoteVersion?.quoteVersionId);
      if (currentQuoteVersion) {
        try {
          const loadedGridWorkbook = await platformClient.getGridWorkbookByVersion(caseRecord.caseId, currentQuoteVersion.quoteVersionId);
          setGridWorkbook(loadedGridWorkbook);
          setSelectedGridSheetName(loadedGridWorkbook.sheets[0]?.sheetName);
        } catch {
          setGridWorkbook(undefined);
          setSelectedGridSheetName(undefined);
        }
      }
      try {
        const loadedWorkbook = await platformClient.getCaseCostWorkbook(caseRecord.caseId);
        setWorkbook(loadedWorkbook);
        setPendingCostCells({});
        const defaultSheet = loadedWorkbook.sheets.find((sheet) => sheet.recommended) ?? loadedWorkbook.sheets[0];
        setActiveSheetKeys(defaultSheet ? [String(defaultSheet.id)] : []);
      } catch (caught) {
        setWorkbook(undefined);
        setPendingCostCells({});
        setWorkbookNotice(caught instanceof Error ? caught.message : '原価計算データがまだ作成されていません。');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '概算見積データの取得に失敗しました。');
    } finally {
      setLoadingAction(undefined);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function runAction(action: LoadingAction, task: () => Promise<void>, success: string, failure: string) {
    setLoadingAction(action);
    try {
      await task();
      message.success(success);
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : failure);
    } finally {
      setLoadingAction(undefined);
    }
  }

  const uploadProps: UploadProps = {
    accept: '.xlsx',
    showUploadList: false,
    beforeUpload: (file) => {
      void runAction(
        'upload',
        async () => {
          if (!caseId) throw new Error('案件IDが取得できません。');
          const uploaded = await platformClient.uploadCostExcel(caseId, file, selectedTemplateId);
          setWorkbook(uploaded);
          setPendingCostCells({});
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

  const loadGridWorkbookForVersion = async (versionId: number) => {
    if (!caseId) return;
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

  const createGridWorkbook = () =>
    runAction(
      'grid',
      async () => {
        if (!caseId || !activeQuoteVersionId || !selectedGridTemplateId) throw new Error('テンプレートまたは見積ラウンドが選択されていません。');
        const created = await platformClient.createGridWorkbook(caseId, activeQuoteVersionId, { templateVersionId: selectedGridTemplateId });
        setGridWorkbook(created);
        setSelectedGridSheetName(created.sheets[0]?.sheetName);
      },
      '計算グリッドを作成しました',
      '計算グリッドの作成に失敗しました'
    );

  const createQuoteRound = () =>
    runAction(
      'round',
      async () => {
        if (!caseId) throw new Error('案件IDが取得できません。');
        const created = await platformClient.createQuoteVersion(caseId, {
          sourceVersionId: activeQuoteVersionId,
          changeSummary: 'モバイルから作成した見積ラウンド'
        });
        setQuoteVersions(await platformClient.listQuoteVersions(caseId));
        await loadGridWorkbookForVersion(created.quoteVersionId);
        setDetail(await platformClient.getEstimateDetail(caseId));
      },
      '新しい見積ラウンドを作成しました',
      '見積ラウンドの作成に失敗しました'
    );

  const saveGridCell = () =>
    runAction(
      'gridSave',
      async () => {
        if (!gridWorkbook || !selectedGridCell || !selectedGridSheetName) throw new Error('編集するセルが選択されていません。');
        const updated = await platformClient.updateGridWorkbookCells(gridWorkbook.id, [
          {
            sheetName: selectedGridSheetName,
            cellRef: selectedGridCell.cellRef,
            rawValue: gridCellDraft.rawValue,
            formulaText: gridCellDraft.formulaText
          }
        ]);
        setGridWorkbook(updated);
        setSelectedGridCell(undefined);
        setGridCellDraft({});
      },
      'セルを再計算しました',
      'セルの保存に失敗しました'
    );

  const generateGridQuoteDocument = () =>
    runAction(
      'gridQuote',
      async () => {
        if (!gridWorkbook || !selectedGridSheetName) throw new Error('見積に使う数量シートが選択されていません。');
        await platformClient.generateQuoteDocumentFromGridWorkbook(gridWorkbook.id, { sheetName: selectedGridSheetName });
        if (caseId) setDetail(await platformClient.getEstimateDetail(caseId));
      },
      'Gridから概算見積書を生成しました',
      'Grid概算見積書の生成に失敗しました'
    );

  const updateCell = async (sheetId: number, rowId: number, field: EditableCostRowField, rawValue: string | number) => {
    if (field === 'orderQuantity' || field === 'unitCost') {
      const numeric = normalizeNumber(rawValue);
      if (numeric === undefined) {
        throw new Error('0以上の数値を入力してください。');
      }
      return platformClient.updateCostSheetCell(sheetId, rowId, { field, value: numeric });
    }
    return platformClient.updateCostSheetCell(sheetId, rowId, { field, value: String(rawValue) });
  };

  const costCellKey = (sheetId: number, rowId: number, field: EditableCostRowField) => `${sheetId}:${rowId}:${field}`;

  const draftCostCell = (sheetId: number, rowId: number, field: EditableCostRowField, value: string) => {
    const key = costCellKey(sheetId, rowId, field);
    setPendingCostCells((current) => ({
      ...current,
      [key]: { sheetId, rowId, field, value }
    }));
  };

  const flushPendingCostCells = async () => {
    const cells = Object.values(pendingCostCells);
    if (!cells.length) {
      return workbook;
    }
    let latest = workbook;
    for (const cell of cells) {
      latest = await updateCell(cell.sheetId, cell.rowId, cell.field, cell.value);
    }
    setPendingCostCells({});
    if (latest) {
      setWorkbook(latest);
    }
    return latest;
  };

  const costInput = (sheet: CostSheet, row: CostRow, field: EditableCostRowField, value: string | number | undefined) => {
    const key = costCellKey(sheet.id, row.id, field);
    const draft = pendingCostCells[key]?.value;
    return (
      <Input
        value={draft ?? String(value ?? '')}
        onChange={(event) => draftCostCell(sheet.id, row.id, field, event.target.value)}
      />
    );
  };

  const saveWorkbook = () =>
    runAction('save', async () => {
      const latest = await flushPendingCostCells();
      if (!latest) throw new Error('原価計算データがありません。');
      setWorkbook(await platformClient.saveCaseCostWorkbook(latest));
    }, '保存して再計算しました', '下書き保存に失敗しました');

  const generateEstimateQuote = () =>
    runAction('quote', async () => {
      const latest = await flushPendingCostCells();
      if (!latest || !caseId) throw new Error('原価計算データがありません。');
      await platformClient.generateEstimateQuoteFromWorkbook(latest.id, { caseId, sheetId: recommendedSheet?.id });
      setDetail(await platformClient.getEstimateDetail(caseId));
    }, '概算見積書を生成しました', '概算見積書の生成に失敗しました');

  const registerFeedback = () =>
    runAction('feedback', async () => {
      if (!caseId) throw new Error('案件IDが取得できません。');
      setDetail(await platformClient.registerQuoteFeedback({ caseId, quoteDocumentId: currentQuoteDocument?.quoteDocumentId, decision: 'CONFIRMED' }));
      setFeedbackResult('承認');
    }, 'フィードバックを登録しました', 'フィードバック登録に失敗しました');

  const saveTemplate = () =>
    runAction('template', async () => {
      if (!workbook) throw new Error('原価計算データがありません。');
      const saved = await platformClient.saveAsCostTemplate(workbook.id);
      setTemplates((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
    }, 'テンプレートとして保存しました', 'テンプレート保存に失敗しました');

  const exportWorkbook = (sheetId?: number) =>
    runAction(sheetId ? 'sheetExport' : 'export', async () => {
      if (!workbook) throw new Error('原価計算データがありません。');
      await platformClient.exportCaseCostExcel(workbook.id, sheetId);
    }, 'Excelを出力しました', 'Excel出力に失敗しました');

  const copySheet = (target: CostSheet, sourceId: number) =>
    runAction('copy', async () => {
      setWorkbook(await platformClient.copyCostSheet(target.id, sourceId));
      setPendingCostCells({});
    }, '他の数量からコピーしました', '数量シートのコピーに失敗しました');

  const costColumns = (sheet: CostSheet): TableColumnsType<CostRow> => [
    { title: '部位', dataIndex: 'part', width: 150, render: (value, row) => costInput(sheet, row, 'part', value) },
    { title: '素材', dataIndex: 'material', width: 180, render: (value, row) => costInput(sheet, row, 'material', value) },
    { title: 'サイズ', dataIndex: 'size', width: 160, render: (value, row) => costInput(sheet, row, 'size', value) },
    { title: '色', dataIndex: 'printColor', width: 180, render: (value, row) => costInput(sheet, row, 'printColor', value) },
    { title: '工程', dataIndex: 'process', width: 170, render: (value, row) => costInput(sheet, row, 'process', value) },
    { title: '仕入先', dataIndex: 'supplier', width: 160, render: (value, row) => costInput(sheet, row, 'supplier', value) },
    { title: '発注数量', dataIndex: 'orderQuantity', align: 'right', width: 140, render: (value, row) => costInput(sheet, row, 'orderQuantity', value) },
    { title: '単価', dataIndex: 'unitCost', align: 'right', width: 130, render: (value, row) => canViewCosts ? costInput(sheet, row, 'unitCost', value) : '権限なし' },
    { title: '金額', dataIndex: 'amount', align: 'right', width: 130, render: (value) => canViewCosts ? yenFormatter.format(Number(value ?? 0)) : '権限なし' },
    { title: '備考', dataIndex: 'note', width: 180, render: (value, row) => costInput(sheet, row, 'note', value) }
  ];

  const gridRows = useMemo(() => {
    const selectedSheet = gridWorkbook?.sheets.find((sheet) => sheet.sheetName === selectedGridSheetName) ?? gridWorkbook?.sheets[0];
    const cellMap = new Map(selectedSheet?.cells.map((cell) => [`${cell.rowKey}:${cell.columnKey}`, cell]) ?? []);
    const columns: TableColumnsType<GridRow> = [
      { title: '行', dataIndex: 'label', fixed: 'left', width: 130, render: (_, row) => <><strong>{row.label}</strong><div className="muted">R{row.rowNo}</div></> },
      ...(selectedSheet?.columns.map((column) => ({
        title: `${column.columnRef} ${column.label}`,
        dataIndex: column.columnKey,
        width: 150,
        render: (_: unknown, row: GridRow) => {
          const cell = cellMap.get(`${row.rowKey}:${column.columnKey}`);
          if (!cell) return '—';
          return (
            <Button
              size="small"
              block
              disabled={gridWorkbook?.readonly}
              onClick={() => {
                setSelectedGridCell(cell);
                setGridCellDraft({ rawValue: cell.rawValue ?? '', formulaText: cell.formulaText ?? '' });
              }}
            >
              {cell.calculatedValue ?? cell.rawValue ?? '—'} {cell.formulaText ? 'fx' : ''}
            </Button>
          );
        }
      })) ?? [])
    ];
    return { selectedSheet, columns };
  }, [gridWorkbook, selectedGridSheetName]);

  if (!canOpenPage) {
    return (
      <MobilePage title="数量別原価計算" breadcrumb={['見積案件']} backTo="/estimates">
        <Alert type="warning" showIcon title="このページを表示する権限がありません。" />
      </MobilePage>
    );
  }

  return (
    <MobilePage title="数量別原価計算" breadcrumb={['見積案件', id ?? '—']} loading={loadingAction === 'load'} error={error} backTo="/estimates">
      {detail ? (
        <Card className="qf-card" title="案件概要">
          <DataRows
            rows={[
              { label: '案件番号', value: detail.caseBrief.caseNo },
              { label: '顧客', value: detail.caseBrief.customerName },
              { label: '商品', value: detail.caseBrief.productName },
              { label: 'ステータス', value: <StatusTag status={detail.caseBrief.status} /> },
              { label: '回答期限', value: display(detail.caseBrief.expectedDeliveryDate) }
            ]}
          />
        </Card>
      ) : null}

      <div className="mobile-sticky-actions">
        <Button icon={<SaveOutlined />} disabled={!workbook || Boolean(loadingAction)} onClick={() => void saveWorkbook()}>
          {pendingCostCellCount ? `保存(${pendingCostCellCount})` : '保存'}
        </Button>
        <Button type="primary" icon={<FilePdfOutlined />} disabled={!workbook || Boolean(loadingAction)} onClick={() => void generateEstimateQuote()}>概算生成</Button>
        <Button icon={<SendOutlined />} onClick={() => navigate(`/estimates/${encodeURIComponent(id ?? '')}/quote-preview`)}>見積書</Button>
      </div>

      <Tabs
        items={[
          {
            key: 'grid',
            label: 'Grid',
            children: (
              <div className="mobile-card-grid">
                <Card className="qf-card" title="見積ラウンド・Grid">
                  <Space orientation="vertical" className="full-width">
                    <Select
                      value={activeQuoteVersionId}
                      options={quoteVersions.map((version) => ({ value: version.quoteVersionId, label: `${version.versionNo} / ${version.status}` }))}
                      onChange={(value) => void loadGridWorkbookForVersion(value)}
                    />
                    <Select
                      value={selectedGridTemplateId}
                      options={gridTemplates.map((template) => ({ value: template.templateVersionId, label: `${template.templateName} / ${template.status}` }))}
                      onChange={setSelectedGridTemplateId}
                      placeholder="Gridテンプレート"
                    />
                    <Space wrap>
                      <Button onClick={() => void createQuoteRound()} loading={loadingAction === 'round'}>新ラウンド</Button>
                      <Button onClick={() => void createGridWorkbook()} loading={loadingAction === 'grid'} disabled={!selectedGridTemplateId || !selectedQuoteVersion}>Grid作成</Button>
                      <Button type="primary" onClick={() => void generateGridQuoteDocument()} loading={loadingAction === 'gridQuote'} disabled={!gridWorkbook || gridWorkbook.readonly}>Grid見積生成</Button>
                    </Space>
                  </Space>
                </Card>
                {gridWorkbook && gridRows.selectedSheet ? (
                  <Card className="qf-card" title="計算グリッド">
                    <Tabs
                      activeKey={gridRows.selectedSheet.sheetName}
                      items={gridWorkbook.sheets.map((sheet) => ({ key: sheet.sheetName, label: sheet.sheetName }))}
                      onChange={setSelectedGridSheetName}
                    />
                    {gridWorkbook.readonly ? <Alert showIcon type="warning" title="履歴ラウンドは参照専用です。" /> : null}
                    <ResponsiveTable<GridRow> rowKey="rowKey" columns={gridRows.columns} dataSource={gridRows.selectedSheet.rows} scroll={{ x: 1500 }} />
                  </Card>
                ) : (
                  <Alert showIcon type="info" title="この見積ラウンドには計算グリッドがありません。" />
                )}
              </div>
            )
          },
          {
            key: 'cost',
            label: '原価Excel',
            children: (
              <div className="mobile-card-grid">
                <Card className="qf-card" title="原価計算テンプレート">
                  <Space orientation="vertical" className="full-width">
                    <Select
                      value={selectedTemplateId}
                      options={templates.map((template) => ({ value: template.id, label: template.name }))}
                      onChange={setSelectedTemplateId}
                      placeholder="テンプレート"
                    />
                    <Space wrap>
                      <Upload {...uploadProps}><Button icon={<UploadOutlined />} loading={loadingAction === 'upload'}>Excelアップロード</Button></Upload>
                      <Button icon={<SaveOutlined />} loading={loadingAction === 'template'} disabled={!workbook} onClick={() => void saveTemplate()}>テンプレート保存</Button>
                      <Button icon={<DownloadOutlined />} loading={loadingAction === 'export'} disabled={!workbook} onClick={() => void exportWorkbook()}>Excel出力</Button>
                      <Tag color={workbook ? 'success' : 'default'} icon={workbook ? <CheckCircleOutlined /> : undefined}>{workbook ? '解析済み' : '未解析'}</Tag>
                    </Space>
                  </Space>
                </Card>
                {workbookNotice && !workbook ? <Alert showIcon type="info" title="原価計算データがありません" description={workbookNotice} /> : null}
                {sheets.length ? (
                  <Collapse
                    activeKey={activeSheetKeys}
                    onChange={(keys) => setActiveSheetKeys(Array.isArray(keys) ? keys.map(String) : [String(keys)])}
                    items={sheets.map((sheet) => ({
                      key: String(sheet.id),
                      label: (
                        <Space wrap>
                          <strong>数量 {numberFormatter.format(sheet.quantity)}</strong>
                          <StatusTag status={sheet.status} />
                          {sheet.recommended ? <Tag color="blue">推奨</Tag> : null}
                          <span>{yenFormatter.format(sheet.summary.salesTotal)}</span>
                        </Space>
                      ),
                      children: (
                        <div className="mobile-card-grid">
                          <Space wrap>
                            <Button type="primary" icon={<SaveOutlined />} onClick={() => void saveWorkbook()} loading={loadingAction === 'save'}>
                              {pendingCostCellCount ? `保存して再計算(${pendingCostCellCount})` : '保存'}
                            </Button>
                            <Select
                              placeholder="他数量からコピー"
                              style={{ minWidth: 180 }}
                              options={sheets.filter((source) => source.id !== sheet.id).map((source) => ({ value: source.id, label: `${numberFormatter.format(source.quantity)} からコピー` }))}
                              onChange={(sourceId) => void copySheet(sheet, sourceId)}
                              suffixIcon={<CopyOutlined />}
                            />
                            <Button icon={<FileExcelOutlined />} onClick={() => void exportWorkbook(sheet.id)} loading={loadingAction === 'sheetExport'}>この数量をExcel出力</Button>
                          </Space>
                          <DataRows
                            rows={[
                              { label: '売価', value: yenFormatter.format(sheet.summary.unitPrice) },
                              { label: '売上合計', value: yenFormatter.format(sheet.summary.salesTotal) },
                              { label: '原価合計', value: canViewCosts ? yenFormatter.format(sheet.summary.costTotal ?? 0) : '権限なし' },
                              { label: '利益率', value: canViewCosts ? `${sheet.summary.marginRate?.toFixed(2) ?? '—'}%` : '権限なし' }
                            ]}
                          />
                          <Table<CostRow> rowKey="id" size="small" columns={costColumns(sheet)} dataSource={sheet.rows} pagination={false} scroll={{ x: 1520 }} bordered />
                        </div>
                      )
                    }))}
                  />
                ) : (
                  <Empty description="数量別原価計算データがありません" />
                )}
              </div>
            )
          },
          {
            key: 'customer',
            label: '顧客提出',
            children: (
              <div className="mobile-card-grid">
                <Card className="qf-card" title="顧客提出用プレビュー">
                  <DataRows
                    rows={[
                      { label: '商品名', value: display(detail?.caseBrief.productName) },
                      { label: '推奨数量', value: recommendedSheet ? numberFormatter.format(recommendedSheet.quantity) : '—' },
                      { label: '単価', value: recommendedSheet ? yenFormatter.format(recommendedSheet.summary.unitPrice) : '—' },
                      { label: '合計', value: recommendedSheet ? yenFormatter.format(recommendedSheet.summary.salesTotal) : '—' }
                    ]}
                  />
                </Card>
                <Card className="qf-card" title="顧客フィードバック">
                  <DataRows rows={[{ label: '結果', value: <StatusTag status={feedbackResult} /> }]} />
                  <Space wrap>
                    <Button loading={loadingAction === 'feedback'} disabled={!caseId} onClick={() => void registerFeedback()}>フィードバックを登録</Button>
                    <Button type="primary" loading={loadingAction === 'proof'} disabled={feedbackResult !== '承認'} onClick={() => navigate('/proofs')}>校正依頼へ進む</Button>
                  </Space>
                </Card>
              </div>
            )
          }
        ]}
      />

      <Drawer title="セル設定" open={Boolean(selectedGridCell)} placement="bottom" size="72vh" onClose={() => setSelectedGridCell(undefined)}>
        {selectedGridCell ? (
          <Space orientation="vertical" className="full-width">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="セル">{selectedGridCell.cellRef}</Descriptions.Item>
              <Descriptions.Item label="種別">{selectedGridCell.cellRole}</Descriptions.Item>
              <Descriptions.Item label="計算値">{display(selectedGridCell.calculatedValue)}</Descriptions.Item>
            </Descriptions>
            {selectedGridCell.errorMessage ? <Alert showIcon type="error" title="計算エラー" description={selectedGridCell.errorMessage} /> : null}
            <Input value={gridCellDraft.rawValue} disabled={gridWorkbook?.readonly || selectedGridCell.cellRole === 'fixed'} placeholder="値" onChange={(event) => setGridCellDraft((current) => ({ ...current, rawValue: event.target.value }))} />
            <Input.TextArea value={gridCellDraft.formulaText} disabled={gridWorkbook?.readonly || selectedGridCell.cellRole === 'fixed'} placeholder="=AC13*AF13" autoSize={{ minRows: 3 }} onChange={(event) => setGridCellDraft((current) => ({ ...current, formulaText: event.target.value }))} />
            <Button type="primary" loading={loadingAction === 'gridSave'} disabled={gridWorkbook?.readonly || selectedGridCell.cellRole === 'fixed'} onClick={() => void saveGridCell()}>
              セルを保存して再計算
            </Button>
          </Space>
        ) : null}
      </Drawer>
    </MobilePage>
  );
}
