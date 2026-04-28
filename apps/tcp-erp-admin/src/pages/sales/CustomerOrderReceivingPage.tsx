import { InboxOutlined } from '@ant-design/icons';
import type { BusinessFile, CustomerOrder } from '@tcp/api-client';
import { Button, Card, Checkbox, DatePicker, Descriptions, Form, Input, Table, Upload, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PermissionButton } from '../../auth/permissions';
import { PageHeader } from '../../components/PageHeader';
import { StatusTag } from '../../components/StatusTag';
import { platformClient } from '../../services/platformClient';

const { Dragger } = Upload;

export function CustomerOrderReceivingPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [caseId, setCaseId] = useState<number>();
  const [order, setOrder] = useState<CustomerOrder>();
  const [files, setFiles] = useState<BusinessFile[]>([]);

  useEffect(() => {
    if (!id) {
      message.error('案件番号が指定されていません。');
      return;
    }
    void platformClient
      .getCaseByNo(id)
      .then(async (caseRecord) => {
        setCaseId(caseRecord.caseId);
        const loadedOrder = await platformClient.getCustomerOrder(caseRecord.caseId);
        setOrder(loadedOrder);
        setFiles(await platformClient.listBusinessFiles('customer_order', String(loadedOrder.customerOrderId)));
      })
      .catch((caught) => message.error(caught instanceof Error ? caught.message : '顧客発注書情報の取得に失敗しました'));
  }, [id]);

  async function uploadOrderFile(file: File) {
    if (!caseId) {
      message.error('案件IDが取得できません。');
      return false;
    }
    const bizId = order?.customerOrderId ?? caseId;
    const uploaded = await platformClient.uploadBusinessFile(file, {
      bizType: 'customer_order',
      bizId: String(bizId),
      caseId,
      fileType: 'customer_order'
    });
    setFiles((current) => [uploaded, ...current]);
    message.success(`${file.name} を保存しました`);
    return false;
  }

  return (
    <div className="page">
      <PageHeader title="顧客注文書 / 顧客発注書受領" breadcrumb={['QuoteFlow', '受注・売上', '顧客発注書受領']} />
      <Card className="qf-card">
        <Descriptions column={4}>
          <Descriptions.Item label="案件番号">{order?.caseNo}</Descriptions.Item>
          <Descriptions.Item label="顧客名">{order?.customerName}</Descriptions.Item>
          <Descriptions.Item label="最終見積金額">¥{order?.finalTotalAmount?.toLocaleString() ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="ステータス"><StatusTag status={order?.receivedStatus ?? '未受領'} /></Descriptions.Item>
        </Descriptions>
      </Card>
      <div className="two-column">
        <Card className="qf-card" title="アップロード">
          <Dragger beforeUpload={uploadOrderFile}>
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p>PDF / JPG / PNG / Excel をアップロード</p>
          </Dragger>
          <Table rowKey="id" size="small" style={{ marginTop: 16 }} columns={[
            { title: 'ファイル', dataIndex: 'fileName' },
            { title: '種別', dataIndex: 'fileType' },
            { title: '保存', dataIndex: 'storageProvider' },
            { title: 'アップロード日時', dataIndex: 'uploadedAt' }
          ]} dataSource={files} pagination={false} />
        </Card>
        <Card className="qf-card" title="受領内容">
          <Form
            layout="vertical"
            initialValues={{ customerContact: order?.customerContactName, checks: ['金額確認', '数量確認'] }}
            onFinish={async (values) => {
              if (!caseId) {
                message.error('案件IDが取得できません。');
                return;
              }
              const updated = await platformClient.receiveCustomerOrder(caseId, {
                orderNo: values.poNo,
                customerContactName: values.customerContact,
                amountChecked: values.checks?.includes('金額確認'),
                quantityChecked: values.checks?.includes('数量確認'),
                fileId: files[0]?.id,
                remark: values.memo
              });
              setOrder(updated);
              message.success('受領内容を保存しました');
            }}
          >
            <Form.Item label="注文書番号" name="poNo"><Input /></Form.Item>
            <Form.Item label="受領日" name="receivedAt"><DatePicker style={{ width: '100%' }} /></Form.Item>
            <Form.Item label="受領者" name="receiver"><Input /></Form.Item>
            <Form.Item label="顧客担当者" name="customerContact"><Input /></Form.Item>
            <Form.Item name="checks"><Checkbox.Group options={['金額確認', '数量確認']} /></Form.Item>
            <Form.Item label="備考" name="memo"><Input.TextArea rows={3} /></Form.Item>
            <PermissionButton permission="receiveCustomerOrder" type="primary" htmlType="submit">受領内容を保存</PermissionButton>
            <Button style={{ marginLeft: 8 }} onClick={() => navigate(`/sales/${id}/import`)}>売上データ取込へ進む</Button>
          </Form>
        </Card>
      </div>
    </div>
  );
}
