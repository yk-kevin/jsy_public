import { FilePdfOutlined, SendOutlined } from '@ant-design/icons';
import type { BusinessFile, EstimateDetail } from '@tcp/api-client';
import { Button, Card, Checkbox, Radio, Space, Table, Timeline, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function EstimateQuotePreviewPage() {
  const { id = 'QF-2025-00568' } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<EstimateDetail>();
  const [pdfFiles, setPdfFiles] = useState<BusinessFile[]>([]);

  async function load() {
    const caseRecord = await platformClient.getCaseByNo(id);
    const loaded = await platformClient.getEstimateDetail(caseRecord.caseId);
    setDetail(loaded);
    const quoteDocumentId = loaded.quoteDocuments[0]?.quoteDocumentId;
    if (quoteDocumentId) {
      setPdfFiles(await platformClient.listBusinessFiles('estimate_quote', String(quoteDocumentId)));
    }
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '見積書取得に失敗しました'));
  }, [id]);

  const lines = useMemo(
    () =>
      (detail?.quantityTiers ?? []).slice(0, 2).map((item) => ({
        key: item.quantityTierId,
        product: detail?.caseBrief.productName ?? '-',
        quantity: item.quantity.toLocaleString(),
        unitPrice: Number(item.unitPrice),
        amount: Number(item.amount)
      })),
    [detail]
  );
  const subtotal = lines.reduce((sum, item) => sum + item.amount, 0);
  const tax = Math.round(subtotal * 0.1);
  const columns = [
    { title: '商品', dataIndex: 'product' },
    { title: '数量', dataIndex: 'quantity' },
    { title: '単価', dataIndex: 'unitPrice', render: (value: number) => `¥${value.toFixed(2)}` },
    { title: '金額', dataIndex: 'amount', render: (value: number) => `¥${value.toLocaleString()}` }
  ];

  function register(decision: string) {
    if (!detail) {
      return;
    }
    void platformClient
      .registerQuoteFeedback({
        caseId: detail.caseBrief.caseId,
        quoteDocumentId: detail.quoteDocuments[0]?.quoteDocumentId,
        decision
      })
      .then(() => {
        message.success('顧客フィードバックを登録しました');
        if (decision === 'sample') {
          navigate('/proofs/PR-2025-00128');
        }
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '登録に失敗しました'));
  }

  async function exportPdf() {
    const quoteDocumentId = detail?.quoteDocuments[0]?.quoteDocumentId;
    if (!quoteDocumentId) {
      message.error('見積書データがありません');
      return;
    }
    await platformClient.generateQuotePdf(quoteDocumentId);
    setPdfFiles(await platformClient.listBusinessFiles('estimate_quote', String(quoteDocumentId)));
    message.success('概算見積書 PDF を生成しました');
  }

  const pdfColumns = [
    { title: 'ファイル名', dataIndex: 'fileName' },
    { title: '種別', dataIndex: 'fileType' },
    { title: '保存', dataIndex: 'storageProvider' },
    { title: '生成日時', dataIndex: 'uploadedAt' }
  ];

  return (
    <div className="page">
      <PageHeader title="見積書（概算）プレビュー" breadcrumb={['見積案件', id, '見積書（概算）プレビュー']} />
      <div className="two-column">
        <div className="document-preview">
          <h1>御見積書（概算）</h1>
          <p>{detail?.caseBrief.customerName ?? '-'} 御中</p>
          <p>見積番号: {detail?.quoteDocuments[0]?.quoteDocumentId ?? id} / 有効期限: 2025/06/10</p>
          <Table rowKey="key" columns={columns} dataSource={lines} pagination={false} />
          <div className="preview-total">
            <span>小計 ¥{subtotal.toLocaleString()}</span>
            <span>消費税 ¥{tax.toLocaleString()}</span>
            <span className="amount">合計 ¥{(subtotal + tax).toLocaleString()}</span>
          </div>
          <p>備考: 本見積は概算です。顧客向け文書として表示項目を制限しています。</p>
        </div>
        <div className="page">
          <Card className="qf-card" title="操作">
            <Space orientation="vertical" style={{ width: '100%' }}>
              <Radio.Group options={lines.map((line) => ({ label: `${line.quantity}部`, value: String(line.key) }))} />
              <Checkbox checked>顧客向け表示のみ</Checkbox>
              <PermissionButton permission="generateEstimateQuote" icon={<FilePdfOutlined />} onClick={() => void exportPdf()}>PDF出力</PermissionButton>
              <PermissionButton permission="submitEstimateQuote" type="primary" icon={<SendOutlined />} onClick={() => message.success('顧客へ送信済みとして記録しました')}>顧客へ送信</PermissionButton>
              <Table rowKey="id" size="small" columns={pdfColumns} dataSource={pdfFiles.filter((file) => file.fileType === 'quote_pdf')} pagination={false} />
              <Timeline items={(detail?.feedback ?? []).map((item) => ({ content: `${item.registeredAt ?? ''} ${item.decision}` }))} />
            </Space>
          </Card>
          <Card className="qf-card" title="顧客フィードバック登録">
            <Space orientation="vertical" style={{ width: '100%' }}>
              <Button type="primary" onClick={() => register('sample')}>確認してサンプル作成へ</Button>
              <Button onClick={() => register('change')}>数量/条件変更</Button>
              <Button danger onClick={() => register('lost')}>拒否/保留</Button>
            </Space>
          </Card>
        </div>
      </div>
    </div>
  );
}
