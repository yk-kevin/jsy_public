import { FilePdfOutlined, InboxOutlined, SendOutlined } from '@ant-design/icons';
import type { BusinessFile, CaseCompletion, CompletionCheck, CustomerOrder, FinalEstimate, ProductionInstruction, PurchaseReceiving, SalesImport } from '@tcp/api-client';
import { Alert, Button, Card, Checkbox, Form, Input, Space, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { ActionStatusPanel } from '../../components/ActionStatusPanel';
import { DataRows } from '../../components/DataRows';
import { DecisionPanel } from '../../components/DecisionPanel';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { yenFormatter } from '../../components/format';
import { platformClient } from '../../services/platformClient';

const { Dragger } = Upload;
const finalQuoteFeedbackOptions = [
  { label: '確認', value: 'confirmed', description: '顧客発注書の受領へ進む' },
  { label: '数量/金額調整', value: 'adjust', description: '最終数量・単価・総額を調整して再送信' },
  { label: '拒否/保留', value: 'hold', description: '案件を保留または关闭理由を登记' }
];

export function FinalEstimateOrderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState<number>();
  const [finalEstimate, setFinalEstimate] = useState<FinalEstimate>();
  const [customerOrder, setCustomerOrder] = useState<CustomerOrder>();
  const [purchase, setPurchase] = useState<PurchaseReceiving>();
  const [salesImport, setSalesImport] = useState<SalesImport>();
  const [production, setProduction] = useState<ProductionInstruction>();
  const [checks, setChecks] = useState<CompletionCheck[]>([]);
  const [caseCompletion, setCaseCompletion] = useState<CaseCompletion>();
  const [pdfFiles, setPdfFiles] = useState<BusinessFile[]>([]);
  const [finalFeedback, setFinalFeedback] = useState('confirmed');
  const [orderNo, setOrderNo] = useState('');
  const [amountChecked, setAmountChecked] = useState(false);
  const [quantityChecked, setQuantityChecked] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) throw new Error('案件番号が指定されていません。');
    const caseRecord = await platformClient.getCaseByNo(id);
    setCaseId(caseRecord.caseId);
    const [estimate, order, purchaseData, salesData, productionData, completion, caseCompletionData, pdfData] = await Promise.all([
      platformClient.getFinalEstimate(caseRecord.caseId),
      platformClient.getCustomerOrder(caseRecord.caseId),
      platformClient.getPurchaseReceiving(caseRecord.caseId),
      platformClient.getSalesImport(caseRecord.caseId),
      platformClient.getProductionInstruction(caseRecord.caseId),
      platformClient.getCompletionChecks(caseRecord.caseId),
      platformClient.getCaseCompletion(caseRecord.caseId),
      platformClient.listBusinessFiles('final_quote', String(caseRecord.caseId))
    ]);
    setFinalEstimate(estimate);
    setCustomerOrder(order);
    setPurchase(purchaseData);
    setSalesImport(salesData);
    setProduction(productionData);
    setChecks(completion);
    setCaseCompletion(caseCompletionData);
    setPdfFiles(pdfData);
    setOrderNo(order.orderNo ?? '');
    setAmountChecked(order.amountChecked);
    setQuantityChecked(order.quantityChecked);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '最終見積情報の取得に失敗しました')).finally(() => setLoading(false));
  }, [id]);

  async function receiveOrder(file?: File) {
    if (!caseId) return;
    let fileId: number | undefined;
    if (file) {
      const uploaded = await platformClient.uploadBusinessFile(file, {
        bizType: 'customer_order',
        bizId: String(caseId),
        caseId,
        fileType: 'customer_order'
      });
      fileId = uploaded.id;
    }
    setCustomerOrder(await platformClient.receiveCustomerOrder(caseId, {
      orderNo: orderNo || undefined,
      customerContactName: customerOrder?.customerContactName,
      amountChecked,
      quantityChecked,
      fileId
    }));
    await load();
    message.success('発注書を受領済みにしました');
  }

  async function completeCase() {
    if (!caseId) return;
    setCaseCompletion(await platformClient.completeCase(caseId));
    message.success('案件完結にしました');
  }

  async function exportFinalQuotePdf() {
    if (!caseId) return;
    await platformClient.generateFinalQuotePdf(caseId);
    setPdfFiles(await platformClient.listBusinessFiles('final_quote', String(caseId)));
    message.success('最終見積 PDF を生成しました');
  }

  return (
    <MobilePage title="最終見積・受注" breadcrumb={['QuoteFlow', '最終見積', id ?? '—']} loading={loading} backTo="/workbench">
      <Card className="qf-card" title="案件概要">
        <DataRows rows={[
          { label: '案件番号', value: finalEstimate?.caseNo },
          { label: '顧客名', value: finalEstimate?.customerName },
          { label: '商品', value: finalEstimate?.productName },
          { label: '生産経路', value: finalEstimate?.productionRoute ?? '—' },
          { label: '出荷予定日', value: finalEstimate?.shippingScheduledDate ?? '—' },
          { label: 'ステータス', value: <StatusTag status={finalEstimate?.status ?? '未着手'} /> }
        ]} />
      </Card>

      <ActionStatusPanel
        title="案件完结ステータス"
        status={caseCompletion?.caseStatus === '完了' ? '完了' : customerOrder?.receivedStatus === '受領済み' ? '進行中' : finalEstimate?.status ?? '未着手'}
        nextAction={caseCompletion?.caseStatus === '完了' ? '案件完了' : customerOrder?.receivedStatus === '受領済み' ? '売上データ取込' : '顧客発注書受領'}
        owner="—"
        actions={
          <>
            <PermissionButton permission="sendFinalEstimate" onClick={() => finalEstimate && platformClient.sendFinalEstimate(finalEstimate.finalEstimateId).then(setFinalEstimate).then(() => message.success('最終見積を送信しました'))}>最終見積再送</PermissionButton>
            <Button onClick={() => navigate(`/sales/${id}/customer-order`)}>発注書受領へ</Button>
            <Button onClick={() => navigate(`/sales/${id}/import`)}>売上取込へ</Button>
          </>
        }
      />

      <Card className="qf-card" title="最終見積">
        <DataRows rows={[
          { label: '最終数量', value: finalEstimate?.finalQuantity?.toLocaleString() },
          { label: '単価（税抜）', value: finalEstimate ? yenFormatter.format(finalEstimate.unitPrice) : '—' },
          { label: '合計金額（税抜）', value: finalEstimate ? yenFormatter.format(finalEstimate.subtotalAmount) : '—' },
          { label: '消費税', value: finalEstimate ? yenFormatter.format(finalEstimate.taxAmount) : '—' },
          { label: '合計金額（税込）', value: finalEstimate ? yenFormatter.format(finalEstimate.totalAmount) : '—' }
        ]} />
        <Space wrap>
          <PermissionButton permission="generateFinalQuotePdf" icon={<FilePdfOutlined />} onClick={() => void exportFinalQuotePdf()}>最終見積 PDF 出力</PermissionButton>
          <PermissionButton permission="sendFinalEstimate" type="primary" icon={<SendOutlined />} onClick={() => finalEstimate && platformClient.sendFinalEstimate(finalEstimate.finalEstimateId).then(setFinalEstimate)}>最終見積を送信</PermissionButton>
        </Space>
        <Table rowKey="id" size="small" style={{ marginTop: 12 }} columns={[
          { title: 'ファイル名', dataIndex: 'fileName' },
          { title: '種別', dataIndex: 'fileType' },
          { title: '生成日時', dataIndex: 'uploadedAt' }
        ]} dataSource={pdfFiles.filter((file) => file.fileType === 'final_quote_pdf')} pagination={false} scroll={{ x: 620 }} />
      </Card>

      <DecisionPanel title="営業登録：最終反馈" value={finalFeedback} options={finalQuoteFeedbackOptions} onChange={setFinalFeedback}>
        <Space orientation="vertical" className="full-width">
          <Input.TextArea rows={3} placeholder="顧客コメント" />
          <Button
            type="primary"
            onClick={() => finalEstimate && caseId && platformClient.registerFinalFeedback({ finalEstimateId: finalEstimate.finalEstimateId, caseId, decision: finalFeedback }).then(setFinalEstimate).then(() => load()).then(() => message.success('顧客確認を登録しました'))}
          >
            最終反馈を登録
          </Button>
        </Space>
      </DecisionPanel>

      <Card className="qf-card" title="顧客注文書 / 顧客発注書受領">
        <Form layout="vertical">
          <Form.Item label="注文書番号"><Input value={orderNo} onChange={(event) => setOrderNo(event.target.value)} /></Form.Item>
          <Form.Item><Checkbox checked={amountChecked} onChange={(event) => setAmountChecked(event.target.checked)}>金額確認済み</Checkbox></Form.Item>
          <Form.Item><Checkbox checked={quantityChecked} onChange={(event) => setQuantityChecked(event.target.checked)}>数量確認済み</Checkbox></Form.Item>
        </Form>
        <Dragger showUploadList={false} beforeUpload={(file) => { void receiveOrder(file); return false; }}>
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p>発注書をアップロード</p>
        </Dragger>
        <Space wrap style={{ marginTop: 12 }}>
          <PermissionButton permission="receiveCustomerOrder" type="primary" onClick={() => void receiveOrder()}>受領済みにする</PermissionButton>
        </Space>
        <DataRows rows={[
          { label: '受領ステータス', value: <StatusTag status={customerOrder?.receivedStatus ?? '未受領'} /> },
          { label: '受領日', value: customerOrder?.receivedDate ?? '—' },
          { label: '注文書番号', value: customerOrder?.orderNo ?? '—' }
        ]} />
      </Card>

      <Card className="qf-card" title="案件完结条件">
        {caseCompletion?.checks?.map((item) => (
          <Alert key={item.name} style={{ marginBottom: 10 }} type={item.passed ? 'success' : 'warning'} showIcon title={`${item.name}: ${item.status}`} description={item.detail} />
        ))}
        {checks.map((item) => (
          <Alert key={item.completionCheckId} style={{ marginBottom: 10 }} type={item.status === '完了' ? 'success' : 'warning'} showIcon title={`${item.checkName}: ${item.status}`} description={item.detail} />
        ))}
        <PermissionButton permission="completeCase" type="primary" disabled={!caseCompletion?.canComplete || caseCompletion.caseStatus === '完了'} onClick={() => void completeCase()}>
          案件完結にする
        </PermissionButton>
      </Card>

      <Table rowKey="key" size="small" columns={[
        { title: '種別', dataIndex: 'type' },
        { title: '伝票番号', dataIndex: 'no' },
        { title: '取込ステータス', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> },
        { title: '最新取込日時', dataIndex: 'importedAt' }
      ]} dataSource={[
        { key: 'purchase', type: '仕入', no: purchase?.voucherNo ?? '-', status: purchase?.importStatus ?? '-', importedAt: purchase?.importedAt ?? '-' },
        { key: 'sales', type: '売上', no: salesImport?.salesVoucherNo ?? '-', status: salesImport?.importStatus ?? '-', importedAt: salesImport?.importedAt ?? '-' },
        { key: 'production', type: '生産', no: production?.productionInstructionId ?? '-', status: production?.status ?? '-', importedAt: production?.sentAt ?? '-' }
      ]} pagination={false} scroll={{ x: 760 }} />
    </MobilePage>
  );
}
