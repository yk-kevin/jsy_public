import { Alert, Button, Card, Col, Input, InputNumber, Modal, Progress, Row, Select, Space, Table, Tabs, Tag, Timeline, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import {
  ActionPanel,
  BlockingReasons,
  FileListPanel,
  GenericRecordTable,
  KeyValueTable,
  ModuleStatusGrid,
  PrototypeOnlyAlert,
  PrototypeOnlyText,
  PrototypeStateSelector,
  RiskNotices,
  StateBoundary,
  StatusSummary
} from '../components/PrototypeChrome';
import {
  getCaseFlow,
  getCorrectionRequest,
  getCustomerDeliveryRequirements,
  getDownplateConfirmation,
  getFactoryCorrectionPackage,
  getFactoryProductionPackage,
  getFinalEstimate,
  getProductionPackage,
  getPurchaseOrderConfirmation,
  getQuoteHistory,
  getReceivingStatus,
  getSalesExport,
  getSampleResults
} from '../mockApi';
import type {
  BlockingReason,
  CaseFlow,
  CorrectionRequest,
  CorrectionStyle,
  CustomerDeliveryRequirements,
  DownplateConfirmation,
  FactoryCorrectionPackage,
  FactoryProductionPackage,
  FinalEstimate,
  ProofRequestField,
  ProductionPackage,
  PrototypeAction,
  PrototypeFile,
  PrototypeViewState,
  PurchaseOrderConfirmation,
  QuoteHistory,
  ReceivingStatus,
  SalesExport,
  SampleStyleRoundResult,
  SampleResults
} from '../types';

const { Text, Title, Paragraph } = Typography;
const DEMO_CASE_ID = 'QF-PROTOTYPE-0504';

type CasePageKey =
  | 'case'
  | 'quoteHistory'
  | 'correction'
  | 'factoryCorrection'
  | 'samples'
  | 'downplate'
  | 'productionPackage'
  | 'factoryPackage'
  | 'factoryShipment'
  | 'receiving'
  | 'purchaseOrder'
  | 'finalEstimate'
  | 'salesExport';

type PageMeta = {
  title: string;
  breadcrumb: string[];
  currentStage: string;
  nextAction: string;
  role: string;
  primaryAction: PrototypeAction;
  secondaryActions?: PrototypeAction[];
  blockers?: BlockingReason[];
};

function caseUrl(caseId: string, suffix = '') {
  return `/prototype/formal-production/cases/${encodeURIComponent(caseId)}${suffix}`;
}

const pageMeta: Record<CasePageKey, PageMeta> = {
  case: {
    title: '見積案件詳細 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '見積案件詳細'],
    currentStage: '量産資料パッケージ',
    nextAction: '資料パッケージ不足項目を確認し、工場共有前のブロックを解消する',
    role: '営業 / 営業責任者',
    primaryAction: { label: '量産資料へ進む', prototypeOnly: true },
    secondaryActions: [
      { label: '御見積履歴を見る', prototypeOnly: true },
      { label: 'リスク確認', prototypeOnly: true, disabledReason: '量産工場差異の営業確認が未完了' }
    ]
  },
  quoteHistory: {
    title: '御見積履歴 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '見積履歴'],
    currentStage: '概算見積 完了',
    nextAction: '最終選択された御見積版と数量候補を確認する',
    role: '営業 / 営業責任者',
    primaryAction: { label: '最終選択を変更', prototypeOnly: true, disabledReason: '量産資料パッケージで参照中' },
    secondaryActions: [{ label: '御見積書ダウンロード', prototypeOnly: true }]
  },
  correction: {
    title: '校正依頼書 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '校正依頼書'],
    currentStage: '校正依頼 revised',
    nextAction: 'スタイル別資料とサンプル予定数量を確認し、工場選択後に再共有する',
    role: '営業 / 制版',
    primaryAction: { label: '修正後に再共有', prototypeOnly: true, disabledReason: '画面内「工場へ共有」で工場種別と工場選択が必要' },
    secondaryActions: [{ label: '草稿保存', prototypeOnly: true }, { label: '新規スタイル', prototypeOnly: true }]
  },
  factoryCorrection: {
    title: '工場向け校正資料 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '工場向け校正資料'],
    currentStage: '工場確認済み',
    nextAction: '工場が最新版資料を確認し、必要添付ファイルをダウンロードする',
    role: '工場担当',
    primaryAction: { label: '確認済みにする', prototypeOnly: true, disabledReason: 'すでに確認済み' },
    secondaryActions: [{ label: '一括ダウンロード', prototypeOnly: true }]
  },
  samples: {
    title: 'サンプル結果管理 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', 'サンプル結果管理'],
    currentStage: '校正 R2 / 顧客確認中',
    nextAction: '工場交付サンプルを営業が受領し、部門分配と顧客サンプル送付結果を登録する',
    role: '営業',
    primaryAction: { label: '下版確認へ進む', prototypeOnly: true, disabledReason: 'スタイル B の顧客結果が未確認' },
    secondaryActions: [{ label: '次の校正ラウンドを開始', prototypeOnly: true, disabledReason: '差し戻し理由が未確定です' }]
  },
  downplate: {
    title: '下版確認 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '下版確認'],
    currentStage: '下版確認済み',
    nextAction: '量産資料パッケージを作成・確認する',
    role: '営業',
    primaryAction: { label: '量産資料へ進む', prototypeOnly: true },
    secondaryActions: [{ label: '下版確認をキャンセル', prototypeOnly: true, disabledReason: '資料パッケージ作成後のため確認が必要' }]
  },
  productionPackage: {
    title: '量産資料パッケージ Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '量産資料'],
    currentStage: '生産資料 82%',
    nextAction: '不足項目を解消し、工場共有の前提をそろえる',
    role: '営業 / 営業責任者',
    primaryAction: { label: '工場へ共有', prototypeOnly: true, disabledReason: '必須 2 項目が未完了' },
    secondaryActions: [
      { label: '試作仕様書生成', prototypeOnly: true },
      { label: 'CT ラベル生成', prototypeOnly: true, disabledReason: 'ラベル貼付画像の確認待ち' }
    ]
  },
  factoryPackage: {
    title: '工場向け量産資料 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '工場向け量産資料'],
    currentStage: '工場共有前 preview',
    nextAction: '工場が資料を確認し、添付ファイルをダウンロードする',
    role: '工場担当',
    primaryAction: { label: '確認済み閲覧', prototypeOnly: true },
    secondaryActions: [{ label: '一括ダウンロード', prototypeOnly: true }]
  },
  factoryShipment: {
    title: '工場生産 / 出荷 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '工場生産 / 出荷'],
    currentStage: 'shared_to_factory',
    nextAction: '工場確認後に生産中へ進める',
    role: '工場担当',
    primaryAction: { label: '生産中にする', prototypeOnly: true, disabledReason: '工場の確認済み閲覧が未完了' },
    secondaryActions: [{ label: '出荷済みにする', prototypeOnly: true, disabledReason: 'まだ生産中ではありません' }]
  },
  receiving: {
    title: '入荷 / 直送確認 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '入荷 / 直送確認'],
    currentStage: '出荷済み / 受領待ち',
    nextAction: '直送確認を登録し、発注書確認へ進む',
    role: '営業 / 倉庫',
    primaryAction: { label: '直送確認', prototypeOnly: true },
    secondaryActions: [{ label: '異常登録', prototypeOnly: true, disabledReason: '異常理由が未入力' }]
  },
  purchaseOrder: {
    title: '発注書内容最終確認 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '発注書確認'],
    currentStage: '発注書確認待ち',
    nextAction: '発注書とシステム正式データを目視確認する',
    role: '営業 / 財務',
    primaryAction: { label: '内容一致として確認', prototypeOnly: true, disabledReason: '入荷/直送確認が未完了' },
    secondaryActions: [{ label: '差異あり', prototypeOnly: true }]
  },
  finalEstimate: {
    title: '最終見積 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '最終見積'],
    currentStage: '最終見積未生成',
    nextAction: '発注書確認後に正式数量で最終見積を生成する',
    role: '営業 / 財務',
    primaryAction: { label: '最終見積生成', prototypeOnly: true, disabledReason: '発注書内容最終確認が未完了' },
    secondaryActions: [
      { label: 'PDF 出力', prototypeOnly: true, disabledReason: '最終見積未生成' },
      { label: 'Excel 出力', prototypeOnly: true, disabledReason: '最終見積未生成' }
    ]
  },
  salesExport: {
    title: '売上データ取込 Prototype',
    breadcrumb: ['QuoteFlow', 'Prototype', '売上データ取込'],
    currentStage: '売上出力 blocked',
    nextAction: '最終見積生成後に旧システム取込テンプレートを確認する',
    role: '財務 / 営業責任者',
    primaryAction: { label: '売上出力生成', prototypeOnly: true, disabledReason: '最終見積未生成' },
    secondaryActions: [{ label: '最新ファイルダウンロード', prototypeOnly: true, disabledReason: '出力履歴がありません' }]
  }
};

function usePrototypeResource<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFailed(false);
    loader()
      .then((next) => {
        if (alive) setData(next);
      })
      .catch(() => {
        if (alive) setFailed(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [loader]);

  return { data, loading, failed };
}

function loaderFor(page: CasePageKey, caseId: string): () => Promise<unknown> {
  switch (page) {
    case 'case':
      return () => getCaseFlow(caseId);
    case 'quoteHistory':
      return () => getQuoteHistory(caseId);
    case 'correction':
      return () => getCorrectionRequest(caseId);
    case 'factoryCorrection':
      return () => getFactoryCorrectionPackage(caseId);
    case 'samples':
      return () => getSampleResults(caseId);
    case 'downplate':
      return () => getDownplateConfirmation(caseId);
    case 'productionPackage':
      return () => getProductionPackage(caseId);
    case 'factoryPackage':
    case 'factoryShipment':
      return () => getFactoryProductionPackage(caseId);
    case 'receiving':
      return () => getReceivingStatus(caseId);
    case 'purchaseOrder':
      return () => getPurchaseOrderConfirmation(caseId);
    case 'finalEstimate':
      return () => getFinalEstimate(caseId);
    case 'salesExport':
      return () => getSalesExport(caseId);
    default:
      return () => getCaseFlow(caseId);
  }
}

function PrototypeCasePage({ page }: { page: CasePageKey }) {
  const params = useParams();
  const caseId = params.caseId ?? DEMO_CASE_ID;
  const [viewState, setViewState] = useState<PrototypeViewState>('normal');
  const loader = useMemo(() => loaderFor(page, caseId), [page, caseId]);
  const { data, loading, failed } = usePrototypeResource(loader);
  const meta = pageMeta[page];
  const state: PrototypeViewState = viewState === 'normal' && loading ? 'loading' : viewState === 'normal' && failed ? 'error' : viewState;
  const caseData = page === 'case' && data ? (data as CaseFlow) : undefined;

  return (
    <div className="page notranslate" translate="no">
      <PageHeader
        title={meta.title}
        breadcrumb={meta.breadcrumb}
        actions={<PrototypeStateSelector value={viewState} onChange={setViewState} />}
      />
      <StatusSummary
        title={meta.title}
        caseId={caseId}
        currentStage={caseData?.currentStage ?? meta.currentStage}
        nextAction={caseData?.nextAction ?? meta.nextAction}
        owner={caseData?.owner ?? meta.role}
        completeness={page === 'productionPackage' ? (data as ProductionPackage | undefined)?.completeness : caseData?.packageCompleteness}
      />
      <PrototypeOnlyAlert />
      <StateBoundary state={state}>
        {data ? (
          <Row gutter={[18, 18]}>
            <Col xs={24} xl={17}>{renderPage(page, data, caseId)}</Col>
            <Col xs={24} xl={7}>
              <Space direction="vertical" style={{ width: '100%' }} size={16}>
                <ActionPanel primary={meta.primaryAction} secondary={meta.secondaryActions} />
                <BlockingReasons blockers={caseData?.blockers ?? meta.blockers ?? blockersFromPage(page, data)} />
                <RiskNotices risks={caseData?.risks ?? risksFromPage(page, data)} />
                <Card title="画面遷移">
                  <Space direction="vertical">
                    <Link to={caseUrl(caseId)}>案件ダッシュボード</Link>
                    <Link to={caseUrl(caseId, '/production-package')}>量産資料パッケージ</Link>
                    <Link to={caseUrl(caseId, '/sales-export')}>売上データ出力</Link>
                  </Space>
                </Card>
              </Space>
            </Col>
          </Row>
        ) : null}
      </StateBoundary>
    </div>
  );
}

function blockersFromPage(page: CasePageKey, data: unknown): BlockingReason[] {
  if (page === 'correction') {
    return (data as CorrectionRequest).shareBlockingReasons;
  }
  if (page === 'productionPackage') {
    return (data as ProductionPackage).missingItems.map((reason) => ({ area: '量産資料', reason, severity: 'warning' }));
  }
  if (page === 'finalEstimate') {
    return [{ area: '発注書内容確認', reason: '発注書内容最終確認が未完了', severity: 'error' }];
  }
  if (page === 'salesExport') {
    return [{ area: '最終見積', reason: '最終見積が未生成のため売上出力できません', severity: 'error' }];
  }
  return [];
}

function risksFromPage(page: CasePageKey, data: unknown) {
  if (page === 'correction') return [(data as CorrectionRequest).risk];
  return [];
}

function renderPage(page: CasePageKey, data: unknown, caseId: string) {
  switch (page) {
    case 'case':
      return <CaseFlowContent data={data as CaseFlow} caseId={caseId} />;
    case 'quoteHistory':
      return <QuoteHistoryContent data={data as QuoteHistory} />;
    case 'correction':
      return <CorrectionContent data={data as CorrectionRequest} />;
    case 'factoryCorrection':
      return <FactoryCorrectionContent data={data as FactoryCorrectionPackage} />;
    case 'samples':
      return <SampleResultsContent data={data as SampleResults} />;
    case 'downplate':
      return <DownplateContent data={data as DownplateConfirmation} />;
    case 'productionPackage':
      return <ProductionPackageContent data={data as ProductionPackage} />;
    case 'factoryPackage':
      return <FactoryPackageContent data={data as FactoryProductionPackage} />;
    case 'factoryShipment':
      return <FactoryShipmentContent data={data as FactoryProductionPackage} />;
    case 'receiving':
      return <ReceivingContent data={data as ReceivingStatus} />;
    case 'purchaseOrder':
      return <PurchaseOrderContent data={data as PurchaseOrderConfirmation} />;
    case 'finalEstimate':
      return <FinalEstimateContent data={data as FinalEstimate} />;
    case 'salesExport':
      return <SalesExportContent data={data as SalesExport} />;
    default:
      return null;
  }
}

function CaseFlowContent({ data, caseId }: { data: CaseFlow; caseId: string }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Card title="フローダッシュボード">
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}><StatisticCard label="現行段階" value={data.currentStage} /></Col>
          <Col xs={24} md={8}><StatisticCard label="生産ルート" value={data.productionPath} /></Col>
          <Col xs={24} md={8}><StatisticCard label="下版状態" value={data.downplateStatus} /></Col>
        </Row>
      </Card>
      <ModuleStatusGrid modules={data.modules.map((item) => ({ ...item, nextUrl: nextUrlForModule(caseId, item.key) }))} />
      <Card title="最近のアクティビティ">
        <Timeline items={data.activities.map((activity) => ({ children: `${activity.time} / ${activity.actor}: ${activity.action}` }))} />
      </Card>
      <Card title="相关ファイル">
        <FileListPanel files={data.files} />
      </Card>
    </Space>
  );
}

function nextUrlForModule(caseId: string, key: string) {
  const map: Record<string, string> = {
    quote: caseUrl(caseId, '/quote-history'),
    correction: caseUrl(caseId, '/correction'),
    samples: caseUrl(caseId, '/samples'),
    downplate: caseUrl(caseId, '/downplate'),
    package: caseUrl(caseId, '/production-package'),
    factory: caseUrl(caseId, '/factory-package'),
    receiving: caseUrl(caseId, '/receiving'),
    purchaseOrder: caseUrl(caseId, '/purchase-order'),
    finalEstimate: caseUrl(caseId, '/final-estimate'),
    salesExport: caseUrl(caseId, '/sales-export')
  };
  return map[key];
}

function StatisticCard({ label, value }: { label: string; value: string }) {
  return (
    <Card size="small">
      <Text type="secondary">{label}</Text>
      <Title level={5} style={{ margin: '4px 0 0' }}>{value}</Title>
    </Card>
  );
}

function QuoteHistoryContent({ data }: { data: QuoteHistory }) {
  const rows = data.versions.map((version) => ({
    ...version,
    quantityText: version.quantities.map((quantity) => `${quantity.quantity} / ${quantity.unitPrice}円${quantity.selected ? ' / selected' : ''}`).join(' | ')
  }));
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Alert type="success" showIcon message={data.grossSummary} />
      <Table
        rowKey="versionNo"
        pagination={false}
        columns={[
          { title: '見積ラウンド', dataIndex: 'versionNo' },
          { title: '御見積種別', dataIndex: 'quoteType' },
          { title: '状態', dataIndex: 'status', render: (value) => <Tag color={value === 'selected' ? 'green' : 'default'}>{value}</Tag> },
          { title: '数量候補', dataIndex: 'quantityText' },
          { title: '御見積書ファイル', dataIndex: 'fileName' },
          { title: '作成日時', dataIndex: 'createdAt' },
          { title: '作成人', dataIndex: 'createdBy' }
        ]}
        dataSource={rows}
      />
    </Space>
  );
}

function CorrectionContent({ data }: { data: CorrectionRequest }) {
  const [factoryModalOpen, setFactoryModalOpen] = useState(false);
  const [proofRequestOpen, setProofRequestOpen] = useState(false);
  const [selectedFactoryType, setSelectedFactoryType] = useState<string>();
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>();
  const filteredFactories = data.factoryOptions.filter((factory) => !selectedFactoryType || factory.type === selectedFactoryType);
  const selectedFactory = data.factoryOptions.find((factory) => factory.id === selectedFactoryId);
  const factoryTypes = Array.from(new Set(data.factoryOptions.map((factory) => factory.type)));
  const modalDisabledReason = !selectedFactoryType
    ? '工場タイプが未選択です'
    : !selectedFactoryId
      ? '工場が未選択です'
      : undefined;

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Alert
        type="info"
        showIcon
        message="正式な配置先: 校正管理 > 校正依頼書詳細"
        description="ここで営業・制版側の校正依頼書を入力します。共有後、工場は参照専用の工場向け校正資料画面で添付ファイルを閲覧・ダウンロードできます。"
      />
      <KeyValueTable data={{ 校正依頼番号: data.requestNo, 状態: data.status, 現行版: data.currentVersion, 生産ルート: data.productionPath, 工場種別: data.factoryType, サンプル工場: data.sampleFactory, 量産工場: data.massProductionFactory }} />
      <Card
        title="校正依頼書"
        extra={<Button type="primary" onClick={() => setProofRequestOpen(true)}>校正依頼書を記入・閲覧</Button>}
      >
        <KeyValueTable data={{ 状態: data.proofRequestSheet.status, 更新者: data.proofRequestSheet.updatedBy, 更新日時: data.proofRequestSheet.updatedAt, 項目形式: 'key + value' }} />
      </Card>
      <Card
        title="工場共有前の選択"
        extra={<Button type="primary" onClick={() => setFactoryModalOpen(true)}>工場へ共有</Button>}
      >
        <Alert
          type="warning"
          showIcon
          message="共有前に工場確認が必要です"
          description="サンプル生産と量産は原則として同一工場を使用します。工場へ共有する前に、工場種別と工場を選択して prototype-only 確認を実行します。"
        />
      </Card>
      <Card
        title="スタイル一覧"
        extra={(
          <Space wrap>
            <Button size="small">新規スタイル</Button>
            <Button size="small">スタイル PNG 一括アップロード</Button>
            <PrototypeOnlyText />
          </Space>
        )}
      >
        <Space direction="vertical" style={{ width: '100%' }} size={14}>
          {data.styles.map((style) => (
            <CorrectionStyleCard key={style.code} style={style} />
          ))}
        </Space>
      </Card>
      <Card
        title="案件単位の組立方法"
        extra={(
          <Space>
            <Button size="small">組立方法資料をアップロード</Button>
            <PrototypeOnlyText />
          </Space>
        )}
      >
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <Input.TextArea defaultValue={data.assemblyMethod.description} rows={4} />
          <FileListPanel files={data.assemblyMethod.materials} />
        </Space>
      </Card>
      <Card title="共有履歴">
        <GenericRecordTable rows={data.sharedHistory} />
      </Card>
      <ProofRequestModal
        open={proofRequestOpen}
        fields={data.proofRequestSheet.fields}
        onClose={() => setProofRequestOpen(false)}
      />
      <Modal
        title="工場へ共有前確認"
        open={factoryModalOpen}
        onCancel={() => setFactoryModalOpen(false)}
        footer={(
          <Space direction="vertical" align="end" style={{ width: '100%' }}>
            <Space>
              <Button onClick={() => setFactoryModalOpen(false)}>キャンセル</Button>
              <Button type="primary" disabled={Boolean(modalDisabledReason)} onClick={() => setFactoryModalOpen(false)}>
                Prototype only 確認
              </Button>
            </Space>
            {modalDisabledReason ? <Text type="danger">Disabled reason: {modalDisabledReason}</Text> : null}
          </Space>
        )}
      >
        <Space direction="vertical" style={{ width: '100%' }} size={14}>
          <Alert type="info" showIcon message={<PrototypeOnlyText />} />
          <Text strong>工場種別</Text>
          <Select
            placeholder="工場種別を選択"
            value={selectedFactoryType}
            onChange={(next) => {
              setSelectedFactoryType(next);
              setSelectedFactoryId(undefined);
            }}
            options={factoryTypes.map((type) => ({ label: type, value: type }))}
          />
          <Text strong>工場</Text>
          <Select
            placeholder="工場を選択"
            value={selectedFactoryId}
            disabled={!selectedFactoryType}
            onChange={setSelectedFactoryId}
            options={filteredFactories.map((factory) => ({ label: `${factory.name} / ${factory.region}`, value: factory.id }))}
          />
          <Alert
            type={selectedFactory?.name === data.massProductionFactory ? 'success' : 'warning'}
            showIcon
            message="サンプル生産・量産工場"
            description={selectedFactory ? `選択: ${selectedFactory.name}。量産工場: ${data.massProductionFactory}。不一致の場合はリスク確認を記録してください。` : '既定ではサンプル生産と量産で同一工場を使用します。'}
          />
        </Space>
      </Modal>
    </Space>
  );
}

function CorrectionStyleCard({ style }: { style: CorrectionStyle }) {
  const [attachmentsVisible, setAttachmentsVisible] = useState(false);

  return (
    <Card
      size="small"
      title={`${style.code} / ${style.name}`}
      extra={(
        <Space wrap>
          <Button size="small">編集</Button>
          <Button size="small" danger>削除</Button>
          <Button size="small" onClick={() => setAttachmentsVisible((visible) => !visible)}>
            {attachmentsVisible ? '添付ファイルを隠す' : '添付ファイルを表示'}
          </Button>
          <PrototypeOnlyText />
        </Space>
      )}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <Row gutter={[12, 12]}>
          <Col xs={24} lg={10}>
            <Card size="small" title="得意先原稿要望">
              <Paragraph style={{ marginBottom: 0 }}>{style.originalRequirement}</Paragraph>
            </Card>
          </Col>
          <Col xs={24} lg={6}>
            <Card size="small" title="スタイル PNG">
              {style.pngFile ? <CompactFileBlock file={style.pngFile} /> : <Alert type="info" showIcon message="スタイル PNG 未アップロード" />}
            </Card>
          </Col>
          <Col xs={24} lg={8}>
            <Card size="small" title="サンプル予定数量">
              <Space direction="vertical" style={{ width: '100%' }}>
                <InputNumber min={0} defaultValue={style.samplePlanQuantity} addonAfter="pcs" style={{ width: '100%' }} />
                <PrototypeOnlyText />
              </Space>
            </Card>
          </Col>
        </Row>
        <Alert type="success" showIcon message="制版完了資料" description={style.plateCompletionNote} />
        {attachmentsVisible ? <StyleAttachmentPanel styleCode={style.code} files={style.files} /> : null}
      </Space>
    </Card>
  );
}

function CompactFileBlock({ file }: { file: PrototypeFile }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={6}>
      <Text strong>{file.name}</Text>
      <Text type="secondary">{file.type} / {file.source} / {file.owner}</Text>
      <Space wrap>
        <Button size="small">プレビュー</Button>
        <Button size="small">ダウンロード</Button>
      </Space>
      <PrototypeOnlyText />
    </Space>
  );
}

function StyleAttachmentPanel({ styleCode, files }: { styleCode: string; files: PrototypeFile[] }) {
  const columns: ColumnsType<PrototypeFile> = [
    { title: 'ファイル名', dataIndex: 'name' },
    { title: '種別', dataIndex: 'type' },
    { title: '参照元', dataIndex: 'source' },
    { title: 'アップロード日時', dataIndex: 'uploadedAt' },
    { title: 'アップロード者', dataIndex: 'owner' },
    {
      title: 'アクション',
      render: () => (
        <Space wrap>
          <Button size="small">プレビュー</Button>
          <Button size="small">ダウンロード</Button>
          <Button size="small" danger>添付ファイルを削除</Button>
          <PrototypeOnlyText />
        </Space>
      )
    }
  ];

  return (
    <Card
      size="small"
      title={`${styleCode} スタイル添付ファイル`}
      extra={(
        <Space wrap>
          <Button size="small">このスタイルの添付ファイルをアップロード</Button>
          <Button size="small">新規添付ファイル</Button>
        </Space>
      )}
    >
      {files.length ? (
        <Table rowKey="id" size="small" pagination={false} columns={columns} dataSource={files} />
      ) : (
        <Alert type="info" showIcon message="このスタイルには添付ファイルがありません" />
      )}
    </Card>
  );
}

function ProofRequestModal({ open, fields, onClose }: { open: boolean; fields: ProofRequestField[]; onClose: () => void }) {
  const columns: ColumnsType<ProofRequestField> = [
    { title: 'key', dataIndex: 'key', width: 180 },
    {
      title: 'value',
      render: (_, record) => record.inputType === 'select'
        ? <Select defaultValue={record.value} options={(record.options ?? []).map((option) => ({ label: option, value: option }))} style={{ width: '100%' }} />
        : <Input.TextArea defaultValue={record.value} rows={2} />
    },
    { title: '入力・管理ロール', dataIndex: 'ownerRole', width: 120, render: (value) => <Tag color={value === 'sales' ? 'blue' : 'purple'}>{value === 'sales' ? '営業' : '制版'}</Tag> }
  ];

  return (
    <Modal
      title="校正依頼書"
      open={open}
      width={860}
      onCancel={onClose}
      footer={(
        <Space direction="vertical" align="end" style={{ width: '100%' }}>
          <Space>
            <Button onClick={onClose}>閉じる</Button>
            <Button type="primary" onClick={onClose}>Prototype only 保存</Button>
          </Space>
          <PrototypeOnlyText />
        </Space>
      )}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <Alert
          type="info"
          showIcon
          message="営業が入力し、制版は閲覧または修正できます"
          description="この原型では校正依頼書項目を key + value で表示します。value は手入力、または選択肢から反映できます。"
        />
        <Table rowKey="key" pagination={false} columns={columns} dataSource={fields} />
      </Space>
    </Modal>
  );
}

function FactoryCorrectionContent({ data }: { data: FactoryCorrectionPackage }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <KeyValueTable data={{ 共有版: data.version, 共有日時: data.sharedAt, 共有者: data.sharedBy, 確認日時: data.confirmedAt ?? '未確認' }} />
      <Card title="工場タスク">
        <Alert type="info" showIcon message="資料閲覧・添付ファイルダウンロード・確認済み閲覧" description="工場向け画面では資料閲覧とタスク進行のみを提供し、核心業務資料の変更は許可しません。" />
      </Card>
      <Card title="スタイル指示">
        <GenericRecordTable rows={data.styles} />
      </Card>
      <Card title="添付ファイルダウンロード">
        <FileListPanel files={data.files} />
      </Card>
    </Space>
  );
}

function SampleResultsContent({ data }: { data: SampleResults }) {
  const departmentOptions = data.departmentOptions ?? [];
  const previousRounds = data.previousRounds ?? [];
  const styles = data.styles ?? [];

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Alert
        type="info"
        showIcon
        message="正式な配置先: 校正管理 > サンプル結果管理"
        description="このページは現行校正ラウンドに紐づきます。工場サンプル制作・交付の後、営業がオフラインで受領、部門分配、顧客サンプル送付、顧客 OK/差し戻しを登録します。"
      />
      <KeyValueTable
        data={{
          校正依頼番号: data.proofRequestNo ?? '-',
          現行校正ラウンド: data.currentRoundNo ?? '-',
          依頼書バージョン: data.proofRequestVersion ?? '-',
          ラウンド状態: data.currentRoundStatus ?? '-',
          工場サンプル制作: data.factoryProductionStatus ?? '-',
          工場サンプル交付: data.factoryDeliveryStatus ?? '-',
          営業受領: data.salesReceivingStatus ?? '-'
        }}
      />
      <Row gutter={[12, 12]}>
        <Col span={8}><StatisticCard label="OK" value={`${data.okCount}`} /></Col>
        <Col span={8}><StatisticCard label="待登録" value={`${data.pendingCount}`} /></Col>
        <Col span={8}><StatisticCard label="差し戻し" value={`${data.remakeCount}`} /></Col>
      </Row>
      <Card title="ラウンド履歴">
        <GenericRecordTable rows={previousRounds} />
      </Card>
      <Card title="スタイル別サンプル進行">
        <Space direction="vertical" style={{ width: '100%' }} size={14}>
          {styles.map((style) => (
            <SampleStyleFlowCard key={style.code} style={style} departmentOptions={departmentOptions} />
          ))}
        </Space>
      </Card>
      <Alert
        type={data.canDownplate ? 'success' : 'warning'}
        showIcon
        message={data.canDownplate ? 'すべて OK。下版確認へ進めます。' : '下版不可'}
        description={data.canDownplate ? undefined : '現行ラウンドには顧客結果未確認または差し戻しスタイルがあります。顧客 OK を登録するか、差し戻し理由を入力して次の校正を開始してください。'}
      />
    </Space>
  );
}

function SampleStyleFlowCard({ style, departmentOptions }: { style: SampleStyleRoundResult; departmentOptions: SampleResults['departmentOptions'] }) {
  const distributions = style.departmentDistributions ?? [];
  const departmentRows = distributions.map((item) => ({
    部門: item.departmentName,
    数量: item.quantity
  }));
  const departmentSelectOptions = (departmentOptions ?? []).map((department) => ({ label: `${department.name} / ${department.category}`, value: department.id }));

  return (
    <Card
      size="small"
      title={`${style.code} / ${style.name}`}
      extra={(
        <Space wrap>
          <Tag color={style.customerResult === 'ok' ? 'green' : style.customerResult === 'remake_required' ? 'red' : 'orange'}>
            {style.customerResult === 'ok' ? '顧客 OK' : style.customerResult === 'remake_required' ? '差し戻し' : '顧客確認待ち'}
          </Tag>
          {style.readonly ? <Tag>参照のみ</Tag> : null}
        </Space>
      )}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        {style.readonly ? <Alert type="info" showIcon message={style.readonlyReason ?? 'このスタイルは参照のみです'} /> : null}
        <Row gutter={[12, 12]}>
          <Col xs={24} lg={6}><StatisticCard label="工場生産" value={`${style.factoryProducedQuantity}`} /></Col>
          <Col xs={24} lg={6}><StatisticCard label="工場交付" value={`${style.factoryDeliveredQuantity}`} /></Col>
          <Col xs={24} lg={6}>
            <Card size="small">
              <Text type="secondary">営業受領</Text>
              <InputNumber disabled={style.readonly} min={0} defaultValue={style.salesReceivedQuantity} addonAfter="pcs" style={{ width: '100%', marginTop: 6 }} />
            </Card>
          </Col>
          <Col xs={24} lg={6}>
            <Card size="small">
              <Text type="secondary">顧客サンプル送付</Text>
              <InputNumber disabled={style.readonly} min={0} defaultValue={style.customerSentQuantity} addonAfter="pcs" style={{ width: '100%', marginTop: 6 }} />
            </Card>
          </Col>
        </Row>
        <Card size="small" title="社内部門配布">
          <Row gutter={[12, 12]}>
            <Col xs={24} lg={10}>
              <Select disabled={style.readonly} placeholder="部門を選択" options={departmentSelectOptions} style={{ width: '100%' }} />
            </Col>
            <Col xs={24} lg={6}>
              <InputNumber disabled={style.readonly} min={0} placeholder="数量" addonAfter="pcs" style={{ width: '100%' }} />
            </Col>
            <Col xs={24} lg={8}>
              <Button disabled={style.readonly}>追加部門分配</Button>
            </Col>
          </Row>
          <div style={{ marginTop: 12 }}>
            <GenericRecordTable rows={departmentRows} />
          </div>
        </Card>
        <Card size="small" title="顧客結果">
          <Row gutter={[12, 12]}>
            <Col xs={24} lg={8}>
              <Select
                disabled={style.readonly}
                defaultValue={style.customerResult}
                options={[
                  { label: 'OK', value: 'ok' },
                  { label: '差し戻し', value: 'remake_required' },
                  { label: '待確認', value: 'pending' }
                ]}
                style={{ width: '100%' }}
              />
            </Col>
            <Col xs={24} lg={16}>
              <Input.TextArea disabled={style.readonly} defaultValue={style.remakeReason || style.note} rows={2} placeholder="差し戻し理由 / 備考" />
            </Col>
          </Row>
        </Card>
        {style.carriedFromPreviousRound ? <Text type="secondary">前回顧客 OK のため、今回へ反映して参照のみ。</Text> : <PrototypeOnlyText />}
      </Space>
    </Card>
  );
}

function DownplateContent({ data }: { data: DownplateConfirmation }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <KeyValueTable data={{ 状態: data.status, 確認日付: data.confirmedAt, 確認参照元: data.source, 備考: data.note }} />
      {data.attachment ? <Card title="添付ファイル"><FileListPanel files={[data.attachment]} /></Card> : null}
    </Space>
  );
}

function ProductionPackageContent({ data }: { data: ProductionPackage }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Card>
        <Row gutter={[16, 16]} align="middle">
          <Col flex="auto">
            <Title level={4}>完成度 {data.completeness}%</Title>
            <Paragraph type="secondary">工場共有前に不足項目一覧を確認してください。</Paragraph>
          </Col>
          <Col><Progress type="dashboard" percent={data.completeness} /></Col>
        </Row>
      </Card>
      <Alert type="warning" showIcon message="不足項目一覧" description={data.missingItems.join(' / ')} />
      <Tabs
        items={[
          { key: 'basic', label: '基本情報', children: <KeyValueTable data={data.basicInfo} /> },
          { key: 'styles', label: 'スタイル/図案', children: <GenericRecordTable rows={data.styles} /> },
          { key: 'quantities', label: '数量明細', children: <GenericRecordTable rows={data.quantities} /> },
          { key: 'materials', label: '資材・副資材', children: <GenericRecordTable rows={data.materials} /> },
          { key: 'assembly', label: '組立方法', children: <AssemblyBlock data={data} /> },
          { key: 'packaging', label: '包装ルール', children: <KeyValueTable data={data.packaging} /> },
          { key: 'delivery', label: '納品住所', children: <DeliveryAddressBlock data={data} /> },
          { key: 'requirements', label: '顧客納品注意', children: <CustomerRequirementsBlock data={data} /> },
          { key: 'labels', label: 'ラベル/ラベル', children: <GenericRecordTable rows={data.labels} /> },
          { key: 'files', label: '生産資料ファイル', children: <FileListPanel files={data.files} /> }
        ]}
      />
    </Space>
  );
}

function CustomerRequirementsBlock({ data }: { data: ProductionPackage }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Alert
        type="info"
        showIcon
        message="注意点ごとに説明文と資料を管理"
        description="顧客納品注意はマスタから反映できますが、案件単位では営業が確認します。資料は工場へ共有され、閲覧・ダウンロードできます。"
      />
      {data.customerRequirements.map((requirement) => (
        <Card
          key={requirement.type}
          title={requirement.title}
          extra={(
            <Space>
              <Button size="small">資料をアップロード</Button>
              <PrototypeOnlyText />
            </Space>
          )}
        >
          <Space direction="vertical" style={{ width: '100%' }} size={12}>
            <Text type="secondary">注意点</Text>
            <Input.TextArea rows={3} defaultValue={requirement.description} />
            <FileListPanel files={requirement.materials} />
          </Space>
        </Card>
      ))}
    </Space>
  );
}

function DeliveryAddressBlock({ data }: { data: ProductionPackage }) {
  return (
    <Tabs
      items={[
        {
          key: 'address-input',
          label: '住所入力',
          children: (
            <Space direction="vertical" style={{ width: '100%' }} size={16}>
              <Alert
                type="info"
                showIcon
                message="営業が納品先情報を入力"
                description="得意先から受領した資料は根拠資料としてアップロードし、案件単位の納品先と配布明細は営業が入力・確認します。"
              />
              <Input.TextArea rows={5} defaultValue={data.deliveryAddress.inputText} />
              <KeyValueTable data={data.deliveryAddress.fields} />
              <Card title="得意先資料">
                <FileListPanel files={data.deliveryAddress.customerMaterials} />
              </Card>
            </Space>
          )
        },
        {
          key: 'delivery-details',
          label: '納品明細',
          children: (
            <Space direction="vertical" style={{ width: '100%' }} size={16}>
              <Card title="概要 key">
                <KeyValueTable data={data.deliveryAddress.overviewKeys} />
              </Card>
              <Card title="サンプル + 量産発注 納品明細">
                <GenericRecordTable rows={data.deliveryAddress.deliveryDetails} />
              </Card>
            </Space>
          )
        }
      ]}
    />
  );
}

function AssemblyBlock({ data }: { data: ProductionPackage }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Alert type="info" showIcon message="組立説明" description={data.assembly.description} />
      <FileListPanel files={[data.assembly.image]} />
    </Space>
  );
}

function FactoryPackageContent({ data }: { data: FactoryProductionPackage }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Alert type="info" showIcon message="工場タスク" description="正式資料の閲覧、添付ファイルのダウンロード、確認済み状態の閲覧を行います。核心項目は参照のみです。" />
      <KeyValueTable data={{ 工場: data.factory, 概要: data.packageSummary, 確認日時: data.confirmedAt ?? '未確認' }} />
      <Card title="スタイル数量明細"><GenericRecordTable rows={data.quantities} /></Card>
      <Card title="顧客納品注意"><GenericRecordTable rows={data.requirements} /></Card>
      <Card title="生産資料添付ファイル"><FileListPanel files={data.files} /></Card>
    </Space>
  );
}

function FactoryShipmentContent({ data }: { data: FactoryProductionPackage }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Alert type="warning" showIcon message="生産ステータス更新" description="正式 API は未接続です。ステータス更新ボタンは prototype only のため、実データへは書き込みません。" />
      <KeyValueTable data={{ 工場: data.factory, 現在の状態: 'shared_to_factory', 次工程: 'factory_confirmed → in_production → shipped', 出荷備考: '出荷備考未入力' }} />
      <Card title="出荷前確認資料"><FileListPanel files={data.files} /></Card>
    </Space>
  );
}

function ReceivingContent({ data }: { data: ReceivingStatus }) {
  return <KeyValueTable data={{ 工場: data.factory, 出荷状態: data.shipmentStatus, 出荷日付: data.shippedAt, 出荷数量: data.shippedQuantity, 納品対象: data.deliveryTarget, 直送有無: data.directShip ? 'はい' : 'いいえ', 入荷状態: data.receivedStatus, 備考: data.note }} />;
}

function PurchaseOrderContent({ data }: { data: PurchaseOrderConfirmation }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <KeyValueTable data={{ 確認状態: data.status, 確認者: data.confirmedBy ?? '未確認', 確認日時: data.confirmedAt ?? '未確認', 備考: data.note }} />
      <Card title="システム正式データ摘要"><GenericRecordTable rows={data.systemSummary} /></Card>
      {data.file ? <Card title="発注書ファイル"><FileListPanel files={[data.file]} /></Card> : null}
    </Space>
  );
}

function FinalEstimateContent({ data }: { data: FinalEstimate }) {
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Row gutter={[12, 12]}>
        <Col span={8}><StatisticCard label="数量" value={`${data.quantity}`} /></Col>
        <Col span={8}><StatisticCard label="単価" value={`${data.unitPrice} 円`} /></Col>
        <Col span={8}><StatisticCard label="合計价" value={`${data.totalPrice.toLocaleString()} 円`} /></Col>
      </Row>
      <Card title="データ参照元"><GenericRecordTable rows={data.sourceSummary} /></Card>
      <Alert type="warning" showIcon message="最終見積未生成" description="発注書内容の最終確認後、実データ生成インターフェースは Phase 2 以降で実装します。" />
    </Space>
  );
}

function SalesExportContent({ data }: { data: SalesExport }) {
  const checkColumns: ColumnsType<SalesExport['checks'][number]> = [
    { title: 'チェック項目', dataIndex: 'label' },
    { title: '状態', dataIndex: 'status', render: (value) => <Tag color={value === 'done' ? 'green' : value === 'warning' ? 'orange' : 'red'}>{value}</Tag> },
    { title: '説明', dataIndex: 'message' }
  ];
  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Table rowKey="label" size="small" pagination={false} columns={checkColumns} dataSource={data.checks} />
      <Card title="旧システム取込テンプレートプレビュー"><GenericRecordTable rows={data.rows} /></Card>
      <Card title="出力履歴">{data.history.length ? <GenericRecordTable rows={data.history} /> : <Alert type="info" showIcon message="まだ出力履歴がありません" />}</Card>
    </Space>
  );
}

export function CustomerDeliveryRequirementsPrototypePage() {
  const [viewState, setViewState] = useState<PrototypeViewState>('normal');
  const loader = useMemo(() => () => getCustomerDeliveryRequirements('C-10020'), []);
  const { data, loading, failed } = usePrototypeResource(loader);
  const state: PrototypeViewState = viewState === 'normal' && loading ? 'loading' : viewState === 'normal' && failed ? 'error' : viewState;
  return (
    <div className="page notranslate" translate="no">
      <PageHeader title="顧客納品注意マスタ Prototype" breadcrumb={['QuoteFlow', 'Prototype', '顧客納品注意マスタ']} actions={<PrototypeStateSelector value={viewState} onChange={setViewState} />} />
      <StatusSummary title="顧客納品注意マスタ Prototype" currentStage="Master prototype" nextAction="顧客単位の固定要件を確認し、量産資料へ反映する" owner="管理者 / 営業責任者" />
      <PrototypeOnlyAlert />
      <StateBoundary state={state}>
        {data ? <CustomerRequirementContent data={data} /> : null}
      </StateBoundary>
    </div>
  );
}

function CustomerRequirementContent({ data }: { data: CustomerDeliveryRequirements }) {
  const rows = data.requirements.map(({ image: _image, ...item }) => item);
  const files = data.requirements.flatMap((item) => item.image ? [item.image] : []);
  return (
    <Row gutter={[18, 18]}>
      <Col xs={24} xl={17}>
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <Alert type="info" showIcon message={data.customerName} description="顧客マスタから量産資料パッケージへ自動反映される固定納品注意です。" />
          <Card title="要求一覧"><GenericRecordTable rows={rows} /></Card>
          <Card title="画像添付ファイル"><FileListPanel files={files} /></Card>
        </Space>
      </Col>
      <Col xs={24} xl={7}>
        <Space direction="vertical" style={{ width: '100%' }} size={16}>
          <ActionPanel
            primary={{ label: '保存', prototypeOnly: true, disabledReason: 'prototype only のため実保存しません' }}
            secondary={[{ label: '新規要件', prototypeOnly: true }, { label: '画像アップロード', prototypeOnly: true }]}
          />
          <BlockingReasons blockers={[{ area: '保存', reason: '実データ Master API は Phase 2 以降で実装', severity: 'info' }]} />
        </Space>
      </Col>
    </Row>
  );
}

export function CaseFlowPrototypePage() {
  return <PrototypeCasePage page="case" />;
}

export function QuoteHistoryPrototypePage() {
  return <PrototypeCasePage page="quoteHistory" />;
}

export function CorrectionPrototypePage() {
  return <PrototypeCasePage page="correction" />;
}

export function FactoryCorrectionPrototypePage() {
  return <PrototypeCasePage page="factoryCorrection" />;
}

export function SamplesPrototypePage() {
  return <PrototypeCasePage page="samples" />;
}

export function DownplatePrototypePage() {
  return <PrototypeCasePage page="downplate" />;
}

export function ProductionPackagePrototypePage() {
  return <PrototypeCasePage page="productionPackage" />;
}

export function FactoryPackagePrototypePage() {
  return <PrototypeCasePage page="factoryPackage" />;
}

export function FactoryShipmentPrototypePage() {
  return <PrototypeCasePage page="factoryShipment" />;
}

export function ReceivingPrototypePage() {
  return <PrototypeCasePage page="receiving" />;
}

export function PurchaseOrderPrototypePage() {
  return <PrototypeCasePage page="purchaseOrder" />;
}

export function FinalEstimatePrototypePage() {
  return <PrototypeCasePage page="finalEstimate" />;
}

export function SalesExportPrototypePage() {
  return <PrototypeCasePage page="salesExport" />;
}
