import type { PlatformCustomer } from '@tcp/api-client';
import { Button, Drawer, Form, Input, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function CustomerMasterPage() {
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [form] = Form.useForm();

  async function load() {
    setCustomers(await platformClient.listCustomers());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '顧客取得に失敗しました'));
  }, []);

  const columns = [
    { title: '顧客コード', dataIndex: 'customerNo' },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '担当者', dataIndex: 'contactName' },
    { title: 'メール', dataIndex: 'email' },
    { title: '電話', dataIndex: 'phone' },
    { title: '支払条件', dataIndex: 'paymentTerms' },
    { title: '営業担当', dataIndex: 'salesOwner' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <Tag color="green">{status}</Tag> },
    { title: '操作', render: () => <Button onClick={() => setOpen(true)}>編集</Button> }
  ];
  return (
    <div className="page">
      <PageHeader title="顧客マスタ" breadcrumb={['QuoteFlow', 'マスタ管理', '顧客マスタ']} actions={<Button type="primary" onClick={() => setOpen(true)}>新規作成</Button>} />
      <Table rowKey="customerId" className="qf-card" columns={columns} dataSource={customers} />
      <Drawer title="顧客情報" open={open} onClose={() => setOpen(false)} size="large">
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            await platformClient.createCustomer(values);
            message.success('顧客を保存しました');
            setOpen(false);
            form.resetFields();
            await load();
          }}
        >
          <Form.Item label="顧客コード" name="customerNo"><Input /></Form.Item>
          <Form.Item label="顧客名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="担当者" name="contactName"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="電話" name="phone"><Input /></Form.Item>
          <Form.Item label="地址" name="address"><Input /></Form.Item>
          <Form.Item label="支払条件" name="paymentTerms"><Input /></Form.Item>
          <Form.Item label="営業担当" name="salesOwner"><Input /></Form.Item>
          <Form.Item label="备注" name="remark"><Input /></Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
