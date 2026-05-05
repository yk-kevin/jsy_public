import { CheckCircleOutlined, DownloadOutlined, FileExcelOutlined, PlusOutlined, SaveOutlined, SyncOutlined } from '@ant-design/icons';
import type { FinalEstimate, SalesImport, SalesPosting, SalesPostingLine } from '@tcp/api-client';
import { Alert, Button, Card, Descriptions, Form, Input, InputNumber, Select, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

type HeaderForm = Pick<SalesPosting, 'salesDate' | 'shipDate' | 'cashType' | 'staffCode' | 'customerCode' | 'customerNameShort' | 'deliveryCode' | 'deliveryNameShort' | 'deliveryAddressId' | 'deliveryAddressText' | 'warehouseCode' | 'partnerNo' | 'transactionTypeCode' | 'paymentRemark'>;
type PaymentForm = Pick<SalesPosting, 'paymentConfirmationType' | 'paymentConfirmedDate' | 'paymentAmount' | 'paymentMethod' | 'paymentReferenceNo' | 'paymentRemark'>;

const yen = (value?: number) => `¥${Math.round(Number(value ?? 0)).toLocaleString()}`;
const todayText = () => new Date().toISOString().slice(0, 10);
const cashTypeOptions = [
  { value: '1', label: '現金' },
  { value: '2', label: '掛け' }
];
const transactionTypeOptions = [
  { value: '01', label: '通常売上' },
  { value: '02', label: '返品' },
  { value: '03', label: 'サンプル' }
];

function lineAmount(line: SalesPostingLine) {
  const qty = Number(line.salesQty ?? 0);
  const unit = Number(line.unitPrice ?? 0);
  return Math.round(qty * unit);
}

function editableLine(line: SalesPostingLine): SalesPostingLine {
  return {
    ...line,
    amount: line.amount ?? lineAmount(line)
  };
}

async function optional<T>(request: Promise<T>): Promise<T | undefined> {
  try {
    return await request;
  } catch {
    return undefined;
  }
}

export function FinanceOrderIssuePage() {
  const { id } = useParams();
  const [headerForm] = Form.useForm<HeaderForm>();
  const [paymentForm] = Form.useForm<PaymentForm>();
  const [caseId, setCaseId] = useState<number>();
  const [finalEstimate, setFinalEstimate] = useState<FinalEstimate>();
  const [salesImport, setSalesImport] = useState<SalesImport>();
  const [posting, setPosting] = useState<SalesPosting>();
  const [lines, setLines] = useState<SalesPostingLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string>();

  async function load() {
    if (!id) throw new Error('案件番号が指定されていません。');
    setLoading(true);
    setLoadError(undefined);
    const caseRecord = await platformClient.getCaseByNo(id);
    setCaseId(caseRecord.caseId);
    const postingData = await platformClient.getSalesPosting(caseRecord.caseId);
    const [estimate, salesData] = await Promise.all([
      optional(platformClient.getFinalEstimate(caseRecord.caseId)),
      optional(platformClient.getSalesImport(caseRecord.caseId))
    ]);
    setFinalEstimate(estimate);
    setSalesImport(salesData);
    setPosting(postingData);
    setLines((postingData.lines ?? []).map(editableLine));
    headerForm.setFieldsValue(postingData);
    paymentForm.setFieldsValue({
      paymentConfirmationType: postingData.paymentConfirmationType === 'PAID' ? 'PAID' : 'CREDIT',
      paymentConfirmedDate: postingData.paymentConfirmedDate ?? todayText(),
      paymentAmount: postingData.paymentAmount ?? estimate?.totalAmount ?? (postingData.lines ?? []).reduce((sum, line) => sum + Number(line.amount ?? lineAmount(line)), 0),
      paymentMethod: postingData.paymentMethod ?? 'BANK_TRANSFER',
      paymentReferenceNo: postingData.paymentReferenceNo,
      paymentRemark: postingData.paymentRemark
    });
    setLoading(false);
  }

  useEffect(() => {
    void load().catch((caught) => {
      const text = caught instanceof Error ? caught.message : '売上計上データの取得に失敗しました';
      setLoadError(text);
      setLoading(false);
      message.error(text);
    });
  }, [id]);

  const locked = ['FINALIZED', 'EXPORTED', 'IMPORTED'].includes(posting?.postingStatus ?? '');

  function updateLine(index: number, patch: Partial<SalesPostingLine>) {
    setLines((current) => current.map((line, rowIndex) => {
      if (rowIndex !== index) return line;
      const next = { ...line, ...patch };
      if ('salesQty' in patch || 'unitPrice' in patch) {
        next.amount = lineAmount(next);
      }
      return next;
    }));
  }

  function addLine() {
    setLines((current) => [
      ...current,
      {
        lineNo: current.length + 1,
        itemCode: '',
        lotNo: '',
        itemName1: '',
        itemName2: '',
        packingType: '1',
        qtyPerCase: 0,
        caseQty: 0,
        salesQty: 0,
        unitPrice: 0,
        amount: 0
      }
    ]);
  }

  async function savePosting() {
    if (!caseId) return;
    setSaving(true);
    try {
      const values = headerForm.getFieldsValue();
      const saved = await platformClient.saveSalesPosting(caseId, { ...values, lines });
      setPosting(saved);
      setLines(saved.lines.map(editableLine));
      message.success('売上計上データを保存しました');
    } finally {
      setSaving(false);
    }
  }

  async function confirmPayment() {
    if (!caseId) return;
    setSaving(true);
    try {
      await savePosting();
      const saved = await platformClient.confirmSalesPostingPayment(caseId, paymentForm.getFieldsValue() as PaymentForm & { paymentConfirmationType: 'PAID' | 'CREDIT' });
      setPosting(saved);
      message.success(saved.paymentConfirmationType === 'PAID' ? '入金確認を保存しました' : '掛け確認を保存しました');
    } finally {
      setSaving(false);
    }
  }

  async function finalizePosting() {
    if (!caseId) return;
    setSaving(true);
    try {
      await savePosting();
      const saved = await platformClient.finalizeSalesPosting(caseId);
      setPosting(saved);
      setLines(saved.lines.map(editableLine));
      message.success('売上計上データを確定しました');
    } finally {
      setSaving(false);
    }
  }

  async function exportPosting() {
    if (!caseId) return;
    const saved = await platformClient.generateSalesImportExport(caseId, headerForm.getFieldValue('salesDate'));
    const refreshed = await platformClient.getSalesPosting(caseId);
    setPosting(refreshed);
    message.success(`${saved.fileName} を出力しました`);
  }

  async function markImported() {
    if (!caseId) return;
    const updated = await platformClient.importSales(caseId);
    const refreshed = await platformClient.getSalesPosting(caseId);
    setSalesImport(updated);
    setPosting(refreshed);
    message.success('アラジン取込済みにしました');
  }

  const columns: ColumnsType<SalesPostingLine> = [
    { title: '商品名1', dataIndex: 'itemName1', width: 200, render: (_, row, index) => <Input value={row.itemName1} disabled={locked} onChange={(event) => updateLine(index, { itemName1: event.target.value })} /> },
    { title: '商品名2', dataIndex: 'itemName2', width: 180, render: (_, row, index) => <Input value={row.itemName2} disabled={locked} onChange={(event) => updateLine(index, { itemName2: event.target.value })} /> },
    { title: '商品コード', dataIndex: 'itemCode', width: 150, render: (_, row, index) => <Input value={row.itemCode} disabled={locked} onChange={(event) => updateLine(index, { itemCode: event.target.value })} /> },
    { title: 'ロットNO', dataIndex: 'lotNo', width: 150, render: (_, row, index) => <Input value={row.lotNo} disabled={locked} onChange={(event) => updateLine(index, { lotNo: event.target.value })} /> },
    { title: '荷姿', dataIndex: 'packingType', width: 110, render: (_, row, index) => <Select value={row.packingType} disabled={locked} style={{ width: '100%' }} options={[{ value: '1', label: 'バラ' }, { value: '2', label: 'ケース' }]} onChange={(value) => updateLine(index, { packingType: value })} /> },
    { title: '入数', dataIndex: 'qtyPerCase', width: 110, render: (_, row, index) => <InputNumber value={row.qtyPerCase} disabled={locked} min={0} style={{ width: '100%' }} onChange={(value) => updateLine(index, { qtyPerCase: Number(value ?? 0) })} /> },
    { title: 'ケース数', dataIndex: 'caseQty', width: 110, render: (_, row, index) => <InputNumber value={row.caseQty} disabled={locked} min={0} style={{ width: '100%' }} onChange={(value) => updateLine(index, { caseQty: Number(value ?? 0) })} /> },
    { title: '売上数量', dataIndex: 'salesQty', width: 120, render: (_, row, index) => <InputNumber value={row.salesQty} disabled={locked} min={0} style={{ width: '100%' }} onChange={(value) => updateLine(index, { salesQty: Number(value ?? 0) })} /> },
    { title: '売上単価', dataIndex: 'unitPrice', width: 130, render: (_, row, index) => <InputNumber value={row.unitPrice} disabled={locked} min={0} style={{ width: '100%' }} onChange={(value) => updateLine(index, { unitPrice: Number(value ?? 0) })} /> },
    { title: '売上金額', dataIndex: 'amount', width: 130, render: (value) => yen(value) },
    { title: '明細メモ', dataIndex: 'detailMemo', width: 220, render: (_, row, index) => <Input value={row.detailMemo} disabled={locked} onChange={(event) => updateLine(index, { detailMemo: event.target.value })} /> }
  ];

  return (
    <div className="page">
      <PageHeader
        title="売上計上データ作成・入金確認"
        breadcrumb={['TCP SalesOne', '売上・入金管理', '売上計上・入金確認', id ?? '—']}
      />

      {loadError ? <Alert style={{ marginBottom: 16 }} type="error" showIcon title="売上計上データの取得に失敗しました" description={loadError} /> : null}

      <Card className="qf-card" title="案件・最終見積">
        <Descriptions column={1} size="small">
          <Descriptions.Item label="案件番号">{posting?.caseNo ?? id ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="顧客名">{posting?.customerName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="商品名">{finalEstimate?.productName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="最終数量">{finalEstimate?.finalQuantity?.toLocaleString() ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="最終見積金額">{yen(finalEstimate?.totalAmount)}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card className="qf-card" title="入金 / 掛け確認">
        <Form form={paymentForm} layout="vertical">
          <div className="three-column">
            <Form.Item label="確認区分" name="paymentConfirmationType">
              <Select disabled={posting?.postingStatus === 'IMPORTED'} options={[{ value: 'CREDIT', label: '掛け確認' }, { value: 'PAID', label: '入金確認' }]} />
            </Form.Item>
            <Form.Item label="確認日" name="paymentConfirmedDate"><Input type="date" disabled={posting?.postingStatus === 'IMPORTED'} /></Form.Item>
            <Form.Item label="確認金額" name="paymentAmount"><InputNumber min={0} style={{ width: '100%' }} disabled={posting?.postingStatus === 'IMPORTED'} /></Form.Item>
          </div>
          <div className="two-column">
            <Form.Item label="入金方式" name="paymentMethod">
              <Select disabled={posting?.postingStatus === 'IMPORTED'} options={[{ value: 'BANK_TRANSFER', label: '銀行振込' }, { value: 'CASH', label: '現金' }, { value: 'OTHER', label: 'その他' }]} />
            </Form.Item>
            <Form.Item label="凭证 / 管理号" name="paymentReferenceNo"><Input disabled={posting?.postingStatus === 'IMPORTED'} /></Form.Item>
          </div>
          <Form.Item label="備考" name="paymentRemark"><Input.TextArea rows={3} disabled={posting?.postingStatus === 'IMPORTED'} /></Form.Item>
          <Button icon={<CheckCircleOutlined />} type="primary" onClick={() => void confirmPayment()} loading={saving} disabled={!caseId || posting?.postingStatus === 'IMPORTED'}>
            入金/掛けを確認
          </Button>
        </Form>
      </Card>

      <Card className="qf-card" title="売上計上基本情報">
        <Form form={headerForm} layout="vertical">
          <div className="three-column">
            <Form.Item label="売上日付" name="salesDate"><Input type="date" disabled={locked} /></Form.Item>
            <Form.Item label="出荷日付" name="shipDate"><Input type="date" disabled={locked} /></Form.Item>
            <Form.Item label="現金区分" name="cashType"><Select disabled={locked} options={cashTypeOptions} /></Form.Item>
          </div>
          <div className="three-column">
            <Form.Item label="得意先名"><Input value={posting?.customerName ?? ''} disabled /></Form.Item>
            <Form.Item label="顧客コード" name="customerCode"><Input disabled /></Form.Item>
            <Form.Item label="取引区分" name="transactionTypeCode"><Select disabled={locked} options={transactionTypeOptions} /></Form.Item>
          </div>
          <div className="three-column">
            <Form.Item label="得意先略称" name="customerNameShort"><Input disabled /></Form.Item>
            <Form.Item label="交貨先" name="deliveryNameShort"><Input disabled /></Form.Item>
            <Form.Item label="納品先コード" name="deliveryCode"><Input disabled={locked} /></Form.Item>
          </div>
          <div className="three-column">
            <Form.Item label="担当者"><Input value={posting?.staffName ?? ''} disabled /></Form.Item>
            <Form.Item label="担当者コード" name="staffCode"><Input disabled /></Form.Item>
            <Form.Item label="出庫倉庫コード" name="warehouseCode"><Input disabled={locked} /></Form.Item>
          </div>
          <div className="three-column">
            <Form.Item label="相手先NO" name="partnerNo"><Input disabled={locked} /></Form.Item>
            <Form.Item name="deliveryAddressId" hidden><Input /></Form.Item>
          </div>
          <Form.Item label="納品住所" name="deliveryAddressText"><Input.TextArea rows={2} disabled /></Form.Item>
        </Form>
      </Card>

      <Card
        className="qf-card"
        title="売上明細"
        extra={<Button icon={<PlusOutlined />} onClick={addLine} disabled={locked}>行追加</Button>}
      >
        <Table rowKey={(row) => String(row.salesPostingLineId ?? row.lineNo ?? row.itemCode ?? 'new-line')} columns={columns} dataSource={lines} pagination={false} scroll={{ x: 1600 }} />
      </Card>

      <Card className="qf-card">
        <Space wrap>
          {salesImport?.importStatus === '取込済み' || posting?.postingStatus === 'IMPORTED' ? <Tag color="green">取込済み</Tag> : null}
          <Button icon={<SaveOutlined />} onClick={() => void savePosting()} loading={saving} disabled={!caseId || locked}>保存</Button>
          <Button type="primary" icon={<SyncOutlined />} onClick={() => void finalizePosting()} loading={saving} disabled={!caseId || posting?.paymentConfirmationType === 'UNCONFIRMED' || locked}>売上計上データ確定</Button>
          <Button icon={<FileExcelOutlined />} onClick={() => void exportPosting()} disabled={!caseId || !['FINALIZED', 'EXPORTED'].includes(posting?.postingStatus ?? '')}>出力</Button>
          <Button icon={<DownloadOutlined />} onClick={() => void markImported()} disabled={!caseId || posting?.postingStatus !== 'EXPORTED' || salesImport?.importStatus === '取込済み'}>アラジン取込済みにする</Button>
        </Space>
      </Card>
    </div>
  );
}
