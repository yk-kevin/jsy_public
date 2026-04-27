import { FilePdfOutlined, PlusOutlined } from '@ant-design/icons';
import type { EstimateDetail } from '@tcp/api-client';
import { Alert, Button, Card, Descriptions, Divider, Form, Input, Segmented, Space, Statistic, Table, Tabs, Tag, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ActionStatusPanel } from '../../components/ActionStatusPanel';
import { BusinessTimeline } from '../../components/BusinessTimeline';
import { DecisionPanel } from '../../components/DecisionPanel';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';
import { PermissionButton, PermissionGuard, can } from '../../auth/permissions';

const customerFeedbackOptions = [
  { label: '確認してサンプル作成へ', value: 'sample', description: '営業が顧客確認を登録し、校正依頼へ進めます' },
  { label: '数量/条件変更', value: 'change', description: '上一版を複製して再見積します' },
  { label: '拒否/保留', value: 'lost', description: '失注/保留理由を記録します' }
];

export function EstimateCalculationPage() {
  const { id = 'QF-2025-00568' } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('sample');
  const [versionNotice, setVersionNotice] = useState('');
  const [detail, setDetail] = useState<EstimateDetail>();

  useEffect(() => {
    void platformClient
      .getCaseByNo(id)
      .then((caseRecord) => platformClient.getEstimateDetail(caseRecord.caseId))
      .then(setDetail)
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '見積概算の取得に失敗しました'));
  }, [id]);

  const quantityRows = useMemo(
    () =>
      (detail?.quantityTiers ?? []).map((item) => ({
        key: item.quantityTierId,
        quantity: `${item.quantity.toLocaleString()} 部`,
        unitPrice: Number(item.unitPrice),
        amount: Number(item.amount),
        diff: item.previousDiffRate ?? '-'
      })),
    [detail]
  );
  const costRows = useMemo(
    () =>
      (detail?.costItems ?? []).map((item) => ({
        key: item.costItemId,
        name: item.itemCategory,
        vendor: item.vendorName,
        amount: Number(item.amount),
        note: item.note
      })),
    [detail]
  );
  const versionRows = useMemo(
    () =>
      (detail?.versions ?? []).map((item) => ({
        key: item.quoteVersionId,
        version: item.versionNo,
        changedAt: item.createdAt,
        owner: item.changedBy,
        change: item.changeSummary,
        status: item.status
      })),
    [detail]
  );

  const caseBrief = detail?.caseBrief;
  const quoteDocument = detail?.quoteDocuments[0];
  const totalAmount = quantityRows.reduce((sum, item) => sum + item.amount, 0);
  const costAmount = costRows.reduce((sum, item) => sum + item.amount, 0);
  const profit = Math.max(totalAmount - costAmount, 0);
  const margin = totalAmount ? Number(((profit / totalAmount) * 100).toFixed(1)) : 0;
  const canViewCosts = can('viewSensitiveCosts');

  const costColumns = [
    { title: '区分', dataIndex: 'name' },
    { title: '仕入先/担当', dataIndex: 'vendor' },
    { title: '金額', dataIndex: 'amount', render: (value: number) => `¥${value.toLocaleString()}` },
    { title: '備考', dataIndex: 'note' }
  ];
  const tierColumns = [
    { title: '数量', dataIndex: 'quantity' },
    { title: '単価', dataIndex: 'unitPrice', render: (value: number) => `¥${value.toFixed(2)}` },
    { title: '金額', dataIndex: 'amount', render: (value: number) => `¥${value.toLocaleString()}` },
    { title: '前回比', dataIndex: 'diff', render: (value: string) => <Tag color="green">{value}</Tag> }
  ];

  function registerFeedback() {
    if (!detail) {
      return;
    }
    void platformClient
      .registerQuoteFeedback({
        caseId: detail.caseBrief.caseId,
        quoteDocumentId: quoteDocument?.quoteDocumentId,
        decision: feedback
      })
      .then((updated) => {
        setDetail(updated);
        if (feedback === 'sample') {
          message.success('顧客確認を登録し、校正依頼へ進みます');
          navigate('/proofs/PR-2025-00128');
          return;
        }
        if (feedback === 'change') {
          setVersionNotice('V2.0 を複製作成中');
          message.success('数量/条件変更として上一版を複製しました');
          return;
        }
        setVersionNotice('拒否/保留理由の登録待ち');
        message.success('拒否/保留として記録しました');
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '反馈登録に失敗しました'));
  }

  return (
    <div className="page">
      <PageHeader
        title="見積概算詳細"
        breadcrumb={['見積案件', id, '見積概算詳細']}
        actions={
          <>
            <Button icon={<FilePdfOutlined />}>PDF出力</Button>
            <PermissionButton permission="generateEstimateQuote" type="primary" onClick={() => navigate(`/estimates/${id}/quote-preview`)}>見積書を生成</PermissionButton>
          </>
        }
      />
      <Card className="qf-card">
        <Descriptions column={6} size="small">
          <Descriptions.Item label="顧客名">{caseBrief?.customerName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="商品名">{caseBrief?.productName ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="ステータス"><StatusTag status={caseBrief?.status ?? '未着手'} /></Descriptions.Item>
          <Descriptions.Item label="営業担当">山田 太郎</Descriptions.Item>
          <Descriptions.Item label="回答期限">{caseBrief?.expectedDeliveryDate ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="顧客連絡">営業メールで確認</Descriptions.Item>
        </Descriptions>
      </Card>
      <ActionStatusPanel
        title="概算ステータス"
        status={versionNotice ? '進行中' : caseBrief?.status ?? '概算待ち'}
        nextAction={versionNotice || '顧客反馈を営業が登録'}
        owner="山田 太郎 / 営業部"
        actions={
          <>
            <PermissionButton permission="submitEstimateQuote" onClick={() => message.success('概算を確定して顧客送信済みにしました')}>概算を確定して提出</PermissionButton>
            <Button onClick={() => setVersionNotice('上一版を複製準備中')}>上一版を複製</Button>
          </>
        }
        history={[
          { time: '現在', content: versionNotice || '顧客反馈待ち' }
        ]}
      />
      <Space wrap>
        <Segmented options={[...(detail?.versions ?? []).map((item) => item.versionNo), '比較', 'その他']} defaultValue={detail?.currentVersion.versionNo} />
      </Space>
      {versionNotice ? <Alert type="info" showIcon title={versionNotice} /> : null}
      <Tabs
        items={[
          {
            key: 'summary',
            label: '概算情報',
            children: (
              <div className="wide-middle">
                <div className="page">
                  <Card className="qf-card" title="0426 概算上下文">
                    <div className="context-grid">
                      <div className="context-item"><span>业务环节</span><strong>客户询价 → 概算报价</strong></div>
                      <div className="context-item"><span>客户沟通</span><strong>営業メール/FAX 後に回填</strong></div>
                      {canViewCosts ? <div className="context-item"><span>内部控制</span><strong>原価・利益率は客户非表示</strong></div> : null}
                    </div>
                  </Card>
                  <Card className="qf-card" title="商品仕様">
                    <Form layout="vertical" initialValues={{ product: caseBrief?.productName, size: 'A4', material: 'コート紙', print: 'オフセット', process: '断裁' }}>
                      <Form.Item label="商品名" name="product"><Input /></Form.Item>
                      <Form.Item label="サイズ" name="size"><Input /></Form.Item>
                      <Form.Item label="材質" name="material"><Input /></Form.Item>
                      <Form.Item label="印刷方式" name="print"><Input /></Form.Item>
                      <Form.Item label="加工方式" name="process"><Input /></Form.Item>
                    </Form>
                  </Card>
                </div>
                <div className="page">
                  <Card
                    className="qf-card"
                    title="数量別 単価・金額"
                    extra={<Space><Button icon={<PlusOutlined />}>数量段階を追加</Button><Button>一括編集</Button></Space>}
                  >
                    <Table rowKey="key" columns={tierColumns} dataSource={quantityRows} pagination={false} />
                  </Card>
                  <PermissionGuard permission="viewSensitiveCosts" fallback={<Card className="qf-card" title="内部情報"><Alert type="warning" showIcon title="権限がありません" /></Card>}>
                    <Card className="qf-card" title="原価内訳">
                      <Table rowKey="key" columns={costColumns} dataSource={costRows} pagination={false} />
                      <Divider />
                      <div className="four-grid">
                        <Statistic title="販売価格" value={totalAmount} prefix="¥" />
                        <Statistic title="利益額" value={profit} prefix="¥" />
                        <Statistic title="利益率" value={margin} suffix="%" />
                        <Statistic title="推奨販売価格" value={totalAmount} prefix="¥" />
                      </div>
                    </Card>
                  </PermissionGuard>
                </div>
                <Card className="qf-card" title="見積書（概算）プレビュー">
                  <p><strong>{caseBrief?.customerName ?? '-'} 御中</strong></p>
                  <p>見積番号: {quoteDocument?.quoteDocumentId ?? id}</p>
                  <Table rowKey="key" size="small" columns={tierColumns.slice(0, 3)} dataSource={quantityRows.slice(0, 2)} pagination={false} />
                  <Divider />
                  <p className="amount">合計 ¥{totalAmount.toLocaleString()}</p>
                  {canViewCosts ? <p className="muted">内部原価は顧客プレビューに表示しません</p> : null}
                  <Space orientation="vertical" style={{ width: '100%' }}>
                    <PermissionButton permission="generateEstimateQuote" type="primary" block onClick={() => navigate(`/estimates/${id}/quote-preview`)}>見積書を生成</PermissionButton>
                    <PermissionButton permission="submitEstimateQuote" block onClick={() => message.success('営業送信済みとして記録しました')}>概算を確定して提出</PermissionButton>
                    <Button block icon={<FilePdfOutlined />}>PDF出力</Button>
                  </Space>
                </Card>
                <DecisionPanel title="営業登録：顧客反馈" value={feedback} options={customerFeedbackOptions} onChange={setFeedback}>
                  <Space wrap>
                    <Button type="primary" onClick={registerFeedback}>反馈を登録</Button>
                    <Input placeholder="理由・顧客コメント" style={{ width: 260 }} />
                  </Space>
                </DecisionPanel>
              </div>
            )
          },
          ...(canViewCosts ? [{ key: 'cost', label: '原価内訳', children: <Table rowKey="key" className="qf-card" columns={costColumns} dataSource={costRows} /> }] : []),
          {
            key: 'history',
            label: '履歴',
            children: (
              <div className="two-column">
                <Table rowKey="key" className="qf-card" columns={[
                  { title: '版', dataIndex: 'version' },
                  { title: '更新日時', dataIndex: 'changedAt' },
                  { title: '担当', dataIndex: 'owner' },
                  { title: '変更内容', dataIndex: 'change' },
                  { title: '状態', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> }
                ]} dataSource={versionRows} pagination={false} />
                <Card className="qf-card" title="业务履歴">
                  <BusinessTimeline items={(detail?.feedback ?? []).map((item) => ({ actor: '営業', time: item.registeredAt ?? '', action: item.decision, color: 'blue' }))} />
                </Card>
              </div>
            )
          }
        ]}
      />
    </div>
  );
}
