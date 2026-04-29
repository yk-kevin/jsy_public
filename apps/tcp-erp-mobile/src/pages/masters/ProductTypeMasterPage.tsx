import { PlusOutlined } from '@ant-design/icons';
import type { PlatformProductType } from '@tcp/api-client';
import { Button, Drawer, Form, Input, Select, message } from 'antd';
import { useEffect, useState } from 'react';
import { EntityCard } from '../../components/EntityCard';
import { MobilePage } from '../../components/MobilePage';
import { platformClient } from '../../services/platformClient';

export function ProductTypeMasterPage() {
  const [items, setItems] = useState<PlatformProductType[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setItems(await platformClient.listProductTypes());
  }

  useEffect(() => {
    void load().catch((caught) => message.error(caught instanceof Error ? caught.message : '商品タイプの取得に失敗しました')).finally(() => setLoading(false));
  }, []);

  return (
    <MobilePage title="商品タイプ" breadcrumb={['QuoteFlow', 'マスタ管理']} loading={loading} actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>新規作成</Button>}>
      <div className="mobile-card-grid">
        {items.map((item) => <EntityCard key={item.productTypeId} title={item.productTypeName} subtitle={`ID: ${item.productTypeId}`} status={item.status} />)}
      </div>
      <Drawer title="商品タイプ" open={open} onClose={() => setOpen(false)} size="55vh" placement="bottom">
        <Form layout="vertical" onFinish={async (values) => {
          await platformClient.createProductType({ ...values, status: values.status ?? 'ACTIVE' });
          setOpen(false);
          await load();
          message.success('商品タイプを作成しました');
        }}>
          <Form.Item label="商品タイプ名" name="productTypeName" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="状態" name="status" initialValue="ACTIVE"><Select options={[{ value: 'ACTIVE' }, { value: 'INACTIVE' }]} /></Form.Item>
          <Button type="primary" htmlType="submit" block>保存</Button>
        </Form>
      </Drawer>
    </MobilePage>
  );
}
