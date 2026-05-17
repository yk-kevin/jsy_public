import { PlusOutlined } from '@ant-design/icons';
import type { PlatformCustomer, PlatformCustomerContact } from '@tcp/api-client';
import { Button, Card, Drawer, Form, Input, Select, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

export function CustomerMasterPage() {
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    const [loadedCustomers, loadedContacts] = await Promise.all([platformClient.listCustomers(), platformClient.listCustomerContacts()]);
    setCustomers(loadedCustomers);
    setContacts(loadedContacts);
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '顧客マスタの取得に失敗しました')).finally(() => setLoading(false));
  }, []);

  return (
    <MobilePage title="顧客マスタ" breadcrumb={['QuoteFlow', 'マスタ管理']} loading={loading} actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>新規作成</Button>}>
      <div className="mobile-card-grid">
        {customers.map((item) => (
          <EntityCard
            key={item.customerId}
            title={item.customerName}
            subtitle={item.customerCode}
            status={item.status}
            meta={<><span>{item.customerShortName ?? '略称未設定'}</span><span>{item.defaultContact?.email ?? 'メール未設定'}</span></>}
          >
            <Table rowKey="contactId" size="small" columns={[
              { title: '担当者', dataIndex: 'contactName' },
              { title: '部署', dataIndex: 'department' },
              { title: 'メール', dataIndex: 'email' },
              { title: '状態', dataIndex: 'status', render: (status: string) => <Tag>{status}</Tag> }
            ]} dataSource={contacts.filter((contact) => contact.customerId === item.customerId)} pagination={false} scroll={{ x: 620 }} />
          </EntityCard>
        ))}
      </div>
      <Drawer title="顧客情報" open={open} onClose={() => setOpen(false)} size="85vh" placement="bottom">
        <Form
          layout="vertical"
          onFinish={async (values) => {
            await platformClient.createCustomer({ ...values, status: values.status ?? 'ACTIVE' });
            setOpen(false);
            await load();
            message.success('顧客を作成しました');
          }}
        >
          <Form.Item label="顧客名" name="customerName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="顧客コード" name="customerCode"><Input /></Form.Item>
          <Form.Item label="略称" name="customerShortName"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="電話" name="phone"><Input /></Form.Item>
          <Form.Item label="住所" name="address"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item label="状態" name="status" initialValue="ACTIVE"><Select options={[{ value: 'ACTIVE' }, { value: 'INACTIVE' }]} /></Form.Item>
          <Button type="primary" htmlType="submit" block>保存</Button>
        </Form>
      </Drawer>
    </MobilePage>
  );
}
