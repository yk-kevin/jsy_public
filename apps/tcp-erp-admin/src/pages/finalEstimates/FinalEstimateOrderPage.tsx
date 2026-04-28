import { FilePdfOutlined, InboxOutlined, SendOutlined } from '@ant-design/icons';
import type { BusinessFile, CaseCompletion, CompletionCheck, CustomerOrder, FinalEstimate, ProductionInstruction, PurchaseReceiving, SalesImport } from '@tcp/api-client';
import { Alert, Button, Card, Descriptions, Form, Input, Space, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ActionStatusPanel } from '../../components/ActionStatusPanel';
import { DecisionPanel } from '../../components/DecisionPanel';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { WorkflowSteps } from '../../components/WorkflowSteps';
import { PermissionButton } from '../../auth/permissions';
import { platformClient } from '../../services/platformClient';

const { Dragger } = Upload;
const workflow = ['下版', '生産連絡', '生産', '出荷', '入荷', '最終見積', '顧客発注書受領', '売上データ取込'];
const finalQuoteFeedbackOptions = [
  { label: '確認', value: 'confirmed', description: '顧客発注書の受領へ進む' },
  { label: '数量/金額調整', value: 'adjust', description: '最終数量・単価・総額を調整して再送信' },
  { label: '拒否/保留', value: 'hold', description: '案件を保留または关闭理由を登记' }
];

export function FinalEstimateOrderPage() {
  const { id } = useParams();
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

  async function load() {
    if (!id) {
      throw new Error('案件番号が指定されていません。');
    }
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
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '最終見積情報の取得に失敗しました'));
  }, [id]);

  const columns = [
    { title: '種別', dataIndex: 'type' },
    { title: '伝票番号', dataIndex: 'no' },
    { title: '取込ステータス', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> },
    { title: '最新取込日時', dataIndex: 'importedAt' }
  ];
  const historyRows = [
    { key: 'purchase', type: '仕入', no: purchase?.voucherNo ?? '-', status: purchase?.importStatus ?? '-', importedAt: purchase?.importedAt ?? '-' },
    { key: 'sales', type: '売上', no: salesImport?.salesVoucherNo ?? '-', status: salesImport?.importStatus ?? '-', importedAt: salesImport?.importedAt ?? '-' }
  ];

  function receiveOrder() {
    if (!caseId) {
      message.error('案件IDが取得できません。');
      return;
    }
    void platformClient.receiveCustomerOrder(caseId, {
      orderNo: 'PO-2025-00421',
      customerContactName: customerOrder?.customerContactName,
      amountChecked: true,
      quantityChecked: true
    }).then(setCustomerOrder).then(() => load()).then(() => message.success('発注書を受領済みにしました'));
  }

  function workflowCurrent() {
    if (salesImport?.importStatus === '取込済み') return 7;
    if (customerOrder?.receivedStatus === '受領済み') return 6;
    if (finalEstimate?.status) return 5;
    if (purchase?.status === '入荷済み' || purchase?.status === '入荷確認済み') return 4;
    if (production?.status === '出荷済み') return 3;
    if (production?.status === '生産中' || production?.status === '生産完了') return 2;
    if (production?.status === '生産連絡済み') return 1;
    return 0;
  }

  async function completeCase() {
    if (!caseId) {
      message.error('案件IDが取得できません。');
      return;
    }
    const completed = await platformClient.completeCase(caseId);
    setCaseCompletion(completed);
    message.success('案件完結にしました');
  }

  async function exportFinalQuotePdf() {
    if (!caseId) {
      message.error('案件IDが取得できません。');
      return;
    }
    await platformClient.generateFinalQuotePdf(caseId);
    setPdfFiles(await platformClient.listBusinessFiles('final_quote', String(caseId)));
    message.success('最終見積 PDF を生成しました');
  }

  const pdfColumns = [
    { title: 'ファイル名', dataIndex: 'fileName' },
    { title: '種別', dataIndex: 'fileType' },
    { title: '保存', dataIndex: 'storageProvider' },
    { title: '生成日時', dataIndex: 'uploadedAt' }
  ];

  return (
    <div className="page">
      <PageHeader title="最終見積・受注" breadcrumb={['QuoteFlow', '最終見積', id ?? '—']} />
      <Card className="qf-card">
        <Descriptions column={6} size="small">
          <Descriptions.Item label="案件番号">{finalEstimate?.caseNo}</Descriptions.Item>
          <Descriptions.Item label="顧客名">{finalEstimate?.customerName}</Descriptions.Item>
          <Descriptions.Item label="商品">{finalEstimate?.productName}</Descriptions.Item>
          <Descriptions.Item label="生産経路">{finalEstimate?.productionRoute}</Descriptions.Item>
          <Descriptions.Item label="出荷予定日">{finalEstimate?.shippingScheduledDate}</Descriptions.Item>
          <Descriptions.Item label="ステータス"><StatusTag status={finalEstimate?.status ?? '未着手'} /></Descriptions.Item>
        </Descriptions>
      </Card>
      <ActionStatusPanel
        title="案件完结ステータス"
        status={caseCompletion?.caseStatus === '完了' ? '完了' : customerOrder?.receivedStatus === '受領済み' ? '進行中' : finalEstimate?.status ?? '未着手'}
        nextAction={caseCompletion?.caseStatus === '完了' ? '案件完了' : customerOrder?.receivedStatus === '受領済み' ? '売上データ取込' : '顧客発注書受領'}
        owner="—"
        actions={
          <>
            <PermissionButton permission="sendFinalEstimate" onClick={() => finalEstimate && platformClient.sendFinalEstimate(finalEstimate.finalEstimateId).then(setFinalEstimate).then(() => message.success('最終見積を送信しました'))}>最終見積再送</PermissionButton>
            <Button type="primary" onClick={() => message.success('発注書受領待ちとして記録済みです')}>発注書受領待ちにする</Button>
          </>
        }
        history={[
          { time: '2025/06/10', content: '下版・BOM ロック', done: true },
          { time: '2025/06/19', content: '仕入側完成', done: true },
          { time: '現在', content: customerOrder?.receivedStatus === '受領済み' ? '売上取込待ち' : '発注書未受領' }
        ]}
      />
      <Card className="qf-card" title="下版から売上取込までの状態墙">
        <WorkflowSteps current={workflowCurrent()} items={workflow} />
        <Alert style={{ marginTop: 16 }} type="info" showIcon title={`現在の生産状態: ${production?.status ?? '-'}`} />
      </Card>
      <div className="three-column">
        <Card className="qf-card" title="最終見積">
          <Descriptions column={1} size="small">
            <Descriptions.Item label="最終数量">{finalEstimate?.finalQuantity.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="単価（税抜）">¥{finalEstimate?.unitPrice.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="合計金額（税抜）">¥{finalEstimate?.subtotalAmount.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="消費税">¥{finalEstimate?.taxAmount.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="合計金額（税込）">¥{finalEstimate?.totalAmount.toLocaleString()}</Descriptions.Item>
          </Descriptions>
          <Space wrap>
            <PermissionButton permission="generateFinalQuotePdf" icon={<FilePdfOutlined />} onClick={() => void exportFinalQuotePdf()}>最終見積 PDF 出力</PermissionButton>
            <PermissionButton permission="sendFinalEstimate" type="primary" icon={<SendOutlined />} onClick={() => finalEstimate && platformClient.sendFinalEstimate(finalEstimate.finalEstimateId).then(setFinalEstimate)}>最終見積を送信</PermissionButton>
          </Space>
          <Table rowKey="id" size="small" style={{ marginTop: 16 }} columns={pdfColumns} dataSource={pdfFiles.filter((file) => file.fileType === 'final_quote_pdf')} pagination={false} />
        </Card>
        <DecisionPanel title="営業登録：最終反馈" value={finalFeedback} options={finalQuoteFeedbackOptions} onChange={setFinalFeedback}>
          <Space wrap>
            <Button
              type="primary"
              onClick={() => finalEstimate && caseId && platformClient.registerFinalFeedback({ finalEstimateId: finalEstimate.finalEstimateId, caseId, decision: finalFeedback }).then(setFinalEstimate).then(() => load()).then(() => message.success('顧客確認を登録しました'))}
            >
              最終反馈を登録
            </Button>
            <Input placeholder="顧客コメント" style={{ width: 220 }} />
          </Space>
        </DecisionPanel>
        <Card className="qf-card" title="顧客注文書 / 顧客発注書受領">
          <Dragger beforeUpload={() => false} onChange={receiveOrder}>
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p>発注書をアップロード</p>
            <input aria-label="顧客発注書アップロード" data-testid="customer-order-upload-input" type="file" style={{ display: 'none' }} onChange={receiveOrder} />
          </Dragger>
          <Descriptions column={1} size="small">
            <Descriptions.Item label="受領ステータス"><StatusTag status={customerOrder?.receivedStatus ?? '未受領'} /></Descriptions.Item>
            <Descriptions.Item label="受領日">{customerOrder?.receivedDate ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="注文書番号">{customerOrder?.orderNo ?? '-'}</Descriptions.Item>
          </Descriptions>
          <Form.Item label="備考"><Input.TextArea rows={2} /></Form.Item>
        </Card>
      </div>
      <div className="two-column">
        <Card className="qf-card" title="案件完结条件">
          {caseCompletion?.checks?.map((item) => (
            <Alert key={item.name} style={{ marginBottom: 12 }} type={item.passed ? 'success' : 'warning'} showIcon title={`${item.name}: ${item.status}`} description={item.detail} />
          ))}
          <PermissionButton
            permission="completeCase"
            type="primary"
            disabled={!caseCompletion?.canComplete || caseCompletion.caseStatus === '完了'}
            onClick={() => void completeCase()}
          >
            案件完結にする
          </PermissionButton>
          {checks.map((item) => (
            <Alert key={item.completionCheckId} style={{ marginBottom: 12 }} type={item.status === '完了' ? 'success' : 'warning'} showIcon title={`${item.checkName}: ${item.status}`} description={item.detail} />
          ))}
        </Card>
        <Table rowKey="key" className="qf-card" title={() => '仕入・売上取込'} columns={columns} dataSource={historyRows} pagination={false} />
      </div>
    </div>
  );
}
