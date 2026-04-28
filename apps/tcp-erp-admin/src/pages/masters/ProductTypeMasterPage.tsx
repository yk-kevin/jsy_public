import type { PlatformProductType } from '@tcp/api-client';
import { Button, Drawer, Form, Input, Select, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function ProductTypeMasterPage() {
  const [open, setOpen] = useState(false);
  const [types, setTypes] = useState<PlatformProductType[]>([]);
  const [form] = Form.useForm();

  async function load() {
    setTypes(await platformClient.listProductTypes());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '商品タイプ取得に失敗しました'));
  }, []);

  return (
    <div className="page">
      <PageHeader title="商品タイプ" breadcrumb={['QuoteFlow', 'マスタ管理', '商品タイプ']} actions={<Button type="primary" onClick={() => setOpen(true)}>新規作成</Button>} />
      <Table
        rowKey="productTypeId"
        className="qf-card"
        columns={[
          { title: '商品タイプ名', dataIndex: 'productTypeName' },
          { title: 'ステータス', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'orange'}>{status}</Tag> }
        ]}
        dataSource={types}
      />
      <Drawer title="商品タイプ" open={open} onClose={() => setOpen(false)}>
        <Form
          form={form}
          layout="vertical"
          initialValues={{ status: 'ACTIVE' }}
          onFinish={async (values) => {
            await platformClient.createProductType(values);
            message.success('商品タイプを保存しました');
            setOpen(false);
            form.resetFields();
            await load();
          }}
        >
          <Form.Item label="商品タイプ名" name="productTypeName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="状態" name="status"><Select options={[{ value: 'ACTIVE' }, { value: 'INACTIVE' }]} /></Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
