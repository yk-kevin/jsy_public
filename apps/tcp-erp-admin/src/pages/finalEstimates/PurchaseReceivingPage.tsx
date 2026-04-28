import type { PurchaseReceiving } from '@tcp/api-client';
import { Alert, Button, Card, DatePicker, Form, Input, InputNumber, Radio, Table, message } from 'antd';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';
import { PermissionButton } from '../../auth/permissions';

export function PurchaseReceivingPage() {
  const { id } = useParams();
  const [caseId, setCaseId] = useState<number>();
  const [purchase, setPurchase] = useState<PurchaseReceiving>();

  async function load() {
    if (!id) {
      throw new Error('案件番号が指定されていません。');
    }
    const caseRecord = await platformClient.getCaseByNo(id);
    setCaseId(caseRecord.caseId);
    setPurchase(await platformClient.getPurchaseReceiving(caseRecord.caseId));
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '入荷情報の取得に失敗しました'));
  }, [id]);

  const columns = [
    { title: '伝票番号', dataIndex: 'no' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> },
    { title: '取込日時', dataIndex: 'importedAt' },
    { title: '取込者', dataIndex: 'user' }
  ];
  const history = [{ key: 'purchase', no: purchase?.voucherNo ?? '-', status: purchase?.importStatus ?? '-', importedAt: purchase?.importedAt ?? '-', user: '—' }];

  return (
    <div className="page">
      <PageHeader title="仕入れ・入荷" breadcrumb={['QuoteFlow', '最終見積', '仕入れ・入荷']} />
      <div className="two-column">
        <Card className="qf-card" title="入荷確認">
          <Form layout="vertical">
            <div className="three-column">
              <Form.Item label="工場"><Input defaultValue={purchase?.factoryName} /></Form.Item>
              <Form.Item label="出荷日"><DatePicker style={{ width: '100%' }} /></Form.Item>
              <Form.Item label="入荷日"><DatePicker style={{ width: '100%' }} /></Form.Item>
              <Form.Item label="入荷数量"><InputNumber defaultValue={purchase?.receivedQuantity} style={{ width: '100%' }} /></Form.Item>
            </div>
            <Form.Item label="検品結果"><Radio.Group options={['OK', '一部不良', '要確認']} defaultValue="OK" /></Form.Item>
            <Form.Item label="発注書内容確認"><Radio.Group options={['一致', '差異あり']} defaultValue="一致" /></Form.Item>
            <Form.Item label="最終確認"><Input.TextArea rows={3} /></Form.Item>
            <PermissionButton
              permission="savePurchaseReceiving"
              data-testid="purchase-receiving-save"
              type="primary"
              disabled={!caseId}
              onClick={() => caseId && platformClient.savePurchaseReceiving(caseId).then(setPurchase).then(() => message.success('入荷確認を保存しました'))}
            >
              保存
            </PermissionButton>
            <Alert style={{ marginTop: 16 }} type={purchase?.status === '入荷済み' ? 'success' : 'info'} showIcon title={`入荷状態: ${purchase?.status ?? '-'}`} />
          </Form>
        </Card>
        <Card className="qf-card" title="アラジン仕入データ取込">
          <Alert type={purchase?.importStatus === '取込済み' ? 'success' : 'info'} showIcon title={`取込状態: ${purchase?.importStatus ?? '-'} / 仕入伝票番号: ${purchase?.voucherNo ?? '-'}`} />
          <PermissionButton permission="importPurchase" style={{ marginTop: 16 }} disabled={!caseId} onClick={() => caseId && platformClient.importPurchase(caseId).then(setPurchase).then(() => message.success('仕入取込済みにしました'))}>再取込</PermissionButton>
        </Card>
      </div>
      <Table rowKey="key" className="qf-card" title={() => '最近の取込履歴'} columns={columns} dataSource={history} pagination={false} />
    </div>
  );
}
