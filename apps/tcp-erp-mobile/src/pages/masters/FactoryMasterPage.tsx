import { PlusOutlined } from '@ant-design/icons';
import type { PlatformFactory } from '@tcp/api-client';
import { Button, Drawer, Form, Input, Select, Switch, message } from 'antd';
import { useEffect, useState } from 'react';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

export function FactoryMasterPage() {
  const [factories, setFactories] = useState<PlatformFactory[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setFactories(await platformClient.listFactories());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '工場マスタの取得に失敗しました')).finally(() => setLoading(false));
  }, []);

  return (
    <MobilePage title="工場・仕入先マスタ" breadcrumb={['QuoteFlow', 'マスタ管理']} loading={loading} actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>新規作成</Button>}>
      <div className="mobile-card-grid">
        {factories.map((item) => (
          <EntityCard key={item.factoryId} title={item.factoryName} subtitle={`${item.factoryCode} / ${item.factoryType}`} status={item.status} meta={<><span>{item.notificationMethod ?? '通知未設定'}</span><span>{item.email ?? item.phone ?? '連絡先未設定'}</span></>} />
        ))}
      </div>
      <Drawer title="工場・仕入先" open={open} onClose={() => setOpen(false)} size="88vh" placement="bottom">
        <Form layout="vertical" onFinish={async (values) => {
          await platformClient.createFactory({ ...values, status: values.status ?? 'ACTIVE' });
          setOpen(false);
          await load();
          message.success('工場・仕入先を作成しました');
        }}>
          <Form.Item label="工場コード" name="factoryCode" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="工場名" name="factoryName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="種別" name="factoryType"><Select options={['自社工場', '外包工場', '海外工場'].map((value) => ({ value }))} /></Form.Item>
          <Form.Item label="担当者" name="contactName"><Input /></Form.Item>
          <Form.Item label="メール" name="email"><Input /></Form.Item>
          <Form.Item label="電話" name="phone"><Input /></Form.Item>
          <Form.Item label="住所" name="address"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item label="FAX 必須" name="faxRequired" valuePropName="checked"><Switch /></Form.Item>
          <Form.Item label="システム通知対応" name="systemNotificationSupported" valuePropName="checked"><Switch /></Form.Item>
          <Form.Item label="状態" name="status" initialValue="ACTIVE"><Select options={[{ value: 'ACTIVE' }, { value: 'INACTIVE' }]} /></Form.Item>
          <Button type="primary" htmlType="submit" block>保存</Button>
        </Form>
      </Drawer>
    </MobilePage>
  );
}
