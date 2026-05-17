import type { PurchaseReceiving } from '@tcp/api-client';
import { Alert, Button, Card, DatePicker, Form, InputNumber, Radio, Space, Table, message } from 'antd';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { DataRows } from '../../components/DataRows';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

export function PurchaseReceivingPage() {
  const { id } = useParams();
  const [caseId, setCaseId] = useState<number>();
  const [purchase, setPurchase] = useState<PurchaseReceiving>();
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) throw new Error('案件番号が指定されていません。');
    const caseRecord = await platformClient.getCaseByNo(id);
    setCaseId(caseRecord.caseId);
    setPurchase(await platformClient.getPurchaseReceiving(caseRecord.caseId));
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '仕入れ・入荷情報の取得に失敗しました')).finally(() => setLoading(false));
  }, [id]);

  async function saveReceiving() {
    if (!caseId) return;
    setPurchase(await platformClient.savePurchaseReceiving(caseId, {}));
    message.success('入荷確認を保存しました');
  }

  async function importPurchase() {
    if (!caseId) return;
    setPurchase(await platformClient.importPurchase(caseId));
    message.success('仕入データを取込済みにしました');
  }

  return (
    <MobilePage title="仕入れ・入荷" breadcrumb={['QuoteFlow', '最終見積']} loading={loading} backTo="/workbench">
      <Card className="qf-card" title="入荷状態">
        <DataRows rows={[
          { label: '工場', value: purchase?.factoryName ?? '—' },
          { label: '出荷日', value: purchase?.shippedDate ?? '—' },
          { label: '入荷日', value: purchase?.receivedDate ?? '—' },
          { label: '数量', value: purchase?.receivedQuantity ?? '—' },
          { label: '入荷状態', value: <StatusTag status={purchase?.status ?? '未入荷'} /> },
          { label: '取込状態', value: <StatusTag status={purchase?.importStatus ?? '未取込'} /> }
        ]} />
      </Card>
      <Card className="qf-card" title="入荷確認">
        <Form layout="vertical">
          <Form.Item label="出荷日"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item label="入荷日"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item label="入荷数量"><InputNumber min={0} style={{ width: '100%' }} defaultValue={purchase?.receivedQuantity} /></Form.Item>
          <Form.Item label="検品結果"><Radio.Group defaultValue={purchase?.inspectionResult ?? 'OK'} options={[{ label: 'OK', value: 'OK' }, { label: 'NG', value: 'NG' }]} /></Form.Item>
          <Space wrap>
            <PermissionButton permission="savePurchaseReceiving" type="primary" onClick={() => void saveReceiving()} data-testid="purchase-receiving-save">入荷確認を保存</PermissionButton>
            <PermissionButton permission="importPurchase" onClick={() => void importPurchase()}>再取込</PermissionButton>
          </Space>
        </Form>
      </Card>
      <Alert type={purchase?.importStatus === '取込済み' ? 'success' : 'info'} showIcon title={`現在の状態: ${purchase?.importStatus ?? '未取込'}`} />
      <Table rowKey="key" size="small" columns={[
        { title: '項目', dataIndex: 'name' },
        { title: '状態', dataIndex: 'status', render: (status: string) => <StatusTag status={status} /> }
      ]} dataSource={[
        { key: 'po', name: '発注内容確認', status: purchase?.purchaseOrderChecked ? '完了' : '未完了' },
        { key: 'final', name: '最終見積確認', status: purchase?.finalChecked ? '完了' : '未完了' }
      ]} pagination={false} />
    </MobilePage>
  );
}
