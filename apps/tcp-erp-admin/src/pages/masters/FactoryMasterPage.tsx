import type { PlatformFactory } from '@tcp/api-client';
import { Button, Drawer, Form, Input, Select, Switch, Table, Tag, message } from 'antd';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { platformClient } from '../../services/platformClient';

export function FactoryMasterPage() {
  const [open, setOpen] = useState(false);
  const [factories, setFactories] = useState<PlatformFactory[]>([]);
  const [form] = Form.useForm();

  async function load() {
    setFactories(await platformClient.listFactories());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '工場取得に失敗しました'));
  }, []);

  const columns = [
    { title: '工場コード', dataIndex: 'factoryCode' },
    { title: '工場名', dataIndex: 'factoryName' },
    { title: '種別', dataIndex: 'factoryType' },
    { title: '担当者', dataIndex: 'contactName' },
    { title: '郵便番号', dataIndex: 'postalCode' },
    { title: '電話', dataIndex: 'phone' },
    { title: 'メール', dataIndex: 'email' },
    { title: '通知方式', dataIndex: 'notificationMethod' },
    { title: 'ステータス', dataIndex: 'status', render: (status: string) => <Tag color={status === 'ACTIVE' ? 'green' : 'orange'}>{status}</Tag> },
    { title: '操作', render: () => <Button onClick={() => setOpen(true)}>編集</Button> }
  ];
  return (
    <div className="page">
      <PageHeader title="工場・仕入先マスタ" breadcrumb={['QuoteFlow', 'マスタ管理', '工場・仕入先マスタ']} actions={<Button type="primary" onClick={() => setOpen(true)}>新規作成</Button>} />
      <Table rowKey="factoryId" className="qf-card" columns={columns} dataSource={factories} />
      <Drawer title="工場・仕入先" open={open} onClose={() => setOpen(false)} size="large">
        <Form
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            await platformClient.createFactory(values);
            message.success('工場・仕入先を保存しました');
            setOpen(false);
            form.resetFields();
            await load();
          }}
        >
          <Form.Item label="工場コード" name="factoryCode"><Input /></Form.Item>
          <Form.Item label="工場名" name="factoryName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="種別" name="factoryType"><Select options={['自社', '外包', '海外', '仕入先'].map((value) => ({ value }))} /></Form.Item>
          <Form.Item label="担当者" name="contactName"><Input /></Form.Item>
          <Form.Item label="郵便番号" name="postalCode"><Input /></Form.Item>
          <Form.Item label="電話" name="phone"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="地址" name="address"><Input /></Form.Item>
          <Form.Item label="通知方式" name="notificationMethod"><Select options={['FAX', 'システム通知', 'メール'].map((value) => ({ value }))} /></Form.Item>
          <Form.Item label="是否需要FAX" name="faxRequired" valuePropName="checked"><Switch /></Form.Item>
          <Form.Item label="是否支持系统通知" name="systemNotificationSupported" valuePropName="checked"><Switch defaultChecked /></Form.Item>
          <Form.Item label="海外工厂是否有进出口手续费用" name="overseasImportCostRequired" valuePropName="checked"><Switch /></Form.Item>
          <Button type="primary" htmlType="submit">保存</Button>
        </Form>
      </Drawer>
    </div>
  );
}
