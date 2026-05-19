import { InboxOutlined } from '@ant-design/icons';
import type { BusinessFile, CustomerOrder } from '@tcp/api-client';
import type { CaseSummary } from '@tcp/shared';
import { Button, Card, Checkbox, DatePicker, Form, Input, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { DataRows } from '../../components/DataRows';
import { MobilePage } from '../../components/MobilePage';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

const { Dragger } = Upload;

export function CustomerOrderReceivingPage() {
  const { id } = useParams();
  const [caseRecord, setCaseRecord] = useState<CaseSummary>();
  const [customerOrder, setCustomerOrder] = useState<CustomerOrder>();
  const [files, setFiles] = useState<BusinessFile[]>([]);
  const [orderNo, setOrderNo] = useState('');
  const [amountChecked, setAmountChecked] = useState(false);
  const [quantityChecked, setQuantityChecked] = useState(false);
  const [remark, setRemark] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) throw new Error('案件番号が指定されていません。');
    const loadedCase = await platformClient.getCaseByNo(id);
    const [order, businessFiles] = await Promise.all([
      platformClient.getCustomerOrder(loadedCase.caseId),
      platformClient.listBusinessFiles('customer_order', String(loadedCase.caseId))
    ]);
    setCaseRecord(loadedCase);
    setCustomerOrder(order);
    setFiles(businessFiles);
    setOrderNo(order.orderNo ?? '');
    setAmountChecked(order.amountChecked);
    setQuantityChecked(order.quantityChecked);
    setRemark(order.remark ?? '');
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '顧客発注書情報の取得に失敗しました')).finally(() => setLoading(false));
  }, [id]);

  async function receive(file?: File) {
    if (!caseRecord) return false;
    let fileId: number | undefined;
    if (file) {
      const uploaded = await platformClient.uploadBusinessFile(file, {
        bizType: 'customer_order',
        bizId: String(caseRecord.caseId),
        caseId: caseRecord.caseId,
        fileType: 'customer_order'
      });
      fileId = uploaded.id;
    }
    setCustomerOrder(await platformClient.receiveCustomerOrder(caseRecord.caseId, {
      orderNo: orderNo || undefined,
      receivedStatus: '受領済',
      customerContactName: customerOrder?.customerContactName,
      amountChecked,
      quantityChecked,
      fileId,
      remark
    }));
    setFiles(await platformClient.listBusinessFiles('customer_order', String(caseRecord.caseId)));
    message.success('顧客発注書を受領済として保存しました');
    return false;
  }

  return (
    <MobilePage title="顧客注文書 / 顧客発注書受領" breadcrumb={['QuoteFlow', '受注・売上']} loading={loading} backTo="/workbench">
      <Card className="qf-card" title="案件情報">
        <DataRows rows={[
          { label: '案件番号', value: caseRecord?.caseNo ?? id },
          { label: '顧客名', value: caseRecord?.customerName ?? '—' },
          { label: '商品', value: caseRecord?.productName ?? '—' },
          { label: '受領ステータス', value: <StatusTag status={customerOrder?.receivedStatus ?? '未受領'} /> }
        ]} />
      </Card>
      <Card className="qf-card" title="発注書受領">
        <Form layout="vertical">
          <Form.Item label="注文書番号"><Input value={orderNo} onChange={(event) => setOrderNo(event.target.value)} /></Form.Item>
          <Form.Item label="受領日"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item><Checkbox checked={amountChecked} onChange={(event) => setAmountChecked(event.target.checked)}>金額確認済み</Checkbox></Form.Item>
          <Form.Item><Checkbox checked={quantityChecked} onChange={(event) => setQuantityChecked(event.target.checked)}>数量確認済み</Checkbox></Form.Item>
          <Form.Item label="備考"><Input.TextArea rows={3} value={remark} onChange={(event) => setRemark(event.target.value)} /></Form.Item>
        </Form>
        <Dragger showUploadList={false} beforeUpload={(file) => receive(file)}>
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p>顧客発注書をアップロード</p>
        </Dragger>
        <PermissionButton permission="receiveCustomerOrder" type="primary" style={{ marginTop: 12 }} onClick={() => void receive()}>
          受領済として保存
        </PermissionButton>
      </Card>
      <Table rowKey="id" size="small" columns={[
        { title: 'ファイル名', dataIndex: 'fileName', render: (value: string, record: BusinessFile) => <a href={record.fileUrl} target="_blank" rel="noreferrer">{value}</a> },
        { title: '種別', dataIndex: 'fileType' },
        { title: '日時', dataIndex: 'uploadedAt' }
      ]} dataSource={files} pagination={false} scroll={{ x: 620 }} />
    </MobilePage>
  );
}
