import type { PlatformCustomer, PlatformCustomerContact } from '@tcp/api-client';
import { Button, Drawer, Form, Input, Select, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function CustomerMasterPage() {
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState<PlatformCustomer[]>([]);
  const [contacts, setContacts] = useState<PlatformCustomerContact[]>([]);
  const [form] = Form.useForm();
  const [contactForm] = Form.useForm();

  async function load() {
    setCustomers(await platformClient.listCustomers());
    setContacts(await platformClient.listCustomerContacts());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '顧客取得に失敗しました'));
  }, []);

  const columns = [
    { title: '顧客コード', dataIndex: 'customerNo' },
    { title: '顧客名', dataIndex: 'customerName' },
    { title: '郵便番号', dataIndex: 'postalCode' },
    { title: '客户担当', dataIndex: 'contactName' },
    { title: '担当所属部門', dataIndex: 'contactDepartment' },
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
          <Form.Item label="郵便番号" name="postalCode"><Input /></Form.Item>
          <Form.Item label="客户担当" name="contactName"><Input /></Form.Item>
          <Form.Item label="客户担当所属部門" name="contactDepartment"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="電話" name="phone"><Input /></Form.Item>
          <Form.Item label="地址" name="address"><Input /></Form.Item>
          <Form.Item label="支払条件" name="paymentTerms"><Input /></Form.Item>
          <Form.Item label="営業担当" name="salesOwner"><Input /></Form.Item>
          <Form.Item label="备注" name="remark"><Input /></Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
        <Table
          rowKey="contactId"
          size="small"
          style={{ marginTop: 24 }}
          title={() => '客户担当一覧'}
          columns={[
            { title: '顧客', dataIndex: 'customerName' },
            { title: '客户担当', dataIndex: 'contactName' },
            { title: '部門', dataIndex: 'department' },
            { title: '职位', dataIndex: 'positionName' },
            { title: 'メール', dataIndex: 'email' }
          ]}
          dataSource={contacts}
        />
        <Form
          form={contactForm}
          layout="vertical"
          style={{ marginTop: 16 }}
          initialValues={{ status: 'ACTIVE' }}
          onFinish={async (values) => {
            await platformClient.createCustomerContact(values);
            message.success('客户担当を保存しました');
            contactForm.resetFields();
            await load();
          }}
        >
          <Form.Item label="顧客" name="customerId" rules={[{ required: true }]}>
            <Select options={customers.map((customer) => ({ value: customer.customerId, label: customer.customerName }))} />
          </Form.Item>
          <Form.Item label="客户担当" name="contactName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="所属部門" name="department"><Input /></Form.Item>
          <Form.Item label="职位" name="positionName"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="電話" name="phone"><Input /></Form.Item>
          <Button htmlType="submit">客户担当を追加</Button>
        </Form>
      </Drawer>
    </div>
  );
}
